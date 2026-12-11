(() => {
"use strict";
const D = window.DOMAIN_DATA || {lots:[],roads:[],project:{}};
const PAGE = document.body.dataset.page || "home";
const nf = new Intl.NumberFormat("fr-CA",{maximumFractionDigits:0});
const nf1 = new Intl.NumberFormat("fr-CA",{maximumFractionDigits:1});
const money = n => new Intl.NumberFormat("fr-CA",{style:"currency",currency:"CAD",maximumFractionDigits:0}).format(n);
const sqft = m2 => m2*10.763910416709722;
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $ = id => document.getElementById(id);
const geomByLot = new Map();
let overlays = {};
const getLot = s=>D.lots.find(x=>x.id===String(s).replace(/\D/g,""));
const editorial = x=>overlays[x.id]||{};
const pageHref = x=>"/terrains/"+x.id+".html";
const visible=x=>editorial(x).visible!==false;
const displayPrice=x=>Number.isInteger(editorial(x).price)&&editorial(x).price>=1000?money(editorial(x).price):"Prix sur demande";
const cleanStatus = x=>["Disponible","Information sur demande","Réservé","Vendu"].includes(x) ? x : "Information sur demande";
const labels={lp:"Groupe du promoteur",viviane:"Groupe à acquérir",blue:"Groupe à acquérir"};
const titles={home:"Accueil",collection:"Terrains",map:"Carte",lot:"Fiche lot",financing:"Investisseurs",project:"Le domaine",contact:"Contact",recap:"Récapitulatif",admin:"Administration"};
const centerFor = feature=>{
 if(!feature)return [45.327,-72.052];
 const pts=feature.geometry.coordinates.flat();
 return [pts.reduce((s,v)=>s+v[1],0)/pts.length,pts.reduce((s,v)=>s+v[0],0)/pts.length];
};
function shell(){
 const nav=[["/","Accueil","home"],["/terrains.html","Les terrains","collection"],["/carte.html","Carte interactive","map"],["/voirie.html","La rue","road"],["/soumissions.html","Soumissions","quotes"],["/recapitulatif.html","Récapitulatif","recap"],["/projet.html","Le projet","project"],["/client.html","Espace client","client"],["/admin.html","Administration","admin"]];
 $("site-header").innerHTML = '<a class="skip" href="#main">Passer au contenu</a><div class="sitebar">Société des Villas <b>·</b> DEAUVILLE, SHERBROOKE <b>·</b> PRÉSENTATION IMMOBILIÈRE</div><header class="header"><div class="wrap header-inner"><a href="/" class="logo"><img src="/assets/domaine-logo.webp" alt="Société des Villas"><div class="brand">Société des Villas<span>EAU · NATURE · EXCLUSIVITÉ</span></div></a><button id="menu-toggle" class="menu-toggle" aria-expanded="false" aria-controls="navigation">☰ Menu</button><nav class="navlinks" id="navigation" aria-label="Navigation principale">'+nav.map(([url,text,key])=>'<a href="'+url+'" '+(PAGE===key?'aria-current="page"':'')+'>'+text+'</a>').join("")+'<a href="/contact.html" class="nav-invite">Demander de l’info →</a></nav></div></header>';
 $("site-footer").innerHTML = '<footer class="footer"><div class="wrap"><div class="footer-grid"><div><strong>Société des Villas</strong><p>Projet de développement foncier à Deauville, Sherbrooke. Documentation préliminaire, destinée à informer les acquéreurs et partenaires financiers.</p><p class="tiny">Ni acte de bornage ni garantie de constructibilité. Les ventes projetées dépendent des titres, accès, permis et autorisations.</p></div><div><strong>Explorer</strong><a href="/terrains.html">Tous les terrains</a><a href="/carte.html">Carte cadastrale</a><a href="/projet.html">Le développement</a><a href="/voirie.html">La voirie</a><a href="/soumissions.html">Soumissions entrepreneurs</a></div><div><strong>Contact & accès</strong><a href="/contact.html">Demander une présentation</a><a href="/admin.html">Espace administrateur</a><a href="https://www.registrefoncier.gouv.qc.ca/" target="_blank" rel="noopener">Registre foncier officiel ↗</a><p class="tiny">© 2026 Société des Villas — surfaces SIG indicatives</p></div></div><div class="footer-bottom">Aucune garantie de prix, de droit d’accès, de permis ou de capacité de construire. Toutes les surfaces proviennent de données cartographiques publiques et sont à vérifier par des professionnels.</div></div></footer>';
 $("menu-toggle")?.addEventListener("click",e=>{const nav=$("navigation");const v=nav.classList.toggle("open");e.currentTarget.setAttribute("aria-expanded",String(v));});
 const themeButton=document.createElement("button");themeButton.id="theme-toggle";themeButton.className="theme-toggle";themeButton.type="button";themeButton.textContent="◐";themeButton.setAttribute("aria-label","Basculer le mode clair ou sombre");document.body.appendChild(themeButton);
 try{if(localStorage.getItem("domaine.theme")==="dark")document.body.classList.add("night")}catch(e){}
 themeButton.onclick=()=>{document.body.classList.toggle("night");try{localStorage.setItem("domaine.theme",document.body.classList.contains("night")?"dark":"light")}catch(e){}};
}
const btn=(t,h,cl="btn-primary")=>'<a class="btn '+cl+'" href="'+h+'">'+t+' <span class="arrow">↗</span></a>';
const headline=(eyebrow,title,lead)=>'<section class="headline"><div class="wrap"><div class="breadcrumbs"><a href="/">Accueil</a> / '+esc(titles[PAGE]||"Terrains")+'</div><span class="eyebrow">'+eyebrow+'</span><h1>'+title+'</h1><p>'+lead+'</p></div></section>';
const badge=x=>'<span class="pill '+(x==="Réservé"||x==="Vendu"?"pill-amber":"")+'">'+esc(x)+'</span>';
function lotCard(l){
 const x=editorial(l),status=cleanStatus(x.status),photo=x.photoUrl||"";
 const visual=photo?'<img src="'+esc(photo)+'" alt="Image du terrain, fournie par le promoteur" loading="lazy">':'<div class="lot-label">SECTEUR DEAUVILLE</div><div class="lot-num">'+esc(l.label)+'</div>';
 return '<article class="lot-card"><div class="lot-visual '+(photo?'has-img':'')+'">'+visual+'<div class="air-pill">Vue aérienne en fiche</div></div><div class="lot-info"><div class="card-top">'+badge(status)+'<span class="tiny">Cadastre Québec</span></div><h3>Terrain '+esc(l.label)+'</h3><p>'+esc(x.subtitle||"Une parcelle de la Société des Villas, à Sherbrooke.")+'</p><div class="meta-row"><span>Superficie graphique</span><strong>'+nf.format(sqft(l.area))+' pi²</strong></div><div class="meta-row"><span>Terrain</span><strong>'+nf1.format(l.area)+' m²</strong></div><div class="meta-row"><span>Prix affiché</span><strong>'+esc(displayPrice(l))+'</strong></div><div class="buttons">'+btn("Découvrir",pageHref(l),"btn-primary")+'</div></div></article>';
}
function sectionHead(k,t,d,action=""){return '<div class="section-heading"><div><span class="eyebrow">'+k+'</span><h2>'+t+'</h2></div><div><p>'+d+'</p>'+action+'</div></div>';}
const disclaimer='<p class="warning-note"><b>À vérifier :</b> lotissement et superficie graphiques ne prouvent pas l’accessibilité ni la constructibilité. Les titres, contraintes naturelles et autorisations doivent être validés avant tout engagement.</p>';
function renderHome(){
 const area=D.lots.reduce((a,v)=>a+v.area,0), satellite="https://www.google.com/maps/@45.326728,-72.053526,17z/data=!3m1!1e3";
 $("main").innerHTML='<section class="hero marketing-hero"><div class="wrap marketing-grid"><div class="marketing-copy"><span class="eyebrow light-eyebrow">DEAUVILLE · ESTRIE · QUÉBEC</span><p class="marketing-brand">Domaine des villas du lac</p><h1>La nature comme adresse<em>.</em></h1><p class="hero-lead">Imaginez votre projet résidentiel dans un environnement boisé. Explorez les parcelles du domaine et découvrez les prochaines étapes du développement à Sherbrooke.</p><div class="button-bar">'+btn("Explorer les terrains","/terrains.html","btn-gold")+btn("Espace entrepreneurs","/soumissions.html","btn-glass")+'</div><p class="hero-minor"><span>Projet en développement</span><span>Conditions de constructibilité à valider</span></p></div><div class="marketing-visual"><div class="marketing-visual-head"><div><span class="eyebrow light-eyebrow">LE DOMAINE VU DU DESSUS</span><strong>Explorez les parcelles</strong></div><span class="map-compass" aria-hidden="true">↑ N</span></div><div id="hero-map" class="hero-cadastral" role="region" aria-label="Plan cadastral indicatif interactif"></div><div class="marketing-visual-foot"><span>Plan cadastral indicatif · Cliquez sur une parcelle</span><a href="'+satellite+'" target="_blank" rel="noopener noreferrer">Vue satellite ↗</a></div></div></div></section>'
 +'<section class="section journey-section"><div class="wrap"><div class="section-heading"><div><span class="eyebrow">DEUX FAÇONS DE PARTICIPER</span><h2>Votre projet commence ici.</h2></div><p>Que vous souhaitiez découvrir un terrain ou contribuer au développement du domaine, choisissez votre parcours.</p></div><div class="cols-2"><article class="panel journey-card"><span class="journey-number">01 / ACHETEURS</span><h3>Un terrain pour votre vision.</h3><p>Découvrez les parcelles, leurs superficies indicatives et leur emplacement. Inscrivez votre intérêt sans engagement pour recevoir des renseignements sur le projet.</p><div class="button-bar">'+btn("Explorer les terrains","/terrains.html")+btn("Manifester mon intérêt","/contact.html","btn-outline")+'</div></article><article class="panel journey-card contractor-card"><span class="journey-number">02 / ENTREPRENEURS</span><h3>Construire le domaine de demain.</h3><p>Consultez les paramètres préliminaires de la voirie, les deux structures historiques et les options de réalisation. Déposez votre estimation budgétaire en ligne.</p><div class="button-bar">'+btn("Déposer une soumission","/soumissions.html")+btn("Découvrir la voirie","/voirie.html","btn-outline")+'</div></article></div></div></section>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("LE TERRITOIRE","Le domaine, à votre rythme.","Explorez la carte interactive et sélectionnez un lot pour consulter sa fiche. La vue aérienne est accessible dans Google Maps.",btn("Vue satellite du secteur",satellite,"btn-outline"))+'<div class="map-shell map-tall"><div id="map-main" class="map-el" role="region" aria-label="Carte interactive des terrains"></div><div class="map-overlay-caption">Limites cadastrales SIG indicatives</div></div><div class="marketing-map-legend"><span><i class="legend-land"></i> Parcelles résidentielles identifiées</span><span><i class="legend-road"></i> Emprises de rue non vendables</span><a href="/carte.html">Ouvrir la carte détaillée ↗</a></div><p class="map-caption">Plan cadastral indicatif sur fond OpenStreetMap. Les parcelles identifiées ne sont pas toutes confirmées disponibles ou constructibles. Aucun accès au lac n’est garanti.</p></div></section>'
 +'<section class="section"><div class="wrap">'+sectionHead("LES PARCELLES","Trouvez votre futur emplacement.","Consultez les superficies graphiques et les renseignements disponibles pour chaque parcelle.")+'<div class="lot-grid">'+D.lots.filter(visible).slice(0,6).map(lotCard).join("")+'</div><div class="marketing-center">'+btn("Voir toutes les parcelles","/terrains.html","btn-outline")+'</div></div></section>'
 +'<section class="section section-deep"><div class="wrap">'+sectionHead("UN DÉVELOPPEMENT PROGRESSIF","De la vision à la réalisation.","Les étapes foncières, environnementales et municipales conditionnent les travaux et la commercialisation.")+'<div class="cols-3">'+[["01","Maîtrise foncière","Validation des titres, accès et droits."],["02","Voirie et environnement","Études, drainage, soumissions et autorisations."],["03","Commercialisation","Validation de la constructibilité et information aux acheteurs."]].map(([i,t,d])=>'<div class="panel panel-dark"><div class="stage">'+i+'</div><h3>'+t+'</h3><p>'+d+'</p></div>').join("")+'</div></div></section>'
 +'<section class="cta-band"><div class="wrap"><span class="eyebrow light-eyebrow">RESTONS EN CONTACT</span><h2>Un lieu à découvrir. Un projet à imaginer.</h2><p>Recevez les renseignements disponibles sur les terrains ou proposez vos services pour le développement du domaine.</p><div class="button-bar">'+btn("Manifester mon intérêt","/contact.html","btn-gold")+btn("Espace entrepreneurs","/soumissions.html","btn-glass")+'</div></div></section>';
 fallbackSVG($("hero-map"),null);
 scheduleHomeMap();
}
function renderCollection(){
 $("main").innerHTML=headline("INVENTAIRE FONCIER","Les terrains du domaine","16 parcelles référencées. Filtrez les surfaces, explorez la carte et consultez la fiche de chaque lot.")
 +'<section class="section"><div class="wrap"><div class="filterbar"><div class="field"><label for="lot-search">Numéro de lot</label><input id="lot-search" placeholder="Ex. 1 800 388"></div><div class="field"><label for="lot-surface">Superficie</label><select id="lot-surface"><option value="all">Toutes les superficies</option><option value="small">Moins de 35 000 pi²</option><option value="medium">35 000 à 50 000 pi²</option><option value="large">Plus de 50 000 pi²</option></select></div><div class="field"><label for="lot-price">Prix publié</label><select id="lot-price"><option value="all">Tous les prix</option><option value="none">Sur demande</option><option value="under200">Moins de 200 000 $</option><option value="over200">200 000 $ et plus</option></select></div><div class="field"><label for="lot-status">Commercialisation</label><select id="lot-status"><option value="all">Tous les statuts</option><option value="Information sur demande">Information sur demande</option><option value="Disponible">Disponible</option><option value="Réservé">Réservé</option><option value="Vendu">Vendu</option></select></div><button id="reset-filter" class="btn btn-outline">Réinitialiser</button></div><p class="muted" id="result-count"></p><div id="lot-results" class="lot-grid"></div><div style="margin-top:32px">'+disclaimer+'</div></div></section>';
 const refresh=()=>{
 const search=$("lot-search").value.replace(/\s/g,""),sf=$("lot-surface").value,st=$("lot-status").value,pf=$("lot-price").value;
 const arr=D.lots.filter(l=>{const ft=sqft(l.area),price=editorial(l).price;return visible(l)&&(!search||l.id.includes(search)) && (sf==="all" || sf==="small"&&ft<35000 || sf==="medium"&&ft>=35000&&ft<=50000 || sf==="large"&&ft>50000) && (st==="all" || cleanStatus(editorial(l).status)===st) && (pf==="all" || pf==="none"&&!price || pf==="under200"&&price>0&&price<200000 || pf==="over200"&&price>=200000);});
 $("result-count").textContent=arr.length+" terrain(s) sur 16"; $("lot-results").innerHTML=arr.length?arr.map(lotCard).join(""):'<div class="empty">Aucun terrain ne correspond aux critères.</div>';
 };
 ["lot-search","lot-surface","lot-status","lot-price"].forEach(id=>$(id).addEventListener("input",refresh));
 $("reset-filter").addEventListener("click",()=>{$("lot-search").value="";$("lot-surface").value="all";$("lot-status").value="all";$("lot-price").value="all";refresh()});refresh();
}
function renderMap(){
 $("main").innerHTML=headline("CARTOGRAPHIE INTERACTIVE","Explorez le plan du domaine","Sélectionnez une parcelle sur la carte. Les numéros et surfaces cadastrales sont des références graphiques à faire confirmer.")
 +'<section class="section"><div class="wrap"><div class="cols-2" style="grid-template-columns:2fr 1fr"><div><div class="map-shell map-tall"><div id="map-full" class="map-el" role="region" aria-label="Carte des terrains et rues"></div></div><p class="map-caption">Fond OpenStreetMap et polygones gouvernementaux simplifiés. Droits d’accès et dimensions non certifiés.</p></div><div class="panel"><span class="eyebrow">LÉGENDE</span><h3>Les parcelles du projet</h3><p class="desc">Sélectionnez une parcelle pour ouvrir sa fiche.</p><div class="feature"><span>Terrains résidentiels</span><strong>16</strong></div><div class="feature"><span>Emprises de rue</span><strong>2</strong></div><div class="feature"><span>Superficie résidentielle SIG</span><strong>'+nf.format(sqft(D.lots.reduce((a,v)=>a+v.area,0)))+' pi²</strong></div><div class="feature"><span>Superficie emprises SIG</span><strong>'+nf1.format(D.roads.reduce((a,v)=>a+v.area,0))+' m²</strong></div><div class="field" style="margin-top:18px"><label for="map-size">Superficie</label><select id="map-size"><option value="all">Toutes</option><option value="small">Moins de 35 000 pi²</option><option value="medium">35 000–50 000 pi²</option><option value="large">Plus de 50 000 pi²</option></select></div><div class="field" style="margin-top:10px"><label for="map-status">Statut</label><select id="map-status"><option value="all">Tous les statuts</option><option value="Information sur demande">Information sur demande</option><option value="Disponible">Disponible</option><option value="Réservé">Réservé</option><option value="Vendu">Vendu</option></select></div><div class="field" style="margin-top:10px"><label for="map-price">Prix</label><select id="map-price"><option value="all">Tous les prix</option><option value="none">Sur demande</option><option value="under">Moins de 200 000 $</option><option value="over">200 000 $ et plus</option></select></div><p id="map-count" class="tiny" style="margin-top:12px">16 terrains référencés</p><div style="margin-top:22px">'+btn("Liste des terrains","/terrains.html","btn-outline")+'</div><div style="margin-top:21px">'+disclaimer+'</div></div></div></div></section>';
 let current=mountMap("map-full",null,false);
 const refresh=()=>{const size=$("map-size").value,status=$("map-status").value,price=$("map-price").value;
 const match=l=>{const area=sqft(l.area),p=editorial(l).price;return (size==="all"||size==="small"&&area<35000||size==="medium"&&area>=35000&&area<=50000||size==="large"&&area>50000) && (status==="all"||cleanStatus(editorial(l).status)===status) && (price==="all"||price==="none"&&!p||price==="under"&&p>0&&p<200000||price==="over"&&p>=200000)};
 const tally=D.lots.filter(l=>visible(l)&&match(l)).length;$("map-count").textContent=tally+" terrain(s) correspondent aux filtres";
 if(current)current.remove();current=mountMap("map-full",null,false,match);
 };
 ["map-size","map-status","map-price"].forEach(x=>$(x).addEventListener("change",refresh));
}
function mountMap(id,lotId,zoomSingle=true,filter=null){
 const target=$(id);if(!target)return;
 if(!window.L || !geomByLot.size){fallbackSVG(target,lotId,filter);return;}
 const list=[...geomByLot.values()].filter(f=>{const lot=D.lots.find(l=>l.label===f.properties.lot);return !lot||(visible(lot)&&(!filter||filter(lot)))});
 const focus=lotId?geomByLot.get(D.lots.find(x=>x.id===lotId)?.label||""):null;
 const map=L.map(target,{scrollWheelZoom:false,zoomControl:true});
 L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',maxZoom:19,minZoom:10}).addTo(map);
 const layer=L.geoJSON({type:"FeatureCollection",features:list},{style:feat=>{
  const isRoad=D.roads.some(r=>r.label===feat.properties.lot),isFocus=lotId&&feat.properties.lot===focus?.properties.lot;
  return {color:isFocus?"#d8a25c":isRoad?"#ffffff":"#124a4d",weight:isFocus?5:isRoad?2.5:2,fillColor:isFocus?"#e9c58a":isRoad?"#7d919a":"#55a995",fillOpacity:isFocus?.32:isRoad?.55:.26};
 },onEachFeature:(feat,poly)=>{
 const l=D.lots.find(x=>x.label===feat.properties.lot),isRoad=!l;
 poly.bindPopup(isRoad?'<div class="map-popup"><h3>Emprise de rue</h3><p>'+esc(feat.properties.lot)+'</p><p>Non vendable; statut de la rue à confirmer.</p></div>':'<div class="map-popup"><h3>Terrain '+esc(l.label)+'</h3><p>'+nf.format(sqft(l.area))+' pi² graphiques</p><a href="'+pageHref(l)+'">Découvrir ce terrain →</a></div>');
 }}).addTo(map);
 const bounds=focus?L.geoJSON(focus).getBounds():layer.getBounds();
 map.fitBounds(bounds.pad(focus?.35:.12),{maxZoom:focus?17:16,animate:false});
 setTimeout(()=>map.invalidateSize(),160);
 return map;
}
function fallbackSVG(target,lotId,filter=null){
 const features=[...geomByLot.values()].filter(f=>{const l=D.lots.find(x=>x.label===f.properties.lot);return !l||(visible(l)&&(!filter||filter(l)))});if(!features.length){target.innerHTML='<div class="map-fallback"><div><b>Carte en préparation</b><p>Consultez les fiches et la vue Google Maps.</p></div></div>';return}
 const pts=features.flatMap(f=>f.geometry.coordinates.flat()),xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]),minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys),W=650,H=580,pad=24;
 const k=Math.min((W-2*pad)/(maxx-minx),(H-2*pad)/(maxy-miny)),pos=p=>[pad+(p[0]-minx)*k,H-pad-(p[1]-miny)*k];
 const svg='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:100%;max-height:630px" role="img" aria-label="Plan des parcelles"><rect width="'+W+'" height="'+H+'" fill="#d9e6db"/>'+features.map(f=>{
 const p=f.geometry.coordinates[0].map(pos),d='M'+p.map(q=>q.join(',')).join('L')+'Z',l=D.lots.find(x=>x.label===f.properties.lot),focus=l&&l.id===lotId;
 const body='<path d="'+d+'" fill="'+(focus?'#e9be76':l?'#67ab9a':'#92a5aa')+'" fill-opacity=".7" stroke="'+(focus?'#9a5422':'#264d4c')+'" stroke-width="'+(focus?4:1.6)+'"><title>'+esc(f.properties.lot)+'</title></path>';
 if(!l)return body;const c=p.reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]).map(v=>v/p.length);
 return '<a href="'+pageHref(l)+'">'+body+'<text x="'+c[0]+'" y="'+c[1]+'" font-size="13" text-anchor="middle" font-weight="750" fill="#123b37" stroke="#f8fcf4" paint-order="stroke" stroke-width="3">'+esc(l.label.slice(-3))+'</text></a>';
 }).join("")+'</svg>';
 target.innerHTML=svg;
}
function renderLot(){
 const requested=document.body.dataset.lot||new URLSearchParams(location.search).get("id");
 const l=getLot(requested);if(!l||!visible(l)){$("main").innerHTML='<section class="section"><div class="wrap"><h1>Terrain introuvable</h1>'+btn("Voir les terrains","/terrains.html")+'</div></section>';return}
 const x=editorial(l),feat=geomByLot.get(l.label),center=centerFor(feat),gmaps='https://www.google.com/maps/@'+center[0].toFixed(6)+','+center[1].toFixed(6)+',19z/data=!3m1!1e3',status=cleanStatus(x.status);
 const mapCta=btn("Voir la vue satellite Google ↗",gmaps,"btn-outline");
 const uploadedPDF=typeof x.documentUrl==="string"&&x.documentUrl.startsWith("https://")?x.documentUrl:"";
 const subtitle=esc(x.subtitle||"Terrain résidentiel de la Société des Villas, secteur Deauville à Sherbrooke.");
 const img=x.photoUrl?'<img src="'+esc(x.photoUrl)+'" alt="Photo documentaire du terrain fournie par le promoteur">':'<div class="placeholder">Photo aérienne du terrain à fournir par le promoteur.<br>Une vue satellite externe est accessible ci-dessous.</div>';
 $("main").innerHTML='<div class="wrap"><div class="lot-hero"><div><div class="breadcrumbs"><a href="/terrains.html">Tous les terrains</a> / '+esc(l.label)+'</div><div class="eyebrow" style="margin-top:19px">FICHE IMMOBILIÈRE · DEAUVILLE</div><h1>Terrain<br>'+esc(l.label)+'</h1><p>'+subtitle+'</p><div style="margin:18px 0">'+badge(status)+'</div><div class="big-amount">'+nf.format(sqft(l.area))+' <span style="font-size:1.2rem">pi²</span></div><p class="tiny">Superficie SIG indicative, non contenance officielle · '+esc(displayPrice(l))+'</p><div class="button-bar">'+btn("Demander de l’information","/contact.html?lot="+l.id)+btn("Explorer la vue aérienne",gmaps,"btn-outline")+btn("Ajouter aux favoris","/client.html?favori="+l.id,"btn-outline")+'</div></div><div class="lot-map-large"><div class="map-shell"><div id="lot-map" class="map-el"></div></div></div></div></div>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("Présentation","Une parcelle à découvrir","L’ensemble des informations disponibles, regroupées sur une fiche unique.")+'<div class="cols-2"><div class="panel"><h3>Caractéristiques foncières</h3><div class="details-list"><div class="detail"><span>Cadastre</span><strong>'+esc(l.label)+'</strong></div><div class="detail"><span>Superficie en m²</span><strong>'+nf1.format(l.area)+' m²</strong></div><div class="detail"><span>Superficie en pi²</span><strong>'+nf.format(sqft(l.area))+' pi²</strong></div><div class="detail"><span>Statut</span><strong>'+esc(status)+'</strong></div><div class="detail"><span>Prix publié</span><strong>'+esc(displayPrice(l))+'</strong></div></div><p class="tiny" style="margin-top:18px">Les dimensions, le zonage et l’accès sont sujets à vérification indépendante. Ne pas présumer d’une façade réglementaire.</p></div><div class="panel"><h3>Situation du terrain</h3><p class="desc">Société des Villas, rue des Villas, secteur Deauville, Sherbrooke, Québec.</p><div class="feature"><span>Limites cadastrales</span><strong>SIG indicatif</strong></div><div class="feature"><span>Accès routier</span><strong>À confirmer</strong></div><div class="feature"><span>Réseaux municipaux</span><strong>Non prévus</strong></div><div class="feature"><span>Constructibilité</span><strong>Non certifiée</strong></div><p style="margin-top:17px">'+mapCta+'</p></div></div></div></section>'
 +'<section class="section"><div class="wrap">'+sectionHead("Vue du dessus","Photographie & plan du terrain","Vue satellitaire Google accessible sans clé API, dans une nouvelle fenêtre.")+'<div class="gallery"><div>'+img+'</div><div class="placeholder">Plan cadastral indicatif<br>Présenté sur la carte interactive</div><div class="placeholder">Photos terrain / drone<br>À compléter</div></div><div class="button-bar" style="margin-top:20px">'+btn("Ouvrir Google Maps satellite",gmaps,"btn-primary")+btn("Voir le plan cadastral du domaine","/carte.html","btn-outline")+(uploadedPDF?btn("Ouvrir le PDF fourni",uploadedPDF,"btn-outline"):"")+'<button class="btn btn-outline" type="button" id="print-lot">Imprimer / enregistrer PDF</button></div><div style="margin-top:18px">'+disclaimer+'</div></div></section>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("Financement illustratif","Simuler un paiement","Exemple de calcul hypothécaire indicatif. Aucune offre ou admissibilité financière n’est garantie.")+'<div class="panel"><div class="form-grid"><div class="field"><label for="mort-price">Prix à simuler ($)</label><input type="number" min="1000" max="10000000" id="mort-price" value="'+(Number(editorial(l).price)||"")+'"></div><div class="field"><label for="mort-down">Mise de fonds (%)</label><input id="mort-down" type="number" min="0" max="100" value="20"></div><div class="field"><label for="mort-rate">Taux annuel (%)</label><input id="mort-rate" type="number" min="0" max="30" step="0.25" value="6"></div><div class="field"><label for="mort-years">Amortissement (années)</label><input id="mort-years" type="number" min="1" max="35" value="25"></div></div><div class="big-amount" id="mort-result" style="margin-top:16px">—</div><p class="tiny">Paiement mensuel estimatif du capital et intérêt seulement; taxes, assurance et financement d’un terrain vacant exclus.</p></div></div></section>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("Autres parcelles","Explorer le domaine","Retrouvez les terrains voisins dans le catalogue complet.")+'<div class="lot-grid">'+D.lots.filter(v=>v.id!==l.id&&visible(v)).slice(0,3).map(lotCard).join("")+'</div></div></section>'
 +'<section class="cta-band"><div class="wrap"><h2>Intéressé par le terrain '+esc(l.label)+' ?</h2><p>Communiquez avec le responsable pour confirmer le statut actuel, les conditions et la documentation disponible.</p>'+btn("Demander la fiche complète","/contact.html?lot="+l.id,"btn-gold")+'</div></section>';
 mountMap("lot-map",l.id,true);
 $("print-lot")?.addEventListener("click",()=>window.print());
 const updatePayment=()=>{const price=Number($("mort-price")?.value)||0,down=Math.max(0,Math.min(100,Number($("mort-down")?.value)||0)),rate=Math.max(0,Number($("mort-rate")?.value)||0)/1200,months=Math.max(1,(Number($("mort-years")?.value)||25)*12),principal=price*(1-down/100);const pmt=rate===0?principal/months:principal*rate/(1-Math.pow(1+rate,-months));$("mort-result").textContent=money(pmt)+" / mois (indicatif)"};
 ["mort-price","mort-down","mort-rate","mort-years"].forEach(id=>$(id)?.addEventListener("input",updatePayment));updatePayment();
}

function renderRecap(){
const listed=D.lots.filter(visible);
const stats={available:listed.filter(l=>editorial(l).status==="Disponible").length,reserved:listed.filter(l=>editorial(l).status==="Réservé").length,sold:listed.filter(l=>editorial(l).status==="Vendu").length,priced:listed.filter(l=>editorial(l).price>0).length};
const rows=listed.map(l=>'<tr><td><a href="'+pageHref(l)+'">'+esc(l.label)+'</a></td><td class="right">'+nf1.format(l.area)+' m²</td><td class="right">'+nf.format(sqft(l.area))+' pi²</td><td>'+badge(cleanStatus(editorial(l).status))+'</td><td class="right">'+esc(displayPrice(l))+'</td></tr>');
$("main").innerHTML=headline("RÉCAPITULATIF","Le domaine en chiffres","Vue complète des superficies SIG et des statuts de commercialisation explicitement enregistrés.")
+'<section class="section"><div class="wrap"><div class="kpis" style="transform:none;margin:0 0 25px"><div class="kpi"><span class="lbl">Lots répertoriés</span><div class="val">'+listed.length+'</div><small>Sur 16</small></div><div class="kpi"><span class="lbl">Disponibles annoncés</span><div class="val">'+stats.available+'</div><small>État à vérifier avec le promoteur</small></div><div class="kpi"><span class="lbl">Réservés / vendus</span><div class="val">'+(stats.reserved+stats.sold)+'</div><small>Statuts enregistrés</small></div><div class="kpi"><span class="lbl">Prix publics</span><div class="val">'+stats.priced+'</div><small>Autres prix sur demande</small></div></div><div class="table-wrap"><table class="dtable"><thead><tr><th>Lot</th><th class="right">Superficie</th><th class="right">Pi²</th><th>Statut</th><th class="right">Prix affiché</th></tr></thead><tbody>'+rows.join("")+'</tbody></table></div><p style="margin-top:18px">'+disclaimer+'</p></div></section>';
}


function renderRoad(){
 $("main").innerHTML=headline("VOIRIE ET FAISABILITÉ","Une rue pensée pour le territoire","Prolongement de la rue des Villas : solution de voirie en gravier envisagée, sans asphalte ni réseaux municipaux. Les tracés, permis, servitudes et exigences de la Ville restent à confirmer.")
 +'<section class="section"><div class="wrap">'+sectionHead("Métrés","Trois longueurs historiques à réconcilier","Le projet complet est estimé à 854 m, dont environ 400 m construits : le reste théorique est d’environ 454 m. Les références historiques ci-dessous ne constituent pas un relevé.")+'<div class="cols-3">'
 +'<article class="panel"><div class="stage">452 m</div><h3>Tronçons historiques</h3><p class="desc">223 m + 229 m indiqués dans les anciens documents du dossier.</p></article>'
 +'<article class="panel"><div class="stage">≈454 m</div><h3>Calcul de référence</h3><p class="desc">854 m pour le projet complet moins environ 400 m existants. Un ancien calcul SIG de 854,295 − 400 donne 454,295 m; aucune de ces valeurs ne mesure les travaux restants.</p></article>'
 +'<article class="panel"><div class="stage">478 m</div><h3>Ancienne cible</h3><p class="desc">Longueur annoncée dans le budget antérieur, non levée ni certifiée à ce jour.</p></article></div>'
 +'<div style="margin-top:23px">'+disclaimer+'</div></div></section>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("Ingénierie","Les composantes de la route","Aucune couche ni largeur de chaussée ne sera présentée comme spécification municipale approuvée.")+'<div class="cols-3">'
 +'<div class="panel"><span class="eyebrow">01 / CHAUSSÉE</span><h3>Fondation granulaire</h3><p class="desc">La modélisation technique étudie un lit granulaire MG-56 et une couche MG-20, compactés. Largeur, portance, épaisseurs et résistance au gel sont à confirmer par l’ingénieur et la géotechnique.</p></div>'
 +'<div class="panel"><span class="eyebrow">02 / EAUX</span><h3>Fossés et ponceaux</h3><p class="desc">Le drainage doit être dimensionné selon les bassins versants, la pente réelle et les exutoires. Protection contre l’érosion et gestion des sédiments requises.</p></div>'
 +'<div class="panel"><span class="eyebrow">03 / MILIEUX</span><h3>Environnement</h3><p class="desc">Milieux humides et boisés : caractérisation, emprises et autorisations municipales ou provinciales à établir avant le moindre décapage ou remblai.</p></div></div></div></section>'
 +'<section class="section"><div class="wrap">'+sectionHead("Investissement","Étude de coût actualisée","Un bordereau complet avec prix unitaires hypothétiques, études, contingences, provision environnementale et trois scénarios a été produit le 18 octobre 2026.")+'<div class="cols-2"><div class="panel"><h3>Information prêteurs</h3><p class="desc">Le modèle financier chiffré est conservé dans le dossier privé. Les montants détaillés et offres d’acquisition sont communiqués individuellement, sous réserve d’une vérification professionnelle.</p>'+btn("Consulter la voirie","/voirie.html","btn-primary")+'</div><div class="panel"><h3>Avant les soumissions</h3><p class="desc">Obtenir plans et ancienne résolution de Deauville, confirmation écrite de la Ville sur les modalités d’ouverture de rue, levé du tracé, étude des sols, caractérisation écologique et plans de drainage.</p>'+btn("Voir le projet","/projet.html","btn-outline")+'</div></div></div></section>'
 +'<section class="cta-band"><div class="wrap"><h2>Une validation municipale avant les travaux.</h2><p>Le règlement municipal 1204 et les contraintes naturelles peuvent avoir des conséquences sur le tracé, les travaux et leur financement. La constructibilité des lots n’est pas encore confirmée.</p>'+btn("Échanger sur le développement","/contact.html","btn-gold")+'</div></section>';
}

function renderProject(){
 $("main").innerHTML=headline("UNE VISION DE DÉVELOPPEMENT","Un cadre naturel à Deauville","Une approche structurée de maîtrise foncière, de voirie et de commercialisation dans le secteur de Sherbrooke.")
 +'<section class="section"><div class="wrap">'+sectionHead("En bref","Le périmètre foncier","Parcelles résidentielles distinctes, voies prévues et étapes réglementaires à confirmer.")+'<div class="kpis" style="transform:none;margin:0 0 22px"><div class="kpi"><div class="lbl">Terrains</div><div class="val">16</div><small>Parcelles graphiques</small></div><div class="kpi"><div class="lbl">Emprises de voie</div><div class="val">2</div><small>1 800 349 · 4 889 707</small></div><div class="kpi"><div class="lbl">Réseau historique</div><div class="val">854 m</div><small>Tracé ancien, indicatif</small></div><div class="kpi"><div class="lbl">Ventes ciblées</div><div class="val">15</div><small>Objectif sous réserves</small></div></div><div class="cols-2"><div class="panel"><h3>Une voie à prolonger</h3><p class="desc">Une partie du chemin existe déjà, estimée à environ 400 mètres dans les documents de travail. Le reste théorique est d’environ 454 m (854 − 400). Les références historiques de 452 m, 454,295 m et 478 m restent à réconcilier. Un relevé professionnel est indispensable.</p><p>La solution envisagée est une rue en gravier, sans réseaux municipaux, sous réserve des autorisations. Une étude de coût à trois scénarios a été révisée le 18 octobre 2026 et se trouve au dossier financier confidentiel.</p></div><div class="panel"><h3>La réglementation en priorité</h3><p class="desc">L’ancien projet de Deauville fait l’objet d’une recherche archivistique auprès de Sherbrooke. L’avis municipal du 20 février 2026 soulève des questions relatives aux milieux naturels.</p><p>Le cadastre ne garantit pas les permis de construction ni le tracé autorisé du prolongement.</p></div></div></div></section>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("État d’avancement","Les trois étapes","Chaque phase conditionne la suivante.")+'<div class="steps">'+[["01","Sécuriser le foncier","Valider les propriétaires inscrits, servitudes, droits de passage et documents cadastraux officiels."],["02","Concevoir la rue","Réaliser les relevés, la caractérisation écologique, l’avant-projet civil et les devis."],["03","Commercialiser","Valider les droits à construire, obtenir des comparables et préparer les contrats et documents acheteurs."]].map(([i,t,d])=>'<div class="step"><span class="number">'+i+'</span><div><h3>'+t+'</h3><p>'+d+'</p></div></div>').join("")+'</div></div></section>';
}
function renderContact(){
 const p=new URLSearchParams(location.search),lot=getLot(p.get("lot")),detail=lot?"Terrain "+lot.label:(p.get("objet")==="financement"?"Dossier financement":"Information générale");
 $("main").innerHTML=headline("PARLONS DE VOTRE PROJET","Demander une présentation","Acheteur, courtier ou partenaire financier : transmettez votre demande à l’équipe du projet.")
 +'<section class="section"><div class="wrap"><div class="panel form-panel"><form id="lead-form" autocomplete="on"><input type="hidden" name="lot" value="'+esc(lot?.id||"")+'"><div class="form-grid"><div class="field"><label for="lead-name">Nom complet *</label><input required maxlength="100" id="lead-name" name="name" autocomplete="name"></div><div class="field"><label for="lead-email">Courriel *</label><input required type="email" maxlength="200" id="lead-email" name="email" autocomplete="email"></div><div class="field"><label for="lead-phone">Téléphone</label><input id="lead-phone" name="phone" maxlength="35" autocomplete="tel"></div><div class="field"><label for="lead-kind">Je suis *</label><select id="lead-kind" name="kind" required><option value="acheteur">Acheteur</option><option value="investisseur">Investisseur / institution financière</option><option value="courtier">Courtier / professionnel</option><option value="autre">Autre</option></select></div></div><div class="field" style="margin-top:15px"><label for="lead-message">Message *</label><textarea required minlength="10" maxlength="1500" name="message" id="lead-message" placeholder="Votre intérêt : '+esc(detail)+'"></textarea></div><div class="visible-none" aria-hidden="true"><label>Ne pas remplir <input name="website" autocomplete="off" tabindex="-1"></label></div><label class="checkboxline" style="margin-top:14px"><input type="checkbox" id="lead-consent" required><span>Je consens à transmettre mes coordonnées afin d’être recontacté au sujet du projet. Ces renseignements servent uniquement au suivi de ma demande.</span></label><div style="margin-top:23px"><button class="btn btn-primary" id="lead-submit" type="submit">Envoyer ma demande →</button></div><p id="alert-region" aria-live="polite"></p></form><p class="tiny">Aucune promesse de vente ni confirmation de disponibilité ne résulte du dépôt du formulaire.</p></div></div></section>';
 $("lead-form").addEventListener("submit",async ev=>{
 ev.preventDefault();const form=ev.currentTarget;const button=$("lead-submit"),info=$("alert-region");button.disabled=true;info.textContent="Envoi en cours…";
 try{const body=Object.fromEntries(new FormData(form));const response=await fetch("/.netlify/functions/lead",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(!response.ok)throw Error("Demande non transmise ("+response.status+")");info.textContent="Votre demande a été reçue. Nous vous répondrons selon les disponibilités de l’équipe.";form.reset();}
 catch(err){info.textContent="L’envoi n’a pas abouti. Veuillez réessayer ou contacter le gestionnaire du projet.";console.error(err)}
 finally{button.disabled=false;}
 });
}
function scheduleHomeMap() {
 const target = $("map-main");
 if (!target) return;
 fallbackSVG(target, null);
 if (!geomByLot.size) return;

 async function loadMap() {
  if (!window.L) {
   const base = "https://unpkg.com/leaflet@1.9.4/dist/leaflet";
   const css = document.createElement("link");
   css.rel = "stylesheet";
   css.href = base + ".css";
   css.integrity = "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=";
   css.crossOrigin = "anonymous";

   const script = document.createElement("script");
   script.src = base + ".js";
   script.integrity = "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
   script.crossOrigin = "anonymous";

   try {
    await Promise.all([css, script].map(resource => new Promise((resolve, reject) => {
     resource.addEventListener("load", resolve, {once: true});
     resource.addEventListener("error", reject, {once: true});
     document.head.appendChild(resource);
    })));
   } catch {
    return; // The local cadastral plan remains usable when Leaflet is unavailable.
   }
  }
  target.replaceChildren();
  mountMap("map-main", null, false);
 }

 if (!("IntersectionObserver" in window)) {
  void loadMap();
  return;
 }
 const observer = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.isIntersecting)) return;
  observer.disconnect();
  void loadMap();
 }, {rootMargin: "200px"});
 observer.observe(target);
}

async function loadGeometry() {
 const response = await fetch("/assets/lots-geo.json");
 if (!response.ok) return;
 const geometry = await response.json();
 for (const feature of geometry.features || []) geomByLot.set(feature.properties.lot, feature);
}

async function loadPublicContent() {
 const response = await fetch("/.netlify/functions/public-content");
 if (!response.ok) return;
 const content = await response.json();
 if (content?.lots && typeof content.lots === "object" && !Array.isArray(content.lots)) overlays = content.lots;
}

async function init() {
 if (PAGE === "home" && typeof location.hash === "string" && /(?:^#|[&])(?:access_token|confirmation_token|invite_token|recovery_token|email_change_token)=/.test(location.hash)) {
  location.replace("/client.html" + location.hash);
  return;
 }
 shell();
 const renderers = {home:renderHome, collection:renderCollection, map:renderMap, lot:renderLot,
  project:renderProject, road:renderRoad, contact:renderContact, recap:renderRecap, quotes:()=>{}};
 const page = Object.hasOwn(renderers, PAGE) ? PAGE : "home";
 const requests = [];
 if (["home", "map", "lot"].includes(page)) requests.push(loadGeometry());
 if (["home", "collection", "map", "lot", "recap"].includes(page)) requests.push(loadPublicContent());
 if (requests.length) {
  for (const result of await Promise.allSettled(requests)) {
   if (result.status === "rejected") console.warn("Une ressource du domaine est momentanément indisponible.", result.reason);
  }
 }
 renderers[page]();
}

document.addEventListener("DOMContentLoaded",init);
})();