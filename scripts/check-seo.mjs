import {visibleOffers} from './product-snippets.mjs';
import fs from 'node:fs';
import vm from 'node:vm';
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
let snippetCount=0;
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
   assert.ok(!observed.has(url),file+' tem mais de um Product');assert.equal(item.url,url);assert.ok(item.image.length);const wanted=visibleOffers(catalogById.get(expected.get(url)),html);
   assert.ok(wanted.length,file+" Product sem preço associável");
   assert.deepEqual([].concat(item.offers),wanted,file+" ofertas divergem dos links/preços visíveis");
   assert.ok(!item.review&&!item.aggregateRating,file+" não deve inventar avaliações");
   snippetCount++;
   observed.set(url,item.sku);
  }
 }
 if(file.startsWith('produtos/')){
  assert.ok(expected.has(url),file+" não é uma ficha do catálogo");
  const sku=expected.get(url), wanted=visibleOffers(catalogById.get(sku),html);
  if(wanted.length)assert.equal(observed.get(url),sku,file+" falta Product elegível");
  else assert.ok(!observed.has(url),file+" Product não elegível");
  observed.set(url,sku);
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
console.log('OK: '+urls.length+' URLs, '+observed.size+' produtos, '+aliases.length+' ofertas sem ficha própria, '+links+' referências locais e '+snippetCount+' fichas com ofertas, '+images+' elementos de imagem nas fichas.');


// Check the same image resolver and active predicate the storefront runs, not a second allowlist.
const storefront=read('app.js');
const initAt=storefront.indexOf('\ndocument.addEventListener("click"');
assert.ok(initAt>0,'Início do app não encontrado');
const mockDocument={createElement(tag){return {tag,children:[],append(x){this.children.push(x);},replaceChildren(x){this.children=[x];},addEventListener(k,fn){this[k]=fn;}};}};
const {catalogPhotoSource,productPhotos,productVisual,isActiveProduct,productHref}=vm.runInNewContext(
 storefront.slice(0,initAt)+'\n;({catalogPhotoSource,productPhotos,productVisual,isActiveProduct,productHref})',
 {document:mockDocument});
const activePhotos=new Map();
function validateLocalWebp(src,label){
 if(!src.startsWith('/'))return;
 const bytes=fs.readFileSync(path.join(root,src.slice(1)));
 assert.ok(bytes.length>24&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'&&bytes.readUInt32LE(4)+8===bytes.length,label+' WebP local inválido');
 assert.ok(['VP8 ','VP8L','VP8X'].includes(bytes.toString('ascii',12,16)),label+' segmento WebP inválido');
}
for(const item of catalogProducts.filter(isActiveProduct)){
 const path=productHref(item).slice(2), photos=Array.from(productPhotos(item));
 assert.ok(photos.length,item.id+' sem foto real aceita pelo app');
 assert.equal(photos[0],catalogPhotoSource(item.product_image??item.images?.[0]),item.id+' miniatura principal sem fonte válida');
 photos.forEach(src=>validateLocalWebp(src,item.id));
 const card=productVisual(item);
 assert.equal(card.children[0].tag,'img',item.id+' vitrine gerou placeholder');
 assert.equal(card.children[0].src,photos[0],item.id+' vitrine não usa a foto principal');
 activePhotos.set(path,photos[0]);
}
const covered=new Set();
for(const p of ['index.html','camisas-corinthians/index.html','camisas-retro-corinthians/index.html','roupas-corinthians/index.html','presentes-corinthianos/index.html']){
 for(const m of read(p).matchAll(/<a class="shop-card shop-card-link" href="\.\/([^"]+)"[^>]*>[\s\S]*?<\/a>/g)){
  if(!activePhotos.has(m[1]))continue;
  const s=m[0].match(/<img[^>]+\bsrc="([^"]+)"/)?.[1];
  assert.equal(catalogPhotoSource(s),activePhotos.get(m[1]),p+' card estático sem a mesma foto: '+m[1]);
  if(p!=='index.html')covered.add(m[1]);
 }
}
assert.equal(covered.size,activePhotos.size,'Categoria estática sem representação de produto ativo');
for(const [p,src] of activePhotos){
 const main=read(p).match(/<img[^>]*class="shop-product-image"[^>]*\bsrc="([^"]+)"/)?.[1];
 assert.equal(catalogPhotoSource(main),src,p+' foto da ficha não coincide com a vitrine');
}
for(const bad of ['http://http2.mlstatic.com/D_test.webp','https://http2.mlstatic.com.evil.invalid/D_test.webp','https://malicioso@http2.mlstatic.com/D_test.webp','//http2.mlstatic.com/D_test.webp','./assets/produtos/ML-001/../foo.webp','data:image/webp;base64,abc'])assert.equal(catalogPhotoSource(bad),null);
const testUrls=['https://http2.mlstatic.com/D_first.webp','https://http2.mlstatic.com/D_second.webp'];
const testArt=productVisual({product_name:'Teste',product_image:testUrls[0],images:[...testUrls]});
const testImage=testArt.children[0];
testImage.error();
assert.equal(testImage.src,testUrls[1],'Erro na primeira foto deve tentar a segunda');
testImage.error();
assert.equal(testArt.children[0].tag,'span','Sem foto, só aviso explícito; não usar ilustração de produto');
console.log('OK: '+activePhotos.size+' fotos reais no app, fichas e cards de categoria; fallback da home, origens permitidas e tentativa da foto seguinte verificados.');
