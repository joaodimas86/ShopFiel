import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const origin='https://www.shopfiel.com.br';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
assert.equal(urls.length,new Set(urls).size);
const catalogFiles=['data/shopee-links-pendentes.json','data/mercado-livre-links-pendentes.json','data/manto-store.json'];
// Include identified archived fichas in the SEO inventory even when hidden from the storefront.
const catalogProducts=catalogFiles.flatMap(p=>JSON.parse(read(p)).links).filter(p=>p.status==='identified'&&p.product_name);
const catalogById=new Map(catalogProducts.map(p=>[p.id,p]));
assert.equal(catalogById.size,catalogProducts.length,'SKU duplicado no catálogo');
const routeMatch=read('app.js').match(/const reviewedProductRoutes=Object\.freeze\((\{[^\r\n]+\})\);/);
assert.ok(routeMatch,'Mapa de rotas do catálogo ausente');
const overrides=JSON.parse(routeMatch[1]);
const canonicalFor=p=>origin+'/'+(overrides[p.id]||'produtos/'+p.product_name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+p.id.toLowerCase()+'.html');
const expected=new Map(), aliases=[];
for(const p of catalogProducts){
 if(p.presentation==='offer_only'){aliases.push(p);continue;}
 const canonical=canonicalFor(p);
 assert.ok(!expected.has(canonical),p.id+' compartilha canônica sem ser oferta alternativa');
 expected.set(canonical,p.id);
}
const observed=new Map();
let links=0,images=0;
for(const url of urls){
 assert.ok(url.startsWith(origin+'/'));
 const rel=new URL(url).pathname.slice(1),file=rel.endsWith('/')||!rel?rel+'index.html':rel;
 const html=read(file);
 assert.ok(!/noindex/.test(html),file+' bloqueado');
 assert.equal((html.match(/<h1[\s>]/g)||[]).length,1,file+' precisa de um H1');
 assert.ok(html.includes('rel="canonical" href="'+url+'"'),file+' canonical');
 assert.ok(!html.includes('joaodimas86.github.io'),file+' domínio antigo');
 const base=html.includes('<base href="../">')?origin+'/':url;
 for(const m of html.matchAll(/(?:href|src)="([^"<>]+)"/g)){
  const href=m[1].replaceAll('&amp;','&');
  if(href.startsWith('#'))continue;
  const target=new URL(href,base);
  if(target.origin!==origin)continue;
  const name=decodeURIComponent(target.pathname.slice(1));
  const destination=path.join(root,name.endsWith('/')||!name?name+'index.html':name);
  assert.ok(fs.existsSync(destination),file+' link ausente '+href);links++;
 }
 for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
  const data=JSON.parse(m[1]);
  for(const item of Array.isArray(data)?data:[data])if(item['@type']==='Product'){
   assert.ok(!observed.has(url),file+' tem mais de um Product');assert.equal(item.url,url);assert.ok(item.image.length);assert.ok(!item.offers,'Preço histórico não deve virar oferta atual');
   observed.set(url,item.sku);
  }
 }
 if(file.startsWith('produtos/')){
  assert.ok(/fetchpriority="high" loading="eager"/.test(html));
  assert.ok(/width="\d+" height="\d+"/.test(html));
  for(const m of html.matchAll(/<a[^>]+href="https:\/\/(?:s\.shopee\.com\.br|meli\.la)[^"]*"[^>]*>/g))assert.ok(m[0].includes('sponsored nofollow'));
  images+=(html.match(/<img /g)||[]).length;
 }
}
assert.deepEqual(observed,expected,'Canônicas e SKUs do sitemap divergem do catálogo');
for(const p of aliases){
 const target=catalogById.get(p.canonical_product_id);
 assert.ok(target&&target.presentation!=='offer_only',p.id+' não aponta para uma ficha canônica');
 const canonical=canonicalFor(target), ref=new URL(p.canonical_url);
 assert.ok(ref.hash&&ref.href===canonical+ref.hash,p.id+' não aponta para uma âncora na canônica de '+target.id);
 assert.equal(observed.get(canonical),target.id,p.id+' aponta para ficha ausente do sitemap');
 const html=read(new URL(canonical).pathname.slice(1));
 assert.ok(html.includes('id="'+decodeURIComponent(ref.hash.slice(1))+'"'),p.id+' aponta para âncora ausente');
 assert.ok(html.includes('href="'+p.url.replaceAll('&','&amp;')+'"'),p.id+' oferta sem link na ficha canônica');
 assert.ok(!urls.includes(canonicalFor(p)),p.id+' oferta alternativa tem canônica própria no sitemap');
}
assert.ok(read('robots.txt').includes(origin+'/sitemap.xml'));
console.log('OK: '+urls.length+' URLs, '+observed.size+' produtos, '+aliases.length+' ofertas sem ficha própria, '+links+' referências locais e '+images+' elementos de imagem nas fichas.');
