import {getUser} from "@netlify/identity";
import {isAllowedAdmin} from "../../src/server-auth.mjs";
import {getStore} from "@netlify/blobs";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json=(obj,status=200)=>Response.json(obj,{status,headers});
const ids=new Set(["1800347","1800348","1800385","1800387","1800388","1800389","1800390","1800391","1800392","1800393","1800394","1800395","1800411","1800412","1800413","1800414"]);
export default async function handler(req){
 let user;try{user=await getUser()}catch(e){return json({error:"Connexion Identity indisponible"},401)}
 if(!user)return json({error:"Authentification nécessaire"},401);
 if(!isAllowedAdmin(user))return json({error:"Accès administrateur réservé au propriétaire autorisé."},403);
 const store=getStore({name:"domaine-public",consistency:"strong"});
 if(req.method==="GET"){
  const resource=new URL(req.url).searchParams.get("resource");
  if(resource==="business-plan"){
   const plan=await getStore({name:"domaine-business-plan-prive",consistency:"strong"}).get("plan",{type:"json"});
   return json({plan:plan||null});
  }
  if(resource==="finance"){
   const privateStore=getStore({name:"domaine-finance-privee",consistency:"strong"});
   const finance=await privateStore.get("model",{type:"json"});
   return json({finance:finance||null});
  }
  if(resource==="leads"){
   const leadsStore=getStore("domaine-leads");
   const result=await leadsStore.list({prefix:"lead/"});const leads=[];
   for(const item of (result.blobs||[]).slice(-100)){const l=await leadsStore.get(item.key,{type:"json"});if(l)leads.push(l)}
   return json({leads:leads.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))});
  }
  if(resource==="listings"){
   const lots={};
   for(const id of ids){const lot=await store.get("lot-"+id,{type:"json"});if(lot)lots[id]=lot;}
   return json({lots});
  }
  return json({email:user.email,roles:user.roles,admin:true});
 }
 if(req.method!=="POST")return json({error:"Méthode non autorisée"},405);
 const origin=req.headers.get("origin");if(origin!==new URL(req.url).origin)return json({error:"Origine non autorisée"},403);
 if(Number(req.headers.get("content-length")||0)>16000)return json({error:"Contenu trop volumineux"},413);
 let body;try{body=await req.json()}catch{return json({error:"JSON invalide"},400)}
 if(body.action==="saveBusinessPlan"){
  const sections={},milestones={};
  const fields=["summary","acquisitions","road","sales","finance","risk","decision"],steps=["titles","municipality","environment","survey","quotes","market","funding","decision"];
  for(const k of fields){const value=body.sections?.[k]??"";if(typeof value!=="string"||value.length>1400)return json({error:"Section trop longue ou invalide : "+k},400);sections[k]=value;}
  for(const k of steps){const value=body.milestones?.[k]??"À faire";if(!["À faire","En cours","Bloqué","Validé"].includes(value))return json({error:"Jalon invalide : "+k},400);milestones[k]=value;}
  const sourceUrl=String(body.sourceUrl||"").trim(),option=String(body.option||""),targetDate=String(body.targetDate||"");
  if(sourceUrl){try{const u=new URL(sourceUrl);if(u.protocol!=="https:"||!["docs.google.com","drive.google.com"].includes(u.hostname)||u.username||u.password||sourceUrl.length>600)throw Error("URL");}catch{return json({error:"Lien HTTPS Google Docs ou Drive requis"},400);}}
  if(!["","A","B","C","BC"].includes(option))return json({error:"Option invalide"},400);
  if(targetDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)||!Number.isFinite(Date.parse(targetDate))||new Date(targetDate).toISOString().slice(0,10)!==targetDate))return json({error:"Date invalide"},400);
  const plan={sourceUrl,option,targetDate,sections,milestones,updatedAt:new Date().toISOString()};
  await getStore({name:"domaine-business-plan-prive",consistency:"strong"}).setJSON("plan",plan);
  return json({plan});
 }
 if(body.action==="saveFinance"){
  const schema={targetSales:16,priceDeveloped:10000000,priceRawPerSqft:10000,saleArea:100000000,salePerSqft:10000,acquisitionCost:100000000,roadCost:100000000,otherCost:100000000};
  const finance={};
  for(const [key,max] of Object.entries(schema)){
   const v=body[key];if(v==null||v===""){finance[key]=null;continue;}
   const n=Number(v);if(!Number.isFinite(n)||n<0||n>max||(key==="targetSales"&&!Number.isInteger(n)))return json({error:"Valeur financière invalide : "+key},400);
   finance[key]=n;
  }
  finance.notes=String(body.notes||"").slice(0,3000);
  finance.updatedAt=new Date().toISOString();
  await getStore({name:"domaine-finance-privee",consistency:"strong"}).setJSON("model",finance);
  return json({finance});
 }
 const lot=String(body.lot||"");if(!ids.has(lot))return json({error:"Lot non répertorié au cadastre du projet"},400);
 if(body.action==="resetListing"){await store.delete("lot-"+lot);return json({ok:true,reset:true})}
 if(body.action!=="saveListing")return json({error:"Action inconnue"},400);
 const statuses=["Information sur demande","Disponible","Réservé","Vendu"];
 const status=statuses.includes(body.status)?body.status:"Information sur demande";
 const subtitle=String(body.subtitle||"").trim().slice(0,300);
 const photoUrl=String(body.photoUrl||"").trim().slice(0,1000);
 const documentUrl=String(body.documentUrl||"").trim().slice(0,1000);
 const price=body.price==null||String(body.price).trim()===""?null:Number(body.price);
 const visible=body.visible!==false;
 if(price!==null&&(!Number.isInteger(price)||price<1000||price>10000000))return json({error:"Prix invalide"},400);
 if(photoUrl&&(!/^https:\/\/[^\s<>"']+$/i.test(photoUrl)))return json({error:"Lien photo HTTPS requis"},400);
 if(documentUrl&&(!/^https:\/\/[^\s<>"']+$/i.test(documentUrl)))return json({error:"Lien PDF HTTPS requis"},400);
 const updatedAt=new Date().toISOString();
 await store.setJSON("lot-"+lot,{status,subtitle,photoUrl,documentUrl,price,priceOverrideCurrent:price!==null,visible,updatedAt,updatedBy:user.id});
 return json({ok:true,updatedAt});
}