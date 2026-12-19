export type AutofillLine={product_id:string|null;original_item_name:string;buy_price_per_piece:number|string|null;expected_sell_price_per_piece:number|string|null};
export type AutofillDelivery={delivery_date:string;created_at?:string|null;delivery_lines:AutofillLine[]};
export type AutofillNameMerge={canonical_name:string;alias_name:string};
export type PriceDraft={product:string;name:string;buy:string;sell:string;priceEdited?:boolean};
export type PreviousPrices={buy:string;sell:string};
const normalize=(v:string)=>v.trim().replace(/\\s+/g," ").toLocaleLowerCase();
function aliasesFor(name:string,merges:AutofillNameMerge[]){const set=new Set([normalize(name)]);let changed=true;while(changed){changed=false;for(const m of merges){const a=normalize(m.canonical_name),b=normalize(m.alias_name);if(set.has(a)&&!set.has(b)){set.add(b);changed=true}if(set.has(b)&&!set.has(a)){set.add(a);changed=true}}}return set}
export function findLatestPrices(deliveries:AutofillDelivery[],target:{name:string;productId?:string|null},merges:AutofillNameMerge[]=[]):PreviousPrices|null{
 if(!target.name.trim())return null;const names=aliasesFor(target.name,merges),id=target.productId||null;
 const sorted=[...deliveries].sort((a,b)=>b.delivery_date.localeCompare(a.delivery_date)||String(b.created_at??"").localeCompare(String(a.created_at??"")));
 for(const d of sorted){const lines=d.delivery_lines||[];for(let i=lines.length-1;i>=0;i--){const line=lines[i];if((!!id&&line.product_id===id)||names.has(normalize(line.original_item_name||"")))return {buy:line.buy_price_per_piece==null?"":String(line.buy_price_per_piece),sell:line.expected_sell_price_per_piece==null?"":String(line.expected_sell_price_per_piece)}}}return null;
}
export function applyNameChange<T extends PriceDraft>(row:T,name:string,productId:string,deliveries:AutofillDelivery[],merges:AutofillNameMerge[],autofill:boolean):T{
 const next={...row,name,product:productId};if(!autofill||row.priceEdited)return next;const prices=findLatestPrices(deliveries,{name,productId},merges);return {...next,buy:prices?.buy??"",sell:prices?.sell??""};
}
export function refreshAutofill<T extends PriceDraft>(rows:T[],deliveries:AutofillDelivery[],merges:AutofillNameMerge[]):T[]{
 return rows.map(row=>{if(row.priceEdited||!row.name.trim())return row;const p=findLatestPrices(deliveries,{name:row.name,productId:row.product},merges);const buy=p?.buy??"",sell=p?.sell??"";return buy===row.buy&&sell===row.sell?row:{...row,buy,sell}});
}