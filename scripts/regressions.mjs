import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const read=p=>fs.readFileSync(p,'utf8');
async function site(page, overrides={}, search='', lotId='1800388') {
 const elements=new Map();let ready;
 const element=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',disabled:false,value:'',classList:{toggle(){},add(){},contains(){return false}},setAttribute(){},addEventListener(type,fn){this[type]=fn},appendChild(){}});return elements.get(id)};
 const data={window:{}};vm.runInNewContext(read('assets/data.js'),data);
 const context={window:{DOMAIN_DATA:data.window.DOMAIN_DATA},document:{body:{dataset:{page,lot:page==='lot'?lotId:undefined},appendChild(){},classList:{add(){},contains(){},toggle(){}}},getElementById:element,createElement:()=>element('created'),addEventListener(type,fn){ready=fn}},location:{search},localStorage:{getItem(){return null}},URLSearchParams,Intl,console:{warn(){},error(){}},setTimeout(){},FormData:class {constructor(){return new Map([['name','Test User'],['email','test@example.com'],['message','A valid request']])}},fetch:async url=>url.includes('lots-geo')?{ok:true,json:async()=>({features:[]})}:url.includes('public-content')?{ok:true,json:async()=>({lots:overrides})}:{ok:true}};
 vm.runInNewContext(read('assets/estate.js'),context);await ready();return {elements,element};
}
test('successful contact submission remains successful after the event dispatch ends',async()=>{
 const {element}=await site('contact');let resets=0;
 const form={reset(){resets++}};const ev={currentTarget:form,preventDefault(){}};
 const completion=element('lead-form').submit(ev);ev.currentTarget=null;await completion;
 assert.match(element('alert-region').textContent,/a été reçue/);assert.equal(resets,1);assert.equal(element('lead-submit').disabled,false);
});
test('hidden listing direct URL does not display its commercial content',async()=>{
 const {element}=await site('lot',{'1800388':{visible:false,subtitle:'PRIVATE LISTING TEXT',price:999999,status:'Disponible'}});
 assert.doesNotMatch(element('main').innerHTML,/PRIVATE LISTING TEXT/);assert.match(element('main').innerHTML,/indisponible|introuvable/i);
});
test('generic lot entry uses the active renderer and no missing auth bundle',()=>{
 const html=read('lot.html');assert.match(html,/data-page="lot"/);assert.match(html,/assets\/estate\.js/);assert.doesNotMatch(html,/assets\/admin-auth\.js/);
});
test('hidden listing public API omits description price and media',async()=>{
 const code=read('netlify/functions/public-content.mjs').replace(/^import .*;$/m,'').replace('export default async function handler','async function handler');
 const context={Response,console,getStore:()=>({get:async key=>key==='lot-1800388'?{visible:false,subtitle:'SECRET',price:123000,photoUrl:'https://example.com/private.jpg'}:null})};
 vm.runInNewContext(code+'\nthis.handler=handler;',context);
 const res=await context.handler(new Request('https://example.com/.netlify/functions/public-content'));const json=await res.json();
 assert.deepEqual(json.lots['1800388'],{visible:false});
});
test('only the owner with admin role may administer',async()=>{
 const {isAllowedAdmin}=await import('../src/server-auth.mjs');
 assert.equal(isAllowedAdmin({email:'other@example.com',roles:['admin']}),false);
 assert.equal(isAllowedAdmin({email:'lpdrolet@gmail.com',roles:['client']}),false);
 assert.equal(isAllowedAdmin({email:'LPDrolet@gmail.com',roles:['admin']}),true);
 assert.equal(isAllowedAdmin(null),false);
});
test('legacy mutation APIs enforce the same email allowlist and same-origin contract',()=>{
 for(const file of ['netlify/functions/estate-admin.mts','netlify/functions/estate-media.mts']){
  const code=read(file);assert.match(code,/isAllowedAdmin/);assert.doesNotMatch(code,/ADMIN_ALLOWED_EMAILS/);assert.match(code,/req.headers.get\("origin"\)/);
 }
});

test('quote page preserves static form and navigation',async()=>{
 const html=read('soumissions.html');
 assert.match(html,/data-page="quotes"/);
 assert.match(html,/name="soumissions-voirie"/);
 assert.match(html,/data-netlify="true"/);
 assert.match(html,/netlify-honeypot="bot-field"/);
 assert.match(html,/name="total_ht"[^>]*|name="total_ht"/);
 assert.match(html,/action="\/soumission-recue"/);
 assert.ok(fs.existsSync('soumission-recue.html'));
 const {element}=await site('quotes');
 assert.match(element('site-footer').innerHTML,/soumissions\.html/);
 assert.equal(element('main').innerHTML,'');
});

test('homepage prioritizes buyer lifestyle and keeps contractor and admin access in the footer',async()=>{
 const {element}=await site('home');const h=element('main').innerHTML;
 assert.match(h,/Vivre la nature/);assert.match(h,/lac Magog/);
 assert.match(h,/href="\/terrains\.html"/);assert.match(h,/objet=visite/);
 assert.match(h,/google\.com\/maps\/@/);assert.match(h,/id="map-main"/);
 assert.match(h,/Illustration d’inspiration générée par IA/);
 assert.doesNotMatch(h,/Maîtrise foncière|Déposer une soumission/);
 assert.match(element('site-footer').innerHTML,/soumissions\.html/);
 assert.match(element('site-footer').innerHTML,/admin\.html/);
 assert.ok(fs.existsSync('assets/domaine-inspiration-maison.webp'));
 assert.ok(fs.existsSync('assets/domaine-inspiration-boise.webp'));
});

test('public scripts no longer include project financial assumptions or public financing route',async()=>{
 const code=read('assets/data.js');assert.doesNotMatch(code,/"priceDeveloped"|"priceRawPerSqft"/);
 const {element}=await site('home');assert.doesNotMatch(element('site-header').innerHTML,/investisseurs\.html/);assert.match(element('site-footer').innerHTML,/admin\.html/);assert.match(element('site-header').innerHTML,/client\.html/);
 for(const name of ['financement.html','investisseurs.html','finances.html'])assert.match(read(name),/admin\.html\?section=financement/);
});
test('finance API rejects unauthorized users before accessing private store',async()=>{
 const code=read('netlify/functions/admin-api.mjs').replace(/^import .*;$/gm,'').replace('export default async function handler','async function handler');
 for(const [user,status] of [[null,401],[{email:'client@example.com',roles:['client']},403],[{email:'other@example.com',roles:['admin']},403]]){
 const {isAllowedAdmin}=await import('../src/server-auth.mjs');
 const ctx={isAllowedAdmin,Response,URL,Netlify:{env:{get:()=> 'owner@example.com'}},getUser:async()=>user,getStore:()=>{throw Error('Unauthorized store access')}};
 vm.runInNewContext(code+'\nthis.handler=handler;',ctx);const res=await ctx.handler(new Request('https://example.com/.netlify/functions/admin-api?resource=finance'));assert.equal(res.status,status);
 }
});

test('business plan is private and requires owner role for read and write',async()=>{
 const code=read('netlify/functions/admin-api.mjs').replace(/^import .*;$/gm,'').replace('export default async function handler','async function handler');
 const {isAllowedAdmin}=await import('../src/server-auth.mjs');
 for(const [user,status] of [[null,401],[{email:'client@example.com',roles:['client']},403],[{email:'other@example.com',roles:['admin']},403]]){
 const ctx={isAllowedAdmin,Response,URL,getUser:async()=>user,getStore:()=>{throw Error('Unauthorized store access')}};
 vm.runInNewContext(code+'\nthis.handler=handler;',ctx);
 for(const req of [new Request('https://example.com/.netlify/functions/admin-api?resource=business-plan'),new Request('https://example.com/.netlify/functions/admin-api',{method:'POST',headers:{origin:'https://example.com'},body:JSON.stringify({action:'saveBusinessPlan'})})])assert.equal((await ctx.handler(req)).status,status);
 }
 assert.match(read('client/admin-entry.js'),/data-admin-section="plan"/);
 assert.doesNotMatch(read('assets/data.js'),/saveBusinessPlan|domaine-business-plan-prive/);
});

test('project page reflects archive receipt and admin project is distinct from business plan',()=>{const publicCode=read('assets/estate.js'),data=read('assets/data.js'),admin=read('client/admin-entry.js');assert.match(publicCode,/Documents municipaux reçus le 7 décembre 2026/);assert.doesNotMatch(data,/archives historiques en attente/);assert.match(admin,/data-admin-section="project"/);assert.match(admin,/data-admin-section="plan"/);assert.match(admin,/function drawProject\(/);});

test('all residential parcels have individual local cadastral visuals and satellite links',async()=>{const d=JSON.parse(read('assets/lots-geo.json'));const lots=d.features.filter(f=>!['1 800 349','4 889 707'].includes(f.properties.lot));assert.equal(lots.length,16);const images=lots.map(f=>{const id=f.properties.lot.replace(/\D/g,'');const svg=read('assets/lot-views/'+id+'.svg');assert.ok(svg.includes(f.properties.lot));assert.match(svg,/CONTOUR SIG INDICATIF/);return svg});assert.equal(new Set(images).size,16);const {element}=await site('lot');assert.match(element('main').innerHTML,/lot-views\/1800388\.svg/);assert.match(element('main').innerHTML,/vue satellite/i);assert.doesNotMatch(element('main').innerHTML,/Photos terrain \/ drone/);assert.match(read('client/client-entry.js'),/lot-views/);});

test('visit requests retain their subject in the administrator message', async () => {
 const code = read('netlify/functions/lead.mjs')
  .replace(/^import .*;$/gm, '')
  .replace('export default async function handler', 'async function handler')
  .replace('export const config', 'const config');
 let saved;
 const context = {Response, URL, console, randomUUID: () => 'test-id',
  getStore: () => ({setJSON: async (_key, value) => { saved = value; }})};
 vm.runInNewContext(code, context);
 const response = await context.handler(new Request('https://example.com/.netlify/functions/lead', {
  method: 'POST',
  body: JSON.stringify({name: 'Test visite', email: 'test@example.com', subject: 'visite', message: 'Je souhaite avoir des renseignements.'}),
 }));
 assert.equal(response.status, 200);
 assert.equal(saved.message, 'Demande de visite\n\nJe souhaite avoir des renseignements.');
});

test('all 16 parcels have measured indicative envelopes and environmental caveats',async()=>{const d={window:{}};vm.runInNewContext(read('assets/data.js'),d);for(const l of d.window.DOMAIN_DATA.lots){assert.ok(l.envelopeWidthM>0&&l.envelopeLengthM>=l.envelopeWidthM);assert.ok(l.environmentCheck);assert.match(read('assets/lot-views/'+l.id+'.svg'),/ENVELOPPE APPROX/)}const {element}=await site('lot');const h=element('main').innerHTML;assert.match(h,/Superficie en acres/);assert.match(h,/Superficie aménageable nette/);assert.match(h,/non une façade réglementaire/);assert.match(h,/Vigilance documentaire préliminaire/);});


test('pricing grid matches the approved lake-view classification and excludes 348 from public asking prices',async()=>{
 const data={window:{}};vm.runInNewContext(read('assets/data.js'),data);const lots=data.window.DOMAIN_DATA.lots;const premium=lots.filter(l=>l.saleRate===4.75).map(l=>l.id);assert.deepEqual(Array.from(premium),["1800347","1800348","1800385","1800387","1800388","1800389"]);assert.equal(lots.filter(l=>l.saleRate===4.65).length,10);const gross=lots.filter(l=>l.id!=="1800348").reduce((sum,l)=>sum+Math.round(Math.round(l.area/0.3048**2*100)/100*l.saleRate*100),0);assert.equal(gross,321857936);const {element}=await site('lot');assert.match(element('main').innerHTML,/4,75/);assert.match(element('main').innerHTML,/178[\s\u00a0\u202f]134/);
});

 test('non-acquired parcels remain informational even with an old available listing',async()=>{const data={window:{}};vm.runInNewContext(read('assets/data.js'),data);assert.equal(data.window.DOMAIN_DATA.lots.filter(l=>l.commercializationAllowed).length,6);for(const id of ["1800385","1800387","1800391","1800392","1800393","1800411","1800412","1800413","1800414","1800348"]){const {element}=await site('lot',{[id]:{status:'Disponible',price:222222,priceOverrideCurrent:true}},'',id);const html=element('main').innerHTML;assert.match(html,/pas à vendre/i);assert.doesNotMatch(html,/Demander une visite|Ajouter aux favoris|mort-price|222.222/);}const {element}=await site('contact',{},'?lot=1800385&objet=visite');assert.doesNotMatch(element('main').innerHTML,/lead-form/);});

 test('acres are the primary area headline on all sixteen lot pages, including unavailable parcels',async()=>{const d={window:{}};vm.runInNewContext(read('assets/data.js'),d);for(const l of d.window.DOMAIN_DATA.lots){const {element}=await site('lot',{},'',l.id);const html=element('main').innerHTML;const a=new Intl.NumberFormat('fr-CA',{minimumFractionDigits:2,maximumFractionDigits:2}).format(l.area/4046.8564224);assert.ok(html.includes('acre-heading'));assert.ok(html.includes(a));assert.match(html,/pi²/);if(!l.commercializationAllowed)assert.match(html,/pas à vendre/i);}const client=read('client/client-entry.js');assert.match(client,/h3 class="acre-heading"/);assert.match(client,/strong class="acre-heading"/);});

 test('all parcels have unique marketing names without changing cadastral identity or acreage',async()=>{const d={window:{}};vm.runInNewContext(read('assets/data.js'),d);const lots=d.window.DOMAIN_DATA.lots;assert.equal(new Set(lots.map(l=>l.name)).size,16);for(const l of lots){assert.ok(l.name);const {element}=await site('lot',{},'',l.id);const html=element('main').innerHTML;assert.ok(html.includes(l.name));assert.ok(html.includes(l.label));assert.match(html,/acre-heading/);if(!l.commercializationAllowed)assert.match(html,/pas à vendre/i);}});
