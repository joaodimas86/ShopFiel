import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
export const productCatalog=['shopee-links-pendentes','mercado-livre-links-pendentes','manto-store'].flatMap(n=>JSON.parse(read('data/'+n+'.json')).links);
const priceText=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\s/g,' ');
export function visibleOffers(product,html){
 if(!product || product.status!=='identified' || product.id==='SHP-006')return []; // Destination is a different item; retain the editorial listing.
 const result=[];
 for(const o of [product,...(product.additional_offers||[])]){
  const p=o.price_snapshot;
  if(!['available','not_verified',null].includes(o.availability) || !p || !(Number.isFinite(p.amount_brl)&&p.amount_brl>0) || !/^\d{4}-\d{2}-\d{2}$/.test(p.observed_on||'') || (p.currency&&p.currency!=='BRL') || p.range_max_brl || p.pix_brl===p.amount_brl || (p.source_url && p.source_url!==o.url))continue;
  if(!/^https:\/\/(?:s\.shopee\.com\.br|meli\.la|mantostore\.net)\//.test(o.url||''))continue;
  const anchors=[...html.matchAll(/<a\b[^>]*class="[^"]*\bpd-buy-cta\b[^"]*"[^>]*>/g)];
  const i=anchors.findIndex(a=>a[0].includes('href="'+o.url.replaceAll('&','&amp;')+'"'));
  if(i<0)continue;
  const before=html.slice(i?anchors[i-1].index+anchors[i-1][0].length:0,anchors[i].index);
  const paragraph=[...before.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].at(-1)?.[1];
  if(!paragraph)continue;
  const shown=paragraph.replace(/<[^>]+>/g,'').replace(/&nbsp;|&#160;|\s/g,' ');
  if(!shown.includes(priceText(p.amount_brl))||/a partir de|mediante cupom|exclusiv[oa] no pix/i.test(shown))continue;
  const variant=product.id==='ML-022' ? (o===product?'Preta, tamanho GG':'Bege, tamanho G') : p.type==='sem personalização'&&p.personalized_brl?'Sem personalização':undefined;
  result.push({'@type':'Offer',url:o.url,price:p.amount_brl,priceCurrency:'BRL',...(variant?{name:variant}:{})});
 }
 return result;
}
export function syncProductSnippet(html,product){
 const offers=visibleOffers(product,html);
 let found=false;
 const output=html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g,(full,start,value,end)=>{
  const nodes=JSON.parse(value);
  const list=Array.isArray(nodes)?nodes:[nodes];
  if(!list.some(n=>n['@type']==='Product'))return full;
  const updated=list.flatMap(n=>{
   if(n['@type']!=='Product')return [n];
   if(found)throw Error(product.id+' tem Product duplicado');
   found=true;
   if(!offers.length)return [];
   return [{...n,offers:offers.length===1?offers[0]:offers}];
  });
  if(!updated.length)return '';
  return start+JSON.stringify(Array.isArray(nodes)?updated:updated[0]).replace(/</g,'\\u003c')+end;
 });
 if(found || !offers.length)return output;
 const canonical=/<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
 const image=/<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
 if(!canonical || !image || !product.product_name)throw Error(product.id+" sem metadados para Product");
 const node={"@context":"https://schema.org","@type":"Product","@id":canonical+"#produto",name:product.product_name,image:[image],sku:product.id,url:canonical,offers:offers.length===1?offers[0]:offers};
 return output.replace("</head>",()=>'<script type="application/ld+json">'+JSON.stringify(node).replace(/</g,"\\u003c")+'</script></head>');
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const rows=new Map(productCatalog.map(p=>[p.id,p]));
 const files=fs.readdirSync(path.join(root,'produtos')).filter(f=>f.endsWith('.html'));
 for(const f of files){
  const html=read('produtos/'+f);
  const id=/-((?:shp|ml|mst)-\d+)\.html$/i.exec(f)?.[1]?.toUpperCase();
  if(!id||!rows.has(id))continue;
  const next=syncProductSnippet(html,rows.get(id));
  if(next!==html)fs.writeFileSync(path.join(root,'produtos',f),next);
 }
}
