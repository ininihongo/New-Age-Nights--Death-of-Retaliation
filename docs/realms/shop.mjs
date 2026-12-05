import {COMMODITIES,display} from './rules.mjs';

const shopSides=['buy','sell'];
const shopItems=new Set(COMMODITIES.filter(k=>k!=='gold'));
const shopObject=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const shopOwn=(o,k)=>shopObject(o)&&Object.hasOwn(o,k)?o[k]:undefined;
const shopCount=(o,k)=>{const n=shopOwn(o,k);return Number.isSafeInteger(n)&&n>0?n:0;};
const shopError=message=>({ok:false,message});
const shopSet=(o,k,n)=>{if(n>0)o[k]=n;else delete o[k];};
export const SHOP_STACK_LIMIT=500;
export function newShopDraft(){return {buy:{},sell:{}};}

// Validate the draft against authoritative holdings before any subtraction.
// Gold settles net so a sale can help pay for purchases in the same basket.
export function inspectRealmShop(stock,pack,draft,price,quotes=null){
 if(!shopObject(stock)||!shopObject(pack)||!shopObject(draft))return shopError('The trading counter is unavailable.');
 let bought=0,sold=0,cost=0,credit=0;
 const order=newShopDraft(),bill=newShopDraft();
 for(const side of shopSides){
  const entries=shopOwn(draft,side);
  if(!shopObject(entries))return shopError('The basket is not valid.');
  for(const [item,count] of Object.entries(entries)){
   if(!shopItems.has(item)||!Number.isSafeInteger(count)||count<1||count>SHOP_STACK_LIMIT)return shopError('Choose valid stacks of 1–500 trade goods.');
   if(side==='sell'&&shopOwn(order.buy,item))return shopError('Choose one direction for each item.');
   const rate=price(item,side);
   if(!Number.isSafeInteger(rate)||rate<1||!Number.isSafeInteger(rate*count))return shopError('A price at this counter is not available.');
   if(quotes&&shopOwn(shopOwn(quotes,side),item)!==rate)return shopError('Prices changed. Review the basket and refresh its prices.');
   order[side][item]=count;bill[side][item]=rate;
   const origin=side==='buy'?stock:pack, destination=side==='buy'?pack:stock;
   if(shopCount(origin,item)<count)return shopError('There is no longer enough '+display(item).toLowerCase()+' on the '+(side==='buy'?'merchant’s shelf.':'pack side.'));
   if(!Number.isSafeInteger(shopCount(destination,item)+count))return shopError('That stack cannot hold more.');
   if(side==='buy'){bought+=count;cost+=rate*count;}else{sold+=count;credit+=rate*count;}
  }
 }
 if(!bought&&!sold)return shopError('Move a stack across to start a basket.');
 const packGold=shopCount(pack,'gold'),shopGold=shopCount(stock,'gold'),net=cost-credit;
 if(!Number.isSafeInteger(cost)||!Number.isSafeInteger(credit)||!Number.isSafeInteger(packGold-net)||!Number.isSafeInteger(shopGold+net))return shopError('This basket is too large.');
 if(net>packGold)return shopError('You need '+(net-packGold)+' more gold.');
 if(-net>shopGold)return shopError('The merchant needs '+(-net-shopGold)+' more gold.');
 return {ok:true,bought,sold,cost,credit,net,order,bill,packGold,shopGold};
}

export function realmShopStock(s,p,id){
 if(typeof id!=='string'||id.length>100)return null;
 const market=shopOwn(s.known,id),stock=market?.stock;
 if(!shopObject(stock)||!(p.hp>0))return null;
 if(s.directed){
  const room=shopOwn(s.buildings,p.inside),town=shopOwn(s.director?.towns,id);
  if(!town||!(room?.hp>0)||room.type!=='market'||room.flag!==town.flag)return null;
 }else if(!(Math.hypot(p.x-market.x,p.y-market.y)<=4))return null;
 return stock;
}

export function checkoutRealmShop(s,p,a,price,canFit=()=>true){
 const stock=realmShopStock(s,p,a.id);
 if(s.localDialogue&&['buy','sell'].some(side=>shopOwn(shopOwn(a.draft,side),'lockpick')!==undefined))
  return shopError('Lockpicks are sold at stocked market stalls, not this counter.');
 if(!stock)return shopError('Enter the correct market before trading.');
 if(!shopObject(a.quote))return shopError('Review the current prices before purchasing.');
 const result=inspectRealmShop(stock,p.pack,a.draft,(k,side)=>price(s,k,side),a.quote);
 if(!result.ok)return result;
 const {order,bought,sold,net,packGold,shopGold}=result;
 if(!canFit(bought-sold))return shopError('That basket would overfill your pack. Sell or store items first.');
 for(const side of shopSides)for(const [item,count] of Object.entries(order[side])){
  const origin=side==='buy'?stock:p.pack,destination=side==='buy'?p.pack:stock;
  shopSet(origin,item,shopCount(origin,item)-count);
  shopSet(destination,item,shopCount(destination,item)+count);
  if(side==='sell'&&!shopCount(p.pack,item)){
   if(p.weapon===item&&p.gearItems?.[p.gearEquipped?.weapon]?.kind!==item)p.weapon=null;
   if(p.armor===item&&p.gearItems?.[p.gearEquipped?.armor]?.kind!==item)p.armor=null;
   if(p.quality)delete p.quality[item];
  }
 }
 shopSet(p.pack,'gold',packGold-net);
 shopSet(stock,'gold',shopGold+net);
 return {ok:true,message:[bought?'Bought '+bought+' item'+(bought===1?'':'s'):null,sold?'sold '+sold+' item'+(sold===1?'':'s'):null].filter(Boolean).join(' and ').replace(/^./,s=>s.toUpperCase())+
  (net>0?' · paid '+net+' gold.':net<0?' · received '+(-net)+' gold.':' · no gold exchanged.')};
}
