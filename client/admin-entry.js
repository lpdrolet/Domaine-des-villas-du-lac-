import {getUser,oauthLogin,logout,handleAuthCallback} from "@netlify/identity";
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
function noAuth(){
 $("admin-area").innerHTML='<div class="panel form-panel"><div class="eyebrow">ESPACE PRIVÉ</div><h2>Accès administrateur</h2><p>Connexion par compte Google autorisé. Seuls les utilisateurs ayant le rôle <b>admin</b> peuvent consulter ou modifier les données.</p><button id="google-login" class="btn btn-dark">Se connecter avec Google →</button><p class="tiny" style="margin-top:16px">Nécessite l’activation de Netlify Identity, du fournisseur Google et de l’inscription sur invitation dans le tableau de bord Netlify.</p></div>';
 $("google-login").addEventListener("click",()=>{oauthLogin("google")});
}
function deny(msg){
 $("admin-area").innerHTML='<div class="panel form-panel"><h2>Accès restreint</h2><p>'+esc(msg)+'</p><p>Le rôle administrateur doit être attribué par le responsable de Netlify Identity, jamais par le navigateur.</p><button class="btn btn-outline" id="signout">Se déconnecter</button></div>';
 $("signout").addEventListener("click",async()=>{await logout();location.reload()});
}
function drawAdmin(user){
 $("admin-area").innerHTML='<div class="panel"><div class="hrow"><div><div class="eyebrow">SESSION ADMINISTRATEUR</div><h2>Piloter les fiches et les demandes</h2><p class="tiny">Connecté : '+esc(user.email)+' · Modifications enregistrées côté serveur.</p></div><button id="logout" class="btn btn-outline btn-sm">Déconnexion</button></div><div class="button-bar" style="margin:22px 0"><button class="btn btn-primary" id="tab-lots">Fiches des terrains</button><button class="btn btn-outline" id="tab-leads">Demandes reçues</button><button class="btn btn-outline" id="tab-finance">Financement privé</button><a class="btn btn-outline" href="https://app.netlify.com/projects/domaine-des-villas-du-lac/forms" target="_blank" rel="noopener noreferrer">Soumissions reçues ↗</a></div><div id="admin-content"></div></div>';
 $("logout").addEventListener("click",async()=>{await logout();location.assign("/index.html")});
 $("tab-lots").addEventListener("click",drawLots);
 $("tab-leads").addEventListener("click",drawLeads);
 $("tab-finance").addEventListener("click",drawFinance);
 if(new URLSearchParams(location.search).get("section")==="financement")drawFinance();else drawLots();
}
function drawLots(){
 const items=D.lots.slice().sort((a,b)=>a.id.localeCompare(b.id));
 $("admin-content").innerHTML='<div class="admin-layout"><div class="panel admin-list"><h3>Parcelles</h3><p class="tiny">16 fiches cadastrales</p>'+items.map(l=>'<button data-lot="'+esc(l.id)+'" class="'+(selected===l.id?"active":"")+'">Lot '+esc(l.label)+' · '+fmt(l.area)+' m²</button>').join("")+'</div><div id="lot-editor"></div></div>';
 document.querySelectorAll(".admin-list button[data-lot]").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.lot;drawLots();}));
 if(!selected)selected=items[0]?.id;
 const l=D.lots.find(x=>x.id===selected);if(!l)return;
 const edit=edits[l.id]||{};
 $("lot-editor").innerHTML='<div class="panel"><div class="eyebrow">ÉDITION PUBLIQUE</div><h3>Lot '+esc(l.label)+'</h3><p class="tiny">Superficie graphique : '+fmt(l.area)+' m², en lecture seule. La propriété, les titres et les offres confidentielles ne sont pas publiés.</p><form id="edit-form"><div class="field"><label for="status">Statut public</label><select id="status" name="status">'+["Information sur demande","Disponible","Réservé","Vendu"].map(v=>'<option '+(v===(edit.status||"Information sur demande")?"selected":"")+'>'+v+'</option>').join("")+'</select></div><div class="field" style="margin-top:14px"><label for="subtitle">Description (300 caractères)</label><textarea name="subtitle" id="subtitle" maxlength="300">'+esc(edit.subtitle||"")+'</textarea></div><div class="field" style="margin-top:14px"><label for="price">Prix public en $ (laisser vide = sur demande)</label><input name="price" id="price" type="number" min="1000" step="100" placeholder="Sur demande" value="'+esc(edit.price||"")+'"></div><div class="field" style="margin-top:14px"><label for="photoUrl">Adresse image HTTPS publique</label><input name="photoUrl" id="photoUrl" type="url" placeholder="https://..." value="'+esc(edit.photoUrl||"")+'"></div><div class="field" style="margin-top:14px"><label for="upload-image">Ou téléverser une photo publique (JPG, PNG, WebP)</label><input id="upload-image" type="file" accept="image/jpeg,image/png,image/webp"></div><div class="field" style="margin-top:14px"><label for="documentUrl">Lien PDF public</label><input name="documentUrl" id="documentUrl" type="url" placeholder="https://..." value="'+esc(edit.documentUrl||"")+'"></div><div class="field" style="margin-top:14px"><label for="upload-pdf">Ou téléverser un PDF public (max 6 Mo)</label><input id="upload-pdf" type="file" accept="application/pdf"></div><label class="checkboxline" style="margin-top:14px"><input id="visible" type="checkbox" '+(edit.visible!==false?"checked":"")+'>Afficher cette parcelle dans le catalogue public</label><p class="tiny">Ne téléversez aucun titre de propriété personnel, contrat ou document financier confidentiel : ces fichiers sont publiquement accessibles.</p><div class="admin-actions" style="margin-top:20px"><button class="btn btn-primary" type="submit">Enregistrer la fiche →</button><a href="/terrains/'+l.id+'.html" target="_blank" rel="noopener" class="btn btn-outline">Aperçu public ↗</a></div><p id="lot-result" aria-live="polite" class="tiny"></p></form></div>';
 $("edit-form").addEventListener("submit",async ev=>{
 ev.preventDefault();const data=Object.fromEntries(new FormData(ev.target));
 $("lot-result").textContent="Enregistrement…";
 try{
 const img=$("upload-image").files[0],pdf=$("upload-pdf").files[0];
 for(const [file,field] of [[img,"photoUrl"],[pdf,"documentUrl"]]){
  if(!file)continue;
  const form=new FormData();form.append("file",file);
  const response=await fetch("/.netlify/functions/media",{method:"POST",body:form,credentials:"same-origin"});
  const upload=await response.json();if(!response.ok)throw Error(upload.error||"Téléversement refusé");
  data[field]=upload.url;
 }
 data.visible=$("visible").checked;
 data.price=$("price").value.trim()===""?null:Number($("price").value);
 await api("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"saveListing",lot:l.id,...data})});edits[l.id]=data;$("lot-result").textContent="Fiche mise à jour. Rechargez la page publique pour voir les changements."}
 catch(e){$("lot-result").textContent=e.message}
 });
}
async function drawLeads(){
 $("admin-content").innerHTML='<div class="loading">Chargement des demandes…</div>';
 try{
  const {leads=[]}=await api("?resource=leads");
  $("admin-content").innerHTML='<h3>Demandes de présentation reçues ('+leads.length+')</h3>'+(leads.length?'<div class="table-wrap"><table class="dtable"><thead><tr><th>Date</th><th>Nom</th><th>Coordonnées</th><th>Terrain</th><th>Message</th></tr></thead><tbody>'+leads.map(x=>'<tr><td>'+esc((x.createdAt||"").slice(0,16).replace("T"," "))+'</td><td>'+esc(x.name)+'</td><td><a href="mailto:'+encodeURIComponent(x.email)+'">'+esc(x.email)+'</a><br>'+esc(x.phone||"")+'</td><td>'+esc(x.lot||"Général")+'</td><td>'+esc(x.message)+'</td></tr>').join("")+'</tbody></table></div>':'<div class="empty">Aucune demande enregistrée.</div>');
 }catch(e){$("admin-content").innerHTML='<p class="warning-note">'+esc(e.message)+'</p>'}
}

const financeFields=[["targetSales","Nombre de terrains visés",1],["priceDeveloped","Prix moyen par terrain ($)",0.01],["priceRawPerSqft","Valeur brute du terrain ($/pi²)",0.01],["saleArea","Superficie vendable totale (pi²)",0.01],["salePerSqft","Prix de vente développé ($/pi²)",0.01],["acquisitionCost","Acquisitions ($)",0.01],["roadCost","Voirie ($)",0.01],["otherCost","Autres coûts, études, taxes et provisions ($)",0.01]];
let financeRequest=0;
async function drawFinance(){
 const target=$("admin-content"),request=++financeRequest;
 target.innerHTML='<div class="loading">Chargement du dossier privé…</div>';
 try{
 const {finance}=await api("?resource=finance");
 if(request!==financeRequest||target.innerHTML.indexOf("Chargement du dossier privé")<0)return;
 const f=finance||{},cad=n=>new Intl.NumberFormat("fr-CA",{style:"currency",currency:"CAD",maximumFractionDigits:0}).format(n);
 target.innerHTML='<div class="panel"><span class="eyebrow">CONFIDENTIEL · ADMINISTRATION</span><h2>Financement et scénarios</h2><p>Hypothèses internes, non publiées. Modifiez puis enregistrez les valeurs. Elles sont conservées dans un stockage privé, après contrôle des droits côté serveur.</p>'+(!finance?'<p class="warning-note">Aucun modèle privé enregistré. Saisissez vos hypothèses de travail pour initialiser le dossier.</p>':'<p class="tiny">Dernière mise à jour : '+esc(f.updatedAt||"")+'</p>')+'<form id="finance-form"><div class="form-grid">'+financeFields.map(([k,label,step])=>'<div class="field"><label for="finance-'+k+'">'+label+'</label><input id="finance-'+k+'" name="'+k+'" type="number" min="0" step="'+step+'" value="'+esc(f[k]??"")+'" inputmode="decimal"></div>').join("")+'</div><div class="field" style="margin-top:16px"><label for="finance-notes">Hypothèses et réserves</label><textarea id="finance-notes" name="notes" maxlength="3000">'+esc(f.notes||"")+'</textarea></div><div class="cols-2" style="margin:22px 0"><div class="panel"><h3>Ventes brutes — par terrain</h3><div class="big-amount" id="finance-gross-lot">—</div></div><div class="panel"><h3>Ventes brutes — par superficie</h3><div class="big-amount" id="finance-gross-area">—</div></div><div class="panel"><h3>Coûts saisis</h3><div class="big-amount" id="finance-cost">—</div></div><div class="panel"><h3>Écart avant coûts non saisis et fiscalité</h3><div class="big-amount" id="finance-gap">—</div></div></div><p class="tiny">Le calcul privilégie la méthode au pied carré lorsque la superficie et le prix sont renseignés. Aucun bénéfice net garanti. Les trois postes de coûts doivent être complétés pour afficher l’écart.</p><button type="submit" class="btn btn-primary">Enregistrer le modèle privé</button><p id="finance-feedback" aria-live="polite"></p></form></div><div class="cols-3" style="margin-top:22px"><div class="panel"><h3>A · Vente telle quelle</h3><p>Valorisation brute, accès et titres à confirmer.</p></div><div class="panel"><h3>B · Développement par phases</h3><p>Investissements après autorisations et soumissions.</p></div><div class="panel"><h3>C · Développement complet</h3><p>Comparer les coûts, l’échéancier et les risques.</p></div></div>';
 const form=$("finance-form");
 const calculate=()=>{const v=k=>{const x=form.elements[k].value;return x===""?null:Number(x)};const product=(a,b)=>a===null||b===null?null:a*b;const lot=product(v("targetSales"),v("priceDeveloped")),area=product(v("saleArea"),v("salePerSqft")),arr=["acquisitionCost","roadCost","otherCost"].map(v),cost=arr.some(x=>x===null)?null:arr.reduce((a,b)=>a+b,0),gross=area??lot;for(const [id,n] of [["finance-gross-lot",lot],["finance-gross-area",area],["finance-cost",cost],["finance-gap",gross===null||cost===null?null:gross-cost]])$(id).textContent=n===null?"—":cad(n)};
 form.addEventListener("input",calculate);calculate();
 form.addEventListener("submit",async e=>{e.preventDefault();const feedback=$("finance-feedback"),button=form.querySelector("button[type=submit]");button.disabled=true;feedback.textContent="Enregistrement…";try{const values=Object.fromEntries(new FormData(form));await api("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"saveFinance",...values})});feedback.textContent="Modèle privé enregistré."}catch(err){feedback.textContent=err.message}finally{button.disabled=false}});
 }catch(e){if(request===financeRequest&&target.innerHTML.includes("Chargement du dossier privé"))target.innerHTML='<p class="warning-note">'+esc(e.message)+'</p>'}
}

async function init(){
 $("site-header").innerHTML='<div class="sitebar">DOMAINE DES VILLAS DU LAC · ESPACE ADMINISTRATION</div><header class="header"><div class="wrap header-inner"><a class="logo" href="/index.html"><img src="/assets/domaine-logo.webp" alt="Logo"><div class="brand">DOMAINE DES VILLAS DU LAC<span>GESTION DES TERRAINS</span></div></a><a href="/index.html" class="btn btn-outline btn-sm">Retour au site ↗</a></div></header>';
 $("site-footer").innerHTML='<footer class="footer"><div class="wrap"><p class="tiny">Administration privée. Ne jamais publier de documents d’offres, dossiers fiscaux ou données foncières personnelles dans le dépôt public.</p></div></footer>';
 try{await handleAuthCallback();const user=await getUser();if(!user)return noAuth();
   $("admin-message").textContent="Vérification des droits administrateur…";
   await api("");const stored=await api("?resource=listings");edits=stored.lots||{};drawAdmin(user);setAlert("");
 }catch(e){const message=String(e.message||e);
   if(message.includes("403")||message.includes("administrateur")||message.includes("réservé"))deny(message);
   else {noAuth();setAlert("Authentification indisponible ou non activée. Configurez Netlify Identity (Google / inscription par invitation) avant la première connexion.");console.error(e)}
 }
}
document.addEventListener("DOMContentLoaded",init);
