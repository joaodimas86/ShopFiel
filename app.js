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

const listingPhotoById=Object.freeze({
 "MST-001":"https://dcdn-us.mitiendanube.com/stores/003/035/067/products/corinthians-ii-foto-505d862358e877436317958041357931-1024-1024.webp",
 "MST-002":"https://dcdn-us.mitiendanube.com/stores/003/035/067/products/corinthians-retro-batavo-preta-foto-556060860c541c67de17958132164031-1024-1024.webp",
 "MST-003":"https://dcdn-us.mitiendanube.com/stores/003/035/067/products/corinthians-retro-neo-quimica-branca-foto-77fc3a3516d80922ce17958156151619-1024-1024.webp",
 "MST-004":"https://dcdn-us.mitiendanube.com/stores/003/035/067/products/corinthians-retro-ronaldo-foto-8bf35ecf81c172e1b117958133454746-1024-1024.webp",
 "MST-005":"https://dcdn-us.mitiendanube.com/stores/003/035/067/products/corinthians-retro-sao-jorge-foto-1462a97090413cd1e917958132581454-1024-1024.webp",
 "MST-006":"https://dcdn-us.mitiendanube.com/stores/003/035/067/products/corinthians-retro-suvinil-branca-foto-d846505431df4736d317958155711459-1024-1024.webp",
 "MST-007":"https://dcdn-us.mitiendanube.com/stores/003/035/067/products/corinthians-retro-suvinil-foto-b47edaa6b2469cdca417958131571872-1024-1024.webp",
 "ML-028":"https://http2.mlstatic.com/D_Q_NP_2X_854253-MLB110037494672_042026-V.webp",
 "ML-029":"https://http2.mlstatic.com/D_Q_NP_2X_879407-MLB111906025096_062026-V.webp",
 "ML-030":"https://http2.mlstatic.com/D_Q_NP_2X_661531-MLB115136263025_072026-V.webp",
 "ML-031":"https://http2.mlstatic.com/D_Q_NP_2X_822201-MLB118576172098_102026-V.webp",
 "SHP-032":"https://down-br.img.susercontent.com/file/sg-11134201-8259q-ms8xwmxg696ue9@resize_w450_nl.webp",
 "SHP-033":"https://down-br.img.susercontent.com/file/br-11134207-7r98o-m3c5zha2eti306@resize_w450_nl.webp",
 "SHP-034":"https://down-br.img.susercontent.com/file/sg-11134201-825au-mvkelmbnw45hcc@resize_w450_nl.webp",
 "SHP-035":"https://down-br.img.susercontent.com/file/br-11134207-820lb-mt0css43w1s561@resize_w450_nl.webp",
 "ML-022":"https://http2.mlstatic.com/D_Q_NP_2X_877454-MLA123361425263_122026-V.webp",
 "ML-023":"https://http2.mlstatic.com/D_Q_NP_2X_911960-MLB119454162081_102026-V-agasalho-infantil-blusa-corinthians-conjunto-juvenil-e-calca.webp",
 "ML-024":"https://http2.mlstatic.com/D_Q_NP_2X_625888-MLB111906025176_062026-V.webp",
 "ML-025":"https://http2.mlstatic.com/D_Q_NP_2X_905218-MLB116824180053_082026-V.webp",
 "ML-026":"https://http2.mlstatic.com/D_Q_NP_2X_877828-MLB117108045104_102026-V.webp",
 "ML-027":"https://http2.mlstatic.com/D_Q_NP_2X_632541-MLB113914664125_062026-V.webp",
 "SHP-027":"https://down-br.img.susercontent.com/file/br-11134207-820lx-mwvxqofobnk220@resize_w450_nl.webp",
 "SHP-028":"https://down-br.img.susercontent.com/file/br-11134207-820m8-mmhsmpicb287a2",
 "SHP-029":"https://down-br.img.susercontent.com/file/br-11134207-820m8-mwucokhk8uf447",
 "SHP-030":"https://down-br.img.susercontent.com/file/br-11134207-820mb-mtpea7uwui9v94",
 "SHP-031":"https://down-br.img.susercontent.com/file/sg-11134201-8259r-mvph725ejvgh8e",
 "SHP-026":"https://down-br.img.susercontent.com/file/br-11134207-81ztc-mjq4jgdcwutf97@resize_w450_nl.webp",
 "SHP-012":"https://down-br.img.susercontent.com/file/sg-11134201-8257s-mt7bz0ecxc7d29@resize_w450_nl.webp",
 "SHP-003":"https://down-br.img.susercontent.com/file/br-11134207-7r98o-m1o5ab9epn9k76",
 "ML-018":"https://http2.mlstatic.com/D_Q_NP_2X_678777-MLB105892736634_022026-V.webp",
 "ML-013":"https://http2.mlstatic.com/D_Q_NP_2X_772133-MLB117823113527_092026-V-camisas-de-futebol-corinthians-202627-masculino-torcedor.webp",
 "ML-014":"https://http2.mlstatic.com/D_Q_NP_2X_755274-MLB110381023123_042026-V.webp",
 "ML-009":"https://http2.mlstatic.com/D_Q_NP_2X_914765-MLB123486674969_122026-V.webp",
 "ML-008":"https://http2.mlstatic.com/D_Q_NP_2X_878941-MLB108944499545_032026-V-camisa-corinthians-branca-e-preta-2526-promoco.webp",
 "ML-001":"https://http2.mlstatic.com/D_Q_NP_2X_762861-MLB113884264505_062026-V.webp",
 "ML-002":"https://http2.mlstatic.com/D_Q_NP_2X_749908-MLB118920008679_102026-V.webp",
 "ML-006":"https://http2.mlstatic.com/D_Q_NP_2X_772583-MLB117071566195_092026-V.webp",
 "ML-010":"https://http2.mlstatic.com/D_Q_NP_2X_848972-MLB115250727217_072026-V.webp",
 "ML-012":"https://http2.mlstatic.com/D_Q_NP_2X_860766-MLB106132650558_022026-V.webp",
 "ML-016":"https://http2.mlstatic.com/D_Q_NP_2X_715463-MLB117415259761_092026-V.webp",
 "ML-019":"https://http2.mlstatic.com/D_Q_NP_2X_844121-MLB69710278355_052023-V.webp",
 "ML-020":"https://http2.mlstatic.com/D_Q_NP_2X_970653-MLA99561449202_122025-V.webp",
 "ML-021":"https://http2.mlstatic.com/D_Q_NP_2X_825605-MLA99961089125_112025-V.webp"
});

function productVisual(product,season){
 const photos=Array.isArray(product.images)?product.images.filter(src=>typeof src==="string"&&(/^\.\/assets\/produtos\/(?:SHP|ML)-\d{3}\/[A-Za-z0-9_-]+\.webp$/.test(src)||src===listingPhotoById[product.id])):[];
 if(photos.length){
   const art=make("div","shop-visual shop-visual-photo");
   const img=make("img","shop-product-image");
   img.src=photos[0];
   img.alt=listingPhotoById[product.id]&&product.image_alt?product.image_alt:"Foto do produto: "+(product.product_name||product.name||"Shop Fiel");
   img.loading="lazy";
   img.decoding="async";
   img.addEventListener("error",()=>art.replaceWith(productVisual({...product,images:[],image_unavailable:listingPhotoById[product.id]?true:product.image_unavailable},season)),{once:true});
   art.append(img);
   return art;
 }
 const name=searchTerm(product.product_name||product.name||"");
 if(product.image_unavailable===true){
   const placeholder=make("div","shop-visual");
   placeholder.append(make("span","visual-watermark","Veja as fotos no anúncio"));
   return placeholder;
 }
 const category=season?"camisas-atuais":product.category_id;
 let kind="shirt";
 if(/moletom|casaco|blusa de frio/.test(name))kind="hoodie";
 else if(/polo/.test(name))kind="polo";
 else if(/copo|taca|taça|caneca/.test(name))kind="cup";
 else if(/capa|capinha|celular/.test(name))kind="phone";
 else if(/bandeira/.test(name))kind="flag";
 else if(/chinelo/.test(name))kind="slide";
 else if(/cobertor|manta/.test(name))kind="blanket";
 else if(/churrasco|faca|tabua|tábua|garfo/.test(name))kind="knife";
 const art=make("div","shop-visual");
 art.setAttribute("role","img");
 art.setAttribute("aria-label","Ilustração genérica; não é fotografia do produto.");
 art.dataset.kind=kind;
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 260 285");
 svg.setAttribute("aria-hidden","true");
 const shapes={
 shirt:'<path d="M69 73 104 52l16 6h20l16-6 35 21 32 41-29 26-19-17v115H85V123l-19 17-29-26Z" fill="#eaeae8" stroke="#333" stroke-width="3"/><path d="M112 57q18 25 36 0" fill="none" stroke="#333" stroke-width="4"/><path d="M92 85v143m19-158v158m38-158v158m20-143v143" stroke="#222" stroke-opacity=".27" stroke-width="10"/>',
 polo:'<path d="M72 75l32-23 18 8h16l18-8 32 23 29 42-29 22-16-15v114H88V124l-16 15-29-22Z" fill="#ededeb" stroke="#222" stroke-width="3"/><path d="m104 54 25 32 27-32-13 42-13-10-14 10Z" fill="#333"/><path d="M130 86v50" stroke="#222" stroke-width="3"/><circle cx="135" cy="109" r="2.5" fill="#222"/>',
 hoodie:'<path d="M86 74 103 45h55l18 29 39 37-26 32-20-18v115H91V125l-20 18-26-32Z" fill="#dededb" stroke="#222" stroke-width="3"/><path d="M103 45c-7 29 5 50 27 64 23-14 36-36 28-64-9-12-43-12-55 0Z" fill="#888" stroke="#222" stroke-width="3"/><path d="M112 174h36l9 44h-54Z" fill="none" stroke="#222" stroke-width="3"/>',
 cup:'<path d="M100 54h66l-10 158c-2 30-44 30-46 0Z" fill="#eee" stroke="#222" stroke-width="4"/><path d="M100 79h66" stroke="#777" stroke-width="7"/><path d="M112 194h42m-25 42v17m-35 4h71" stroke="#222" stroke-width="4" fill="none"/><path d="M114 108h38" stroke="#222" stroke-width="2"/><text x="132" y="157" font-size="25" font-weight="900" text-anchor="middle" fill="#222">FS</text>',
 phone:'<rect x="85" y="35" width="92" height="215" rx="17" fill="#2b2b2b" stroke="#999" stroke-width="5"/><rect x="94" y="54" width="76" height="180" rx="6" fill="#555"/><circle cx="109" cy="76" r="10" fill="#111" stroke="#bbb" stroke-width="2"/><circle cx="133" cy="76" r="10" fill="#111" stroke="#bbb" stroke-width="2"/><text x="131" y="170" font-size="37" font-weight="900" text-anchor="middle" fill="#eee">FS</text>',
 flag:'<path d="M68 29v235" stroke="#333" stroke-width="7"/><path d="M72 39q31-14 61 0t67 0v160q-33 14-67 0t-61 0Z" fill="#ddd" stroke="#333" stroke-width="3"/><path d="M104 32v167m63-165v165" stroke="#303030" stroke-width="27" opacity=".85"/>',
 slide:'<path d="M60 164q30 0 74 11l62 19q10 8 5 21-3 9-21 12H80q-20 0-33-15-7-13 13-48Z" fill="#333" stroke="#888" stroke-width="4"/><path d="M68 155q57-49 107-7l17 42q-45-31-118-6Z" fill="#ccc" stroke="#333" stroke-width="4"/><text x="125" y="173" font-size="24" font-weight="900" text-anchor="middle" fill="#222">FS</text>',
 blanket:'<path d="M66 58h137v168H66Z" fill="#eee" stroke="#222" stroke-width="4"/><path d="M91 58h28v168H91zm65 0h28v168h-28z" fill="#292929"/><path d="M67 227q60-11 136 0" fill="none" stroke="#555" stroke-width="4"/><text x="140" y="155" font-size="23" font-weight="900" text-anchor="middle" fill="#ccc">FIEL</text>',
 knife:'<path d="M50 209 167 86q31-30 44-9 9 15-19 39L75 229q-10 8-20-2t-5-18Z" fill="#ededed" stroke="#222" stroke-width="4"/><path d="M50 210 104 160" stroke="#252525" stroke-width="17" stroke-linecap="round"/><rect x="55" y="52" width="157" height="11" rx="5" fill="#555"/><path d="M63 66v83m133-83v64" stroke="#aaa" stroke-width="5"/>'
 };
 svg.innerHTML=shapes[kind];
 art.append(svg);
 art.append(make("span","visual-watermark",category==="souvenirs"?"PARA PRESENTEAR":"DE TORCEDOR PARA TORCEDOR"));
 return art;
}

function validPriceSnapshot(product){
 const s=product.price_snapshot;
 const amount=s?.amount_brl??s?.pix_brl;
 if(!Number.isFinite(amount)||amount<=0||(s.range_max_brl!==undefined&&(!Number.isFinite(s.range_max_brl)||s.range_max_brl<amount))||(s.currency&&s.currency!=="BRL")||!/^\d{4}-\d{2}-\d{2}$/.test(s.observed_on||""))return false;
 const date=new Date(s.observed_on+"T00:00:00Z");
 return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===s.observed_on;
}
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
 media.append(productVisual(product,false));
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
   state.items=payloads.flatMap(catalog=>catalog.links||[]).filter(p=>isIdentified(p)&&!unavailable(p)&&p.hide_from_storefront!==true&&p.presentation!=="offer_only"&&validPriceSnapshot(p));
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
