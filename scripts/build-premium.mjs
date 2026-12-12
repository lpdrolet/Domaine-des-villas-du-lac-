import fs from "node:fs";
import {createHash} from "node:crypto";
import path from "node:path";
import vm from "node:vm";
import {build} from "esbuild";
import {publicRoutes, renderPublicHtml} from "./public-html.mjs";
const root=process.cwd(),dist=path.join(root,"dist");
fs.rmSync(dist,{recursive:true,force:true});fs.mkdirSync(dist,{recursive:true});
const estateVersions = Object.fromEntries(["estate.js", "estate.css", "data.js"].map(name => [
 name, createHash("sha256").update(fs.readFileSync(path.join(root, "assets", name))).digest("hex").slice(0, 12),
]));
const leafletCdn = "https://unpkg.com/leaflet@1.9.4/dist/";
const leafletPath = "/assets/leaflet-1.9.4/";
const versionAssets = html => html.replaceAll(leafletCdn, leafletPath).replace(/(\b(?:src|href)="\/assets\/((?:estate\.(?:js|css)|data\.js)))(?:\?[^"]*)?"/g,
 (_, url, name) => url + "?v=" + estateVersions[name] + '"');

for (const name of fs.readdirSync(root).filter(s => s.endsWith(".html") || s === "_redirects" || s === "robots.txt")) {
 const source = path.join(root, name);
 const destination = path.join(dist, name);
 if (name.endsWith(".html")) fs.writeFileSync(destination, versionAssets(renderPublicHtml(name, fs.readFileSync(source, "utf8"))));
 else fs.copyFileSync(source, destination);
}
fs.cpSync(path.join(root,"assets"),path.join(dist,"assets"),{recursive:true});
const leafletSource = path.join(root, "node_modules/leaflet");
const leafletDestination = path.join(dist, leafletPath);
fs.mkdirSync(leafletDestination, {recursive: true});
for (const file of ["leaflet.css", "leaflet.js", "leaflet.js.map", "images"]) {
 fs.cpSync(path.join(leafletSource, "dist", file), path.join(leafletDestination, file), {recursive: true});
}
fs.copyFileSync(path.join(leafletSource, "LICENSE"), path.join(leafletDestination, "LICENSE"));
for(const legacy of ["portal.js","estate-app.js","app.js"]){fs.rmSync(path.join(dist,"assets",legacy),{force:true});}
fs.mkdirSync(path.join(dist,"terrains"),{recursive:true});
const data={window:{}};
vm.runInNewContext(fs.readFileSync(root+"/assets/data.js","utf8"),data);
const lots=data.window.DOMAIN_DATA.lots;
if(lots.length!==16)throw Error("16 terrains attendus");
for(const lot of lots){
 const source=root+"/terrains/"+lot.id+".html";
 if(!fs.existsSync(source))throw Error("Fiche manquante : "+lot.id);
 const html=fs.readFileSync(source,"utf8").replaceAll("Terrain "+lot.label+" —",lot.name+" — Lot "+lot.label+" —").replaceAll("du terrain "+lot.label,"du terrain "+lot.name+" (lot "+lot.label+")");
 fs.writeFileSync(dist+"/terrains/"+lot.id+".html", versionAssets(html));
}
await build({entryPoints:{"admin":root+"/client/admin-entry.js","client":root+"/client/client-entry.js"},outdir:dist+"/assets",outExtension:{".js":".bundle.js"},bundle:true,minify:true,platform:"browser",format:"esm",target:"es2022",logLevel:"info"});
const domain="https://domaine-des-villas-du-lac.netlify.app";
const urls=[...publicRoutes,...lots.map(l=>"/terrains/"+l.id+".html")];
fs.writeFileSync(dist+"/sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>"<url><loc>"+domain+u+"</loc></url>").join("\n")+"\n</urlset>\n");
console.log("SITE BUILD OK:",lots.length,"fiches,",urls.length,"URLs SEO.");
