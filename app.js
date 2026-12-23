"use strict";
/* Shop Fiel — vitrine estática de afiliados. Sem checkout próprio. */
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const make = (tag,klass,value) => {
  const element=document.createElement(tag);
  if(klass)element.className=klass;
  if(value!==undefined)element.textContent=value;
  return element;
};
const affiliateUrl = url => typeof url==="string"&&/^https:\/\/(?:s\.shopee\.com\.br\/[A-Za-z0-9]+(?:\?share_channel_code=1)?|meli\.la\/[A-Za-z0-9]+)$/.test(url);
const money = n => Number(n).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const searchTerm = text => String(text||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const isMantoProduct = product => product?.marketplace==="manto_store" && /^MST-\d{3}$/.test(product.id) && product.seller==="Manto Store" && product.affiliate===false && typeof product.url==="string" && /^https:\/\/mantostore\.net\/produtos\/[a-z0-9]+(?:-[a-z0-9]+)*\/$/.test(product.url);
const isIdentified = product => product&&product.status==="identified"&&product.product_name&&(isMantoProduct(product)||affiliateUrl(product.url));
const unavailable = product => product.availability==="out_of_stock";
const state={items:[],category:"casuais",query:"",sort:"featured",loaded:false};
const collections={
 "camisas-atuais":{kicker:"CAMISAS COM LINKS CONFERIDOS",title:"CAMISAS",accent:"DA FIEL.",description:"Camisas de futebol para vestir a paixão pelo Corinthians: explore os modelos e escolha seu manto."},
 "casuais":{kicker:"ROUPAS PARA O DIA A DIA",title:"MODA",accent:"CASUAL.",description:"Camisetas, polos e moletons para levar o Timão para qualquer lugar."},
 "historicas":{kicker:"TRADIÇÃO QUE NÃO ACABA",title:"CAMISAS",accent:"HISTÓRICAS.",description:"Modelos retrô e homenagens às temporadas e momentos que marcaram a Fiel."},
 "souvenirs":{kicker:"PRESENTES PARA A FIEL",title:"SOUVENIRS",accent:"& ACESSÓRIOS.",description:"Copos, capinhas, bandeiras, itens para casa e presentes para torcedores."}
};

// Shared by cards and the catalog image check. No arbitrary remote origins.
function catalogPhotoSource(src){
 if(typeof src!=="string")return null;
 if(/^(?:\.\/|\/)assets\/produtos\/(?:SHP|ML|MST)-\d{3}\/[A-Za-z0-9_-]+\.webp$/.test(src))return src.replace(/^\./,"");
 if(/^https:\/\/http2\.mlstatic\.com\/D_[A-Za-z0-9_.-]+\.webp$/.test(src))return src;
 if(/^https:\/\/down-br\.img\.susercontent\.com\/file\/[A-Za-z0-9_-]+(?:@resize_w\d+_nl\.webp)?$/.test(src))return src;
 if(/^https:\/\/dcdn-us\.mitiendanube\.com\/stores\/003\/035\/067\/products\/[A-Za-z0-9_-]+\.webp$/.test(src))return src;
 return null;
}
function productPhotos(product){
 const candidates=[product.product_image,...(Array.isArray(product.images)?product.images:[])];
 return [...new Set(candidates.map(catalogPhotoSource).filter(Boolean))];
}
function productVisual(product){
 const photos=productPhotos(product);
 const art=make("div","shop-visual shop-visual-photo");
 const img=make("img","shop-product-image");
 img.alt=product.image_alt||"Foto do produto: "+product.product_name;
 img.loading="lazy";
 img.decoding="async";
 let next=0;
 function loadPhoto(){
   if(next<photos.length){img.src=photos[next++];return;}
   art.className="shop-visual shop-visual-unavailable";
   art.replaceChildren(make("span","visual-watermark","Não foi possível carregar a foto. Veja a ficha do produto."));
 }
 img.addEventListener("error",loadPhoto);
 art.append(img);
 loadPhoto();
 return art;
}

function validPriceSnapshot(product){
 const s=product.price_snapshot;
 const amount=s?.amount_brl??s?.pix_brl;
 if(!Number.isFinite(amount)||amount<=0||(s.range_max_brl!==undefined&&(!Number.isFinite(s.range_max_brl)||s.range_max_brl<amount))||(s.currency&&s.currency!=="BRL")||!/^\d{4}-\d{2}-\d{2}$/.test(s.observed_on||""))return false;
 const date=new Date(s.observed_on+"T00:00:00Z");
 return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===s.observed_on;
}
const isActiveProduct = product => isIdentified(product)&&!unavailable(product)&&product.hide_from_storefront!==true&&product.presentation!=="offer_only"&&validPriceSnapshot(product);
function snapshotDetails(product){
 const snapshot=product.price_snapshot;
 if(!validPriceSnapshot(product))return null;
 const amount=snapshot.amount_brl??snapshot.pix_brl;
 if(typeof amount!=="number")return null;
 let qualifier=snapshot.type||"";
 if(!qualifier&&snapshot.pix_brl!==undefined)qualifier="Pix na captura";
 if(qualifier==="menor preço da faixa")qualifier="menor valor entre variações";
 const wrap=make("div","shop-snapshot");
 wrap.append(make("strong","shop-snapshot-amount",money(amount)+(snapshot.range_max_brl!==undefined?" a "+money(snapshot.range_max_brl):"")));
 const observed=snapshot.observed_on.split("-").reverse().join("/");
 const market=isMantoProduct(product)?" · Manto Store":snapshot.currency==="BRL"&&product.marketplace==="mercado_livre"?" · Mercado Livre":snapshot.currency==="BRL"&&product.marketplace==="shopee"?" · Shopee":"";
 const description=make("span","shop-snapshot-label",(Array.isArray(product.offer_refs)&&product.offer_refs.length>1?"Menor referência entre "+product.offer_refs.length+" ofertas • ":"Preço de referência • ")+observed+market);
 if(qualifier)description.textContent+=" · "+qualifier;
 wrap.append(description);
 return wrap;
}
const reviewedProductRoutes=Object.freeze({"ML-022":"produtos/camiseta-casual-masculina-corinthians-preta-ml-022.html","SHP-012":"produtos/taca-dublin-corinthians-brasfoot-serie-ouro-400-ml-shp-012.html","MST-001":"produtos/camisa-corinthians-ii-26-27-versao-torcedor-replica-mst-001.html","MST-002":"produtos/camisa-corinthians-retro-batavo-preta-replica-mst-002.html","MST-003":"produtos/camisa-corinthians-retro-neo-quimica-branca-replica-mst-003.html","MST-004":"produtos/camisa-corinthians-retro-ronaldo-replica-mst-004.html","MST-005":"produtos/camisa-corinthians-retro-sao-jorge-replica-mst-005.html","MST-006":"produtos/camisa-corinthians-retro-suvinil-branca-replica-mst-006.html","MST-007":"produtos/camisa-corinthians-retro-suvinil-replica-mst-007.html","ML-001":"produtos/miniatura-neo-quimica-arena-corinthians-com-led-ml-001.html","ML-002":"produtos/camisa-corinthians-iii-2026-27-azul-com-gola-polo-ml-002.html","ML-006":"produtos/cropped-feminino-corinthians-rosa-e-branco-com-gola-polo-ml-006.html","ML-010":"produtos/camisa-corinthians-retro-preta-topper-pepsi-masculina-ml-010.html","ML-012":"produtos/camisa-corinthians-baby-look-feminina-branca-dry-com-recortes-ml-012.html","ML-016":"produtos/camiseta-corinthians-x-sabotage-oversized-preta-100-algodao-ml-016.html","ML-008":"produtos/camisa-corinthians-branca-e-preta-com-escudo-central-ml-008.html","ML-009":"produtos/camisa-corinthians-retro-pepsi-cola-branca-masculina-90-anos-ml-009.html","ML-013":"produtos/camisa-corinthians-ii-2026-27-preta-com-listras-brancas-ml-013.html","ML-014":"produtos/bone-corinthians-supercap-preto-aba-curva-ml-014.html","ML-018":"produtos/bola-de-futebol-corinthians-campo-society-preta-ml-018.html","SHP-003":"produtos/camisa-retro-corinthians-democracia-1982-masculina-shp-003.html"});
function productHref(product){if(Object.hasOwn(reviewedProductRoutes,product.id))return './'+reviewedProductRoutes[product.id];return './produtos/'+product.product_name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+product.id.toLowerCase()+'.html';}

function actualProductCard(product){
 const out=unavailable(product);
 const card=make("a","shop-card shop-card-link"+(out?" is-unavailable":""));
 card.href=productHref(product);
 card.dataset.code=product.id;
 card.setAttribute("aria-label","Ver detalhes de "+product.product_name);
 const media=make("div","shop-card-media");
 media.append(productVisual(product));
 media.append(make("span","shop-card-badge",out?"ESGOTADO NA CAPTURA":product.availability==="pending_new_link"?"LINK EM ATUALIZAÇÃO":Array.isArray(product.offer_refs)&&product.offer_refs.length>1?product.offer_refs.length+" OFERTAS":isMantoProduct(product)?"MANTO STORE":product.marketplace==="mercado_livre"?"MERCADO LIVRE":"SHOPEE"));
 const body=make("div","shop-card-body");
 body.append(make("span","shop-card-eyebrow",product.id+" · "+(collections[product.category_id]?.title||"SHOP FIEL")));
 body.append(make("h3","shop-card-title",product.product_name));
 const price=snapshotDetails(product);
 if(price)body.append(price);

 if(out)body.append(make("p","shop-stock-note","Produto esgotado na captura de 15/10/2026."));
 if(product.availability==="pending_new_link")body.append(make("p","shop-stock-note","Novo link de compra em preparação."));
 body.append(make("span","shop-card-action",Array.isArray(product.offer_refs)&&product.offer_refs.length>1?"COMPARAR "+product.offer_refs.length+" OFERTAS ↗":"VER DETALHES ↗"));
 card.append(media,body);
 return card;
}
function filteredProducts(){
 const source=state.items.filter(p=>p.category_id===state.category);
 const query=searchTerm(state.query).trim();
 let values=source.filter(p=>searchTerm((p.product_name||"")+" "+(p.id||"")+" "+(Array.isArray(p.search_aliases)?p.search_aliases.join(" "):"")).includes(query));
 if(state.sort==="az")values=values.sort((a,b)=>a.product_name.localeCompare(b.product_name,"pt-BR"));
 if(state.sort==="za")values=values.sort((a,b)=>b.product_name.localeCompare(a.product_name,"pt-BR"));
 if(state.sort==="featured")values=values.sort((a,b)=>Number(unavailable(a))-Number(unavailable(b)));
 return values;
}
function updateCategoryCounts(){
 const counts={
   "camisas-atuais":state.items.filter(p=>p.category_id==="camisas-atuais").length,
   "casuais":state.items.filter(p=>p.category_id==="casuais").length,
   "historicas":state.items.filter(p=>p.category_id==="historicas").length,
   "souvenirs":state.items.filter(p=>p.category_id==="souvenirs").length
 };
 document.querySelectorAll("[data-category-count]").forEach(node=>{
   const id=node.getAttribute("data-category-count");
   node.textContent=counts[id]+" "+(counts[id]===1?"PRODUTO":"PRODUTOS");
 });
}
function renderCollection(){
 const area=$("#featured-products"),empty=$("#collection-empty"),counter=$("#collection-count");
 if(!area)return;
 if(!state.loaded){
   area.replaceChildren(make("p","shop-loading","Carregando nossa seleção..."));
   empty.hidden=true;
   return;
 }
 const results=filteredProducts();
 counter.textContent=results.length+" "+(results.length===1?"item":"itens");
 area.replaceChildren(...results.map(actualProductCard));
 area.hidden=results.length===0;
 empty.hidden=results.length!==0;
 if(!results.length){
   $("#collection-empty-title").textContent=state.query?"Nenhum produto encontrado nesta coleção.":"Estamos preparando esta seleção.";
   $("#collection-empty-description").textContent=state.query?"Tente outro termo ou explore uma categoria diferente.":"Em breve, novos itens para a Fiel. Consulte nossas outras categorias.";
 }
}
function selectCollection(category){
 if(!collections[category])return;
 state.category=category;
 state.query="";
 state.sort="featured";
 $("#product-search").value="";
 $("#product-sort").value="featured";
 const selected=collections[category];
 $("#collection-kicker").textContent=selected.kicker;
 const heading=$("#collection-title");
 heading.replaceChildren(document.createTextNode(selected.title+" "),make("span","",selected.accent));
 $("#collection-description").textContent=selected.description;
 $("#catalog-disclaimer").textContent=category==="camisas-atuais"?
 "Camisas de vendedores identificados, incluindo réplicas descritas como tais. Preços de referência: confira o valor final, tamanho, estoque e procedência no anúncio.":
 "Valores de referência datados. Confira preço, disponibilidade, tamanhos e procedência no destino indicado. A Manto Store é identificada e seus links não geram comissão de afiliado.";
 $$("[data-category-target]").forEach(a=>{
   const active=a.dataset.categoryTarget===category;
   a.classList.toggle("is-selected",active);
   if(active)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");
 });
 renderCollection();
}
document.addEventListener("click",event=>{
 const nav=event.target.closest("[data-category-target]");
 if(nav)selectCollection(nav.dataset.categoryTarget);
});
$("#product-search").addEventListener("input",event=>{state.query=event.target.value;renderCollection();});
$("#product-sort").addEventListener("change",event=>{state.sort=event.target.value;renderCollection();});
$("#menu-button").addEventListener("click",()=>{
 const menu=$("#mobile-nav");
 menu.hidden=!menu.hidden;
 $("#menu-button").setAttribute("aria-expanded",String(!menu.hidden));
});
$("#mobile-nav").addEventListener("click",event=>{
 if(event.target.closest("a")){
   $("#mobile-nav").hidden=true;
   $("#menu-button").setAttribute("aria-expanded","false");
 }
});
$("#year").textContent=new Date().getFullYear();

async function init(){
 try{
   const payloads=await Promise.all(["./data/shopee-links-pendentes.json","./data/mercado-livre-links-pendentes.json","./data/manto-store.json"].map(async path=>{try{const response=await fetch(path,{cache:"no-store"});if(!response.ok)throw Error("Não foi possível carregar o catálogo.");const payload=await response.json();if(path.endsWith("/manto-store.json"))return {links:Array.isArray(payload.links)?payload.links.filter(isMantoProduct):[]};return payload;}catch(error){if(path.endsWith("/manto-store.json"))return {links:[]};throw error;}}));
   state.items=payloads.flatMap(catalog=>catalog.links||[]).filter(isActiveProduct);
   state.loaded=true;
   updateCategoryCounts();
   const requestedCategory=new URLSearchParams(window.location.search).get("categoria");
   selectCollection(requestedCategory&&collections[requestedCategory]?requestedCategory:"casuais");
 }catch(error){
   console.error(error);
   state.loaded=true;
   $("#featured-products").replaceChildren(make("p","shop-error","Não foi possível carregar a seleção agora. Atualize a página para tentar novamente."));
   $("#collection-count").textContent="Indisponível";
 }
}
init();
