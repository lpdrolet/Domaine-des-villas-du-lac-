(() => {
"use strict";
const D = window.DOMAIN_DATA || {lots:[],roads:[],project:{}};
const PAGE = document.body.dataset.page || "home";
const nf = new Intl.NumberFormat("fr-CA",{maximumFractionDigits:0});
const nf1 = new Intl.NumberFormat("fr-CA",{maximumFractionDigits:1});
const money = n => new Intl.NumberFormat("fr-CA",{style:"currency",currency:"CAD",maximumFractionDigits:0}).format(n);
const sqft = m2 => m2*10.763910416709722;
const acres=m2=>new Intl.NumberFormat("fr-CA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(m2/4046.8564224);
const acreUnit=m2=>m2/4046.8564224>=2?"acres":"acre";
const feet=m=>nf.format(m/0.3048);
const envelopeText=l=>Number.isFinite(l.envelopeWidthM)&&Number.isFinite(l.envelopeLengthM)?feet(l.envelopeWidthM)+" × "+feet(l.envelopeLengthM)+" pi":"À confirmer";
const metricText=l=>Number.isFinite(l.envelopeWidthM)&&Number.isFinite(l.envelopeLengthM)?nf1.format(l.envelopeWidthM)+" × "+nf1.format(l.envelopeLengthM)+" m":"À confirmer";
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $ = id => document.getElementById(id);
const geomByLot = new Map();
let overlays = {};
const getLot = s=>D.lots.find(x=>x.id===String(s).replace(/\D/g,""));
const editorial = x=>overlays[x.id]||{};
const pageHref = x=>"/terrains/"+x.id+".html";
const visible=x=>editorial(x).visible!==false;
const environmentPanel=l=>'<div class="parcel-environment"><span class="eyebrow">MILIEUX NATURELS</span><p>'+esc(l.environmentCheck||"Caractérisation à réaliser.")+'</p><small>Lecture des cartes municipales du 17 décembre 2026. Les pourcentages portent sur la superficie cadastrale graphique et ne déterminent pas la surface constructible. Les contraintes exactes, l’implantation, les puits et les installations septiques doivent être validés.</small></div>';
const canMarket=l=>l?.commercializationAllowed===true;
const marketStatus=l=>canMarket(l)?null:(l?.commercializationStatus||"Pas à vendre pour l’instant");
const targetPrice = l => l.id==="1800348"?null:Math.round(Math.round(l.area/0.3048**2*100)/100*l.saleRate);
const rateLabel = l => new Intl.NumberFormat("fr-CA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(l.saleRate)+" $/pi² · "+l.saleCategory;
const pricingNote = "Prix indicatifs après développement, taxes applicables en sus; disponibilité, accès, constructibilité et vue à confirmer.";
const priceValue = (l,o={}) => !canMarket(l)?null:((o.priceOverrideCurrent===true||["Réservé","Vendu"].includes(o.status))&&Number.isInteger(o.price)&&o.price>=1000?o.price:targetPrice(l));
const displayPrice=x=>!canMarket(x)?marketStatus(x):priceValue(x,editorial(x))===null?"Prix sur demande":money(priceValue(x,editorial(x)));
const lotStatus=l=>marketStatus(l)||cleanStatus(editorial(l).status);
const cleanStatus = x=>["Disponible","Information sur demande","Réservé","Vendu"].includes(x) ? x : "Information sur demande";
const labels={lp:"Groupe du promoteur",viviane:"Groupe à acquérir",blue:"Groupe à acquérir"};
const titles={home:"Accueil",collection:"Terrains",map:"Carte",lot:"Fiche lot",financing:"Investisseurs",project:"Le domaine",contact:"Contact",recap:"Récapitulatif",admin:"Administration"};
const centerFor = feature=>{
 if(!feature)return [45.327,-72.052];
 const pts=feature.geometry.coordinates.flat();
 return [pts.reduce((s,v)=>s+v[1],0)/pts.length,pts.reduce((s,v)=>s+v[0],0)/pts.length];
};
function shell(){
 const nav=[["/","Accueil","home"],["/#le-domaine","Le domaine","domain"],["/terrains.html","Les terrains","collection"],["/#style-de-vie","Le style de vie","lifestyle"],["/client.html","Espace client","client"]];
 $("site-header").innerHTML = '<a class="skip" href="#main">Passer au contenu</a><header class="header"><div class="wrap header-inner"><a href="/" class="logo"><img src="/assets/domaine-logo.webp" alt="Domaine des villas du lac"><div class="brand">Domaine des villas du lac<span>Deauville · Sherbrooke</span></div></a><button id="menu-toggle" class="menu-toggle" aria-expanded="false" aria-controls="navigation">☰ Menu</button><nav class="navlinks" id="navigation" aria-label="Navigation principale">'+nav.map(([url,text,key])=>'<a href="'+url+'" '+(PAGE===key?'aria-current="page"':'')+'>'+text+'</a>').join("")+'<a href="/contact.html?objet=visite" class="nav-invite">Demander une visite →</a></nav></div></header>';
 $("site-footer").innerHTML = '<footer class="footer"><div class="wrap"><div class="footer-grid"><div><strong>Domaine des villas du lac</strong><p>Un projet résidentiel à Deauville, Sherbrooke, entre nature, lac et ville.</p><p class="tiny">Ni acte de bornage ni garantie de constructibilité. Les ventes projetées dépendent des titres, accès, permis et autorisations.</p></div><div><strong>Explorer</strong><a href="/terrains.html">Tous les terrains</a><a href="/carte.html">Carte cadastrale</a><a href="/projet.html">Information sur le développement</a><a href="/voirie.html">Voirie — dossier technique</a><a href="/soumissions.html">Espace entrepreneurs · Soumissions</a></div><div><strong>Contact & accès</strong><a href="/contact.html">Demander une présentation</a><a href="/client.html">Espace client</a><a href="/admin.html">Espace administrateur</a><a href="https://www.registrefoncier.gouv.qc.ca/" target="_blank" rel="noopener">Registre foncier officiel ↗</a><p class="tiny">© 2026 Société des Villas — surfaces SIG indicatives</p></div></div><div class="footer-bottom">Aucune garantie de prix, de droit d’accès, de permis ou de capacité de construire. Toutes les surfaces proviennent de données cartographiques publiques et sont à vérifier par des professionnels.</div></div></footer>';
 $("menu-toggle")?.addEventListener("click",e=>{const nav=$("navigation");const v=nav.classList.toggle("open");e.currentTarget.setAttribute("aria-expanded",String(v));});
 const themeButton=document.createElement("button");themeButton.id="theme-toggle";themeButton.className="theme-toggle";themeButton.type="button";themeButton.textContent="◐";themeButton.setAttribute("aria-label","Basculer le mode clair ou sombre");document.body.appendChild(themeButton);
 try{if(localStorage.getItem("domaine.theme")==="dark")document.body.classList.add("night")}catch(e){}
 themeButton.onclick=()=>{document.body.classList.toggle("night");try{localStorage.setItem("domaine.theme",document.body.classList.contains("night")?"dark":"light")}catch(e){}};
}
const btn=(t,h,cl="btn-primary")=>'<a class="btn '+cl+'" href="'+h+'">'+t+' <span class="arrow" aria-hidden="true">→</span></a>';
const headline=(eyebrow,title,lead)=>'<section class="headline"><div class="wrap"><div class="breadcrumbs"><a href="/">Accueil</a> / '+esc(titles[PAGE]||"Terrains")+'</div><span class="eyebrow">'+eyebrow+'</span><h1>'+title+'</h1><p>'+lead+'</p></div></section>';
const badge=x=>'<span class="pill '+(x==="Réservé"||x==="Vendu"?"pill-amber":"")+'">'+esc(x)+'</span>';
function aerialLink(l){const f=geomByLot.get(l.label);if(!f)return "https://www.google.com/maps/@45.326728,-72.053526,17z/data=!3m1!1e3";const c=centerFor(f);return "https://www.google.com/maps/@"+c[0].toFixed(6)+","+c[1].toFixed(6)+",19z/data=!3m1!1e3";}
function lotPlan(l){return '<img class="parcel-plan" src="/assets/lot-views/'+esc(l.id)+'.svg" alt="Contour cadastral indicatif du lot '+esc(l.label)+'" width="720" height="440" loading="lazy">';}
function lotVisual(l){const photo=editorial(l).photoUrl;return photo?'<img src="'+esc(photo)+'" alt="Visuel du terrain '+esc(l.label)+' fourni par le promoteur" loading="lazy">':lotPlan(l);}
function lotCard(l){
 const x=editorial(l),status=lotStatus(l),photo=x.photoUrl||"";
 return '<article class="lot-card'+(!canMarket(l)?' lot-unavailable':'')+'"><a class="lot-visual has-img premium-lot-visual" href="'+pageHref(l)+'" aria-label="Découvrir le terrain '+esc(l.label)+'">'+lotVisual(l)+'<span class="air-pill">'+(photo?"Visuel du promoteur":"Plan cadastral indicatif")+'</span></a><div class="lot-info"><div class="card-top">'+badge(status)+'<span class="tiny">DEAUVILLE</span></div><p class="lot-name" style="font-size:1.2rem;margin:12px 0 0"><strong>'+esc(l.name)+'</strong></p><h3 class="acre-heading">'+acres(l.area)+' <small>'+acreUnit(l.area)+'</small></h3><p><strong>'+nf.format(sqft(l.area))+' pi²</strong> · '+nf1.format(l.area)+' m²</p><p class="tiny">Lot '+esc(l.label)+' · superficie SIG indicative</p><p class="tiny">Enveloppe indicative : '+envelopeText(l)+'</p><p>'+esc(!canMarket(l)?"Parcelle informative; aucune vente ni réservation possible.":x.subtitle||"Imaginez votre futur projet résidentiel dans le secteur du domaine.")+'</p><div class="meta-row"><span>Prix indicatif</span><strong>'+esc(displayPrice(l))+'</strong></div><p class="tiny">'+esc(canMarket(l)?rateLabel(l)+" · "+pricingNote:"Commercialisation non ouverte.")+'</p><div class="buttons">'+btn(canMarket(l)?"Découvrir ce terrain":"Voir la parcelle",pageHref(l),canMarket(l)?"btn-primary":"btn-outline")+btn("Voir les perspectives",pageHref(l)+"#perspectives","btn-outline")+'</div><a class="parcel-satellite-link" href="'+aerialLink(l)+'" target="_blank" rel="noopener noreferrer">Voir ce lot en satellite ↗</a></div></article>';
}
function sectionHead(k,t,d,action=""){return '<div class="section-heading"><div><span class="eyebrow">'+k+'</span><h2>'+t+'</h2></div><div><p>'+d+'</p>'+action+'</div></div>';}
const disclaimer='<p class="warning-note"><b>À vérifier :</b> lotissement et superficie graphiques ne prouvent pas l’accessibilité ni la constructibilité. Les titres, contraintes naturelles et autorisations doivent être validés avant tout engagement.</p>';
const conceptNotice="Illustration conceptuelle générée par intelligence artificielle. Projet fictif présenté à titre indicatif. Construction et aménagement sous réserve des autorisations, des études de sol et des validations municipales.";
function conceptGallery(l,home=false){
 const id=esc(l.id), name=esc(l.name);
 const views=[['facade','Depuis la rue'],['aerienne','Vue aérienne']];
 const pictures=views.map(([key,label],i)=>{
  const src='/assets/residences/'+id+'-'+key+'.webp';
  return `<figure ${i?'hidden':''}><a href="${src}" data-zoom aria-label="Agrandir — ${name}, ${label}"><img width="1600" height="900" ${home&&!i?'fetchpriority="high"':'loading="lazy"'} src="${src}" alt="${name} — ${label}. Illustration d’inspiration générée par IA"><span aria-hidden="true">⤢</span></a><figcaption>${conceptNotice}${i?' Le contour blanc représente la forme indicative du lot, sans valeur d’arpentage.':''}</figcaption></figure>`;
 }).join('');
 const controls=views.map(([,label],i)=>`<button type="button" data-view="${i}" aria-pressed="${i===0}">${label}</button>`).join('');
 return `<section id="perspectives" class="villas-views ${home?'villas-home':'wrap'}" aria-label="Perspectives — ${name}">
 <div class="villas-heading">${home?`<a href="${pageHref(l)}#perspectives">${name} ↗</a>`:'<h2>Une maison sur ce terrain</h2>'}
 <div role="group" aria-label="Choisir la perspective">${controls}</div></div>
 ${l.id==='1800348'?'<p>Étude conditionnelle. Une fusion de lots pourrait être nécessaire. Le milieu humide potentiel et la constructibilité restent à vérifier.</p>':''}
 ${pictures}</section>`;
}
document.addEventListener('click',e=>{
 const target=e.target.closest?.('.villas-views [data-view],.villas-views [data-zoom]');
 if(!target)return;
 const gallery=target.closest('.villas-views');
 if(target.hasAttribute('data-view')){
  gallery.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));
  gallery.querySelectorAll('figure').forEach((f,i)=>f.hidden=i!==Number(target.dataset.view));
  return;
 }
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||typeof HTMLDialogElement==='undefined')return;
 e.preventDefault();
 const dialog=document.createElement('dialog');
 dialog.className='villas-zoom';
 dialog.setAttribute('aria-label',target.querySelector('img').alt);
 dialog.innerHTML='<button type="button" autofocus>Fermer ×</button>';
 dialog.append(target.querySelector('img').cloneNode(),target.nextElementSibling.cloneNode(true));
 dialog.onclick=evt=>{if(evt.target===dialog||evt.target.tagName==='BUTTON')dialog.close()};
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);
 dialog.showModal();
});
function renderHome(){
 const featured=D.lots.find(l=>canMarket(l)&&visible(l));
 const satellite="https://www.google.com/maps/@45.326728,-72.053526,17z/data=!3m1!1e3";
 $("main").innerHTML='<section class="dream-hero"><div class="dream-hero-copy"><span class="dream-kicker">DEAUVILLE · SHERBROOKE · ESTRIE</span><h1>Vivre la nature.<br><em>Près du lac Magog.</em></h1><p>Des terrains à l’étude dans un cadre boisé, à Deauville. Imaginez votre future maison entre le lac Magog et les services de Sherbrooke.</p><div class="button-bar">'+btn("Découvrir les terrains","/terrains.html","btn-gold")+btn("Demander une visite","/contact.html?objet=visite","btn-glass")+'</div><p class="dream-hero-note">Projet résidentiel en développement</p></div>'+(featured?conceptGallery(featured,true):'<figure class="dream-hero-image"><img src="/assets/rives.svg" alt="Paysage de l’Estrie"></figure>')+'</section>'

 +'<section class="dream-section" id="style-de-vie"><div class="wrap dream-split"><div><span class="dream-kicker dark-kicker">LE STYLE DE VIE</span><h2>Un quotidien<br><em>plus près de la nature.</em></h2><p>Un quartier boisé à proximité du lac Magog, avec les services de Sherbrooke à portée de main.</p><p>Le domaine envisage des terrains résidentiels sans réseaux municipaux d’aqueduc et d’égout, sous réserve des validations nécessaires.</p>'+btn("Explorer la collection","/terrains.html","btn-primary")+'</div><figure class="dream-photo"><img src="/assets/domaine-inspiration-boise.webp" width="493" height="240" loading="lazy" alt="Illustration d’un environnement résidentiel boisé au soleil couchant"><figcaption>Illustration d’ambiance générée par IA · Ne représente pas la rue existante ou projetée</figcaption></figure></div></section>'
 +'<section class="dream-section dream-map-section" id="le-domaine"><div class="wrap dream-split dream-map-grid"><div><span class="dream-kicker dark-kicker">UN EMPLACEMENT À DÉCOUVRIR</span><h2>Entre ville, forêt<br>et lac Magog.</h2><p>Explorez le véritable périmètre cadastral du domaine dans le secteur de la rue des Villas, à Deauville.</p><div class="button-bar">'+btn("Carte des terrains","/carte.html","btn-primary")+'<a href="'+satellite+'" class="btn btn-outline" target="_blank" rel="noopener noreferrer">Vue satellite ↗</a></div><p class="tiny">Plan cadastral indicatif. Aucun accès privé au lac ni vue sur l’eau n’est garanti.</p></div><div class="dream-map-card"><div class="dream-map-label">LE DOMAINE · CARTE INTERACTIVE</div><div id="map-main" role="region" aria-label="Carte interactive des parcelles"></div><div class="dream-map-caption">Limites cadastrales indicatives · Fond OpenStreetMap</div></div></div></section>'
 +'<section class="dream-section"><div class="wrap"><span class="dream-kicker dark-kicker">LES TERRAINS</span><div class="dream-heading"><h2>Votre maison commence ici.</h2><p>Découvrez les parcelles à l’étude, comparez les superficies et conservez vos favoris.</p></div><div class="lot-grid">'+D.lots.filter(visible).slice(0,3).map(lotCard).join("")+'</div><div class="marketing-center">'+btn("Découvrir tous les terrains","/terrains.html","btn-primary")+'</div></div></section>'
 +'<section class="dream-final"><div class="wrap"><span class="dream-kicker">NATURE · LAC · PROXIMITÉ</span><h2>Imaginez votre quotidien ici.</h2><p>Parlons de votre future maison et de vos besoins. Manifestez votre intérêt dès maintenant, sans engagement.</p><div class="button-bar">'+btn("Demander une visite","/contact.html?objet=visite","btn-gold")+btn("Nous joindre","/contact.html","btn-glass")+'</div><small>Les demandes de visite sont soumises à confirmation. Disponibilité, accès, travaux et constructibilité à valider.</small></div></section>';
 mountMap("map-main",null,false);
}
function renderCollection(){
 $("main").innerHTML=headline("LA COLLECTION · DEAUVILLE","Trouvez votre futur chez-vous.","Explorez les terrains du domaine, leurs superficies et leurs contours cadastraux. Chaque fiche propose un accès à sa vue satellite.")
 +'<section class="section"><div class="wrap"><div class="filterbar"><div class="field"><label for="lot-search">Nom ou numéro de lot</label><input id="lot-search" placeholder="Ex. Le Levant ou 1 800 388"></div><div class="field"><label for="lot-surface">Superficie</label><select id="lot-surface"><option value="all">Toutes les superficies</option><option value="small">Moins de 35 000 pi²</option><option value="medium">35 000 à 50 000 pi²</option><option value="large">Plus de 50 000 pi²</option></select></div><div class="field"><label for="lot-price">Prix publié</label><select id="lot-price"><option value="all">Tous les prix</option><option value="none">Sur demande</option><option value="under200">Moins de 200 000 $</option><option value="over200">200 000 $ et plus</option></select></div><div class="field"><label for="lot-status">Commercialisation</label><select id="lot-status"><option value="all">Tous les statuts</option><option value="Information sur demande">Information sur demande</option><option value="Pas à vendre pour l’instant">Pas à vendre pour l’instant</option><option value="À l’étude – pas à vendre">À l’étude – pas à vendre</option><option value="Disponible">Disponible</option><option value="Réservé">Réservé</option><option value="Vendu">Vendu</option></select></div><button id="reset-filter" class="btn btn-outline">Réinitialiser</button></div><p class="muted">Prix indicatifs après développement : 4,75 $/pi² avec vue ou potentiel, 4,65 $/pi² sans vue. Les parcelles grises ne sont pas à vendre pour l’instant; le 348 reste à l’étude.</p><p class="muted" id="result-count"></p><div id="lot-results" class="lot-grid"></div><div style="margin-top:32px">'+disclaimer+'</div></div></section>';
 const refresh=()=>{
 const search=$("lot-search").value.trim().toLocaleLowerCase("fr-CA").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’']/g,""),sf=$("lot-surface").value,st=$("lot-status").value,pf=$("lot-price").value;
 const arr=D.lots.filter(l=>{const ft=sqft(l.area),price=priceValue(l,editorial(l));return visible(l)&&(!search||( /^\d[\d\s]*$/.test(search)?l.id.includes(search.replace(/\s/g,"")):l.name.toLocaleLowerCase("fr-CA").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’']/g,"").includes(search))) && (sf==="all" || sf==="small"&&ft<35000 || sf==="medium"&&ft>=35000&&ft<=50000 || sf==="large"&&ft>50000) && (st==="all" || lotStatus(l)===st) && (pf==="all" || pf==="none"&&!price || pf==="under200"&&price>0&&price<200000 || pf==="over200"&&price>=200000);});
 $("result-count").textContent=arr.length+" terrain(s) sur 16"; $("lot-results").innerHTML=arr.length?arr.map(lotCard).join(""):'<div class="empty">Aucun terrain ne correspond aux critères.</div>';
 };
 ["lot-search","lot-surface","lot-status","lot-price"].forEach(id=>$(id).addEventListener("input",refresh));
 $("reset-filter").addEventListener("click",()=>{$("lot-search").value="";$("lot-surface").value="all";$("lot-status").value="all";$("lot-price").value="all";refresh()});refresh();
}
function renderMap(){
 $("main").innerHTML=headline("CARTOGRAPHIE INTERACTIVE","Explorez le plan du domaine","Sélectionnez une parcelle sur la carte. Les numéros et surfaces cadastrales sont des références graphiques à faire confirmer.")
 +'<section class="section"><div class="wrap"><div class="cols-2 cadastral-layout"><div><div class="map-shell map-tall"><div id="map-full" class="map-el" role="region" aria-label="Carte des terrains et rues"></div></div><p class="map-caption">Fond OpenStreetMap et polygones gouvernementaux simplifiés. Droits d’accès et dimensions non certifiés.</p></div><div class="panel"><span class="eyebrow">LÉGENDE</span><h3>Les parcelles du projet</h3><p class="desc">Sélectionnez une parcelle pour ouvrir sa fiche. Grille indicative : 4,75 $/pi² avec vue ou potentiel, 4,65 $/pi² sans vue. Les parcelles grises ne sont pas à vendre pour l’instant; le 348 reste à l’étude.</p><div class="feature"><span>Terrains résidentiels</span><strong>16</strong></div><div class="feature"><span>Emprises de rue</span><strong>2</strong></div><div class="feature"><span>Superficie résidentielle SIG</span><strong>'+nf.format(sqft(D.lots.reduce((a,v)=>a+v.area,0)))+' pi²</strong></div><div class="feature"><span>Superficie emprises SIG</span><strong>'+nf1.format(D.roads.reduce((a,v)=>a+v.area,0))+' m²</strong></div><div class="field" style="margin-top:18px"><label for="map-size">Superficie</label><select id="map-size"><option value="all">Toutes</option><option value="small">Moins de 35 000 pi²</option><option value="medium">35 000–50 000 pi²</option><option value="large">Plus de 50 000 pi²</option></select></div><div class="field" style="margin-top:10px"><label for="map-status">Statut</label><select id="map-status"><option value="all">Tous les statuts</option><option value="Information sur demande">Information sur demande</option><option value="Pas à vendre pour l’instant">Pas à vendre pour l’instant</option><option value="À l’étude – pas à vendre">À l’étude – pas à vendre</option><option value="Disponible">Disponible</option><option value="Réservé">Réservé</option><option value="Vendu">Vendu</option></select></div><div class="field" style="margin-top:10px"><label for="map-price">Prix</label><select id="map-price"><option value="all">Tous les prix</option><option value="none">Sur demande</option><option value="under">Moins de 200 000 $</option><option value="over">200 000 $ et plus</option></select></div><p id="map-count" class="tiny" style="margin-top:12px">16 terrains référencés</p><div style="margin-top:22px">'+btn("Liste des terrains","/terrains.html","btn-outline")+'</div><div style="margin-top:21px">'+disclaimer+'</div></div></div></div></section>';
 let current=mountMap("map-full",null,false);
 const refresh=()=>{const size=$("map-size").value,status=$("map-status").value,price=$("map-price").value;
 const match=l=>{const area=sqft(l.area),p=priceValue(l,editorial(l));return (size==="all"||size==="small"&&area<35000||size==="medium"&&area>=35000&&area<=50000||size==="large"&&area>50000) && (status==="all"||lotStatus(l)===status) && (price==="all"||price==="none"&&!p||price==="under"&&p>0&&p<200000||price==="over"&&p>=200000)};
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
  const isRoad=D.roads.some(r=>r.label===feat.properties.lot),isFocus=lotId&&feat.properties.lot===focus?.properties.lot,unavailable=!isRoad&&!canMarket(D.lots.find(l=>l.label===feat.properties.lot));
  return {color:isFocus?"#d8a25c":isRoad?"#ffffff":"#124a4d",weight:isFocus?5:isRoad?2.5:2,fillColor:unavailable?"#90969b":isFocus?"#e9c58a":isRoad?"#7d919a":"#55a995",fillOpacity:isFocus?.32:isRoad?.55:.26};
 },onEachFeature:(feat,poly)=>{
 const l=D.lots.find(x=>x.label===feat.properties.lot),isRoad=!l;
 poly.bindPopup(isRoad?'<div class="map-popup"><h3>Emprise de rue</h3><p>'+esc(feat.properties.lot)+'</p><p>Non vendable; statut de la rue à confirmer.</p></div>':'<div class="map-popup">'+lotPlan(l)+'<h3>'+esc(l.name)+'</h3><p>Lot '+esc(l.label)+'</p><h3 class="acre-heading">'+acres(l.area)+' '+acreUnit(l.area)+'</h3><p>'+nf.format(sqft(l.area))+' pi² · superficie SIG indicative</p><p>'+esc(displayPrice(l))+(canMarket(l)?' · '+esc(rateLabel(l)):'')+'</p><p class="tiny">'+esc(pricingNote)+'</p><a href="'+pageHref(l)+'">Découvrir ce terrain →</a><br><a href="'+aerialLink(l)+'" target="_blank" rel="noopener noreferrer">Vue satellite ↗</a></div>');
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
 const body='<path d="'+d+'" fill="'+(l&&!canMarket(l)?'#90969b':focus?'#e9be76':l?'#67ab9a':'#92a5aa')+'" fill-opacity=".7" stroke="'+(focus?'#9a5422':'#264d4c')+'" stroke-width="'+(focus?4:1.6)+'"><title>'+esc(l?l.name+" · Lot "+l.label:f.properties.lot)+'</title></path>';
 if(!l)return body;const c=p.reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]).map(v=>v/p.length);
 return '<a href="'+pageHref(l)+'">'+body+'<text x="'+c[0]+'" y="'+c[1]+'" font-size="13" text-anchor="middle" font-weight="750" fill="#123b37" stroke="#f8fcf4" paint-order="stroke" stroke-width="3">'+esc(l.label.slice(-3))+'</text></a>';
 }).join("")+'</svg>';
 target.innerHTML=svg;
}
function renderLot(){
 const requested=document.body.dataset.lot||new URLSearchParams(location.search).get("id");
 const l=getLot(requested);if(!l||!visible(l)){$("main").innerHTML='<section class="section"><div class="wrap"><h1>Terrain introuvable</h1>'+btn("Voir les terrains","/terrains.html")+'</div></section>';return}
 document.title=l.name+" — Lot "+l.label+" | Domaine des villas du lac";
 const x=editorial(l),feat=geomByLot.get(l.label),center=centerFor(feat),gmaps='https://www.google.com/maps/@'+center[0].toFixed(6)+','+center[1].toFixed(6)+',19z/data=!3m1!1e3',status=lotStatus(l);
 const mapCta=btn("Voir la vue satellite Google ↗",gmaps,"btn-outline");
 const uploadedPDF=typeof x.documentUrl==="string"&&x.documentUrl.startsWith("https://")?x.documentUrl:"";
 const subtitle=esc(x.subtitle||"Terrain résidentiel de la Société des Villas, secteur Deauville à Sherbrooke.");
 const img=lotVisual(l);
 if(!canMarket(l)){$("main").innerHTML='<section class="section"><div class="wrap"><div class="lot-hero lot-unavailable"><div><h1>'+esc(l.name)+'</h1><p>Lot '+esc(l.label)+'</p>'+badge(marketStatus(l))+btn("Voir les perspectives","#perspectives","btn-outline")+'<p>Parcelle présentée uniquement à titre informatif. Aucune vente, réservation ou demande de visite pour l’instant.</p><div class="big-amount acre-heading">'+acres(l.area)+' <span style="font-size:1.2rem">'+acreUnit(l.area)+'</span></div><p><strong>'+nf.format(sqft(l.area))+' pi²</strong> · '+nf1.format(l.area)+' m²</p><p class="tiny">Superficie SIG indicative.</p>'+environmentPanel(l)+btn("Retour aux terrains","/terrains.html","btn-outline")+'</div><figure class="lot-featured"><div class="lot-featured-image">'+lotPlan(l)+'</div><figcaption>Plan indicatif · parcelle non commercialisée</figcaption></figure></div>'+conceptGallery(l)+'<div class="map-shell"><div id="lot-map" class="map-el"></div></div>'+disclaimer+'</div></section>';mountMap("lot-map",l.id);return;}
 $("main").innerHTML='<div class="wrap"><div class="lot-hero"><div><div class="breadcrumbs"><a href="/terrains.html">Tous les terrains</a> / '+esc(l.label)+'</div><div class="eyebrow" style="margin-top:19px">FICHE IMMOBILIÈRE · DEAUVILLE</div><h1>'+esc(l.name)+'</h1><p class="tiny">Lot '+esc(l.label)+'</p><p>'+subtitle+'</p><div style="margin:18px 0">'+badge(status)+'</div><div class="big-amount acre-heading">'+acres(l.area)+' <span style="font-size:1.2rem">'+acreUnit(l.area)+'</span></div><p><strong>'+nf.format(sqft(l.area))+' pi²</strong> · '+nf1.format(l.area)+' m²</p><p class="tiny">Superficie SIG indicative · '+esc(displayPrice(l))+'</p><p class="tiny">'+esc(rateLabel(l))+' · '+esc(pricingNote)+'</p><div class="button-bar">'+btn("Demander une visite","/contact.html?lot="+l.id+"&objet=visite")+btn("Voir les perspectives","#perspectives","btn-outline")+btn("Voir sur Google Maps",gmaps,"btn-outline")+btn("Ajouter aux favoris","/client.html?favori="+l.id,"btn-outline")+'</div></div><figure class="lot-featured"><div class="lot-featured-image">'+img+'</div><figcaption>'+(x.photoUrl?"Visuel fourni par le promoteur":"Plan cadastral SIG indicatif — aucune photographie réelle publiée pour ce lot")+'</figcaption><div class="button-bar"><a class="btn btn-outline" href="'+gmaps+'" target="_blank" rel="noopener noreferrer">Explorer le terrain en satellite ↗</a></div></figure></div></div>'+conceptGallery(l)
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("Présentation","Une parcelle à découvrir","L’ensemble des informations disponibles, regroupées sur une fiche unique.")+'<div class="cols-2"><div class="panel"><h3>Caractéristiques foncières</h3><div class="details-list"><div class="detail"><span>Cadastre</span><strong>'+esc(l.label)+'</strong></div><div class="detail"><span>Superficie en m²</span><strong>'+nf1.format(l.area)+' m²</strong></div><div class="detail"><span>Superficie en pi²</span><strong>'+nf.format(sqft(l.area))+' pi²</strong></div><div class="detail"><span>Superficie en acres</span><strong>'+acres(l.area)+'</strong></div><div class="detail"><span>Largeur × longueur de l’enveloppe SIG</span><strong>'+envelopeText(l)+'</strong><small>'+metricText(l)+'</small></div><div class="detail"><span>Contact graphique avec l’emprise de rue</span><strong>'+feet(l.roadContact)+' pi</strong><small>'+nf1.format(l.roadContact)+' m · non une façade réglementaire</small></div><div class="detail"><span>Statut</span><strong>'+esc(status)+'</strong></div><div class="detail"><span>Prix indicatif</span><strong>'+esc(displayPrice(l))+'</strong></div></div><p class="tiny" style="margin-top:18px">Les dimensions de l’enveloppe sont calculées sur le rectangle orienté minimal englobant le polygone SIG. Pour une parcelle irrégulière, elles ne sont ni la façade ni la profondeur réglementaires. Le contact graphique avec l’emprise ne garantit pas l’accès. Arpentage requis.</p></div><div class="panel"><h3>Situation du terrain</h3><p class="desc">Société des Villas, rue des Villas, secteur Deauville, Sherbrooke, Québec.</p><div class="feature"><span>Limites cadastrales</span><strong>SIG indicatif</strong></div><div class="feature"><span>Accès routier</span><strong>À confirmer</strong></div><div class="feature"><span>Réseaux municipaux</span><strong>Non prévus</strong></div><div class="feature"><span>Superficie aménageable nette</span><strong>À confirmer</strong></div><div class="feature"><span>Constructibilité</span><strong>Non certifiée</strong></div>'+environmentPanel(l)+'<p style="margin-top:17px">'+mapCta+'</p></div></div></div></section>'
 +'<section class="section"><div class="wrap">'+sectionHead("EXPLORER LE TERRAIN","Situez votre futur emplacement.","Le plan cadastral et la carte interactive permettent de repérer la parcelle. La vue satellite externe est centrée sur ce lot.")+'<div class="premium-lot-gallery"><figure class="premium-plan-card">'+lotPlan(l)+'<figcaption>Contour cadastral indicatif du lot '+esc(l.label)+'</figcaption></figure><div class="map-shell"><div id="lot-map" class="map-el" role="region" aria-label="Carte interactive du lot '+esc(l.label)+'"></div></div></div><div class="button-bar" style="margin-top:20px"><a href="'+gmaps+'" class="btn btn-primary" target="_blank" rel="noopener noreferrer">Ouvrir la vue satellite réelle ↗</a>'+btn("Carte du domaine","/carte.html","btn-outline")+(uploadedPDF?btn("Ouvrir le PDF fourni",uploadedPDF,"btn-outline"):"")+'<button class="btn btn-outline" type="button" id="print-lot">Imprimer / enregistrer PDF</button></div><div style="margin-top:18px">'+disclaimer+'</div></div></section>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("Financement illustratif","Simuler un paiement","Exemple de calcul hypothécaire indicatif. Aucune offre ou admissibilité financière n’est garantie.")+'<div class="panel"><div class="form-grid"><div class="field"><label for="mort-price">Prix à simuler ($)</label><input type="number" min="1000" max="10000000" id="mort-price" value="'+(Number(priceValue(l,editorial(l)))||"")+'"></div><div class="field"><label for="mort-down">Mise de fonds (%)</label><input id="mort-down" type="number" min="0" max="100" value="20"></div><div class="field"><label for="mort-rate">Taux annuel (%)</label><input id="mort-rate" type="number" min="0" max="30" step="0.25" value="6"></div><div class="field"><label for="mort-years">Amortissement (années)</label><input id="mort-years" type="number" min="1" max="35" value="25"></div></div><div class="big-amount" id="mort-result" style="margin-top:16px">—</div><p class="tiny">Paiement mensuel estimatif du capital et intérêt seulement; taxes, assurance et financement d’un terrain vacant exclus.</p></div></div></section>'
 +'<section class="section section-soft"><div class="wrap">'+sectionHead("Autres parcelles","Explorer le domaine","Retrouvez les terrains voisins dans le catalogue complet.")+'<div class="lot-grid">'+D.lots.filter(v=>v.id!==l.id&&visible(v)).slice(0,3).map(lotCard).join("")+'</div></div></section>'
 +'<section class="cta-band"><div class="wrap"><h2>Intéressé par le terrain '+esc(l.label)+' ?</h2><p>Communiquez avec le responsable pour confirmer le statut actuel, les conditions et la documentation disponible.</p>'+btn("Demander la fiche complète","/contact.html?lot="+l.id,"btn-gold")+'</div></section>';
 mountMap("lot-map",l.id,true);
 $("print-lot")?.addEventListener("click",()=>window.print());
 const updatePayment=()=>{const price=Number($("mort-price")?.value)||0,down=Math.max(0,Math.min(100,Number($("mort-down")?.value)||0)),rate=Math.max(0,Number($("mort-rate")?.value)||0)/1200,months=Math.max(1,(Number($("mort-years")?.value)||25)*12),principal=price*(1-down/100);const pmt=rate===0?principal/months:principal*rate/(1-Math.pow(1+rate,-months));$("mort-result").textContent=money(pmt)+" / mois (indicatif)"};
 ["mort-price","mort-down","mort-rate","mort-years"].forEach(id=>$(id)?.addEventListener("input",updatePayment));updatePayment();
}

function renderRecap(){
const listed=D.lots.filter(visible);
const stats={available:listed.filter(l=>canMarket(l)&&editorial(l).status==="Disponible").length,reserved:listed.filter(l=>canMarket(l)&&editorial(l).status==="Réservé").length,sold:listed.filter(l=>canMarket(l)&&editorial(l).status==="Vendu").length,priced:listed.filter(l=>priceValue(l,editorial(l))>0).length};
const rows=listed.map(l=>'<tr><td><a href="'+pageHref(l)+'"><strong>'+esc(l.name)+'</strong><br><small>Lot '+esc(l.label)+'</small></a></td><td class="right">'+nf1.format(l.area)+' m²</td><td class="right"><strong>'+acres(l.area)+' '+acreUnit(l.area)+'</strong><br><small>'+nf.format(sqft(l.area))+' pi²</small></td><td>'+badge(lotStatus(l))+'</td><td class="right">'+esc(displayPrice(l))+'</td></tr>');
$("main").innerHTML=headline("RÉCAPITULATIF","Le domaine en chiffres","Vue complète des superficies SIG et des statuts de commercialisation explicitement enregistrés.")
+'<section class="section"><div class="wrap"><div class="kpis" style="transform:none;margin:0 0 25px"><div class="kpi"><span class="lbl">Lots répertoriés</span><div class="val">'+listed.length+'</div><small>Sur 16</small></div><div class="kpi"><span class="lbl">Disponibles annoncés</span><div class="val">'+stats.available+'</div><small>État à vérifier avec le promoteur</small></div><div class="kpi"><span class="lbl">Réservés / vendus</span><div class="val">'+(stats.reserved+stats.sold)+'</div><small>Statuts enregistrés</small></div><div class="kpi"><span class="lbl">Prix publics</span><div class="val">'+stats.priced+'</div><small>Autres prix sur demande</small></div></div><div class="table-wrap"><table class="dtable"><thead><tr><th>Lot</th><th class="right">Superficie</th><th class="right">Acres / pi²</th><th>Statut</th><th class="right">Prix affiché</th></tr></thead><tbody>'+rows.join("")+'</tbody></table></div><p style="margin-top:18px">'+disclaimer+'</p></div></section>';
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
 const area=D.lots.reduce((a,l)=>a+l.area,0),candidate=D.lots.length;
 $("main").innerHTML='<section class="project-intro"><div class="wrap project-intro-grid"><div><span class="project-kicker">DEAUVILLE · SHERBROOKE · ESTRIE</span><h1>Un lieu à découvrir.<br><em>Une adresse à imaginer.</em></h1><p>Le Domaine des villas du lac est un projet résidentiel en développement dans le secteur boisé de la rue des Villas. Découvrez son territoire et les étapes qui préparent sa réalisation.</p><div class="button-bar">'+btn("Explorer les terrains","/client.html","btn-gold")+btn("Nous contacter","/contact.html","btn-glass")+'</div><p class="project-note">Projet en développement · disponibilités, accès et constructibilité à confirmer.</p></div><div class="project-map-card"><div class="project-map-top"><span>LE DOMAINE VU DU DESSUS</span><span>↑ N</span></div><div id="project-map" role="region" aria-label="Plan cadastral indicatif"></div><div class="project-map-bottom"><span>Contours cadastraux indicatifs</span><a href="/carte.html">Carte interactive ↗</a></div></div></div></section>'
 +'<section class="section project-section"><div class="wrap">'+sectionHead("LE TERRITOIRE","Un projet à taille humaine.","Un ensemble de parcelles résidentielles étudiées au cœur du secteur de Deauville.")+'<div class="project-facts"><div><strong>'+candidate+'</strong><span>Parcelles candidates</span></div><div><strong>'+nf.format(sqft(area))+' pi²</strong><span>Superficie graphique brute, hors emprises</span></div><div><strong>854 m</strong><span>Longueur totale historique indicative</span></div></div><div class="cols-2"><article class="panel project-story"><span class="eyebrow">L’ENVIRONNEMENT</span><h3>Un cadre naturel à préserver.</h3><p>Les études d’implantation, de drainage et des milieux naturels doivent préciser les conditions d’aménagement de chaque parcelle. Aucun accès au lac ni droit de construire n’est garanti.</p></article><article class="panel project-story"><span class="eyebrow">LES INFRASTRUCTURES</span><h3>Une réalisation progressive.</h3><p>La rue en gravier sans réseaux municipaux est la solution envisagée. Les travaux, l’accès et la faisabilité des installations autonomes restent à confirmer avec les professionnels et la Ville.</p><a class="mini-link" href="/voirie.html">Découvrir la voirie ↗</a></article></div></div></section>'
 +'<section class="section project-section section-soft"><div class="wrap">'+sectionHead("L’AVANCEMENT","De l’histoire à la réalisation.","Les archives historiques documentent le projet; elles ne constituent pas une autorisation actuelle.")+'<div class="project-timeline">'+[["01","Archives historiques","Documents municipaux reçus le 7 décembre 2026. La convention de 1996 et le plan de 1997 documentent le prolongement historique.","DOCUMENTÉ"],["02","Validation du territoire","Concordance cadastrale, droits sur les emprises, caractérisation environnementale et conditions municipales.","À CONFIRMER"],["03","Préparation des travaux","Levé, drainage, conception de la voirie et estimations budgétaires.","À PRÉPARER"],["04","Commercialisation","Mise en marché selon les droits, les accès et les autorisations confirmés.","CONDITIONNEL"]].map(([n,t,d,s])=>'<article class="project-phase"><span class="project-phase-n">'+n+'</span><div><span class="eyebrow">'+s+'</span><h3>'+t+'</h3><p>'+d+'</p></div></article>').join("")+'</div></div></section>'
 +'<section class="cta-band"><div class="wrap"><span class="eyebrow light-eyebrow">VOTRE PROJET COMMENCE ICI</span><h2>Imaginez votre futur emplacement.</h2><p>Explorez les parcelles et transmettez vos questions, sans engagement.</p><div class="button-bar">'+btn("Découvrir la collection","/client.html","btn-gold")+btn("Contacter le promoteur","/contact.html","btn-glass")+'</div></div></section>';
 mountMap("project-map",null,false);
}
function renderContact(){
 const p=new URLSearchParams(location.search),lot=getLot(p.get("lot")),subject=p.get("objet");
 if(p.get("lot")&&(!lot||!canMarket(lot))){$("main").innerHTML=headline("INFORMATION","Pas à vendre pour l’instant","Aucune demande de visite, de vente ou de réservation ne peut être déposée pour cette parcelle.")+'<section class="section"><div class="wrap">'+btn("Retour aux terrains","/terrains.html","btn-outline")+'</div></section>';return;}
 const detail=subject==="visite"?"Demande de visite":subject==="financement"?"Dossier financement":lot?lot.name+" — Lot "+lot.label:"Information générale";
 $("main").innerHTML=headline("PARLONS DE VOTRE PROJET","Demander une présentation","Acheteur, courtier ou partenaire financier : transmettez votre demande à l’équipe du projet.")
 +'<section class="section"><div class="wrap"><div class="panel form-panel"><form id="lead-form" autocomplete="on"><input type="hidden" name="lot" value="'+esc(lot?.id||"")+'"><div class="form-grid"><div class="field"><label for="lead-name">Nom complet *</label><input required maxlength="100" id="lead-name" name="name" autocomplete="name"></div><div class="field"><label for="lead-email">Courriel *</label><input required type="email" maxlength="200" id="lead-email" name="email" autocomplete="email"></div><div class="field"><label for="lead-phone">Téléphone</label><input id="lead-phone" name="phone" maxlength="35" autocomplete="tel"></div><div class="field"><label for="lead-kind">Je suis *</label><select id="lead-kind" name="kind" required><option value="acheteur">Acheteur</option><option value="investisseur">Investisseur / institution financière</option><option value="courtier">Courtier / professionnel</option><option value="autre">Autre</option></select></div></div><div class="field" style="margin-top:15px"><label for="lead-message">Message *</label><textarea required minlength="10" maxlength="1500" name="message" id="lead-message" placeholder="Votre intérêt : '+esc(detail)+'"></textarea></div><div class="visible-none" aria-hidden="true"><label>Ne pas remplir <input name="website" autocomplete="off" tabindex="-1"></label></div><label class="checkboxline" style="margin-top:14px"><input type="checkbox" id="lead-consent" required><span>Je consens à transmettre mes coordonnées afin d’être recontacté au sujet du projet. Ces renseignements servent uniquement au suivi de ma demande.</span></label><div style="margin-top:23px"><button class="btn btn-primary" id="lead-submit" type="submit">Envoyer ma demande →</button></div><p id="alert-region" aria-live="polite"></p></form><p class="tiny">Aucune promesse de vente ni confirmation de disponibilité ne résulte du dépôt du formulaire.</p></div></div></section>';
 $("lead-form").addEventListener("submit",async ev=>{
 ev.preventDefault();const form=ev.currentTarget;const button=$("lead-submit"),info=$("alert-region");button.disabled=true;info.textContent="Envoi en cours…";
 try{const body=Object.fromEntries(new FormData(form));if(subject==="visite"||subject==="financement")body.subject=subject;const response=await fetch("/.netlify/functions/lead",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(!response.ok)throw Error("Demande non transmise ("+response.status+")");info.textContent="Votre demande a été reçue. Nous vous répondrons selon les disponibilités de l’équipe.";form.reset();}
 catch(err){info.textContent="L’envoi n’a pas abouti. Veuillez réessayer ou contacter le gestionnaire du projet.";console.error(err)}
 finally{button.disabled=false;}
 });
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
 if (["home", "collection", "map", "lot", "project"].includes(page)) requests.push(loadGeometry());
 if (["home", "collection", "map", "lot", "project", "recap"].includes(page)) requests.push(loadPublicContent());
 if (requests.length) {
  for (const result of await Promise.allSettled(requests)) {
   if (result.status === "rejected") console.warn("Une ressource du domaine est momentanément indisponible.", result.reason);
  }
 }
 renderers[page]();
 if(page==="lot" && location.hash==="#perspectives") $("perspectives")?.scrollIntoView();
 if (page === "home" && ["#le-domaine", "#style-de-vie"].includes(location.hash)) {
  $(location.hash.slice(1))?.scrollIntoView();
 }
}

document.addEventListener("DOMContentLoaded",init);
})();