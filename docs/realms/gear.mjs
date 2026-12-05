import {GEAR} from './rules.mjs';
import {hash,realmCost} from './world.mjs';

export const GEAR_RARITIES=['Common','Fine','Rare','Epic','Master'];
export const GEAR_PARTS=Object.fromEntries(Object.entries({
 stave:['Staff shaft',{wood:2},'agility'],
 wrap:['Bound grip',{wood:1,fiber:1},'agility'],
 haft:['Hardwood haft',{wood:2},'strength'],
 axeHead:['Axe head',{ore:2},'strength'],
 blade:['Forged blade',{ore:2},'strength'],
 guard:['Guard and pommel',{ore:1},'endurance'],
 knuckles:['Knuckle plates',{ore:2},'endurance'],
 limb:['Bow limbs',{wood:3},'agility'],
 string:['Bowstring',{fiber:2},'agility'],
 stock:['Crossbow stock',{wood:2},'perception'],
 latch:['Trigger assembly',{ore:2},'perception'],
 frame:['Ballista frame',{wood:6,ore:2},'strength'],
 windlass:['Winding mechanism',{wood:2,ore:3,fiber:1},'perception'],
 focus:['Crystal focus',{crystal:1},'intelligence'],
 greaterFocus:['Runed crystal cluster',{crystal:2},'intelligence'],
 binding:['Book binding',{fiber:3,ore:1},'intelligence'],
 leaves:['Inscribed leaves',{fiber:3,crystal:1},'intelligence'],
 mail:['Riveted mail panels',{ore:4},'endurance'],
 buckles:['Fitted buckles',{ore:1,fiber:1},'endurance'],
 lining:['Padded lining',{fiber:2},'endurance'],
 hide:['Supple hide panels',{fiber:4,wood:1},'agility'],
 cloth:['Runespun cloth',{fiber:4},'intelligence'],
 thread:['Enchanted embroidery',{fiber:2,crystal:2},'intelligence'],
 pickHead:['Miner’s pick head',{ore:2},'strength'],
 shovelHead:['Shovel blade',{ore:1},'endurance']
}).map(([kind,[name,cost,stat]])=>[kind,{name,cost,stat}]));

export const GEAR_BLUEPRINTS=Object.fromEntries(Object.entries({
 quarterstaff:['stave','wrap'], axe:['axeHead','haft','wrap'], sword:['blade','guard','wrap'],gauntlet:['knuckles','wrap'],
 bow:['limb','string','wrap'],crossbow:['stock','limb','latch','string'],ballista:['frame','limb','windlass','string'],
 wand:['stave','focus'],spellstaff:['stave','greaterFocus','wrap'],book:['binding','leaves','focus'],
 armor:['mail','lining','buckles'],leathers:['hide','lining','wrap'],robes:['cloth','thread','lining'],
 hatchet:['axeHead','haft'],pick:['pickHead','haft'],shovel:['shovelHead','haft']
}).map(([kind,slots])=>[kind,{name:GEAR[kind].name,slot:GEAR[kind].slot,slots}]));

export const GEAR_RUNES={
 ember:{name:'Ember rune',cost:{crystal:1,ore:1},slot:'weapon',description:'+3 damage'},
 reach:{name:'Horizon rune',cost:{crystal:1,fiber:2},slot:'weapon',description:'Extends the weapon’s reach'},
 ward:{name:'Ward rune',cost:{crystal:1,ore:1},slot:'armor',description:'+2 defense'},
 temper:{name:'Temper rune',cost:{ore:2,crystal:1},slot:'any',description:'+18 maximum durability'},
 harvest:{name:'Prospector rune',cost:{crystal:1,stone:3},slot:'tool',description:'+1 resource yield; further reduces digging stamina for shovels'}
};

const gearOwn=(o,k)=>typeof k==='string'&&o!=null&&Object.hasOwn(o,k)?o[k]:null;
const gearClamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const gearRound=v=>Math.round(v*10)/10;
const gearRoll=(s,serial,kind,salt)=>hash(s.seed,serial,[...kind].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),0),salt);
const gearThings=o=>Object.entries(o??{}).filter(([,n])=>typeof n==='number'&&n>0);
const GEAR_PACK_LIMIT=100;
const GEAR_PART_LIMIT=200;

export function generateGearPart(kind,rarity,roll=.5,id=''){
 if(!gearOwn(GEAR_PARTS,kind)||!Number.isInteger(rarity)||rarity<0||rarity>=GEAR_RARITIES.length||!Number.isFinite(roll))return null;
 const v=gearClamp(roll,0,1);
 return {id,kind,rarity,potency:gearRound(1+rarity*1.75+v*.9),durability:12+rarity*7+Math.floor(v*6)};
}
export function gearCraftRank(p,part){
 const def=gearOwn(GEAR_PARTS,part);if(!def)return 0;
 const practice=p.gearSkills?.[part]??0,stat=Math.min(10,p.stats?.[def.stat]??1);
 return Math.min(10,Math.floor((stat-1)*.68)+Math.floor(practice/3));
}
function partRarity(rank,roll){
 if(rank>=7&&roll<.10+(rank-7)*.14)return 4;
 if(rank>=5&&roll<.25+(rank-5)*.078)return 3;
 if(rank>=3&&roll<.42+(rank-3)*.067)return 2;
 return roll<.20+rank*.11?1:0;
}
const GEAR_REFINED_PARTS={
 blade:{ironBar:1},axeHead:{ironBar:1},guard:{ironFittings:1},knuckles:{ironBar:1},
 latch:{ironFittings:1},pickHead:{ironBar:1},shovelHead:{ironBar:1},mail:{ironBar:2},
 lining:{cloth:1},hide:{leather:2},cloth:{dyedCloth:2},string:{yarn:1},wrap:{strap:1},
 buckles:{ironFittings:1,strap:1},haft:{plank:2},stave:{plank:2},stock:{plank:2}
};
export function gearRefinedPartCost(part){return gearOwn(GEAR_REFINED_PARTS,part);}
export function gearCommissionCost(s,kind){
 const d=gearOwn(GEAR_BLUEPRINTS,kind);if(!d)return null;
 const out={};for(const part of d.slots)
  for(const [k,n] of Object.entries(realmCost(s,GEAR_PARTS[part].cost,'gearCost')))out[k]=(out[k]??0)+n;
 return out;
}
function baseDurability(parts){
 return 16+parts.reduce((n,p)=>n+p.durability,0);
}
function validRunes(item){
 return Array.isArray(item?.sockets)?item.sockets.filter(r=>gearOwn(GEAR_RUNES,r)): [];
}
export function gearStats(item){
 const g=gearOwn(GEAR,item?.kind);
 if(!g||!item.parts?.length)return null;
 const mean=item.parts.reduce((n,p)=>n+p.potency,0)/item.parts.length;
 const runes=validRunes(item);
 const wear=gearClamp(item.durability/item.maxDurability,0,1),working=wear>0;
 const penalty=wear<.25?.76:wear<.55?.90:1;
 const extra=k=>runes.filter(v=>v===k).length;
 return {
  damage:g.damage&&working?gearRound((g.damage+Math.max(0,mean-1)*1.25+extra('ember')*3)*penalty):0,
  defense:g.defense&&working?gearRound((g.defense+Math.max(0,mean-1)*.52+extra('ward')*2)*penalty):0,
  reach:g.range&&working?gearRound(g.range+Math.max(0,mean-1)*.045+
   extra('reach')*(g.line==='melee'?.18:1.3)):0,
  yield:g.slot==='tool'&&working?1+Math.floor(mean/2.5*penalty)+extra('harvest'):0,
  condition:Math.round(wear*100),maxDurability:item.maxDurability,durability:item.durability
 };
}
export function gearBuild(kind,parts,id){
 const def=gearOwn(GEAR_BLUEPRINTS,kind);
 if(!def||!Array.isArray(parts)||parts.length!==def.slots.length||new Set(parts.map(p=>p?.id)).size!==parts.length||
    parts.some((p,i)=>p?.kind!==def.slots[i]))return null;
 const rarity=Math.floor(parts.reduce((a,p)=>a+p.rarity,0)/parts.length+1e-6);
 const sockets=Array(1+Number(rarity>=2)+Number(rarity>=3)).fill(null),maxDurability=baseDurability(parts);
 return {id,kind,rarity,parts:parts.map(p=>({...p})),durability:maxDurability,maxDurability,sockets};
}
export function gearEquippedItem(p,slot){
 const entry=gearOwn(p.gearItems,p.gearEquipped?.[slot]);
 return entry&&(slot==='weapon'||slot==='armor'?p[slot]===entry.kind:slot===entry.kind)?entry:null;
}
export function gearWear(item,n=1){
 if(!item||!(item.durability>0))return false;
 item.durability=Math.max(0,item.durability-n);
 return item.durability===0;
}
function gearPay(p,cost){
 const list=gearThings(cost);
 if(list.some(([k,n])=>!(p.pack[k]>=n)))return false;
 for(const [k,n] of list){p.pack[k]-=n;if(p.pack[k]===0)delete p.pack[k];}
 return true;
}
function gearId(s){
 let id;
 do{id='gear-'+s.seed+'-'+(++s.serial);}
 while(Object.values(s.players??{}).some(p=>gearOwn(p.gearItems,id)||gearOwn(p.gearParts,id))||
  Object.values(s.ballistae??{}).some(b=>b.gearItem?.id===id));
 return id;
}
const gearBad=error=>({ok:false,message:error});
const gearGood=(message,xp=0)=>({ok:true,message,xp});
export function gearForgeAction(s,p,b,a,canFit=()=>true){
 if(a.action==='gearPart'){
  const part=gearOwn(GEAR_PARTS,a.part);if(!part)return gearBad('Choose a valid component.');
  if(Object.keys(p.gearParts??{}).length>=GEAR_PART_LIMIT)return gearBad('Assemble some components before making more.');
  const cost=a.material==='refined'?gearRefinedPartCost(a.part):part.cost;
  if(!cost)return gearBad('That component has no refined-material recipe.');
  const materials=realmCost(s,cost,'gearCost');
  if(!canFit(1-Object.entries(materials).reduce((n,[k,q])=>n+(k==='gold'?0:q),0)))return gearBad('Make room in your pack first.');
  if(!gearPay(p,materials))return gearBad('Your pack lacks the materials for this component.');
  const rank=gearCraftRank(p,a.part),id=gearId(s);
  const rarity=partRarity(rank,gearRoll(s,s.serial,a.part,612));
  const entry=generateGearPart(a.part,rarity,gearRoll(s,s.serial,a.part,621),id);
  (p.gearParts??={})[id]=entry;
  const skills=p.gearSkills??={};skills[a.part]=Math.min(60,(skills[a.part]??0)+1);
  return gearGood(GEAR_RARITIES[rarity]+' '+part.name+' crafted.',3);
 }
 if(a.action==='gearAssemble'){
  const def=gearOwn(GEAR_BLUEPRINTS,a.kind);
  if(!def||!Array.isArray(a.parts)||a.parts.length!==def.slots.length)return gearBad('Choose a blueprint and a component for every slot.');
  if(Object.keys(p.gearItems??{}).length>=GEAR_PACK_LIMIT)return gearBad('Your modular gear pack is full.');
  const ids=a.parts,parts=ids.map(v=>gearOwn(p.gearParts,v));
  const entry=gearBuild(a.kind,parts,'');
  if(!entry)return gearBad('Each slot needs a distinct, matching component from your pack.');
  entry.id=gearId(s);for(const id of ids)delete p.gearParts[id];
  (p.gearItems??={})[entry.id]=entry;
  return gearGood(GEAR_RARITIES[entry.rarity]+' '+def.name+' assembled.',10);
 }
 if(a.action==='gearRune'){
  const rune=gearOwn(GEAR_RUNES,a.rune);if(!rune)return gearBad('Choose a rune to inscribe.');
  if((p.gearRunes?.[a.rune]??0)>=40)return gearBad('You already have forty of this rune.');
  const materials=realmCost(s,rune.cost,'gearCost');
  if(!canFit(1-Object.entries(materials).reduce((n,[k,q])=>n+(k==='gold'?0:q),0)))return gearBad('Make room in your pack first.');
  if(!gearPay(p,materials))return gearBad('Your pack lacks the materials for this rune.');
  const runes=p.gearRunes??={};runes[a.rune]=(runes[a.rune]??0)+1;
  return gearGood(rune.name+' inscribed.',4);
 }
 if(a.action==='gearScrapPart'){
  const part=gearOwn(p.gearParts,a.part);
  if(!part)return gearBad('Choose a component to dismantle.');
  delete p.gearParts[part.id];
  const material=Object.keys(GEAR_PARTS[part.kind].cost)[0];p.pack[material]=(p.pack[material]??0)+1;
  return gearGood('Component dismantled. Recovered one '+material+'.');
 }
 const entry=gearOwn(p.gearItems,a.gear);
 if(!entry)return gearBad('Choose modular gear from your pack.');
 if(a.action==='gearSalvage'){
  if(Object.values(p.gearEquipped??{}).includes(entry.id))return gearBad('Unequip this gear before dismantling it.');
  delete p.gearItems[entry.id];
  const material=Object.keys(GEAR_PARTS[entry.parts[0].kind].cost)[0];p.pack[material]=(p.pack[material]??0)+1;
  return gearGood('Gear dismantled. Recovered one '+material+'. Fitted runes cannot be reused.');
 }
 if(a.action==='gearSocket'){
  const r=gearOwn(GEAR_RUNES,a.rune),idx=a.socket;
  if(!r||r.slot!=='any'&&r.slot!==GEAR[entry.kind].slot)return gearBad('This rune does not fit that kind of gear.');
  if(!Number.isInteger(idx)||idx<0||idx>=entry.sockets.length||entry.sockets[idx])return gearBad('Choose an open rune slot.');
  if(!(p.gearRunes?.[a.rune]>0))return gearBad('Inscribe this rune first.');
  p.gearRunes[a.rune]--;if(!p.gearRunes[a.rune])delete p.gearRunes[a.rune];
  entry.sockets[idx]=a.rune;
  if(a.rune==='temper'){entry.durability+=18;entry.maxDurability+=18;}
  return gearGood(r.name+' fitted.',3);
 }
 if(a.action==='gearRepair'){
  if(entry.durability===entry.maxDurability)return gearBad('This gear does not need repairs.');
  const cost=gearRepairCost(s,entry);
  if(!gearPay(p,cost))return gearBad('Bring the required repair material.');
  entry.durability=entry.maxDurability;
  return gearGood(GEAR[entry.kind].name+' repaired.');
 }
 return gearBad('Choose a forge action.');
}
export function gearRepairCost(s,item){
 const d=gearOwn(GEAR_BLUEPRINTS,item?.kind);if(!d)return {};
 const cost=GEAR_PARTS[d.slots[0]].cost,material=Object.keys(cost)[0];
 return realmCost(s,{[material]:Math.max(1,Math.ceil((item.maxDurability-item.durability)/18))},'gearCost');
}
export function gearEquipAction(p,a){
 const slots=['weapon','armor','hatchet','pick','shovel'];
 if(a.action==='gearUnequip'){
  const base=a.slot==='weapon'||a.slot==='armor';
  if(!slots.includes(a.slot)||!p.gearEquipped?.[a.slot]&&!(base&&p[a.slot]))return gearBad('Choose an equipped item.');
  if(p.gearEquipped)delete p.gearEquipped[a.slot];
  if(base)p[a.slot]=null;
  return gearGood('Gear unequipped.');
 }
 const item=gearOwn(p.gearItems,a.gear);
 if(!item||!GEAR[item.kind])return gearBad('Choose modular gear from your pack.');
 if(item.kind==='ballista')return gearBad('Deploy the mini-ballista on the ground to use it.');
 if(!item.durability)return gearBad('Repair this item before equipping it.');
 const g=GEAR[item.kind],slot=g.slot==='tool'?item.kind:g.slot;
 (p.gearEquipped??={})[slot]=item.id;if(slot==='weapon'||slot==='armor')p[slot]=item.kind;
 return gearGood(g.name+' equipped.');
}
export function gearClaimOrder(p,b,a){
 const order=gearOwn(b.gearOrders,a.order);
 if(!order||order.role!==p.role)return gearBad('This commission is not ready for you.');
 if(Object.keys(p.gearItems??{}).length>=GEAR_PACK_LIMIT)return gearBad('Your modular gear pack is full.');
 (p.gearItems??={})[order.item.id]=order.item;delete b.gearOrders[a.order];
 return gearGood(GEAR[order.item.kind].name+' collected.');
}
export function gearForgeCommission(s,p,b,kind){
 const d=gearOwn(GEAR_BLUEPRINTS,kind),req=gearCommissionCost(s,kind);
 if(!d)return gearBad('Choose gear to commission.');
 if(b.queue.length+Object.keys(b.gearOrders??{}).length>=12)return gearBad('Collect completed orders once the forge queue is full.');
 if(!gearPay(p,req))return gearBad('Your pack lacks the full commission materials.');
 b.queue.push({id:gearId(s),modular:true,item:kind,req,loaded:{...req},progress:0,role:p.role,parts:[]});
 return gearGood('Commission queued. The smith will make each component before assembling it.');
}
export function gearFinishCommission(s,b,o,duration){
 const def=gearOwn(GEAR_BLUEPRINTS,o.item);if(!def)return false;
 const parts=o.parts??=[],limit=Math.min(def.slots.length,Math.floor(o.progress/duration*(def.slots.length+1)));
 for(let i=parts.length;i<limit;i++){
  const kind=def.slots[i],id=gearId(s);
  parts.push(generateGearPart(kind,4,gearRoll(s,s.serial,kind,639),id));
 }
 if(o.progress<duration||parts.length!==def.slots.length)return false;
 const item=gearBuild(o.item,parts,gearId(s));if(!item)return false;
 (b.gearOrders??={})[o.id]={id:o.id,role:o.role,item};return true;
}

// A signed transfer grants permission to import a player's record, not to
// trust arbitrary shapes or derived stats from another installation.
const gearTransferId=id=>typeof id==='string'&&/^gear-(?:\d{1,10}-)?\d{1,16}$/.test(id);
function restorePart(id,part){
 const low=generateGearPart(part?.kind,part?.rarity,0,id),high=generateGearPart(part?.kind,part?.rarity,1,id);
 if(!gearTransferId(id)||!low||!Number.isFinite(part.potency)||part.potency<low.potency||part.potency>high.potency||
    !Number.isInteger(part.durability)||part.durability<low.durability||part.durability>high.durability)return null;
 return {...low,potency:gearRound(part.potency),durability:part.durability};
}
export function restoreModularGear(p,source){
 const parts={},items={},runes={},skills={},equipped={},consumed=new Set();
 for(const [id,row] of Object.entries(source.gearItems??{}).slice(0,GEAR_PACK_LIMIT)){
  if(!gearTransferId(id)||!row||!Array.isArray(row.parts)||row.parts.length>5)continue;
  const payload=row.parts.map(q=>restorePart(q?.id,q));
  if(payload.some(q=>!q||consumed.has(q.id)))continue;
  const item=gearBuild(row.kind,payload,id);if(!item)continue;
  if(Array.isArray(row.sockets))for(let i=0;i<item.sockets.length;i++){
   const r=gearOwn(GEAR_RUNES,row.sockets[i]);
   if(r&&(r.slot==='any'||r.slot===GEAR[item.kind].slot)){
    item.sockets[i]=row.sockets[i];if(item.sockets[i]==='temper')item.maxDurability+=18;
   }
  }
  item.durability=Number.isInteger(row.durability)?gearClamp(row.durability,0,item.maxDurability):item.maxDurability;
  items[id]=item;for(const {id} of payload)consumed.add(id);
 }
 for(const [id,row] of Object.entries(source.gearParts??{}).slice(0,GEAR_PART_LIMIT)){
  const part=restorePart(id,row);if(part&&!consumed.has(id))parts[id]=part;
 }
 for(const k of Object.keys(GEAR_RUNES))if(Number.isInteger(source.gearRunes?.[k])&&source.gearRunes[k]>0)runes[k]=Math.min(40,source.gearRunes[k]);
 for(const k of Object.keys(GEAR_PARTS))if(Number.isInteger(source.gearSkills?.[k])&&source.gearSkills[k]>0)skills[k]=Math.min(60,source.gearSkills[k]);
 for(const slot of ['weapon','armor','hatchet','pick','shovel']){
  const id=source.gearEquipped?.[slot],item=gearOwn(items,id),g=item&&GEAR[item.kind];
  if(!g||item.kind==='ballista'||(g.slot==='tool'?item.kind:g.slot)!==slot)continue;
  equipped[slot]=id;if(slot==='weapon'||slot==='armor')p[slot]=item.kind;
 }
 for(const slot of ['weapon','armor'])if(!equipped[slot]&&source.gearEquipped?.[slot]&&!p.pack?.[p[slot]])p[slot]=null;
 if(Object.keys(items).length)p.gearItems=items;
 if(Object.keys(parts).length)p.gearParts=parts;
 if(Object.keys(runes).length)p.gearRunes=runes;
 if(Object.keys(skills).length)p.gearSkills=skills;
 if(Object.keys(equipped).length)p.gearEquipped=equipped;
}
