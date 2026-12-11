import {publicRoutes} from './public-html.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve('dist');
let pages=0;
function visit(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
 const file=path.join(dir,entry.name);if(entry.isDirectory()){visit(file);continue}
 if(!file.endsWith('.html'))continue;pages++;
 const html=fs.readFileSync(file,'utf8');
 for(const match of html.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)){
  const url=match[1];if(/^(https?:|mailto:|tel:|data:)/.test(url))continue;
  const resolved=url.startsWith('/')?path.join(root,url):path.resolve(path.dirname(file),url);
  assert.ok(fs.existsSync(resolved),`${path.relative(root,file)} references missing ${url}`);
 }
}}
visit(root);
assert.ok(pages>=26);console.log(`OK: ${pages} generated HTML pages and all local asset/link targets.`);

const canonicalOrigin = 'https://domaine-des-villas-du-lac.netlify.app';
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const file of ['index.html', 'terrains.html', 'carte.html', 'voirie.html', 'projet.html', 'contact.html', 'recapitulatif.html']) {
 const html = fs.readFileSync(path.join(root, file), 'utf8');
 const url = canonicalOrigin + (file === 'index.html' ? '/' : '/' + file);
 assert.match(html, /<main id="main">[\s\S]*?<h1>[\s\S]+?<\/h1>[\s\S]*?<\/main>/, file);
 assert.ok(html.includes('<link rel="canonical" href="' + url + '">'), file);
 assert.equal(sitemap.includes('<loc>' + url + '</loc>'), publicRoutes.includes(new URL(url).pathname), file);
 assert.doesNotMatch(html, /unpkg\.com\/leaflet/, file);
 const usesMap = ['index.html', 'carte.html', 'projet.html'].includes(file);
 assert.equal(html.includes('/assets/leaflet-1.9.4/leaflet.js'), usesMap, file);
 assert.equal(html.includes('/assets/leaflet-1.9.4/leaflet.css'), usesMap, file);
}
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const data = home.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/);
assert.ok(data, 'Données structurées absentes de l’accueil');
assert.ok(JSON.parse(data[1])['@graph'].some(item => item['@type'] === 'WebSite' && item.url === canonicalOrigin + '/'));
