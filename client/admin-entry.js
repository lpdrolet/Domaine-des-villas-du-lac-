import {getUser,logout} from "@netlify/identity";
import {renderLogin,handleIdentityEntry} from "./auth-ui.js";
const D=window.DOMAIN_DATA||{lots:[]};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let edits={},selected=null;
const fmt=n=>new Intl.NumberFormat("fr-CA").format(n);
const setAlert=s=>{$("admin-message").textContent=s};
async function api(route,opts={}){
 const res=await fetch("/.netlify/functions/admin-api"+route,{credentials:"same-origin",cache:"no-store",...opts});
 if(!res.ok){const data=await res.json().catch(()=>({}));throw new Error(data.error||"Erreur serveur "+res.status)}
 return res.json();
}
function noAuth(){renderLogin($("admin-area"),{admin:true});}
function deny(msg){
 $("admin-area").innerHTML='<div class="panel form-panel"><h2>Accès restreint</h2><p>'+esc(msg)+'</p><p>Le rôle administrateur doit être attribué par le responsable de Netlify Identity, jamais par le navigateur.</p><button class="btn btn-outline" id="signout">Se déconnecter</button></div>';
 $("signout").addEventListener("click",async()=>{await logout();location.reload()});
}

let active="overview",dirty=false,saving=false,viewVersion=0;
let lotFilter="",lotStatus="all";
const statuses=["Information sur demande","Disponible","Réservé","Vendu"];
const statusOf=l=>statuses.includes(edits[l.id]?.status)?edits[l.id].status:statuses[0];
const isVisible=l=>edits[l.id]?.visible!==false;
const cad=n=>new Intl.NumberFormat("fr-CA",{style:"currency",currency:"CAD",maximumFractionDigits:0}).format(n);
const sqft=l=>fmt(Math.round(l.area*10.763910416709722));
const displayPrice=l=>Number.isInteger(edits[l.id]?.price)?cad(edits[l.id].price):"Sur demande";
const metric=(label,value,detail)=>`<article class="ad-metric"><span>${label}</span><strong>${value}</strong><small>${detail}</small></article>`;
const chip=l=>`<span class="ad-chip" data-state="${esc(isVisible(l)?statusOf(l):"Masqué")}">${esc(isVisible(l)?statusOf(l):"Masqué")}</span>`;
const title=(k,h,p)=>`<div class="ad-section-heading"><span class="eyebrow">${k}</span><h2>${h}</h2><p>${p}</p></div>`;
function mayLeave(){return !saving&&(!dirty||window.confirm("Des modifications ne sont pas enregistrées. Quitter sans enregistrer?"))}
window.addEventListener("beforeunload",e=>{if(dirty||saving){e.preventDefault();e.returnValue=""}});
function navigate(section,force=false){
 if(!force&&!mayLeave())return;
 dirty=false;active=section;viewVersion++;
 document.querySelectorAll("[data-admin-section]").forEach(b=>{const on=b.dataset.adminSection===active;b.classList.toggle("ad-active",on);if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 if(section==="overview")drawOverview();
 else if(section==="lots")drawLots();
 else if(section==="leads")drawLeads();
 else drawFinance();
}
function drawAdmin(user){
 $("admin-area").innerHTML=`<div class="ad-shell"><aside class="ad-sidebar"><div class="ad-side-brand"><img src="/assets/domaine-logo.webp" alt=""><div><strong>Le Domaine</strong><small>CONSOLE DE GESTION</small></div></div><span class="ad-nav-label">PILOTAGE</span><nav aria-label="Navigation administration"><button data-admin-section="overview"><span aria-hidden="true">01</span>Vue d’ensemble</button><button data-admin-section="lots"><span aria-hidden="true">02</span>Terrains</button><button data-admin-section="leads"><span aria-hidden="true">03</span>Demandes clients</button><button data-admin-section="finance"><span aria-hidden="true">04</span>Financement privé</button></nav><span class="ad-nav-label">ACCÈS RAPIDES</span><a href="/client.html" target="_blank" rel="noopener noreferrer">Espace client ↗</a><a href="/carte.html" target="_blank" rel="noopener noreferrer">Carte du domaine ↗</a><a href="https://app.netlify.com/projects/domaine-des-villas-du-lac/forms" target="_blank" rel="noopener noreferrer">Formulaires Netlify ↗</a><div class="ad-session"><span class="ad-session-dot"></span><div><strong>Session administrateur</strong><small>${esc(user.email)}</small></div></div><button id="logout" class="ad-logout">Déconnexion</button></aside><div class="ad-main"><div class="ad-top"><div><span class="eyebrow">DOMAINE DES VILLAS DU LAC</span><h1>Centre de pilotage</h1></div><span class="ad-private">ESPACE PRIVÉ</span></div><main id="admin-content" aria-label="Contenu de gestion"></main></div></div>`;
 document.querySelectorAll("[data-admin-section]").forEach(b=>b.onclick=()=>navigate(b.dataset.adminSection));
 $("logout").onclick=async()=>{if(!mayLeave())return;try{await logout();location.assign("/index.html")}catch{setAlert("Déconnexion indisponible. Réessayez.")}};
 navigate(new URLSearchParams(location.search).get("section")==="financement"?"finance":"overview",true);
}
async function drawOverview(){
 const v=viewVersion,items=D.lots,visible=items.filter(isVisible),available=visible.filter(l=>statusOf(l)==="Disponible").length,reserved=visible.filter(l=>statusOf(l)==="Réservé").length,sold=visible.filter(l=>statusOf(l)==="Vendu").length,unknown=visible.length-available-reserved-sold;
 $("admin-content").innerHTML=`<section class="ad-hero"><div><span class="ad-gold-label">GESTION IMMOBILIÈRE · DEAUVILLE</span><h2>Votre domaine,<br><em>en un coup d’œil.</em></h2><p>Gérez la visibilité des parcelles, les demandes des acheteurs et les hypothèses financières depuis un espace unique.</p><button class="btn btn-gold" id="ad-edit-lots">Gérer les terrains ↗</button></div><div class="ad-hero-number"><small>PARCELLES AU CATALOGUE</small><strong>${visible.length}<span> / ${items.length}</span></strong><div class="ad-progress"><i style="width:${items.length?visible.length/items.length*100:0}%"></i></div><small>Visibilité publique, pas disponibilité confirmée</small></div></section><div class="ad-metrics">${metric("Terrains visibles",visible.length,`${items.length-visible.length} masqués`)}${metric("Disponibles",available,"Statut public enregistré")}${metric("Réservés / vendus",`${reserved} / ${sold}`,"Statuts publics enregistrés")}${metric("Demandes clients",'<span id="ad-lead-count">—</span>',"Jusqu’aux 100 demandes chargées")}</div><div class="ad-overview-grid"><section class="ad-card"><div class="ad-card-head"><div><span class="eyebrow">INVENTAIRE</span><h3>État du catalogue</h3></div><button id="ad-lot-all" class="ad-text-button">Tout gérer ↗</button></div>${[["Disponible",available],["Réservé",reserved],["Vendu",sold],["Information sur demande",unknown],["Masqué",items.length-visible.length]].map(([name,n])=>`<div class="ad-inventory-row"><span>${name}</span><div class="ad-bar"><i style="width:${items.length?n/items.length*100:0}%"></i></div><strong>${n}</strong></div>`).join("")}<p class="tiny">Les statuts reflètent les fiches publiques, non les titres de propriété ni les autorisations de construire.</p></section><section class="ad-card"><div class="ad-card-head"><div><span class="eyebrow">RELATION CLIENT</span><h3>Dernières demandes</h3></div><button id="ad-lead-all" class="ad-text-button">Consulter ↗</button></div><div id="ad-recent-leads" class="tiny" aria-live="polite">Chargement des demandes…</div></section></div><section class="ad-card ad-finance-promo"><div><span class="eyebrow">CONFIDENTIEL</span><h3>Votre modèle financier</h3><p>Consultez les coûts, les revenus projetés et l’écart avant fiscalité. Les hypothèses restent privées.</p></div><button id="ad-finance-open" class="btn btn-primary">Ouvrir le financement</button></section>`;
 $("ad-edit-lots").onclick=$("ad-lot-all").onclick=()=>navigate("lots");
 $("ad-lead-all").onclick=()=>navigate("leads");$("ad-finance-open").onclick=()=>navigate("finance");
 try{const {leads=[]}=await api("?resource=leads");if(v!==viewVersion)return;$("ad-lead-count").textContent=leads.length;$("ad-recent-leads").innerHTML=leads.length?leads.slice(0,4).map(x=>`<div class="ad-recent"><strong>${esc(x.name||x.email||"Demande")}</strong><small>${esc((x.createdAt||"").slice(0,10))} · ${esc(x.lot||"Projet en général")}</small><p>${esc(String(x.message||"").slice(0,120))}</p></div>`).join(""):"Aucune demande enregistrée."}catch{if(v===viewVersion)$("ad-recent-leads").textContent="Demandes indisponibles. Consultez le module pour réessayer."}
}
function drawLots(){
 const items=D.lots.slice().sort((a,b)=>a.id.localeCompare(b.id));
 if(!items.some(l=>l.id===selected))selected=items[0]?.id;
 $("admin-content").innerHTML=title("CATALOGUE PUBLIC","Gestion des terrains","Modifiez les fiches, les prix, les statuts et les documents visibles par les acheteurs.")+`<div class="admin-layout ad-lot-layout"><aside class="ad-card ad-lot-sidebar"><div class="ad-card-head"><h3>Parcelles</h3><span class="ad-chip">${items.length}</span></div><label for="ad-lot-search" class="ad-label">Rechercher un lot</label><input id="ad-lot-search" type="search" placeholder="Numéro cadastral" value="${esc(lotFilter)}"><label for="ad-lot-filter" class="ad-label">Filtrer par statut</label><select id="ad-lot-filter"><option value="all">Tous les statuts</option>${[...statuses,"Masqué"].map(s=>`<option ${s===lotStatus?"selected":""}>${s}</option>`).join("")}</select><div id="ad-lot-list" class="admin-list"></div></aside><section id="lot-editor"></section></div>`;
 function list(){
 const q=lotFilter.replace(/\s/g,"").toLowerCase(),ls=items.filter(l=>(String(l.id).includes(q)||String(l.label).replace(/\s/g,"").toLowerCase().includes(q))&&(lotStatus==="all"||(isVisible(l)?statusOf(l):"Masqué")===lotStatus));
 $("ad-lot-list").innerHTML=ls.length?ls.map(l=>`<button data-lot="${esc(l.id)}" class="${selected===l.id?"active":""}" ${selected===l.id?'aria-current="true"':""}><strong>Lot ${esc(l.label)}</strong><small>${sqft(l)} pi² · ${esc(displayPrice(l))}</small>${chip(l)}</button>`).join(""):'<p class="tiny">Aucun lot correspondant.</p>';
 }
 $("ad-lot-search").oninput=e=>{lotFilter=e.target.value;list()};$("ad-lot-filter").onchange=e=>{lotStatus=e.target.value;list()};
 $("ad-lot-list").onclick=e=>{const b=e.target.closest("[data-lot]");if(!b||b.dataset.lot===selected||!mayLeave())return;dirty=false;selected=b.dataset.lot;list();editor()};
 function editor(){
 const l=items.find(x=>x.id===selected);if(!l)return;
 const edit=edits[l.id]||{};
 $("lot-editor").innerHTML=`<div class="ad-card"><div class="ad-card-head"><div><span class="eyebrow">FICHE PUBLIQUE</span><h3>Lot ${esc(l.label)}</h3><p class="tiny">${sqft(l)} pi² · ${fmt(l.area)} m² · superficie graphique</p></div>${chip(l)}</div><form id="edit-form"><div class="ad-field-group"><h4>Commercialisation</h4><div class="form-grid"><div class="field"><label for="status">Statut public</label><select id="status" name="status">${statuses.map(s=>`<option ${s===statusOf(l)?"selected":""}>${s}</option>`).join("")}</select></div><div class="field"><label for="price">Prix public ($ CA)</label><input name="price" id="price" type="number" min="1000" max="10000000" step="1" placeholder="Sur demande" value="${esc(edit.price??"")}"></div></div><div class="field"><label for="subtitle">Description commerciale (300 caractères)</label><textarea id="subtitle" name="subtitle" maxlength="300" placeholder="Présentez le terrain sans promettre de droits non confirmés.">${esc(edit.subtitle||"")}</textarea></div><label class="ad-switch"><input id="visible" type="checkbox" ${isVisible(l)?"checked":""}><span><strong>Visible dans le catalogue</strong><small>Contrôle l’affichage public, sans modifier la propriété ni le cadastre.</small></span></label></div><div class="ad-field-group"><h4>Visuels et documentation</h4><div class="form-grid"><div class="field"><label for="photoUrl">URL HTTPS de la photo publique</label><input name="photoUrl" id="photoUrl" type="url" value="${esc(edit.photoUrl||"")}" placeholder="https://…"></div><div class="field"><label for="upload-image">Ou téléverser une photo</label><input id="upload-image" type="file" accept="image/jpeg,image/png,image/webp"></div><div class="field"><label for="documentUrl">URL HTTPS du PDF public</label><input name="documentUrl" id="documentUrl" type="url" value="${esc(edit.documentUrl||"")}" placeholder="https://…"></div><div class="field"><label for="upload-pdf">Ou téléverser un PDF (max. 6 Mo)</label><input id="upload-pdf" type="file" accept="application/pdf"></div></div><p class="ad-warning">Les fichiers téléversés ici sont publics. N’y déposez aucun titre personnel, contrat ou document financier confidentiel.</p></div><div class="ad-preview"><span class="eyebrow">APERÇU DE LA FICHE</span><div class="ad-preview-body"><div id="ad-preview-image"></div><div><strong id="ad-preview-area">${sqft(l)} pi²</strong><p id="ad-preview-price"></p><p id="ad-preview-desc"></p><span id="ad-preview-status" class="ad-chip"></span></div></div></div><div class="admin-actions"><button class="btn btn-primary" type="submit">Enregistrer la fiche</button><a href="/terrains/${esc(l.id)}.html" target="_blank" rel="noopener noreferrer" class="btn btn-outline">Voir la fiche publique ↗</a></div><p id="lot-result" role="status" aria-live="polite"></p></form></div>`;
 const form=$("edit-form");
 function preview(){const p=$("price").value; $("ad-preview-price").textContent=p&&Number.isFinite(Number(p))?cad(Number(p)):"Prix sur demande";$("ad-preview-desc").textContent=$("subtitle").value||"Description à compléter";$("ad-preview-status").textContent=$("visible").checked?$("status").value:"Masqué";const url=$("photoUrl").value;const box=$("ad-preview-image");if(box.dataset.url!==url){box.dataset.url=url;box.replaceChildren();if(/^https:\/\/[^\s<>"']+$/i.test(url)){const img=document.createElement("img");img.src=url;img.alt="Aperçu de la photo publique";img.referrerPolicy="no-referrer";box.append(img)}else box.textContent="Visuel non renseigné"}}
 form.addEventListener("input",()=>{dirty=true;preview()});form.addEventListener("change",()=>{dirty=true;preview()});preview();
 form.onsubmit=async e=>{e.preventDefault();if(saving)return;const data=Object.fromEntries(new FormData(form)),img=$("upload-image").files[0],pdf=$("upload-pdf").files[0],feedback=$("lot-result");data.visible=$("visible").checked;data.price=$("price").value.trim()===""?null:Number($("price").value);saving=true;form.querySelectorAll("input,select,textarea,button").forEach(x=>x.disabled=true);feedback.textContent="Enregistrement…";
 try{for(const [file,field] of [[img,"photoUrl"],[pdf,"documentUrl"]]){if(!file)continue;const f=new FormData();f.append("file",file);const r=await fetch("/.netlify/functions/media",{method:"POST",body:f,credentials:"same-origin"});const upload=await r.json();if(!r.ok)throw Error(upload.error||"Téléversement refusé");data[field]=upload.url}
 const r=await api("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"saveListing",lot:l.id,...data})});edits[l.id]={...data,updatedAt:r.updatedAt};dirty=false;list();editor();$("lot-result").textContent="Fiche enregistrée. Les changements seront visibles au prochain chargement public."}
 catch(err){feedback.textContent=err.message}finally{saving=false;form.querySelectorAll("input,select,textarea,button").forEach(x=>x.disabled=false)}};
 }
 list();editor();
}
async function drawLeads(){
 const v=viewVersion;
 $("admin-content").innerHTML=title("RELATION CLIENT","Demandes reçues","Retrouvez les demandes enregistrées par le site et contactez les acheteurs potentiels.")+'<div class="ad-card" id="ad-leads-panel"><p class="loading">Chargement des demandes…</p></div>';
 try{
 const {leads=[]}=await api("?resource=leads");if(v!==viewVersion)return;
 $("ad-leads-panel").innerHTML=`<div class="ad-card-head"><h3>${leads.length} demande${leads.length!==1?"s":""} chargée${leads.length!==1?"s":""}</h3><button class="btn btn-outline btn-sm" id="ad-refresh-leads">Actualiser</button></div><div class="field"><label for="ad-lead-search">Rechercher par nom, courriel, lot ou message</label><input type="search" id="ad-lead-search" placeholder="Rechercher une demande"></div><div id="ad-lead-list" class="ad-lead-list"></div><p class="tiny">Maximum 100 demandes retournées par le service. Les formulaires Netlify externes restent accessibles dans le menu.</p>`;
 function list(){const q=$("ad-lead-search").value.toLowerCase().trim();const ls=leads.filter(x=>[x.name,x.email,x.phone,x.lot,x.message].some(s=>String(s||"").toLowerCase().includes(q)));$("ad-lead-list").innerHTML=ls.length?ls.map(x=>`<article class="ad-lead"><div class="ad-lead-head"><div><span class="eyebrow">${esc((x.createdAt||"").slice(0,16).replace("T"," "))}</span><h3>${esc(x.name||"Demande client")}</h3><span class="ad-chip">${esc(x.lot||"Projet en général")}</span></div>${x.email?`<a class="btn btn-outline btn-sm" href="mailto:${encodeURIComponent(x.email)}">Répondre par courriel ↗</a>`:""}</div><p class="tiny">${esc(x.email||"")}${x.phone?" · "+esc(x.phone):""}</p><p class="ad-lead-message">${esc(x.message||"")}</p></article>`).join(""):'<p class="ad-empty">Aucune demande correspondante.</p>'}
 $("ad-lead-search").oninput=list;$("ad-refresh-leads").onclick=()=>navigate("leads",true);list();
 }catch(e){if(v===viewVersion)$("ad-leads-panel").innerHTML='<p class="warning-note">'+esc(e.message)+'</p><button id="ad-retry" class="btn btn-outline">Réessayer</button>';if(v===viewVersion)$("ad-retry").onclick=()=>navigate("leads",true)}
}

const financeFields=[["targetSales","Nombre de terrains visés",1],["priceDeveloped","Prix moyen par terrain ($)",0.01],["priceRawPerSqft","Valeur brute du terrain ($/pi²)",0.01],["saleArea","Superficie vendable totale (pi²)",0.01],["salePerSqft","Prix de vente développé ($/pi²)",0.01],["acquisitionCost","Acquisitions ($)",0.01],["roadCost","Voirie ($)",0.01],["otherCost","Autres coûts, études, taxes et provisions ($)",0.01]];
let financeRequest=0;
async function drawFinance(){
 const target=$("admin-content"),request=++financeRequest,v=viewVersion;
 target.innerHTML='<div class="loading">Chargement du dossier privé…</div>';
 try{
 const {finance}=await api("?resource=finance");
 if(v!==viewVersion||request!==financeRequest||target.innerHTML.indexOf("Chargement du dossier privé")<0)return;
 const f=finance||{},cad=n=>new Intl.NumberFormat("fr-CA",{style:"currency",currency:"CAD",maximumFractionDigits:0}).format(n);
 target.innerHTML='<div class="panel"><span class="eyebrow">CONFIDENTIEL · ADMINISTRATION</span><h2>Financement et scénarios</h2><p>Hypothèses internes, non publiées. Modifiez puis enregistrez les valeurs. Elles sont conservées dans un stockage privé, après contrôle des droits côté serveur.</p>'+(!finance?'<p class="warning-note">Aucun modèle privé enregistré. Saisissez vos hypothèses de travail pour initialiser le dossier.</p>':'<p class="tiny">Dernière mise à jour : '+esc(f.updatedAt||"")+'</p>')+'<form id="finance-form"><div class="form-grid">'+financeFields.map(([k,label,step])=>'<div class="field"><label for="finance-'+k+'">'+label+'</label><input id="finance-'+k+'" name="'+k+'" type="number" min="0" step="'+step+'" value="'+esc(f[k]??"")+'" inputmode="decimal"></div>').join("")+'</div><div class="field" style="margin-top:16px"><label for="finance-notes">Hypothèses et réserves</label><textarea id="finance-notes" name="notes" maxlength="3000">'+esc(f.notes||"")+'</textarea></div><div class="cols-2" style="margin:22px 0"><div class="panel"><h3>Ventes brutes — par terrain</h3><div class="big-amount" id="finance-gross-lot">—</div></div><div class="panel"><h3>Ventes brutes — par superficie</h3><div class="big-amount" id="finance-gross-area">—</div></div><div class="panel"><h3>Coûts saisis</h3><div class="big-amount" id="finance-cost">—</div></div><div class="panel"><h3>Écart avant coûts non saisis et fiscalité</h3><div class="big-amount" id="finance-gap">—</div></div></div><p class="tiny">Le calcul privilégie la méthode au pied carré lorsque la superficie et le prix sont renseignés. Aucun bénéfice net garanti. Les trois postes de coûts doivent être complétés pour afficher l’écart.</p><button type="submit" class="btn btn-primary">Enregistrer le modèle privé</button><p id="finance-feedback" aria-live="polite"></p></form></div><div class="cols-3" style="margin-top:22px"><div class="panel"><h3>A · Vente telle quelle</h3><p>Valorisation brute, accès et titres à confirmer.</p></div><div class="panel"><h3>B · Développement par phases</h3><p>Investissements après autorisations et soumissions.</p></div><div class="panel"><h3>C · Développement complet</h3><p>Comparer les coûts, l’échéancier et les risques.</p></div></div>';
 const form=$("finance-form");
 const calculate=()=>{const v=k=>{const x=form.elements[k].value;return x===""?null:Number(x)};const product=(a,b)=>a===null||b===null?null:a*b;const lot=product(v("targetSales"),v("priceDeveloped")),area=product(v("saleArea"),v("salePerSqft")),arr=["acquisitionCost","roadCost","otherCost"].map(v),cost=arr.some(x=>x===null)?null:arr.reduce((a,b)=>a+b,0),gross=area??lot;for(const [id,n] of [["finance-gross-lot",lot],["finance-gross-area",area],["finance-cost",cost],["finance-gap",gross===null||cost===null?null:gross-cost]])$(id).textContent=n===null?"—":cad(n)};
 form.addEventListener("input",()=>{dirty=true;calculate()});calculate();
 form.addEventListener("submit",async e=>{e.preventDefault();if(saving)return;saving=true;const feedback=$("finance-feedback"),button=form.querySelector("button[type=submit]");button.disabled=true;feedback.textContent="Enregistrement…";try{const values=Object.fromEntries(new FormData(form));await api("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"saveFinance",...values})});dirty=false;feedback.textContent="Modèle privé enregistré."}catch(err){feedback.textContent=err.message}finally{saving=false;button.disabled=false}});
 }catch(e){if(v===viewVersion&&request===financeRequest&&target.innerHTML.includes("Chargement du dossier privé"))target.innerHTML='<p class="warning-note">'+esc(e.message)+'</p>'}
}

async function init(){
 $("site-header").innerHTML='<div class="sitebar">DOMAINE DES VILLAS DU LAC · ESPACE ADMINISTRATION</div><header class="header"><div class="wrap header-inner"><a class="logo" href="/index.html"><img src="/assets/domaine-logo.webp" alt="Logo"><div class="brand">DOMAINE DES VILLAS DU LAC<span>GESTION DES TERRAINS</span></div></a><a href="/index.html" class="btn btn-outline btn-sm">Retour au site ↗</a></div></header>';
 $("site-footer").innerHTML='<footer class="footer"><div class="wrap"><p class="tiny">Administration privée. Ne jamais publier de documents d’offres, dossiers fiscaux ou données foncières personnelles dans le dépôt public.</p></div></footer>';
 try{if(await handleIdentityEntry($("admin-area")))return;const user=await getUser();if(!user)return noAuth();
   $("admin-message").textContent="Vérification des droits administrateur…";
   await api("");const stored=await api("?resource=listings");edits=stored.lots||{};drawAdmin(user);setAlert("");
 }catch(e){const message=String(e.message||e);
   if(message.includes("403")||message.includes("administrateur")||message.includes("réservé"))deny(message);
   else {noAuth();setAlert("Authentification indisponible ou non activée. Vérifiez la configuration Netlify Identity et l’activation du compte.");console.error(e)}
 }
}
document.addEventListener("DOMContentLoaded",init);
