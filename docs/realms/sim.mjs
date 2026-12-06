import {SPECIAL_MAX,SPECIAL_TREES,specialRank,legacySpecialRank,specialNode,specialBuff,ownsSpecial,chooseSpecial,assignSpecialSlot} from './special-tree.mjs';
import {advanceCivicLife,awardCivicCombat,civicRankSpecial,isCivicCaptain} from './civic-ranks.mjs';
import {advanceRoyalRegiments,royalRegimentMemberBusy,royalEscortDelaysTrade,royalRegimentCandidates,assignRoyalRegiment} from './royal-regiments.mjs';
import {advanceRoyalCampaigns,requestRoyalCampaign,cancelRoyalCampaign,royalCampaignActive} from './royal-campaigns.mjs';
import {royalActorFaction,recordRoyalFall,checkRoyalSuccession,royalAdoptTown,advanceRoyalGovernors} from './royal-succession.mjs';
import {humanAppearance,validateHumanAppearance} from './appearance.mjs';
import {validateFactionChoice,playerFactionKey,playerFactionStyle} from './factions.mjs';
import {hostilePower,hostileVeteran,growHostileRank,creditHostileVictory,wildPackRivals,wildPackAllies,promoteVeteranOrc,advanceWildAlphaPacks,wildEliteScout,wildType,wildFoes,wildWeapon,wildIdle,smartHostileKin,equipOrcChieftain,WAR_KIN,WILD_BEASTS,advanceWildWarbands,goblinBandMembers,registerGoblinBandEvents,rivalWildWarbands,wildBandDamage,HOSTILE_GROUP_RANGES,scoutWildPacks,seededHostileSize,hostileBandWalk,oozeType,oozeMass,oozeStrength} from './wildlife.mjs';
import {architectureBounds,architectureContains,architectureWallAt,architectureBed,schoolRoomPoint} from './architecture.mjs';
import {TAVERN_COTS} from './architecture.mjs';
import {TAVERN_MENU,sweepCivicResidents,civicWork,tickCivicResident,defineMarketZone,maybeCivicSmithOrder,civicForgeOutput,buyCivicSmithGear,buyCivicStall,buyTavernServing,civicEat,assignCivicMerchant} from './civic-economy.mjs';
import {designateAdvisor,revokeAdvisor,advisorWelcomes,advisorTick,royalCounsel,resolveRoyalFavor} from './advisor.mjs';
import {rememberMarchBearing,marchPosition,marchPace,marchHeading} from './march.mjs';
import {advanceOceanCycle,prepareRiverChunk,riverStreaming} from './hydrology.mjs';
import {advanceWeatherEvents} from './weather.mjs';
import {industryRawStock,produceMarketGoods,workshopAction,INDUSTRY_FOOD,REALM_FORAGE,industryStation,industryRecipes,INDUSTRY_RECIPES} from './industry.mjs';
import {checkoutRealmShop} from './shop.mjs';
import {radioContext,radioScript,radioMutation} from './radio.mjs';
import {updateMeadowGrass,realmSettlementSpacing,surveySettlementConnector,DAY,REALM_FLORA,realmClockPace,realmCalendarTime,realmDayLength,realmClimate,realmPlantWeather,retimeRealmCalendar,realmOption,realmCost,SIDE,cellKey,chunkAt,distance,hash,terrain,nodeAt,resourceAt,resourceNodeAt,resourceSetback,RESOURCE_VERGE,curvingTrail,waterTile,nearSites,sitesFor,costTile,roadAt,roadTier,roadLinked,roadPace,roadBridgeAt,roadSurfaceHeight,gradeAllows,npcBridgeStep,wetPlacementTile,wetPlacementFootprint,foundationWaterAt,addRoadLink,existingRoads,wallRun,wallBlocks,wallContactAt,trail,groundHeight,plateDisplacement,foundationFootprint,waterAt,waterSurfaceLevel,consumeNativeWater,marineWaterAt,returnOceanWater,markWaterChanged,looseWaterAt,voxelType,VOXEL_HEIGHT,waterCapacity,surfaceAt,plateField,geologyBase,geologyAt,GEOLOGY_FAULT_LIMIT,beginBuildingQueries,endBuildingQueries,resetBuildingQueries,nearbyBuildings,sameRealmLand,realmLocalCoordinates} from './world.mjs';
import {initializeSteadyWater,advanceLiquidWindow,wakeVoxel,wakeVoxelEdit,wakeVoxelFault,writeVoxelSolid,placeLooseWater,refillRiverIntake,tickVoxelTerrain,advanceVoxelWaves,advanceTidalWater,noticeVoxelSources,VOXEL_HAND_LIMIT,VOXEL_EDIT_MAX} from './voxels.mjs';
import {stewardData,noteWorld,persona,pushReport,directorOverview,validateJob,jobFromWords,WORLD_JOBS,PLANT_LOOP,EVENT_PLANS,planEvent,finishEvent,eventStage,visibleTownSeeds,hubQuestOffers,REPORT_RANGE} from './campaign.mjs';
import {STATS,WEAPONS,GEAR,REALM_SPELLS,COMMODITIES,BUILD,structureLabor,HOUSING,JOBS,MILITARY,display,itemPrice} from './rules.mjs';
import {gearStats,gearEquippedItem,gearWear,gearForgeAction,gearEquipAction,gearClaimOrder,gearForgeCommission,gearFinishCommission,restoreModularGear} from './gear.mjs';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const homeOf=(s,e)=>s.buildings[e.home];
const own=(o,k)=>Object.hasOwn(o,k);
const record=(o,k)=>typeof k==='string'&&own(o,k)?o[k]:null;
const timeOf=s=>realmCalendarTime(s)%DAY;
const strategicPace=s=>s.calendar?.version===1?2:1;
const option=realmOption;
const rate=(s,seconds,key)=>seconds/Math.max(.1,option(s,key));
const yieldCount=(s,units)=>Math.max(1,Math.round(units*option(s,'harvestYield')));
const damageScale=(s,w)=>option(s,{melee:'meleeDamage',ranged:'rangedDamage',magic:'magicDamage'}[w.line])??1;
const maxHealth=(s,n)=>n?.role?option(s,'heroHealth'):(n?.maxHp??100);
const manaCost=(s,n,who)=>Math.round(n*option(s,'spellCost'))*(1-specialBuff(who,'manaEffort')-(who?.mana<35?specialBuff(who,'lowManaCost'):0));
export const realmCommissionSeconds=s=>DAY*1.35/option(s,'commissionSpeed');
export function realmTradePrice(s,k,mode='buy'){
 const base=itemPrice(k);
 return mode==='sell'?Math.max(1,Math.floor(base*.8*option(s,'sellPrice'))):Math.max(1,Math.round(base*option(s,'buyPrice')));
}
export const isNight=s=>timeOf(s)>=140||timeOf(s)<10;
const position=(x,y)=>({x,y});
const bags=(o={})=>({...o});
const things=o=>Object.entries(o).filter(([,n])=>n>0);
const count=o=>things(o).reduce((a,[,n])=>a+n,0);
const has=(o,need)=>things(need).every(([k,n])=>(o[k]??0)>=n);
function add(o,k,n){const next=(o[k]??0)+n;if(next>0)o[k]=next;else delete o[k];}
function shift(from,to,k,n){n=Math.min(from[k]??0,n);if(n>0){add(from,k,-n);add(to,k,n);}return n;}
// Physical units share space; currency is kept in a separate purse.
export const PLAYER_CARGO=100,CART_CARGO=PLAYER_CARGO*3,STOREHOUSE_CARGO=1000;
export const cargoWeight=pack=>things(pack??{}).reduce((n,[k,q])=>n+(k==='gold'?0:q),0);
export const playerCargo=p=>cargoWeight(p.pack)+Object.keys(p.gearItems??{}).length+Object.keys(p.gearParts??{}).length+count(p.gearRunes??{});
export function enableCargoLimits(s){
 if(s.cargoCapacityVersion===1)return false;
 s.cargoCapacityVersion=1;return true;
}
const cappedCargo=s=>s.cargoCapacityVersion===1;
const packRoom=(s,p,key)=>!cappedCargo(s)||key==='gold'?Infinity:Math.max(0,PLAYER_CARGO-playerCargo(p));
const storeRoom=(s,b,key)=>!cappedCargo(s)||b.type!=='store'||key==='gold'?Infinity:Math.max(0,STOREHOUSE_CARGO-cargoWeight(b.stock));
const packFull=()=>msg(false,'Your pack is full. Store or drop items before taking more.');
// Reconcile stock that arrives through campaigns, couriers and old work orders.
// Existing items are never removed to force a legacy save under its new limit.
function cargoStoreSnapshot(s){
 if(!cappedCargo(s))return null;
 return new Map(Object.values(s.buildings).filter(b=>b.type==='store'&&b.stock).map(b=>[b.id,{...b.stock}]));
}
function cargoOverflowPile(s,at,bag,flag,label,qualities){
 // If a flooded tile has no dry bank within reach, keep the overflow as
 // recoverable cargo on the same tile rather than deleting paid goods.
 const prior=Object.values(s.drops).find(q=>q.overflowFor===label&&!q.reserved&&q.flag===(flag??null)&&q.ownerRole===(at.role??undefined)&&
  (q.inside??null)===(at.inside??null)&&distance(at,q)<2);
 const d=prior??depositDrop(s,at,bag,flag,.35)??(s.drops[next(s,'d')]={id:'d'+s.serial,x:at.x,y:at.y,pack:{},flag:flag??null,reserved:null,
  ...(at.role?{ownerRole:at.role}:{}),...(at.inside?{inside:at.inside,houseHeight:houseLevel(at)}:{})});
 if(prior||!count(d.pack))for(const [k,n] of things(bag))add(d.pack,k,n);
 d.overflowFor=label;
 for(const [k] of things(bag))if(qualities?.[k])(d.qualities??={})[k]=Math.max(d.qualities?.[k]??0,qualities[k]);
 return d;
}
function cargoSplit(pack,before,excess){
 const bag={};
 for(const [k,n] of things(pack)){
  if(k==='gold'||!excess)continue;
  const take=Math.min(Math.max(0,n-(before[k]??0)),excess);
  if(take){add(pack,k,-take);bag[k]=take;excess-=take;}
 }
 return bag;
}
function cargoStoreFinish(s,before){
 if(!before)return;
 for(const b of Object.values(s.buildings)){
  if(b.type!=='store'||!b.stock||b.hp<=0)continue;
  const prior=before.get(b.id)??{},excess=cargoWeight(b.stock)-Math.max(STOREHOUSE_CARGO,cargoWeight(prior));
  if(excess<=0)continue;
  const bag=cargoSplit(b.stock,prior,excess);
  if(count(bag))cargoOverflowPile(s,{...doorPoint(b)},bag,b.flag,b.id,b.qualities);
 }
}
function pay(o,cost){if(!has(o,cost))return false;for(const [k,n] of things(cost))add(o,k,-n);return true;}
const stash=(s,k)=>s.buildings[k]?.stock;
const next=(s,p)=>p+(++s.serial);
function log(s,text){s.log.push({t:s.time,text});if(s.log.length>45)s.log.shift();}
function grant(s,p,n,bonus=0){if(!p)return;const was=Math.floor(p.xp/50);p.xp+=Math.round(n*option(s,'experience'));if(bonus||specialBuff(p,'xp')){const extra=(p.specialXpCarry??0)+n*option(s,'experience')*(bonus+specialBuff(p,'xp'));p.xp+=Math.floor(extra);p.specialXpCarry=extra%1;}p.points+=Math.floor(p.xp/50)-was;}
function actor(id,x,y,role){
 return {id,x,y,face:1,hp:100,mana:100,stamina:100,food:100,water:100,pack:{},quality:{},
  weapon:null,armor:null,nextHit:0,buffs:{},role,goal:null,task:null};
}
function starterCharacter(role,x,y){
 const p=actor('p'+role,x,y,role);
 p.pack={wood:13,stone:7,fiber:3,food:5,water:5,gold:10,quarterstaff:1};
 p.weapon='quarterstaff';p.stats=Object.fromEntries(Object.keys(STATS).map(k=>[k,1]));
 p.points=8;p.xp=0;p.vision={};p.quests={};p.lastAbility=0;
 return p;
}
function finishHeroAppearance(p,value,seed){
 const clean=validateHumanAppearance(value)??humanAppearance(p,seed);
 p.appearance={...clean};p.gender=clean.gender;return p;
}
// Old saves did not store cosmetic choices. Lock a stable base without
// asking an existing hero to repeat creation or changing legacy gender.
export function sealRealmAppearances(s){
 let changed=false;
 for(const p of Object.values(s.players??{})){
  if(p.role<2)continue;
  const v=validateHumanAppearance(p.appearance);
  if(!v||p.gender!==v.gender){finishHeroAppearance(p,v,s.seed);changed=true;}
 }
 return changed;
}
export function createRealm(seed,settlementGen=1,appearance=null){
 const p=starterCharacter(2,-.2,0),a=starterCharacter(1,1.4,0);
 if(appearance)finishHeroAppearance(p,appearance,seed);
 const s={v:1,seed:seed>>>0,settlementGen,...(settlementGen>=3?{combatRules:2}:{}),time:30,serial:0,players:{1:a,2:p},buildings:{},claims:{},nodes:{},roads:{},roadTypes:{},roadLinks:{},footpaths:{},walls:{},roadJobs:{},drops:{},people:{},foes:{},markets:{},known:{},formations:{},ballistae:{},shots:[],fx:[],log:[],lastVisit:0,mapRevision:0,earth:{},waters:{},founding:'Ashen Company'};
 log(s,'The Ashen Company reaches the frontier. Raise a flag on neutral land to found your settlement.');
 // Both adventurers arrive with a locally surveyed starting clearing.
 reveal(s,p,8);reveal(s,a,8);return s;
}
export function reveal(s,p,chart=0){
 const perceptive=(p.stats?.perception??1)>=4;
 const r=s.directed||s.options?.fogRadius!=null?option(s,'fogRadius')+(perceptive?6:0):(perceptive?7:4);
 const rad=Math.max(chart,r+specialBuff(p,'sight')+(isNight(s)?specialBuff(p,'nightSight'):0)+(p.buffs?.eye>s.time?5:0)+(p.buffs?.treeSurvey>s.time?12:0));
 const px=Math.round(p.x*2)/2,py=Math.round(p.y*2)/2,key=px+','+py+':'+rad;
 const stream=riverStreaming(s),firstStream=stream&&p.riverSight!==1;
 if(p.fogAt===key&&!firstStream)return;p.fogAt=key;
 const checked=stream?new Set():null;
 let changed=false;
 // A sight circle is a run of bits for each row; update at most a few chunks per row.
 for(let y=Math.ceil(py-rad-.5);y<=Math.floor(py+rad-.5);y++){
  const d=Math.sqrt(Math.max(0,rad*rad-(y+.5-py)**2));
  const first=Math.ceil(px-d-.5),last=Math.floor(px+d-.5),cy=Math.floor(y/SIDE),row=y-cy*SIDE;
  for(let a=Math.floor(first/SIDE);a<=Math.floor(last/SIDE);a++){
   const start=Math.max(0,first-a*SIDE),end=Math.min(SIDE-1,last-a*SIDE);
   if(end<start)continue;
   const k=cellKey(a,cy);
   // A newly seen chunk gets its finite water before its terrain becomes
   // visible. Existing saves also catch up on the first nearby survey.
   if(stream&&!checked.has(k)){
    checked.add(k);prepareRiverChunk(s,a,cy);
   }
   const rows=p.vision[k]??=Array(SIDE).fill(0),mask=((1<<(end-start+1))-1)<<start;
   const next=rows[row]|mask;if(next!==rows[row]){rows[row]=next;changed=true;}
  }
 }
 if(firstStream)p.riverSight=1;
 if(changed)p.fogRevision=(p.fogRevision??0)+1;
}
export function explored(p,x,y){
 const [cx,cy]=chunkAt(x,y);return !!(p.vision[cellKey(cx,cy)]?.[Math.floor(y)-cy*SIDE]&(1<<(Math.floor(x)-cx*SIDE)));
}
export const buildingsOf=(s,type,flag)=>Object.values(s.buildings).filter(b=>(!type||b.type===type)&&(!flag||b.flag===flag)&&b.hp>0);
const nearest=(xs,p)=>xs.reduce((best,x)=>!best||distance(p,x)<distance(p,best)?x:best,null);
const buildingAt=(s,x,y,r=.2,except=null)=>nearbyBuildings(s,x,y,Math.max(0,r-.91)).find(b=>b.hp>0&&b.id!==except&&Math.hypot(b.x-x,b.y-y)<b.radius+r);
export function blocked(s,x,y,except=null,candidates=null){
 if(s.directed&&wallBlocks(s,x,y))return true;
 const u=Math.floor(x),v=Math.floor(y);
 // Only the center circle of a tree blocks movement. Don’t look up the
 // resource (and all its road/building setbacks) for probes outside it.
 const tree=()=>Math.hypot(x-u-.5,y-v-.5)<.21&&nodeAt(s,u,v)==='tree';
 if(!s.directed)return tree()||!!buildingAt(s,x,y,.11,except);
 const b=(candidates??nearbyBuildings(s,x,y)).find(o=>o.hp>0&&o.id!==except&&o.type!=='flag'&&(o.x-x)**2+(o.y-y)**2<(o.radius*1.09+.21)**2);
 if(b?.type==='well'&&distance(b,{x,y})<b.radius*.72)return true;
 if(b&&b.type!=='flag'&&b.type!=='well'){
  const bounds=roomBounds(b),{u,v}=roomLocal(b,x,y);
  if(architectureWallAt(bounds,u,v,passableDoor(b)))return true;
  if(architectureContains(bounds,u,v))return false;
 }
 return tree();
}
function sector(s,x,y){return s.claims[cellKey(...chunkAt(x,y))];}
function bumpMap(s){s.mapRevision=(s.mapRevision??0)+1;}
function claim(s,b,range){
 const [x,y]=chunkAt(b.x,b.y);
 let changed=false;
 // A completed structure extends into all eight touching chunks, not
 // just cardinal ones. Reserved sites and other existing owners win.
 for(let j=y-range;j<=y+range;j++)for(let i=x-range;i<=x+range;i++){
  const k=cellKey(i,j),center={x:(i+.5)*SIDE,y:(j+.5)*SIDE};
  if(!s.claims[k]&&!sitesFor(s,i,j,s.settlementGen)&&sameRealmLand(s,b,center)){s.claims[k]=b.flag;changed=true;}
 }
 if(changed)bumpMap(s);
}
export const roomBounds=architectureBounds;
const passableDoor=b=>b.door?.open||b.door?.hp===0;
const mainDirs=[[1,0],[0,1],[-1,0],[0,-1]];
export const buildingAngle=b=>Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2;
const dirOf=b=>Number.isFinite(b.angle)?[Math.cos(b.angle),Math.sin(b.angle)]:mainDirs[b.facing??0]??mainDirs[0];
export function roomLocal(b,x,y){
 const [dx,dy]=dirOf(b),a=x-b.x,c=y-b.y;return {u:a*dx+c*dy,v:c*dx-a*dy};
}
function roomWorld(b,u,v){
 const [dx,dy]=dirOf(b);return {x:b.x+u*dx-v*dy,y:b.y+u*dy+v*dx};
}
export function doorPoint(b,offset=0){return roomWorld(b,roomBounds(b).w+offset,0);}
export function inRoom(b,x,y){if(b.type==='well')return false;const {u,v}=roomLocal(b,x,y);return architectureContains(roomBounds(b),u,v);}
export function roomAt(s,x,y){
 return nearbyBuildings(s,x,y).find(b=>b.type!=='flag'&&b.hp>0&&Math.abs(b.x-x)<b.radius*1.1&&Math.abs(b.y-y)<b.radius*1.1&&inRoom(b,x,y))??null;
}
// Derive from the footprint rather than a random roll or building ID. Existing saves
// acquire stable floorplans without rewriting the estate or moving anybody.
const housePlans=new WeakMap();
export function houseSpec(s,b){
 if(!b||!HOUSING.includes(b.type))return null;
 const origin=realmLocalCoordinates(s,b.x,b.y),key=b.type+':'+b.radius+':'+origin.x+':'+origin.y+':'+origin.seed,hit=housePlans.get(b);
 if(hit?.key===key)return hit.spec;
 const {w,h}=roomBounds(b),raw=hash(origin.seed,Math.round(origin.x*8),Math.round(origin.y*8),783);
 const variant=Math.floor(raw*4),stories=b.type==='home'?3:b.type==='house'?2:1;
 const ramps=Array.from({length:stories-1},(_,i)=>{
  const from=(variant&1?1:-1)*w*.63,to=-from;
  return {from,to,v:(i%2?-1:1)*(variant&2?-1:1)*h*.63,half:Math.min(h*.25,Math.max(.16,h*.145)),lower:i};
 });
 const screen=b.type==='tent'?null:{u:(variant&1?.15:-.15)*w,v0:variant&2?-h*.30:-h*.04,v1:variant&2?h*.04:h*.30};
 const spec={variant,stories,ramps,screen};housePlans.set(b,{key,spec});return spec;
}
export const houseLevel=o=>o?.inside?Math.max(0,Math.round(o.houseHeight??0)):0;
export function matchingHouseFloor(a,b){
 if(!houseLevel(a)&&!houseLevel(b))return true;
 return a.inside===b.inside&&houseLevel(a)===houseLevel(b);
}
function moveHouseActor(s,p,x,y){
 const pos={x,y},before=s.buildings[p.inside],b=before?.hp>0&&inRoom(before,p.x,p.y)?before:null;
 const spec=b&&houseSpec(s,b);
 if(!spec)return pos;
 const level=Math.min(spec.stories-1,houseLevel(p)),flight=spec.ramps[p.houseRamp];
 const {u,v}=roomLocal(b,x,y),prev=roomLocal(b,p.x,p.y),within=inRoom(b,x,y);
 const screen=spec.screen;
 if(screen&&Math.abs(u-prev.u)>.00001){
  const ab=(screen.u-prev.u)/(u-prev.u),at=prev.v+(v-prev.v)*ab;
  if(ab>=0&&ab<=1&&at>screen.v0-.035&&at<screen.v1+.035)return null;
 }
 if(screen&&Math.abs(u-screen.u)<.065&&v>screen.v0&&v<screen.v1)return null;
 if(flight){
  const {from,to,half}=flight,q=(u-from)/(to-from);
  // A rail turns the part of keyboard input that would run off the flight
  // into movement along it. This also makes diagonally rotated houses
  // climbable with the game's eight keyboard directions.
  if(q>0&&q<1){
   p.houseHeight=flight.lower+q;
   return roomWorld(b,u,Math.max(flight.v-half,Math.min(flight.v+half,v)));
  }
  if(!within)return null;
  p.houseHeight=flight.lower+Number(q>=1);delete p.houseRamp;
  return pos;
 }
 if(!within)return level===0?pos:null;
 for(const r of spec.ramps){
  const q=(u-r.from)/(r.to-r.from),old=(prev.u-r.from)/(r.to-r.from);
  if(q<=0||q>=1)continue;
  const atLow=level===r.lower,atHigh=level===r.lower+1;
  if(!atLow&&!atHigh)continue;
  const edge=atLow?old<=.015:old>=.985;
  if(edge&&Math.abs(prev.v-r.v)<=r.half+.050){
   p.houseRamp=r.lower;p.houseHeight=r.lower+q;
   return roomWorld(b,u,Math.max(r.v-r.half,Math.min(r.v+r.half,v)));
  }
  if(Math.abs(v-r.v)<r.half)return null;
 }
 return pos;
}
function syncHouseRoom(s,p){
 const here=roomAt(s,p.x,p.y)?.id??null;
 if(here!==(p.inside??null)||!here){delete p.houseHeight;delete p.houseRamp;}
 p.inside=here;
}
function atBuilding(b){return roomWorld(b,b.radius+.50,0);}
function workPoint(s,b,slot=0){
 if(!s.directed)return atBuilding(b);
 const {w,h}=roomBounds(b);
 return roomWorld(b,-w*.37,slot===0?0:Math.sign(slot)*h*.67);
}
function walkToWork(s,n,b,dt,speed=2.85){
 const arrived=walk(s,n,workPoint(s,b),dt,speed);
 return arrived&&(!s.directed||n.inside===b.id&&inRoom(b,n.x,n.y));
}
function bedPoint(s,n,b){
 const {w,h}=roomBounds(b);
 const i=Object.values(s.people).filter(a=>a.home===b.id&&alive(a)).findIndex(a=>a.id===n.id);
 return roomWorld(b,-w*.55+Math.floor(Math.max(0,i)/3)*.45,-h*.63+(Math.max(0,i)%3)*h*.60);
}
export function heroBed(s,p){
 const b=s.buildings[p?.inside];if(!b?.hp||!inRoom(b,p.x,p.y)||p.houseRamp!=null)return null;
 const plan=houseSpec(s,b),floor=houseLevel(p),cot=plan&&architectureBed(b,floor,plan);
 if(!cot)return null;
 return {...roomWorld(b,cot.x,cot.y),floor,id:b.id};
}
const restUnsafe=(s,p)=>p.hp<=0||p.ghost||p.offline||p.combat||Object.values(s.foes).some(n=>alive(n)&&inSameSpace(s,p,n)&&distance(p,n)<4.5);
// Social permissions are scoped to authenticated seats in this realm. An
// expedition invite is not a new login, admin role, or invitation to the host.
const socialKinds=Object.freeze({party:'party',faction:'faction',friend:'friendship',marriage:'marriage'});
const socialOffersMax=64,socialOfferDuration=108;
const factionPermissionBits=Object.freeze({build:1,interact:2,jobs:4});
const factionPermissions=(raw,role)=>{
 const mask=record(raw?.factionAccess??{},String(role));
 return Number.isSafeInteger(mask)&&mask>=0&&mask<=7?mask:0;
};
const factionPermissionOn=(raw,role,key)=>!!(factionPermissions(raw,role)&(factionPermissionBits[key]??0));
const socialSeat=(s,role)=>Number.isSafeInteger(role)&&role>=2?record(s.players,String(role))??null:null;
const socialNear=(s,a,b)=>!!(a&&b&&a!==b&&alive(a)&&alive(b)&&!a.ghost&&!b.ghost&&!a.offline&&!b.offline&&
 (a.inside??null)===(b.inside??null)&&matchingHouseFloor(a,b)&&distance(a,b)<=2.2);
const socialFriend=(social,a,b)=>record(social?.friends??{},Math.min(a,b)+':'+Math.max(a,b))===true;
function socialGroup(s,role,kind){
 const rows=s.social?.[kind]??{},assigned=record(rows,String(role));
 const owner=assigned??(Object.values(rows).includes(role)?role:null);
 if(!owner)return null;
 return {owner,members:[owner,...Object.entries(rows).filter(([,id])=>id===owner).map(([member])=>Number(member))]};
}
function sharedProperty(s,p,owner,mode){
 if(!Number.isSafeInteger(owner)||owner<2||!Number.isSafeInteger(p?.role)||p.role<2||p.ghost)return false;
 if(owner===p.role)return true;
 if(s.social){
  if(mode==='pickup'&&record(s.social.party??{},String(p.role))===owner)return true;
  return record(s.social.faction??{},String(p.role))===owner&&factionPermissionOn(s.social,p.role,mode==='pickup'?'interact':mode);
 }
 return !!s.socialView?.grants?.[mode]?.includes(owner);
}
function propertyOwner(s,b){
 if(!b||b.generated)return null;
 const f=s.buildings[b.flag??b.id];
 if(f?.generated)return null;
 if(f?.type==='flag')return f.owner??2;
 return b.owner??(b.flag===b.id?2:null);
}
export function canBuildProperty(s,p,b){
 return !!(b&&b.hp>0&&sharedProperty(s,p,propertyOwner(s,b),'build'));
}
export function canInteractProperty(s,p,b){
 return !!(b&&b.hp>0&&sharedProperty(s,p,propertyOwner(s,b),'interact'));
}
export function canManageFactionJobs(s,p,flag){
 return !!(flag?.type==='flag'&&flag.hp>0&&sharedProperty(s,p,propertyOwner(s,flag),'jobs'));
}
export function canUseFactionService(s,p,b){
 return propertyOwner(s,b)==null||canInteractProperty(s,p,b);
}
export function canOpenFactionDoor(s,p,b){
 return !!b&&canInteractProperty(s,p,b)&&(!HOUSING.includes(b.type)||ownsProperty(s,p,b)&&b.reservedHome===p.role);
}
export function realmSocialView(s,role){
 const p=socialSeat(s,role),raw=s.social;
 const offers=(Array.isArray(raw?.offers)?raw.offers:[]).filter(o=>o?.until>s.time).slice(0,socialOffersMax);
 const packOffer=({id,from,to,kind})=>({id,from,to,kind});
 const party=socialGroup(s,role,'party'),faction=socialGroup(s,role,'faction'),build=[],pickup=[],interact=[],jobs=[];
 if(faction){
  const keys=faction.owner===role?faction.members.filter(i=>i!==role):[role];
  faction.permissions=Object.fromEntries(keys.map(i=>[i,Object.keys(factionPermissionBits).filter(key=>factionPermissionOn(raw,i,key))]));
  if(faction.owner!==role){
   if(factionPermissionOn(raw,role,'build'))build.push(faction.owner);
   if(factionPermissionOn(raw,role,'interact')){interact.push(faction.owner);pickup.push(faction.owner);}
   if(factionPermissionOn(raw,role,'jobs'))jobs.push(faction.owner);
  }
 }
 if(party&&party.owner!==role&&!pickup.includes(party.owner))pickup.push(party.owner);
 const spouse=p&&familyMember(s,p.spouse);
 const married=spouse?.role>=2&&alive(spouse)&&familyBond(p,spouse);
 const sharedHome=married?familyBed(s,p,spouse)?.id??null:null;
 const canTrySharedChild=!!(sharedHome&&familyAvailable(s,p)&&familyAvailable(s,spouse)&&
  (p.children?.length??0)<FAMILY_MAX_CHILDREN&&(spouse.children?.length??0)<FAMILY_MAX_CHILDREN);
 return {incoming:offers.filter(o=>o.to===role).map(packOffer),outgoing:offers.filter(o=>o.from===role).map(packOffer),
  party,faction,grants:{pickup,build,interact,jobs},friends:Object.keys(s.players).map(Number)
   .filter(other=>other!==role&&other>=2&&socialFriend(raw,role,other)),
  spouse:married?spouse.role:null,sharedHome,canTrySharedChild};
}
function socialMarriagePossible(s,p,q){
 return familyLocal(s,true)&&familyAdults(s,p,q)&&realmAge(s,p)>=18&&realmAge(s,q)>=18&&
  !alive(familyMember(s,p.spouse))&&!alive(familyMember(s,q.spouse));
}
function socialInviteReason(s,p,q,kind){
 if(!alive(p)||!alive(q)||p.ghost||q.ghost||p.offline||q.offline)return 'Both heroes must be present and alive.';
 if(kind==='marriage')return socialMarriagePossible(s,p,q)?null:'Marriage is available to unattached adult heroes of opposite genders.';
 if(kind==='friend')return socialFriend(s.social,p.role,q.role)?'You are already friends.':null;
 const from=socialGroup(s,p.role,kind),to=socialGroup(s,q.role,kind);
 if(from&&from.owner!==p.role)return 'Only the '+kind+' leader can invite another player.';
 if(to)return to.owner===p.role?'This player already belongs to your '+kind+'.':'This player must first leave their current '+kind+'.';
 return null;
}
function socialAction(s,p,a,type){
 if(p.role<2||!alive(p)||p.ghost||p.offline)return msg(false,'A present player is required.');
 const raw=s.social&&typeof s.social==='object'&&!Array.isArray(s.social)?s.social:s.social={};
 for(const key of ['party','faction','friends','factionAccess'])if(!raw[key]||typeof raw[key]!=='object'||Array.isArray(raw[key]))raw[key]={};
 const offers=raw.offers=(Array.isArray(raw.offers)?raw.offers:[]).filter(o=>o?.until>s.time).slice(0,socialOffersMax);
 const kind=Object.hasOwn(socialKinds,a.kind)?a.kind:null,q=socialSeat(s,a.target);
 if(type==='socialFactionPermission'){
  if(!q||record(raw.faction,String(q.role))!==p.role||!Object.hasOwn(factionPermissionBits,a.permission)||typeof a.enabled!=='boolean')
   return msg(false,'Only the faction owner can set a member’s permissions.');
  const bit=factionPermissionBits[a.permission],mask=factionPermissions(raw,q.role);
  const next=a.enabled?mask|bit:mask&~bit;
  if(next)raw.factionAccess[q.role]=next;else delete raw.factionAccess[q.role];
  return msg(true,'Faction permissions updated.');
 }
 if(type==='socialOffer'){
  if(!kind||!socialNear(s,p,q))return msg(false,'Stand next to the other player on the same floor.');
  const reason=socialInviteReason(s,p,q,kind);if(reason)return msg(false,reason);
  if(offers.some(o=>o.from===p.role&&o.to===q.role&&o.kind===kind))return msg(false,'That player already has your offer.');
  if(offers.length>=socialOffersMax||offers.filter(o=>o.from===p.role).length>=12)return msg(false,'Wait for some pending offers to be answered.');
  const offer={id:next(s,'social:'),from:p.role,to:q.role,kind,until:s.time+socialOfferDuration};
  if(kind==='marriage')Object.assign(offer,{fromLife:familyIdentity(p),toLife:familyIdentity(q)});
  offers.push(offer);
  return msg(true,kind==='marriage'?'Marriage proposal sent.':'Sent a '+socialKinds[kind]+' offer.');
 }
 if(type==='socialReply'){
  const i=offers.findIndex(o=>o.id===a.id&&o.to===p.role);
  if(i<0||typeof a.accept!=='boolean'||!Object.hasOwn(socialKinds,offers[i]?.kind))return msg(false,'That offer is no longer available to you.');
  const offer=offers[i],leader=socialSeat(s,offer.from),t=offer.kind;
  if(!a.accept){offers.splice(i,1);return msg(true,'Offer declined.');}
  const reason=socialInviteReason(s,leader,p,t);if(reason)return msg(false,reason);
  if(t==='marriage'&&(offer.fromLife!==familyIdentity(leader)||offer.toLife!==familyIdentity(p)))
   return msg(false,'That proposal was made in another life.');
  offers.splice(i,1);
  if(t==='friend'){
   raw.friends[Math.min(p.role,leader.role)+':'+Math.max(p.role,leader.role)]=true;
  }else if(t==='marriage')familyMarry(s,leader,p);
  else{raw[t][p.role]=leader.role;if(t==='faction')delete raw.factionAccess[p.role];}
  return msg(true,t==='marriage'?'You are married. Share a private bed at night if you both want to try for a child.':'Accepted the '+socialKinds[t]+' offer.');
 }
 if(type==='socialKick'){
  if(!['party','faction'].includes(kind)||!q||record(raw[kind],String(q.role))!==p.role)return msg(false,'Only the group leader can remove that member.');
  delete raw[kind][q.role];if(kind==='faction')delete raw.factionAccess[q.role];
  raw.offers=offers.filter(o=>o.kind!==kind||o.from!==p.role||o.to!==q.role);
  return msg(true,'Player removed from your '+kind+'.');
 }
 if(type==='socialLeave'){
  if(kind==='friend'&&q&&socialFriend(raw,p.role,q.role)){
   delete raw.friends[Math.min(p.role,q.role)+':'+Math.max(p.role,q.role)];return msg(true,'Removed from friends.');
  }
  if(!['party','faction'].includes(kind))return msg(false,'Choose a party or faction to leave.');
  const group=socialGroup(s,p.role,kind);if(!group)return msg(false,'You are not in that '+kind+'.');
  if(group.owner===p.role){
   for(const member of group.members){delete raw[kind][member];if(kind==='faction')delete raw.factionAccess[member];}
   raw.offers=offers.filter(o=>o.kind!==kind||o.from!==p.role);
   return msg(true,'Your '+kind+' group disbanded. Its territory was not transferred.');
  }
  delete raw[kind][p.role];if(kind==='faction')delete raw.factionAccess[p.role];return msg(true,'Left the '+kind+'.');
 }
 return msg(false,'Unknown social action.');
}
// A banner grants authority over stock; housing allocated to residents is private.
export function ownsProperty(s,p,b){
 return !!p?.role&&propertyOwner(s,b)===p.role;
}
export function canUseBed(s,p,bed=heroBed(s,p)){
 const b=bed&&s.buildings[bed.id];
 if(!b||b.hp<=0)return false;
 if(b.publicBeds===true||sharedHeroHome(s,p,b))return true;
 const spouse=familyMember(s,p.spouse);
 if(alive(spouse)&&familyBond(p,spouse)&&familyBed(s,p,spouse)===b&&(spouse.role||b.id===spouse.home))return true;
 if(!ownsProperty(s,p,b)||b.reservedHome!=null&&b.reservedHome!==p.role)return false;
 return !Object.values(s.people).some(n=>alive(n)&&n.home===b.id);
}
export function canTakeDrop(s,p,d){
 if(!d||!p?.role)return false;
 if(d.ownerRole!=null)return d.ownerRole===p.role||sharedProperty(s,p,d.ownerRole,'pickup');
 if(d.ownerPerson)return false;
 if(d.unclaimed===true)return true;
 const b=s.buildings[d.flag??d.inside]??(s.directed?roomAt(s,d.x,d.y):null);
 return !b||ownsProperty(s,p,b)||sharedProperty(s,p,propertyOwner(s,b),'pickup');
}
function canReachDrop(s,p,d){
 if(!matchingHouseFloor(p,d)||distance(p,d)>1.7)return false;
 if(!s.directed)return true;
 const inside=d.inside??roomAt(s,d.x,d.y)?.id??null;
 if((p.inside??null)===(inside??null))return true;
 const room=s.buildings[p.inside??inside];
 return Boolean(room&&passableDoor(room)&&distance(p,doorPoint(room))<=1.2&&distance(d,doorPoint(room))<=1.2);
}
function canRestAt(s,p,bed,mode=p.rest?.mode){
 return bed&&canUseBed(s,p,bed)&&distance(p,bed)<=.83&&!Object.values(s.people).some(n=>alive(n)&&n.bed&&n.inside===bed.id&&houseLevel(n)===bed.floor&&!familyBond(p,n))
  &&!Object.values(s.players).some(n=>n!==p&&n.rest?.house===bed.id&&n.rest.floor===bed.floor&&!n.offline&&n.hp>0&&
   !(mode==='family'&&n.rest.mode==='family'&&familyBond(p,n)&&familyBed(s,p,n)?.id===bed.id));
}
export function familyEligibleBed(s,p,bed=heroBed(s,p)){
 const spouse=familyMember(s,p?.spouse);
 const h=bed&&s.buildings[bed.id];
 if(!s.social&&s.socialView?.spouse!=null)
  return !!(bed?.floor===0&&h?.hp&&s.socialView.sharedHome===bed.id&&s.socialView.canTrySharedChild);
 return !!bed&&bed.floor===0&&alive(spouse)&&familyBond(p,spouse)&&familyBed(s,p,spouse)?.id===bed.id&&
  (spouse.role?familyAvailable(s,p)&&familyAvailable(s,spouse)&&(p.children?.length??0)<FAMILY_MAX_CHILDREN&&(spouse.children?.length??0)<FAMILY_MAX_CHILDREN:dynastySpouseBed(s,p,spouse,h));
}
function startHeroRest(s,p,mode){
 const bed=heroBed(s,p);
 if(!s.retribution||!['dawn','hour','family'].includes(mode))return 'Choose how long to sleep.';
 if(mode==='family'){
  const spouse=familyMember(s,p.spouse);
  if(spouse?.role&&(!familyAvailable(s,spouse)||(p.children?.length??0)>=FAMILY_MAX_CHILDREN||(spouse.children?.length??0)>=FAMILY_MAX_CHILDREN))
   return 'Both spouses must be available and have fewer than three children.';
  if(!familyEligibleBed(s,p,bed)||!isNight(s)||timeOf(s)<140)return spouse?.role?'Stand by a private shared bed at nightfall. Each spouse must choose to share the bed.':s.dynasty===1?'Ask your spouse about a child first, then join them at your shared bed after nightfall.':'At nightfall, stand beside the ground-floor bed in your private household. Your spouse must be available.';
  if(!familyAvailable(s,spouse))return 'Your spouse cannot leave their duties right now.';
 }
 if(bed&&!canUseBed(s,p,bed))return 'That bed is private. Rest in your own unassigned housing.';
 if(!canRestAt(s,p,bed,mode))return 'Stand next to an unoccupied bed, or share it with your resting spouse.';
 if(restUnsafe(s,p))return 'It is not safe to sleep here.';
 if(mode==='family'){
  const spouse=familyMember(s,p.spouse);
  p.home=spouse.home=bed.id;
  if(ownsProperty(s,p,s.buildings[bed.id]))s.buildings[bed.id].reservedHome=p.role;
 }
 const now=realmCalendarTime(s),today=Math.floor(now/DAY)*DAY,firstLight=today+17;
 const until=mode==='hour'?now+DAY/24:firstLight<=now+.04?firstLight+DAY:firstLight;
 p.goal=null;p.task=null;p.guardHeld=false;stopRealmStride(p);
 p.rest={house:bed.id,floor:bed.floor,until,mode,settled:false};
 return null;
}
function endFamilyRest(s,p){
 if(p.rest?.mode!=='family')return;
 const spouse=familyMember(s,p.spouse),mother=realmGender(s,p)==='female'?p:spouse;
 if(mother)delete mother.sharedNight;
}
export function stopRealmRest(s,p){
 if(!p?.rest)return;
 endFamilyRest(s,p);delete p.rest;
}
function checkHeroRest(s,p,dt=0){
 if(!p.rest)return false;
 const bed=heroBed(s,p);
 if(!bed||bed.id!==p.rest.house||bed.floor!==p.rest.floor||!canRestAt(s,p,bed)||restUnsafe(s,p)||realmCalendarTime(s)+1e-7>=p.rest.until){
  endFamilyRest(s,p);delete p.rest;return false;
 }
 if(!p.rest.settled&&dt){
  if(distance(p,bed)<.17||walk(s,p,bed,dt,1.45))p.rest.settled=true;
 }
 return !!p.rest.settled;
}
// One pace for all realm activity. Save timestamps and event deadlines remain
// in simulation seconds; only incoming real elapsed time is scaled.
export const REALM_PLAY_RATE=.3;
export function advanceRestingRealm(s,wallSeconds,active=[2],frameDriven=false){
 const seconds=wallSeconds*REALM_PLAY_RATE;
 const who=s.retribution?active.map(id=>s.players[id]).filter(p=>alive(p)&&!p.offline&&!p.ghost):[];
 const boost=who.length&&who.every(p=>checkHeroRest(s,p));
 if(!boost)return advanceRealm(s,seconds,active,frameDriven);
 const toWake=(Math.min(...who.map(p=>p.rest.until))-realmCalendarTime(s))*realmClockPace(s);
 const faster=Math.min(4,Math.max(0,seconds)*12,Math.max(0,toWake));
 return advanceRealm(s,faster,active,frameDriven);
}
function indoorWalk(s,p,d,dt,speed){
 const from=roomAt(s,p.x,p.y),to=roomAt(s,d.x,d.y);
 if((!from&&!to)||from===to)return null;
 if(p.role&&(houseLevel(p)>0||p.houseRamp!=null))return false; // Reach the ground floor before using the exterior door.
 const b=from??to,{w}=roomBounds(b),{u,v}=roomLocal(b,p.x,p.y);
 const outside=doorPoint(b,.31),inside=doorPoint(b,-.28);
 const step=aim=>{
  const u=aim.x-p.x,v=aim.y-p.y,l=Math.hypot(u,v),m=Math.min(l,dt*speed);
  if(l>.001&&m>0){p.x+=u/l*m;p.y+=v/l*m;if(!p.mouseFacing)aimToward(p,u,v);}
  const here=roomAt(s,p.x,p.y)?.id??null;
  if(p.inside!==here){delete p.nav;waypointCache.delete(p);}
  if(p.role)syncHouseRoom(s,p);else p.inside=here;
 };
 if(!from){
  if(distance(p,outside)>.16&&!(u>=w&&u<w+.47&&Math.abs(v)<.24)){
   walk(s,p,outside,dt,speed,false,true);return false;
  }
 }else if(distance(p,inside)>.19&&!(u>w-.45&&Math.abs(v)<.24)){step(inside);return false;}
 if(p.role){if(passableDoor(b))step(from?outside:inside);return false;}
 b.door??={hp:45,open:false,locked:false};
 if(!from&&b.door.locked&&p.home!==b.id)return false;
 if(b.door.hp>0){b.door.open=true;b.door.locked=false;b.door.closeAt=s.time+1.4;}
 step(from?outside:inside);return false;
}
function inJamb(b,n){
 if(houseLevel(n))return false;
 const {u,v}=roomLocal(b,n.x,n.y);return Math.abs(u-roomBounds(b).w)<.24&&Math.abs(v)<.58;
}
function clearDoorKnock(s,b){
 const q=b.door?.knock;if(!q)return;
 const n=s.people[q.resident];
 if(n?.answerDoor===b.id)delete n.answerDoor;
 delete b.door.knock;
}
function activeDoorKnock(s,b,q){
 const p=q&&s.players[q.role];
 return p&&alive(p)&&!p.offline&&!p.ghost&&!p.inside&&!houseLevel(p)&&!p.rest&&
  b?.hp>0&&b.door?.hp>0&&!b.door.open&&q.expires>s.time&&distance(p,doorPoint(b))<=1.6;
}
function doorAudience(s,p,n){
 const b=n?.answerDoor&&s.buildings[n.answerDoor],q=b?.door?.knock;
 return Boolean(q?.ready&&q.resident===n.id&&q.role===p.role&&activeDoorKnock(s,b,q)&&
  n.inside===b.id&&!houseLevel(n)&&distance(n,doorPoint(b))<=.72);
}
export function canSpeakToCitizen(s,p,n){
 return Boolean(n&&alive(n)&&distance(p,n)<=2.2&&
  (((p.inside??null)===(n.inside??null)&&matchingHouseFloor(p,n))||doorAudience(s,p,n)));
}
function knockOnDoor(s,p,b){
 if(p.ghost||p.inside||b.door.open||!b.door.locked)return msg(false,'Knock from outside on a closed, locked door.');
 let q=b.door.knock;
 if(q&&(!activeDoorKnock(s,b,q)||!alive(s.people[q.resident]))){clearDoorKnock(s,b);q=null;}
 if(q){
  if(q.role!==p.role)return msg(false,'Someone else is already waiting for the householder.');
  const n=s.people[q.resident];
  if(!doorAudience(s,p,n))return msg(true,'You hear footsteps. Give them a moment.');
  return {...msg(true,n.name+' answers through the door.'),person:n.id};
 }
 const n=Object.values(s.people).filter(n=>alive(n)&&n.inside===b.id&&inRoom(b,n.x,n.y)&&!n.party&&!n.event&&!n.messenger&&
  !n.campDuty&&!n.combat&&!n.construction&&!n.answerDoor&&!houseLevel(n)&&!citizenTalking(s,n))
  .sort((a,c)=>distance(a,doorPoint(b))-distance(c,doorPoint(b))||a.id.localeCompare(c.id))[0];
 if(!n)return msg(true,'You knock, but nobody answers.');
 b.door.knock={role:p.role,resident:n.id,ready:false,expires:s.time+16};n.answerDoor=b.id;n.bed=false;
 return msg(true,'You knock. Someone inside is coming to the door.');
}
function tickDoorAnswer(s,n,dt){
 const b=s.buildings[n.answerDoor],q=b?.door?.knock,p=q&&s.players[q.role];
 if(!q||q.resident!==n.id||!activeDoorKnock(s,b,q)||n.inside!==b.id||n.party||n.combat||houseLevel(n)){
  if(q?.resident===n.id)clearDoorKnock(s,b);
  delete n.answerDoor;return false;
 }
 n.bed=false;
 if(q.ready){aimToward(n,p.x-n.x,p.y-n.y);return true;}
 if(walk(s,n,doorPoint(b,-.37),dt,2.45)){
  q.ready=true;q.expires=s.time+18;
  aimToward(n,p.x-n.x,p.y-n.y);
  pushReport(s,n.name,'Who’s there? Knock again to talk through the door.','dialogue',{person:n.id,town:n.flag,building:b.id,privateTo:p.role});
 }
 return true;
}
function updateDoors(s){
 const users=[...Object.values(s.players),...Object.values(s.people)];
 for(const b of Object.values(s.buildings)){
  const d=b.door;if(!d)continue;
  if(d.knock&&(!activeDoorKnock(s,b,d.knock)||!alive(s.people[d.knock.resident])))clearDoorKnock(s,b);
  if(d.hp<=0||b.hp<=0)continue;
  const shelter=b.familyShelterUntil>s.time;
  const canLock=(isNight(s)||shelter)&&!(d.unlockedUntil>s.time);
  if(shelter&&!d.open)continue;
  if(!canLock)d.locked=false;
  if(d.open&&d.closeAt<=s.time&&!users.some(n=>inJamb(b,n))){
   d.open=false;delete d.closeAt;
   if(canLock&&HOUSING.includes(b.type)&&users.some(n=>n.home===b.id&&n.inside===b.id&&n.bed))d.locked=true;
  }else if(!d.open&&canLock&&HOUSING.includes(b.type)&&users.some(n=>n.home===b.id&&n.inside===b.id&&n.bed))d.locked=true;
 }
}

function depositDrop(s,p,pack,flag,offset=0){
 if(!count(pack))return null;
 let x=p.x+(houseLevel(p)?0:offset),y=p.y;
 if(!houseLevel(p)&&wetPlacementTile(s,x,y)){
  // An automatic spill or delivery can strand cargo on the closest
  // dry tile, but never create a pile underneath a body of water.
  let dry=null,best=Infinity;
  for(let v=Math.floor(y)-4;v<=Math.floor(y)+4;v++)for(let u=Math.floor(x)-4;u<=Math.floor(x)+4;u++){
   const q={x:u+.5,y:v+.5},d=distance(q,{x,y});
   if(d>4||d>=best||wetPlacementTile(s,u,v)||blocked(s,q.x,q.y)||!sameRealmLand(s,p,q))continue;
   if(trail({x,y},q).some(t=>wallBlocks(s,t.x+.5,t.y+.5,.46)))continue;
   dry=q;best=d;
  }
  if(!dry)return null;
  ({x,y}=dry);
 }
 const d={id:next(s,'d'),x,y,pack:bags(pack),flag:flag??null,reserved:null,...(p.role?{ownerRole:p.role}:{}),
  ...(s.buildings[p.inside]&&inRoom(s.buildings[p.inside],x,y)?{inside:p.inside,...(houseLevel(p)?{houseHeight:houseLevel(p)}:{})}:{})};
 s.drops[d.id]=d;return d;
}
function dropBag(s,p){const d=depositDrop(s,p,p.pack,p.flag);if(d){d.qualities={...p.quality};p.pack={};p.quality={};}return d;}
const wagonWaterBarrier=(s,x,y)=>(waterTile(terrain(s,x,y))||looseWaterAt(s,x,y)>=4)&&!roadBridgeAt(s,x,y)?.deck;
const waypointCache=new WeakMap();
// Town/camp decisions run at an intentionally coarse rate. Hostile
// footsteps don't: carry the planned leg into ordinary simulation ticks.
// Scratch movement ownership must never be serialized into a realm save.
const campWalkPlans=new WeakMap(),foeDrivenAt=new WeakMap(),campaignWalkPass=new WeakSet();
function campDecisionPass(s,d,dt){
 const plan={planning:usesDuels(s),legs:new WeakMap()};
 campWalkPlans.set(s,plan);
 try{advanceOrcRivalries(s,d,dt);livingFactionWork(s,d,dt);}
 finally{plan.planning=false;}
}
function campStep(s,n,dt){
 const plan=campWalkPlans.get(s),leg=plan?.legs.get(n);
 if(!leg||n.event||!n.camp)return false;
 if(walk(s,n,leg.to,dt,leg.speed,leg.wagon,leg.jamb))plan.legs.delete(n);
 return true;
}

class PathQueue {
 constructor(){this.a=[];}
 add(x){const a=this.a;let i=a.length;a.push(x);while(i){const p=(i-1)>>1;if(a[p].score<=x.score)break;a[i]=a[p];i=p;}a[i]=x;}
 pop(){const a=this.a,top=a[0],end=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1].score<a[j].score)j++;if(a[j].score>=end.score)break;a[i]=a[j];i=j;}a[i]=end;}return top;}
}
const NAV_EDGES=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const NAV_PACE={major:.63,town:.78,home:.92,foot:1.03};
const swimsFast=n=>!n.role&&n.wild==='slime'&&n.oozeColor==='blue';
const NPC_WADE_COST=6.5;
function navWet(s,x,y){
 const k=cellKey(x,y),kind=terrain(s,x,y);
 // Skip the surface/bed query for the overwhelmingly common dry tiles.
 if(!s.voxelWater?.[k]&&!s.waterFeeds?.[k]&&kind!=='ocean'&&kind!=='sand'&&kind!=='river')return false;
 return waterSurfaceLevel(s,x,y)!==null;
}
const tileDeckAt=(s,x,y,under)=>!under&&roadSurfaceHeight(s,x,y)!==null;
function legPath(s,start,target,wagon,max=950){
 const foot=!wagon&&!start.role,aquatic=foot&&swimsFast(start),layer=(x,y,under)=>cellKey(x,y)+(under?'/under':'');
 const sx=Math.floor(start.x),sy=Math.floor(start.y),tx=Math.floor(target.x),ty=Math.floor(target.y);
 const h=(x,y)=>Math.hypot(tx-x,ty-y)*(aquatic?.5:.63);
 const open=new PathQueue(),seen=new Map(),tiles=new Map(),edges=new Map();
 const zero={x:sx,y:sy,g:0,score:h(sx,sy),under:foot&&!!start.bridgeUnder,parent:null};open.add(zero);seen.set(layer(sx,sy,zero.under),0);
 let best=zero;
 for(let n=0;n<max&&open.a.length;n++){
  const cur=open.pop();
  if(cur.g>seen.get(layer(cur.x,cur.y,cur.under)))continue;
  if(h(cur.x,cur.y)<h(best.x,best.y))best=cur;
  if(cur.x===tx&&cur.y===ty){best=cur;break;}
  for(const [dx,dy] of NAV_EDGES){
   const x=cur.x+dx,y=cur.y+dy,k=cellKey(x,y);
   let tile=tiles.get(k);
   if(!tile){
    const rd=roadAt(s,x,y),tier=s.directed?roadTier(s,x,y):null;
    tile={pace:tier?NAV_PACE[tier]:rd?.76:costTile(s,x,y)*(wagon?2.1:1),wet:foot&&s.directed&&navWet(s,x,y),deck:foot&&s.directed&&!!rd&&tileDeckAt(s,x+.5,y+.5,false),
     stop:wagon&&wagonWaterBarrier(s,x,y)||!(x===tx&&y===ty)&&blocked(s,x+.5,y+.5)};
    tiles.set(k,tile);
   }
   if(tile.stop)continue;
   const span=dx&&dy?Math.SQRT2:1,higher=seen.get(k)??Infinity,lower=seen.get(layer(x,y,true))??Infinity;
   const floor=tile.wet?(aquatic?.5:tile.pace*NPC_WADE_COST):tile.pace;
   // Avoid another grade query when neither layer can improve.
   const early=cur.g+span*Math.min(tile.pace,floor);
   if(early>=higher&&(!foot||early>=lower))continue;
   let under=false;
   if(s.directed){
    const ox=cur.parent?cur.x+.5:start.x,oy=cur.parent?cur.y+.5:start.y;
    const ex=x+.5,ey=y+.5;
    const edge=cur.parent?layer(cur.x,cur.y,cur.under)+'/'+k:null;
    let pass=edge?edges.get(edge):undefined;
    if(pass===undefined){
     const vx=ex-ox,vy=ey-oy;
     const surface=foot?npcBridgeStep(s,ox,oy,ex,ey,cur.under):gradeAllows(s,ox,oy,ex,ey)?0:-1;
     pass=surface>=0&&!blocked(s,ox+vx*.2,oy+vy*.2)&&!blocked(s,ox+vx*.4,oy+vy*.4)&&
      !blocked(s,ox+vx*.6,oy+vy*.6)&&!blocked(s,ox+vx*.8,oy+vy*.8);
     pass=pass?surface:-1;
     if(edge)edges.set(edge,pass);
    }
    if(pass<0)continue;
    under=pass===1;
   }
   const g=cur.g+span*(under||!tile.deck?floor:tile.pace);
   const state=layer(x,y,under);if(g>=(seen.get(state)??Infinity))continue;
   seen.set(state,g);open.add({x,y,g,under,score:g+h(x,y),parent:cur});
  }
 }
 const path=[];for(let p=best;p?.parent;p=p.parent)path.push({x:p.x+.5,y:p.y+.5});
 path.reverse();if(best.x===tx&&best.y===ty)path.push(target);return path;
}
export function walk(s,p,d,dt,speed=3,wagon=false,jamb=false){
 if(!d)return false;
 if(p.creature){
  const plan=campWalkPlans.get(s);
  const reached=()=>distance(p,d)<.18&&(!s.directed||roomAt(s,p.x,p.y)?.id===roomAt(s,d.x,d.y)?.id);
  if(plan?.planning){
   if(reached())return true;
   // A worker cannot run a second errand before reaching the first.
   if(!plan.legs.has(p))plan.legs.set(p,{to:{x:d.x,y:d.y},speed,wagon,jamb});
   return false;
  }
  // Combat/needs have already driven this particular actor this step.
  if(campaignWalkPass.has(s)&&foeDrivenAt.get(p)===s.time)return reached();
 }
 if(p.bodyCarry||p.bodyCart)speed*=p.bodyCart ? .71 : .82;
 if(!jamb)speed*=option(s,p.role?'playerSpeed':'npcSpeed')*hostilePower(p)*(p.creature?WAR_KIN[smartHostileKin(p)]?.speed??1:1);
 if(s.directed&&!jamb&&!p.bodyCart){
  const x=p.x,y=p.y,r=indoorWalk(s,p,d,dt,speed);if(r!==null){if(p.role)rememberMarchBearing(p,p.x-x,p.y-y);return r;}
 }
 const remaining=distance(p,d);if(remaining<.11)return true;
 // Residents leave from the same physical door they entered rather than attempting to path through a wall.
 const room=!s.directed&&buildingAt(s,p.x,p.y,0);
 if(room&&distance(room,d)>room.radius+.12){
  const door=atBuilding(room),dx=door.x-p.x,dy=door.y-p.y,gap=Math.hypot(dx,dy);
  const step=Math.min(gap,speed*dt);
  if(gap>0&&step>0){p.x+=dx/gap*step;p.y+=dy/gap*step;if(p.role)rememberMarchBearing(p,dx,dy);if(!p.mouseFacing)aimToward(p,dx,dy);}
  if(distance(p,room)>=room.radius&&p.role!==2&&p.inside===room.id)p.inside=null;
  waypointCache.delete(p);return distance(p,d)<.18;
 }
 const terminalObject=buildingAt(s,d.x,d.y,0);
 const aquatic=swimsFast(p),preferDry=s.directed&&!p.role&&!wagon&&!aquatic;
 // The new key naturally discards waypoints made before this routing rule.
 let plan=waypointCache.get(p)??(!p.role?p.nav:null),key=cellKey(d.x.toFixed(1),d.y.toFixed(1))+':'+wagon+(preferDry?':bridge':aquatic?':swim':'');
 const step=(target,tm)=>{
  const dx=target.x-p.x,dy=target.y-p.y,dd=Math.hypot(dx,dy);
  if(dd<.045)return;
  const x=Math.floor(p.x),y=Math.floor(p.y),rd=p.bridgeUnder?null:roadAt(s,x,y),
   wet=aquatic&&!p.inside&&navWet(s,x,y)&&!tileDeckAt(s,p.x,p.y,p.bridgeUnder);
  let rate=speed*(wet?2:(s.directed&&!p.bridgeUnder?roadPace(s,x,y):0)||(rd?({stone:1.38,wood:1.22,dirt:1.12}[rd]??1):1/costTile(s,x,y)));
  if(p.buffs?.fleet>s.time||p.buffs?.rally>s.time)rate*=1.35;
  if(p.stats?.agility>=4)rate*=1.10;
  if(p.role)rate*=specialFootPace(s,p,rd);
  else if(p.buffs?.treeSlow>s.time)rate*=.75;
  const m=Math.min(dd,rate*tm),nx=p.x+dx/dd*m,ny=p.y+dy/dd*m;
  const surface=jamb||p.inside?0:!p.role&&!wagon?npcBridgeStep(s,p.x,p.y,nx,ny,p.bridgeUnder):gradeAllows(s,p.x,p.y,nx,ny)?0:-1;
  if(surface>=0&&!(wagon&&wagonWaterBarrier(s,Math.floor(nx),Math.floor(ny)))&&
     (!blocked(s,nx,ny)&&(!s.directed||m<=.16||!blocked(s,(p.x+nx)/2,(p.y+ny)/2)&&
       (m<=.42||!blocked(s,p.x+(nx-p.x)*.25,p.y+(ny-p.y)*.25)&&!blocked(s,p.x+(nx-p.x)*.75,p.y+(ny-p.y)*.75)))||
       !s.directed&&(distance(d,{x:nx,y:ny})<.2||blocked(s,p.x,p.y)||terminalObject&&distance(d,{x:nx,y:ny})<terminalObject.radius+.15))){
   const housePos=s.directed&&p.role?moveHouseActor(s,p,nx,ny):{x:nx,y:ny};if(!housePos)return;
   const movedX=housePos.x-p.x,movedY=housePos.y-p.y;
   p.x=housePos.x;p.y=housePos.y;if(surface===1)p.bridgeUnder=true;else if(p.bridgeUnder)delete p.bridgeUnder;if(p.role)rememberMarchBearing(p,movedX,movedY);
   if(!p.mouseFacing)aimToward(p,movedX,movedY);
   if(s.directed){if(p.role)syncHouseRoom(s,p);else p.inside=roomAt(s,p.x,p.y)?.id??null;if(!p.role&&!p.creature&&!p.inside)recordTraffic(s,p);}
  }
 };
 if(plan?.key===key&&!plan.path.length&&s.time<plan.retry)return false;
 if(!plan||plan.key!==key||!plan.path.length||s.time>plan.expires){
  const cap=Math.min(1,18/remaining);
  const end={x:p.x+(d.x-p.x)*cap,y:p.y+(d.y-p.y)*cap};
  let straight=true,under=!!p.bridgeUnder,waterCrossing=false;
  const wetMemo=new Map();
  const checks=Math.ceil(distance(p,end)*5);
  for(let q=1;q<=checks;q++){
   const x=p.x+(end.x-p.x)*q/checks,y=p.y+(end.y-p.y)*q/checks;
   const u=p.x+(end.x-p.x)*(q-1)/checks,v=p.y+(end.y-p.y)*(q-1)/checks;
   const surface=!p.role&&!wagon?npcBridgeStep(s,u,v,x,y,under):gradeAllows(s,u,v,x,y)?0:-1;
   if(surface<0){straight=false;break;}
   under=surface===1;
   if(preferDry&&!waterCrossing){
    const a=Math.floor(x),b=Math.floor(y),id=cellKey(a,b);
    let wet=wetMemo.get(id);if(wet===undefined){wet=navWet(s,a,b);wetMemo.set(id,wet);}
    // Consider a deck detour even when straight wading technically works.
    if(q<checks&&wet&&!tileDeckAt(s,x,y,under))waterCrossing=true;
   }
   if(q===checks)break;
   if(blocked(s,x,y)&&distance(end,{x,y})>.22||wagon&&wagonWaterBarrier(s,Math.floor(x),Math.floor(y))){straight=false;break;}
  }
  if(wagon&&remaining>3)straight=false;
  const route=!straight||waterCrossing?legPath(s,p,end,wagon,straight?384:950):null;
  plan={key,path:!route||straight&&route.at(-1)!==end?[end]:route,expires:s.time+12,retry:s.time+.5};waypointCache.set(p,plan);if(!p.role&&s.directed)p.nav=plan;
 }
 while(plan.path.length&&distance(p,plan.path[0])<.13)plan.path.shift();
 if(plan.path.length){
  const x=p.x,y=p.y;step(plan.path[0],dt);
  if(p.x===x&&p.y===y){
   const aim=plan.path[0],angle=Math.atan2(aim.y-y,aim.x-x);
   for(const offset of [1,-1,1.6,-1.6,2.2,-2.2]){
    const avoid={x:x+Math.cos(angle+offset)*.95,y:y+Math.sin(angle+offset)*.95};
    if(blocked(s,avoid.x,avoid.y)||wagon&&wagonWaterBarrier(s,Math.floor(avoid.x),Math.floor(avoid.y)))continue;
    step(avoid,dt);
    if(x!==p.x||y!==p.y){plan.path.unshift(avoid);break;}
   }
   if(x===p.x&&y===p.y){const retry={key,path:[],retry:s.time+.65,expires:s.time+.65};waypointCache.set(p,retry);if(!p.role&&s.directed)p.nav=retry;}
  }
 }
 return distance(p,d)<.18;
}
export const REALM_MOTION_MS=4000;
const SPRINT_DRAIN=26,SPRINT_READY=20,AUTO_SPRINT_READY=25,REALM_STEP_LEASE=.12;
export function stopRealmStride(p){delete p.strideLease;delete p.sprinting;delete p.autoSprintActive;}
function noteRealmStride(s,p,sprinting){
 p.strideLease=s.time+REALM_STEP_LEASE;
 if(sprinting)p.sprinting=true;else delete p.sprinting;
}
function recoverRealmStamina(s,p,start,dt){
 if(usesDuels(s)&&p.guardHeld)return;
 // A brief lease covers the gap between movement packets. Releasing
 // movement cancels it immediately, and a lost packet cannot latch it.
 const moving=clamp((p.strideLease??0)-start,0,dt);
 const recover=(dt-moving)*24+(p.sprinting?0:moving*12);
 p.stamina=Math.min(100,(p.stamina??100)+recover*option(s,'staminaRegen')*(1+specialBuff(p,'emptyRegen')*(p.stamina<20)+specialBuff(p,'luckRegen')*(p.buffs?.fortune>s.time)+
  ((!p.food||!p.water)?specialBuff(p,'starveStamina'):0)+((p.lastSpecialBlock??-Infinity)+4>s.time?specialBuff(p,'guardRegen'):0)+(specialBuff(p,'companyStamina')&&treeCompany(s,p,6).length?specialBuff(p,'companyStamina'):0))+(p.sprinting?0:moving*12*option(s,'staminaRegen')*specialBuff(p,'walkRegen'))+(dt-moving)*24*option(s,'staminaRegen')*specialBuff(p,'stillRegen'));
 if(!moving)stopRealmStride(p);
 if(p.sprintExhausted&&p.stamina>=SPRINT_READY)delete p.sprintExhausted;
}
export function predictRealmStep(s,p,dx,dy,dt,sprint=false){
 const length=Math.hypot(dx,dy);if(!length)return;
 if(p.rest)return;
 const oldX=p.x,oldY=p.y;
 const x=Math.floor(p.x),y=Math.floor(p.y),road=roadAt(s,x,y);
 const haste=(p.buffs?.fleet??0)>s.time||(p.buffs?.rally??0)>s.time;
 const pace=option(s,'playerSpeed');
 const rate=5.2*pace*((s.directed?roadPace(s,x,y):0)||(road?({stone:1.38,wood:1.22,dirt:1.12}[road]??1):1/costTile(s,x,y)))*(p.stats?.agility>=4?1.10:1)*(haste?1.35:1);
 const guarding=usesDuels(s)&&p.guardHeld;
 const stamina=Number.isFinite(p.stamina)?p.stamina:100;
 // A touch request is a persistent intent, not permission to bypass the
 // stamina gate. Both host and client replay this same start/finish rule.
 const auto=sprint==='auto',canRun=!guarding&&!p.ghost&&!p.bodyCart&&!p.bodyCarry;
 if(!auto||!canRun||stamina<=0)delete p.autoSprintActive;
 const ready=auto?(p.autoSprintActive||stamina>=AUTO_SPRINT_READY):sprint===true&&!p.sprintExhausted;
 const drain=SPRINT_DRAIN*(1-specialBuff(p,'sprintEffort'))*(p.buffs?.treeMarch>s.time?.55:1);
 const running=ready&&canRun?Math.min(dt,Math.max(0,stamina)/drain):0;
 const stride=dt*rate*(p.bodyCart ? .71 : p.bodyCarry ? .82 : 1)*specialFootPace(s,p,road)*(guarding?.62*(1+specialBuff(p,'guardWalk')):1);
 let remaining=(pace===1?Math.min(.22,stride):stride)*(1+(dt>0?running/dt*(1+(stamina>=80?specialBuff(p,'runFull')*2:0)+(!p.armor&&!gearEquippedItem(p,'armor')?specialBuff(p,'lightSprint')*2:0)):0));
 while(remaining>1e-6){
  const step=Math.min(.22,remaining),mx=dx/length*step,my=dy/length*step;remaining-=step;
  const stepTo=(x,y)=>{
   const height=p.houseHeight,ramp=p.houseRamp;
   const pos=s.directed?moveHouseActor(s,p,x,y):{x,y};if(!pos)return false;
   // Test the actual rail-guided step. Testing the raw diagonal first stops
   // narrow stair flights as soon as the intended foot would touch the side wall.
   if(blocked(s,pos.x,pos.y)||(!p.inside&&!p.houseRamp&&!gradeAllows(s,p.x,p.y,pos.x,pos.y))||!bodyCartStep(s,p,pos)){
    if(height===undefined)delete p.houseHeight;else p.houseHeight=height;
    if(ramp===undefined)delete p.houseRamp;else p.houseRamp=ramp;
    return false;
   }
   p.x=pos.x;p.y=pos.y;
   if(s.directed)syncHouseRoom(s,p);
   return true;
  };
  if(!stepTo(p.x+mx,p.y+my)&&!(mx&&stepTo(p.x+mx,p.y))&&my)stepTo(p.x,p.y+my);
 }
 if(Math.hypot(p.x-oldX,p.y-oldY)>1e-7){
  if(running>0){
   p.stamina=Math.max(0,stamina-running*drain);
   if(p.stamina<1e-8){p.stamina=0;p.sprintExhausted=true;delete p.autoSprintActive;}
   else if(auto)p.autoSprintActive=true;
  }else if(sprint===true&&stamina<=0)p.sprintExhausted=true;
  noteRealmStride(s,p,running>0&&p.stamina>0);
 }
 rememberMarchBearing(p,p.x-oldX,p.y-oldY);
 if(!p.mouseFacing){if(usesDuels(s))aimToward(p,dx,dy);else if(dx)p.face=Math.sign(dx);}
}
export function replayRealmMotion(s,p,path,budget=Infinity){
 if(p.rest)return 0;
 let used=0;
 for(const [dx,dy,ms,sprint] of path){
  let rest=Math.min(ms,budget-used);if(rest<=0)break;
  used+=rest;
  while(rest>1e-5){const step=Math.min(rest,20);predictRealmStep(s,p,dx,dy,step*REALM_PLAY_RATE/1000,sprint);rest-=step;}
 }
 return used;
}
export function predictRealmGoal(s,p,dt){
 if(p.hp<=0||p.rest||!p.goal)return;
 const x=p.x,y=p.y;
 if(walk(s,p,p.goal,dt*REALM_PLAY_RATE,5.2))p.goal=null;
 if(p.x!==x||p.y!==y)noteRealmStride(s,p,false);
}
const nodeOrders=new Map();
function nearNode(s,pos,kind,r=12,flag=null,access=null,item=null,eligible=null){
 const x0=Math.floor(pos.x),y0=Math.floor(pos.y),fx=pos.x-x0,fy=pos.y-y0,key=r+':'+fx+':'+fy;
 let points=nodeOrders.get(key);
 if(!points){
  points=[];
  for(let y=Math.floor(fy-r);y<=Math.floor(fy+r);y++)for(let x=Math.floor(fx-r);x<=Math.floor(fx+r);x++){
   const d=Math.hypot(x+.5-fx,y+.5-fy);if(d<=r)points.push({x,y,d});
  }
  points.sort((a,b)=>a.d-b.d);
  if(nodeOrders.size>=90)nodeOrders.delete(nodeOrders.keys().next().value);
  nodeOrders.set(key,points);
 }
 for(const p of points){
  const x=x0+p.x,y=y0+p.y;
  const owner=(flag||access)?sector(s,x,y):null;
  if(flag&&owner!==flag||access&&owner&&owner!==access)continue;
  if(kind==='water'?!waterAt(s,x,y):nodeAt(s,x,y)!==kind)continue;
  if(kind!=='water'){
   if(s.settlementGen>=3){
    const stock=resourceNodeAt(s,x,y);
    if(!(stock?.amount>0)||kind==='bush'&&item==='food'&&!(stock.food>0))continue;
   }else if(s.nodes[cellKey(x,y)]?.ready>s.time)continue;
  }
  return {x:x+.5,y:y+.5};
 }
 return null;
}
function miningTool(p,kind,base,oldBonus=1){
 const item=gearEquippedItem(p,kind);
 if(item?.durability>0){const extra=gearStats(item).yield;gearWear(item);return base+Math.max(0,oldBonus-1)+extra;}
 return base+(p.pack[kind]?oldBonus:0);
}
function heroWeapon(p,k,gun=null){
 const modular=gun?gun.gearItem:k===p.weapon?gearEquippedItem(p,'weapon'):null;
 if(!modular)return {w:WEAPONS[k]??bareHand,modular:null};
 if(modular.durability<=0)return {w:null,modular};
 const effects=gearStats(modular),base=WEAPONS[k];
 return {w:{...base,damage:effects.damage,range:effects.reach,modular:true},modular};
}
// One bucket is one stored voxel unit (0.1 world units). Use the same
// debit for players, gathering workers and wells; no resource-yield multiplier.
export function takeSurfaceWater(s,x,y){
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||Math.abs(x)>1e8||Math.abs(y)>1e8)return false;
 if(looseWaterAt(s,x,y)>=1){
  if(!placeLooseWater(s,x,y,-1))return false;
 }else{
  if(!consumeNativeWater(s,x,y,1))return false;
  wakeVoxel(s,x,y);
 }
 refillRiverIntake(s,x,y);return true;
}
function harvestResourcePatch(s,p,k,x,y,mode,works){
 const q=resourceNodeAt(s,x,y,works?{raw:true}:undefined),kind=q?.kind,amount=q?.amount??0;
 if(kind==='stump'||kind==='sapling'){
  if(mode!=='uproot')return 'Uproot this stump to clear the ground.';
  if(Number.isFinite(q.fellAt)&&s.time-q.fellAt<1.4)return 'Wait for the tree to finish falling.';
  s.nodes[k]={kind:'clear',ready:0};bumpMap(s);add(p.pack,'wood',1);return null;
 }
 if(kind==='spring'&&works&&mode==='cap'){s.nodes[k]={kind:'clear',ready:0};bumpMap(s);return null;}
 if(!['tree','bush','stone'].includes(kind)||amount<1)return 'Nothing to gather here.';
 if(kind==='bush'){
  if(mode==='seed')return 'Bushes yield food first, then fiber.';
  if(mode==='food'&&!q.food)return 'This bush has no fruit left.';
 }
 // Workers still deliver normal food; players can eat or trade named fruit
 // or pack it as pantry rations for the same town and cooking loops.
 const fruit=p.role&&s.biomeEcology===1?REALM_FLORA[q.species]?.fruit:null;
 const item=kind==='tree'?'wood':kind==='stone'?'stone':q.food>0?(fruit??'food'):'fiber';
 const tool=kind==='tree'?'hatchet':kind==='stone'?'pick':null;
 if(tool)gearWear(gearEquippedItem(p,tool));
 add(p.pack,item,1);
 if(amount>1){
  const {food,fiber,...record}=q;
  const saved={...record,amount:amount-1};
  if(q.growEvery>0&&amount===q.cap)saved.growAt=s.time+q.growEvery;
  s.nodes[k]=saved;if(q.species&&kind==='bush'&&q.food===1)bumpMap(s);return null;
 }
 if(kind==='tree'){
  const dx=x+.5-p.x,dy=y+.5-p.y,length=Math.hypot(dx,dy);
  s.nodes[k]={kind:'stump',...(q.species?{species:q.species}:{}),cap:q.cap,ready:s.time+Math.max(2,rate(s,115,'resourceRegrow')/realmPlantWeather(s).regrow),
   regrows:true,fellAt:s.time,fallX:length>.01?dx/length:1,fallY:length>.01?dy/length:0};
 }else s.nodes[k]={kind:'clear',ready:0};
 bumpMap(s);return null;
}
function harvest(s,p,k,mode,works=false){
 if(!/^-?\d+,-?\d+$/.test(k))return 'Choose a nearby resource.';
 const [x,y]=k.split(',').map(Number);
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||Math.abs(x)>1e8||Math.abs(y)>1e8)return 'Choose a nearby resource.';
 const pos={x:x+.5,y:y+.5},kindHere=resourceAt(s,x,y);
 const waterDraw=mode==='scoop'||!works&&(kindHere==='spring'&&mode!=='cap'||(!kindHere||kindHere==='clear')&&waterAt(s,x,y)>=1);
 if(waterDraw){
  // A spring has a visible mouth; a bucket dipped into open water targets
  // the selected tile instead of a tree or plant offset within that tile.
  const at=kindHere==='spring'?pos:{x:x+.5,y:y+.5};
  if(distance(p,at)>1.7)return 'Walk within reach first.';
  if(!takeSurfaceWater(s,x,y))return 'This source is dry.';
  add(p.pack,'water',1);return null;
 }
 if(kindHere==='grass'){
  if(distance(p,pos)>1.7)return 'Walk within reach first.';
  const q=resourceNodeAt(s,x,y);if(!q)return 'There is no dry grass to gather here.';
  if(q.amount<1)return 'This grass is already depleted.';
  const start=realmCalendarTime(s),amount=q.amount-1;
  s.nodes[k]=amount?{kind:'grass',cap:q.cap,amount,growthStart:start,growthEnd:start+2*DAY/Math.max(.025,option(s,'resourceRegrow')),
   }:{kind:'clear',ready:0};
  if(!amount&&s.grassFlood)delete s.grassFlood[k];
  add(p.pack,'fiber',1);bumpMap(s);return null;
 }
 if(distance(p,pos)>1.7)return 'Walk within reach first.';
 if(s.settlementGen>=3)return harvestResourcePatch(s,p,k,x,y,mode,works);
 const kind=works?resourceAt(s,x,y):nodeAt(s,x,y),t=surfaceAt(s,x,y),n=s.nodes[k];
 if(!kind&&!waterTile(t)&&!looseWaterAt(s,x,y))return 'Nothing to gather here.';
 if(n?.ready>s.time&&!['cut','uproot','haul','cap'].includes(mode))return 'This resource is still replenishing.';

 if(kind==='tree'){
  if(mode==='cut'){s.nodes[k]={kind:'stump',ready:0};bumpMap(s);add(p.pack,'wood',yieldCount(s,miningTool(p,'hatchet',3,2)));add(p.pack,'seed',yieldCount(s,1));return null;}
  add(p.pack,'wood',yieldCount(s,1));add(p.pack,'seed',yieldCount(s,1));s.nodes[k]={kind,ready:s.time+rate(s,14,'resourceRegrow')};return null;
 }
 if(kind==='stump'||kind==='sapling'){
  if(mode!=='uproot')return 'Uproot this stump to clear the ground.';
  s.nodes[k]={kind:'clear',ready:0};bumpMap(s);add(p.pack,'wood',yieldCount(s,1));return null;
 }
 const growth=kind==='bush'?realmPlantWeather(s):null;
 if((kind==='bush'&&mode==='cut')||(kind==='stone'&&mode==='haul')||(kind==='spring'&&mode==='cap')){
  if(kind==='bush'){if(!(n?.ready>s.time))add(p.pack,'food',yieldCount(s,2*growth.food));add(p.pack,'fiber',yieldCount(s,2));}
  if(kind==='stone')add(p.pack,'stone',yieldCount(s,miningTool(p,'pick',3)));
  s.nodes[k]={kind:'clear',ready:0};bumpMap(s);return null;
 }
 if(kind==='bush'){add(p.pack,'food',yieldCount(s,2*growth.food));add(p.pack,'fiber',yieldCount(s,2));s.nodes[k]={kind,ready:s.time+rate(s,18,'resourceRegrow')/growth.regrow};return null;}
 if(kind==='stone'){add(p.pack,'stone',yieldCount(s,miningTool(p,'pick',3)));if(hash(s.seed,x,y,Math.floor(s.time/20))>.42)add(p.pack,'ore',yieldCount(s,1));s.nodes[k]={kind,ready:s.time+rate(s,14,'resourceRegrow')};return null;}
 return 'Nothing to gather here.';
}
function plant(s,p,x,y){
 if(!p.pack.seed||wetPlacementTile(s,x,y)||distance(p,{x:x+.5,y:y+.5})>2||blocked(s,x+.5,y+.5)||roadAt(s,x,y)||resourceSetback(s,x,y)||!['grass','forest'].includes(terrain(s,x,y)))return false;
 const n=nodeAt(s,x,y);if(n&&n!=='clear'&&(s.settlementGen>=3||n!=='stump'))return false;
 add(p.pack,'seed',-1);s.nodes[cellKey(x,y)]={kind:'sapling',ready:s.time+rate(s,40,'resourceRegrow')/realmPlantWeather(s).regrow};bumpMap(s);return true;
}
const clearMode={tree:'cut',stump:'uproot',sapling:'uproot',bush:'cut',stone:'haul',spring:'cap'};
const plotAdvice={tree:'Cut the trees, then uproot the stumps.',stump:'Uproot the stumps.',sapling:'Uproot the saplings.',bush:'Cut the bushes.',stone:'Haul away the stones.',spring:'Cap the springs.'};
function buildObstruction(s,x,y,r,except=null){
 for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++){
  if(Math.hypot(i+.5-x,j+.5-y)>r)continue;
  const b=except&&s.buildings[except];
  if(b&&Math.hypot(i+.5-b.x,j+.5-b.y)<b.radius*1.09+.85)continue;
  const n=nodeAt(s,i,j);
  if(Object.hasOwn(clearMode,n))return plotAdvice[n]+' Clear all resources near the proposed foundation first.';
 }
 return null;
}
function foundationAdvice(f){
 return 'Level the full '+f.tiles.length+'-tile foundation. The height difference is '+f.range.toFixed(2)+'; it must be '+f.tolerance.toFixed(2)+' or less.';
}
export const usesConstruction=s=>s.directed&&s.settlementGen>=3&&!!s.localDialogue;
export function enableRetribution(s){
 if(s.retribution===1||!usesConstruction(s))return false;
 s.retribution=1;return true;
}
const siteReady=(j,need)=>has(j.materials??j.material??{},need);
function draftRoad(s,r){const tile=r.tiles[r.i];return tile? r.project==='wall'?{x:tile.x,y:tile.y}:{x:Math.floor(tile.x)+.5,y:Math.floor(tile.y)+.5}:null;}
const roadNeed=r=>r.kind==='dirt'?{}:{[r.kind]:1};
export function workSite(s,id){
 const b=s.construction?.[id];if(b)return {id,x:b.x,y:b.y,flag:b.flag,kind:'building',label:display(b.type),autonomous:!!b.autonomous,need:b.need,materials:b.materials,required:b.required,work:b.work,labor:b.labor,state:b.state};
 const r=s.roadJobs?.[id],point=r&&r.phase!=='complete'&&draftRoad(s,r);if(!point)return null;
 const tile=r.tiles[r.i],bridge=Number.isFinite(tile.bridgeZ)||r.kind!=='dirt'&&wetPlacementTile(s,point.x,point.y);
 return {id,...point,flag:r.flag,kind:'road',label:display(r.kind)+(r.project==='wall'?' wall':bridge?' bridge':' road'),
  materials:r.material,required:roadNeed(r),work:r.work??0,labor:r.kind==='stone'?4:2.5,state:r.phase,index:r.i,total:r.tiles.length};
}
export function constructionCarriers(s){
 if(!s.retribution)return new Set();
 const orders=[...Object.values(s.construction??{}),...Object.values(s.roadJobs??{}),...Object.values(s.director?.towns??{}).map(t=>t.project)];
 const carriers=new Set(orders.flatMap(j=>j?.haul?.courier?[j.haul.courier]:[]));
 for(const e of Object.values(s.director?.events??{}))
  if(!e.finished&&e.plan.kind==='build'&&e.stage==='outbound'&&count(e.cargo))for(const id of e.plan.participants)carriers.add(id);
 return carriers;
}
function nearSiteWork(s,n,j,radius=1.7){
 if(!alive(n)||n.offline||n.ghost||n.rest||houseLevel(n)||n.inside&&n.inside!==j.target||distance(n,j)>radius)return false;
 return !s.retribution||gradeAllows(s,n.x,n.y,j.x,j.y)||j.waterWork;
}

function buildingWaterError(s,x,y,r){
 const reach=r*1.09+.05;
 for(let v=Math.floor(y-reach);v<=Math.floor(y+reach);v++)for(let u=Math.floor(x-reach);u<=Math.floor(x+reach);u++){
  const a=x-Math.max(u,Math.min(u+1,x)),b=y-Math.max(v,Math.min(v+1,y));
  if(a*a+b*b>reach*reach+1e-9)continue;
  const water=foundationWaterAt(s,u,v);
  if(water)return 'Foundation blocked by '+water+' at tile '+u+', '+v+(water.startsWith('standing water')?'. Drain the tile or choose dry ground.':'. Choose dry ground outside the waterway.');
 }
 return null;
}
const wetBuildingFootprint=(s,x,y,r)=>!!buildingWaterError(s,x,y,r);
function plotSiteError(s,p,type,x,y,project=null){
 const def=record(BUILD,type);
 if(!def||!Number.isFinite(x+y)||Math.abs(x)>1e8||Math.abs(y)>1e8||!project&&distance(p,{x,y})>7)return 'Choose a building site within seven tiles.';
 if(type!=='flag'&&HOUSING.indexOf(type)>0)return 'Build a tent first and upgrade it in place.';
 const flag=sector(s,x,y);
 if(project&&(flag??null)!==project.flag)return 'The lot changed ownership before the work finished.';
 if(s.directed&&flag&&!canBuildProperty(s,p,s.buildings[flag]))return 'Another faction owns this land.';
 const water=buildingWaterError(s,x,y,def[2]);if(water)return water;
 const foundation=s.directed?foundationFootprint(s,x,y,def[2]):null;
 if(foundation&&!foundation.flat)return foundationAdvice(foundation);
 if(type==='flag'?flag||sitesFor(s,...chunkAt(x,y)):!flag)return type==='flag'?'Flags must stand on neutral, unclaimed land.':'Raise a flag to claim this chunk first.';
 if(s.directed&&wallNearLot(s,x,y,def[2]))return 'Keep building foundations clear of wall sections.';
 if(buildingAt(s,x,y,def[2]+.35))return 'Leave more room between buildings.';
 if(Object.values(s.construction??{}).some(q=>q!==project&&distance(q,{x,y})<def[2]+q.radius+.35))return 'Leave more room between construction sites.';
 const checkTile=(i,j)=>{
  const territory=s.directed&&sector(s,i+.5,j+.5);
  if(territory&&!canBuildProperty(s,p,s.buildings[territory]))return 'Keep the full foundation clear of rival territory.';
  if(terrain(s,i,j)==='peak'||roadAt(s,i,j))return 'Pick ground clear of water, peaks, and roads.';
  if(['tree','stump','sapling'].includes(nodeAt(s,i,j)))return 'Cut the trees and uproot their stumps before placing this building.';
  return null;
 };
 if(foundation){
  for(const {x:i,y:j} of foundation.tiles){const reason=checkTile(i,j);if(reason)return reason;}
 }else for(let j=Math.floor(y-def[2]);j<=Math.floor(y+def[2]);j++)for(let i=Math.floor(x-def[2]);i<=Math.floor(x+def[2]);i++){
  if(distance({x:i+.5,y:j+.5},{x,y})>def[2]+.3)continue;
  const reason=checkTile(i,j);if(reason)return reason;
 }
 if(s.directed&&s.settlementGen>=3){const reason=buildObstruction(s,x,y,def[2]*1.09+.85);if(reason)return reason;}
 return null;
}
export function inspectStructurePlacement(s,p,type,x,y){
 const reason=plotSiteError(s,p,type,x,y);
 // Affordability never colours every patch of otherwise buildable ground
 // red. The HUD/action reports materials separately.
 return {ok:!reason,reason};
}
// Finalizing a foundation is a single transaction. Find dry, empty places
// before committing the structure, then clear the entire collision envelope
// without changing inventory, corpse identity, ownership, or work assignments.
const clearanceDirections=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]);
const clearanceCardinal=clearanceDirections.filter((_,i)=>i%6===0),clearanceProbe=clearanceDirections.filter((_,i)=>i%2===0);
const clearanceGap=.46;
function clearSurface(s,q,room=null,floor=0){
 if(!Number.isFinite(q.x+q.y)||blocked(s,q.x,q.y))return false;
 const inside=roomAt(s,q.x,q.y);
 if(!room)return !inside&&!foundationWaterAt(s,Math.floor(q.x),Math.floor(q.y))&&terrain(s,Math.floor(q.x),Math.floor(q.y))!=='peak';
 if(inside?.id!==room.id)return false;
 const here=roomLocal(room,q.x,q.y),plan=houseSpec(s,room),screen=plan?.screen;
 if(screen&&Math.abs(here.u-screen.u)<.10&&here.v>screen.v0-.03&&here.v<screen.v1+.03)return false;
 return !plan?.ramps.some(r=>(r.lower===floor||r.lower+1===floor)&&here.u>Math.min(r.from,r.to)&&here.u<Math.max(r.from,r.to)&&Math.abs(here.v-r.v)<r.half+.05);
}
function clearanceLane(s,from,to,{except=null,room=null,footprint=null}={}){
 const d=distance(from,to),n=Math.ceil(d/.14);
 let open=!footprint&&!blocked(s,from.x,from.y,except);
 for(let i=1;i<=n;i++){
  const x=from.x+(to.x-from.x)*i/n,y=from.y+(to.y-from.y)*i/n;
  // Only the completed foundation or the initial overlap can be escaped.
  // Do not let either operation jump a second wall or a neighbor's house.
  if(footprint&&distance(footprint,{x,y})<=footprint.clearance)continue;
  if(blocked(s,x,y,except)){if(open)return false;continue;}
  const inside=roomAt(s,x,y);
  if(inside&&inside.id!==room?.id&&inside.id!==except)return false;
  open=true;
 }
 return open;
}
function moveClearOccupant(s,p,q,{actor=false,room=null,floor=0}={}){
 p.x=q.x;p.y=q.y;
 if(room){p.inside=room.id;if(floor)p.houseHeight=floor;else delete p.houseHeight;}
 else{delete p.inside;delete p.houseHeight;}
 delete p.houseRamp;delete p.bridgeUnder;
 if(actor){
  if(p.bodyCart)haltBodyCart(s,p);
  if(p.role){stopRealmRest(s,p);stopRealmStride(p);p.goal=null;p.task=null;p.guardHeld=false;}
  else if(p.bed)delete p.bed;
  delete p.nav;delete p.workApproach;delete p.workApproachAt;waypointCache.delete(p);
  p.clearanceMove=(p.clearanceMove??0)+1;
 }
}
function clearanceObjects(s,center,limit,omit=null){
 const near=p=>p&&p!==omit&&Number.isFinite(p.x+p.y)&&distance(p,center)<limit;
 const items=[];
 for(const set of [s.players,s.people,s.foes])for(const p of Object.values(set??{}))
  if(alive(p)&&near(p))items.push({p,kind:'actor',r:.24});
 for(const p of Object.values(s.drops??{}))if(corpseOnGround(p)&&near(p))items.push({p,kind:'drop',r:p.corpse?.45:.23});
 for(const p of Object.values(s.ballistae??{}))if(near(p))items.push({p,kind:'item',r:.42});
 for(const p of bodyCartViews(s))if(near(p))items.push({p,kind:'cart',r:.66});
 for(const owner of Object.values(s.buildings)){
  if(!owner.yardClutter||owner.yardClutter.kind==='handcart'||distance(owner,center)>limit+6)continue;
  const p=yardPropAt(owner);if(near(p))items.push({p,owner,kind:'yard',r:.40});
 }
 return items;
}
function constructionClearance(s,b){
 if(b.type==='flag')return [];
 const clearance=b.type==='well'?b.radius*.72+.18:b.radius*1.09+.24;
 const lot={...b,clearance};
 const items=clearanceObjects(s,lot,clearance+7.3);
 const moving=items.filter(o=>distance(lot,o.p)<clearance+o.r),parked=items.filter(o=>!moving.includes(o));
 if(!moving.length)return [];
 const open=new Map(),plan=[];
 const sites=Object.values(s.construction??{}).filter(j=>distance(j,lot)>.25&&distance(j,lot)<clearance+12);
 for(const row of moving){
  const {p,r}=row,opts=[];
  for(let shell=0;shell<8;shell++)for(const [dx,dy] of clearanceDirections){
   const reach=clearance+r+.12+shell*.55,q={x:b.x+dx*reach,y:b.y+dy*reach};
   opts.push(q);
  }
  opts.sort((a,b)=>distance(a,p)-distance(b,p));
  const target=opts.find(q=>{
   if(parked.some(o=>distance(o.p,q)<o.r+r+.08)||sites.some(j=>distance(j,q)<j.radius*1.09+r+.18))return false;
   const k=q.x+','+q.y;let ok=open.get(k);
   if(ok===undefined){
    ok=sameRealmLand(s,lot,q)&&clearSurface(s,q)&&clearanceCardinal.some(([dx,dy])=>
     clearSurface(s,{x:q.x+dx*.24,y:q.y+dy*.24})&&gradeAllows(s,q.x,q.y,q.x+dx*.24,q.y+dy*.24));
    open.set(k,ok);
   }
   return ok&&clearanceLane(s,p,q,{except:b.id,footprint:lot});
  });
  if(!target)return null;
  parked.push({p:target,r});plan.push({...row,target});
 }
 return plan;
}
function applyConstructionClearance(s,plan){
 for(const {p,target,kind,owner} of plan){
  if(kind==='yard'){
   const at=roomLocal(owner,target.x,target.y);owner.yardClutter.u=at.u;owner.yardClutter.v=at.v;
  }else if(kind==='cart'){
   const cart=(s.bodyCarts??={})[p.id]??={...p};
   if(cart.driverRole&&s.players[cart.driverRole]?.bodyCart===cart.id)haltBodyCart(s,s.players[cart.driverRole]);
   delete cart.driverRole;moveClearOccupant(s,cart,target);
  }else moveClearOccupant(s,p,target,{actor:kind==='actor'});
 }
}
function unstuckHero(s,p){
 if(!alive(p)||p.ghost)return msg(false,'Only a living character can use Unstuck.');
 // Probe the real walking rules on copies, including stairs, cliffs,
 // closed doors and a hitched cart. The check never spends stamina.
 for(const [dx,dy] of clearanceProbe){
  const probe={...p,rest:null,guardHeld:false};
  for(let i=0;i<24&&distance(p,probe)<.085;i++)predictRealmStep(s,probe,dx,dy,.02*REALM_PLAY_RATE);
  if(distance(p,probe)>=.085)return msg(false,'You can still move here. Unstuck did not move you.');
 }
 const room=s.buildings[p.inside],inside=room?.hp>0&&(inRoom(room,p.x,p.y)||distance(p,room)<room.radius*1.09+.16)?room:null;
 const floor=inside?houseLevel(p):0;
 const items=clearanceObjects(s,p,6.4,p);
 for(let r=.30;r<=5.15;r+=.24)for(const [dx,dy] of clearanceDirections){
  const q={x:p.x+dx*r,y:p.y+dy*r};
  if(!sameRealmLand(s,p,q)||!clearSurface(s,q,inside,floor)||!clearanceLane(s,p,q,{room:inside})||
    items.some(o=>distance(o.p,q)<o.r+clearanceGap))continue;
  if(!clearanceCardinal.some(([u,v])=>clearSurface(s,{x:q.x+u*.22,y:q.y+v*.22},inside,floor)&&
     (inside||gradeAllows(s,q.x,q.y,q.x+u*.22,q.y+v*.22))))continue;
  moveClearOccupant(s,p,q,{actor:true,room:inside,floor});
  return msg(true,'Moved to the nearest clear space.');
 }
 return msg(false,'No safe, empty space was found close by. You were not moved.');
}

function plot(s,p,type,x,y,project=null,choice=null){
 const reason=plotSiteError(s,p,type,x,y,project);if(reason)return reason;
 const def=BUILD[type],flag=sector(s,x,y);
 const price=realmCost(s,def[1],'constructionCost');
 const heraldry=type==='flag'?validateFactionChoice(s,p.role,(project?.heraldry??choice)?.name,(project?.heraldry??choice)?.color):null;
 if(heraldry&&!heraldry.ok)return heraldry.error;
 if(usesConstruction(s)&&!project)return stakeConstruction(s,p,{x,y,type,flag:flag??null,radius:def[2],...(heraldry?.faction?{heraldry:heraldry.faction}:{})},price);
 const payment=project?[]:constructionPayment(s,p,flag,{x,y},price);
 if(!payment)return 'Not enough materials in the settlement storehouses and your pack.';
 const id=next(s,'b'),b={id,x,y,type,flag:flag??id,owner:flag?propertyOwner(s,s.buildings[flag])??p.role:p.role,radius:def[2],hp:type==='tower'?160:100,stock:{},qualities:{},queue:[]};
 const clearing=constructionClearance(s,b);if(!clearing)return 'Clear a safe space beside the foundation before finishing.';
 s.buildings[id]=b;resetBuildingQueries(s);
 if(heraldry?.faction&&!playerFactionStyle(s,p.role))(s.factionStyles??={})[playerFactionKey(p.role)]=heraldry.faction;
 if(s.directed&&!attachStreet(s,b)){delete s.buildings[id];resetBuildingQueries(s);return 'No open route from this door to a town road. Leave clear ground for an entrance or lay a street first.';}
 applyConstructionClearance(s,clearing);commitConstructionPayment(payment);claim(s,b,1);if(s.directed&&b.type==='flag')participantTown(s,b);if(s.directed)noteWorld(s,'structure.placed',{id,type,town:b.flag,x,y});grant(s,p,10);log(s,display(type)+' built.');return null;
}

const profiles={
 camp:{food:18,water:14,wood:7,fiber:4,stone:3,gold:8},
 farm:{food:90,water:45,wood:12,fiber:20,stone:7,ore:8,crystal:5,gold:60},
 village:{food:65,water:40,wood:45,fiber:30,stone:24,ore:18,crystal:8,gold:135},
 town:{food:90,water:60,wood:70,fiber:35,stone:55,ore:28,crystal:13,gold:225},
 city:{food:130,water:95,wood:110,fiber:55,stone:100,ore:48,crystal:25,gold:400}
};
function touchSite(s,q){
 if(!s.known[q.id]){
   const qty=profiles[q.kind]??profiles.farm;
  s.known[q.id]={...q,stock:{...qty,...(s.settlementGen>=3?industryRawStock(q.kind):{})},last:s.time};
 }
 const out=s.known[q.id],scrolls=q.kind==='farm'?{}:{scrollEmber:3,scrollLance:q.kind==='village'?1:3};
 if(!out.spellShelf){for(const [k,n] of Object.entries(scrolls))if(out.stock[k]===undefined)out.stock[k]=n;out.spellShelf=true;}
 const days=Math.floor((s.time-out.last)/realmDayLength(s));
 if(days>0){
  const rateScale=option(s,'marketRestock');
  const base={...(profiles[q.kind]??profiles.farm),...(s.settlementGen>=3?industryRawStock(q.kind):{}),...scrolls};
  for(const [k,baseline] of Object.entries(base)){
   const rate=Math.round(Math.max(1,Math.floor(baseline*.12))*rateScale);
   if((out.stock[k]??0)<baseline)add(out.stock,k,Math.min(days*rate,baseline-(out.stock[k]??0)));
  }
  if(s.settlementGen>=3&&s.localDialogue&&rateScale>0)produceMarketGoods(q.kind,out.stock,days);
  out.last+=realmDayLength(s)*days;
 }
 return out;
}
const atAny=(s,p,type,flag=null,r=2.25)=>nearest(buildingsOf(s,type,flag).filter(b=>distance(p,b)<b.radius+r),p);
function stockFor(s,b,type='store'){return buildingsOf(s,type,b.flag);}
function totals(s,b,type='store'){
 const out={};for(const a of stockFor(s,b,type))for(const [k,n] of things(a.stock))add(out,k,n);return out;
}
function feed(s,p,b){
 let food=null,water=null;
 for(const a of stockFor(s,b)){if(a.stock.food)food??=a;if(a.stock.water)water??=a;}
 if(!food||!water)return false;
 add(food.stock,'food',-1);add(water.stock,'water',-1);
 p.mealUntil=s.time+realmDayLength(s);return true;
}
const noms=['Sable','Bryn','Aster','Fen','Torren','Rowan','Nia','Iona','Kit','Orrin','Mira','Vale','Edda','Hal'];
function visitor(s,flag,town=null){
 const q=town?outskirts(s,flag,7,12,s.serial):nearSites(s,flag.x,flag.y,s.settlementGen>=3?165:s.settlementGen===2?18:3,s.settlementGen).find(q=>sameRealmLand(s,flag,q));
 if(!q)return;
 const id=next(s,'n'),name=noms[s.serial%noms.length],n=actor(id,q.x,q.y,null);
 Object.assign(n,{name,flag:flag.id,...(town?{town:town.id}:{}),home:null,job:null,party:null,unit:null,mode:'visiting',welcome:0,settled:false,inside:null,bed:false,mealUntil:0,dest:null,workAt:0});
 s.people[id]=n;
}
function releaseDuty(s,n){
 if(n.bodyCarry)releaseDeadBodyLoad(s,n);
 revokeAdvisor(s,n); if(n.civicVocation==='merchant')delete n.civicVocation;
 for(const d of Object.values(s.drops))if(d.reserved===n.id)d.reserved=null;
 n.task=null;n.dest=null;n.workAt=0;n.customJob=null;delete n.nav;waypointCache.delete(n);
}
function chooseHousing(s,n){
 return nearest(buildingsOf(s,null,n.flag).filter(b=>!b.fieldCamp&&HOUSING.includes(b.type)&&b.reservedHome==null&&Object.values(s.people).filter(p=>p.home===b.id&&alive(p)&&!p.child).length<BUILD[b.type][3]),n);
}
// An owned claim takes priority. Just outside town, use the closest
// finished building or banner, not the position of the player who clicked.
function companionTownAt(s,p,n){
 const owner=sector(s,n.x,n.y)??s.buildings[n.inside]?.flag;
 const owned=f=>f?.type==='flag'&&f.hp>0&&ownsProperty(s,p,f)&&sameRealmLand(s,n,f);
 if(owner){const f=s.buildings[owner];return owned(f)?f:null;}
 let found=null,best=12;
 for(const b of buildingsOf(s)){
  const f=s.buildings[b.flag??b.id];
  if(!owned(f)||b.generated)continue;
  const d=Math.max(0,distance(n,b)-(b.radius??0));
  if(d<best||d===best&&(!found||f.id<found.id)){found=f;best=d;}
 }
 return found;
}
function settleCompanion(s,p,n,f){
 // Keep the person, possessions and actual position. Transfer their town
 // membership and release their old bed only if they change settlements.
 const sameTown=n.flag===f.id,old=s.director?.towns?.[n.town??n.flag];
 const town=s.directed&&participantTown(s,f);
 if(old&&old!==town)old.roster=(old.roster??[]).filter(id=>id!==n.id);
 if(town){n.town=town.id;town.roster??=[];if(!town.roster.includes(n.id))town.roster.push(n.id);}
 else delete n.town;
 n.flag=f.id;n.settled=true;n.mode='resident';n.partySettler=true;
 n.job=null;n.askedJob=false;n.bed=false;n.leisure=null;
 delete n.talking;delete n.answerDoor;delete n.advisorWait;
 if(!sameTown||!homeOf(s,n)?.hp)n.home=null;
 n.home??=chooseHousing(s,n)?.id??null;
 n.homeSearch=s.time+8;
 if(s.directed)noteWorld(s,'resident.settled_from_party',{person:n.id,hero:p.id,town:town?.id??f.id,home:n.home});
}
function chooseWork(s,n){
 const work=buildingsOf(s,null,n.flag).filter(b=>own(JOBS,b.type));
 return work.map(b=>[b,Object.values(s.people).filter(x=>x.job===b.id&&!x.party&&!x.unit&&x.hp>0).length])
 .filter(([b,n])=>n<(b.type==='market'?3:b.type==='store'?4:b.type==='smith'?1:2))
 .sort(([a,an],[b,bn])=>an-bn||distance(n,a)-distance(n,b))[0]?.[0];
}
function reservedAt(s,b,k){
 return Object.values(s.markets).reduce((n,o)=>n+(o.abort?0:o.reserves?.[b.id]?.[k]??0),0);
}
const freeAt=(s,b,k)=>Math.max(0,(b.stock[k]??0)-reservedAt(s,b,k));
function findStock(s,b,k,kind='store'){return nearest(stockFor(s,b,kind).filter(f=>freeAt(s,f,k)>0),b);}
function demandTool(s,n,b,key,dt){
 if(!key||n.pack[key])return false;
 const source=findStock(s,b,key);
 if(!source)return false;
 if(walk(s,n,atBuilding(source),dt))shift(source.stock,n.pack,key,1);
 return true;
}
function industryWorker(s,n,b,dt){
 if(n.industryCargo){
  const {item,amount}=n.industryCargo;
  if(!walk(s,n,atBuilding(b),dt))return;
  const cargo={};shift(n.pack,cargo,item,amount);
  if(count(cargo)){depositDrop(s,n,cargo,n.flag);civicWork(s,n,1);}
  delete n.industryCargo;n.task=null;return;
 }
 let task=n.task?.kind==='industry'&&n.task.station===b.id?n.task:null;
 if(!task){
  if((n.industryRetry??0)>s.time){walkToWork(s,n,b,dt);return;}
  const recipes=industryRecipes(b.type),stock=stockFor(s,b);
  for(let i=0;i<recipes.length;i++){
   const j=((n.industryTurn??0)+i)%recipes.length,r=recipes[j];
   if(stock.some(k=>(k.stock[r.item]??0)>=15))continue;
   const canSupply=k=>things(r.inputs).every(([item,amount])=>freeAt(s,k,item)+(n.pack[item]??0)>=amount);
   const source=has(n.pack,r.inputs)?null:nearest(stock.filter(canSupply),n);
   if(!source&&!has(n.pack,r.inputs))continue;
   n.industryTurn=j+1;task=n.task={kind:'industry',station:b.id,item:r.item,source:source?.id??null};break;
  }
  if(!task){n.industryRetry=s.time+7;walkToWork(s,n,b,dt);return;}
 }
 const rec=industryRecipes(b.type).find(r=>r.item===task.item);
 if(!rec){n.task=null;return;}
 if(task.source){
  const source=s.buildings[task.source];
  if(!source||source.hp<=0||source.flag!==b.flag){n.task=null;return;}
  if(!walk(s,n,atBuilding(source),dt))return;
  if(!things(rec.inputs).every(([k,v])=>freeAt(s,source,k)+(n.pack[k]??0)>=v)){n.task=null;return;}
  for(const [k,v] of things(rec.inputs))shift(source.stock,n.pack,k,Math.max(0,v-(n.pack[k]??0)));
  task.source=null;
 }
 if(!walkToWork(s,n,b,dt))return;
 task.ready??=s.time+rate(s,rec.seconds,'workSpeed');
 if(s.time<task.ready)return;
 if(!pay(n.pack,rec.inputs)){n.task=null;return;}
 add(n.pack,rec.item,rec.count);n.industryCargo={item:rec.item,amount:rec.count};n.task=null;
}
function forester(s,n,b,dt){
 if(n.task?.kind!=='tree'&&n.task?.kind!=='return'&&demandTool(s,n,b,'hatchet',dt))return;
 const tools=['hatchet','shovel'],cargo=things(n.pack).reduce((sum,[k,v])=>tools.includes(k)?sum:sum+v,0);
 // Finish a tree once started, even if its last few cuts put the load over the threshold.
 if(cargo>=9&&n.task?.kind!=='tree')n.task={kind:'return'};
 if(n.task?.kind==='return'){
  if(walk(s,n,atBuilding(b),dt)){
   const tmp={};for(const [k,v] of things(n.pack))if(!tools.includes(k))shift(n.pack,tmp,k,v);
   depositDrop(s,n,tmp,n.flag);civicWork(s,n,count(tmp));n.task=null;
  }
  return;
 }
 if(!n.task){
  if((n.resourceRetry??0)>s.time){walk(s,n,atBuilding(b),dt);return;}
  const d=nearNode(s,b,'tree',15,n.flag);
  if(!d){n.resourceRetry=s.time+1.65;if(cargo)n.task={kind:'return'};else walk(s,n,atBuilding(b),dt);return;}
  n.task={kind:'tree',d};
 }
 const d=n.task.d,x=Math.floor(d.x),y=Math.floor(d.y);
 if(nodeAt(s,x,y)!=='tree'){n.task=null;n.workAt=0;return;}
 if(distance(n,d)>1.05){walk(s,n,d,dt);n.workAt=0;return;}
 if(!n.workAt)n.workAt=s.time+rate(s,(n.pack.hatchet||gearEquippedItem(n,'hatchet')?.durability>0) ? .65 : 1.15,'workSpeed');
 if(s.time<n.workAt)return;
 const fail=harvest(s,n,cellKey(x,y),'cut');
 if(fail||nodeAt(s,x,y)!=='tree')n.task=null;
 n.workAt=0;
}
function miner(s,n,b,dt){
 if(n.inside!==b.id&&n.task?.kind!=='exit'&&demandTool(s,n,b,'pick',dt))return;
 if(n.task?.kind==='exit'){
  if(!walk(s,n,atBuilding(b),dt))return;
  const tmp={};for(const [k,v] of things(n.pack))if(k!=='pick')shift(n.pack,tmp,k,v);
  depositDrop(s,n,tmp,n.flag);civicWork(s,n,count(tmp));n.task=null;return;
 }
 if(s.directed){
  // Crossing the threshold already updates inside. Wait until the miner
  // reaches their actual work tile before starting the extraction timer.
  if(!walkToWork(s,n,b,dt,2.45)){n.workAt=0;return;}
  if(!n.workAt)n.workAt=s.time+rate(s,n.pack.pick?10:17,'workSpeed');
 }else if(!n.inside){
  if(!walk(s,n,b,dt,2.45))return;
  n.inside=b.id;n.workAt=s.time+rate(s,n.pack.pick?10:17,'workSpeed');
 }
 if(s.time>=n.workAt){
  const r=hash(s.seed,Math.floor(b.x),s.serial++,41);add(n.pack,'stone',yieldCount(s,n.pack.pick?7:4));
  if(r>.70)add(n.pack,'ore',yieldCount(s,1+(r>.88?1:0)));if(r>.945)add(n.pack,'crystal',yieldCount(s,1));
  if(!s.directed)n.inside=null;
  n.task={kind:'exit'};n.workAt=0;
 }
}
function hauler(s,n,b,dt,isBank){
 if(!isBank&&!count(n.pack)&&haulWildBody(s,n,b,dt))return;
 if(!isBank&&!storeRoom(s,b,'goods')){
  const stuck=s.drops[n.task?.drop];if(stuck?.reserved===n.id)stuck.reserved=null;
  if(n.task?.kind==='haul')n.task=null;return;
 }
 const assigned=s.drops[n.task?.drop];
 const eligible=d=>!d.corpse&&d.ownerRole==null&&!d.ownerPerson&&!d.unclaimed&&d.flag===b.flag&&(!d.reserved||d.reserved===n.id)&&(isBank?d.pack.gold>0:things(d.pack).some(([k])=>k!=='gold'));
 if(count(n.pack)){
  if(walkToWork(s,n,b,dt)){for(const [k,c] of things(n.pack)){shift(n.pack,b.stock,k,c);if(n.quality[k])b.qualities[k]=Math.max(n.quality[k],b.qualities[k]??0);}n.quality={};n.task=null;civicWork(s,n,1);}
  return;
 }
 const d=(assigned&&eligible(assigned)?assigned:null)??nearest(Object.values(s.drops).filter(eligible),n);
 if(!d){walkToWork(s,n,b,dt);return;}
 d.reserved=n.id;n.task={kind:'haul',drop:d.id};
 if(!walk(s,n,d,dt))return;
 for(const [k,c] of things(d.pack))if(isBank?k==='gold':k!=='gold'){shift(d.pack,n.pack,k,c);if(d.qualities?.[k])n.quality[k]=d.qualities[k];}
 if(!count(d.pack))delete s.drops[d.id];else d.reserved=null;
 n.task=null;
}
const carcassSighting=new WeakMap();
function knownWildBodies(s){
 let row=carcassSighting.get(s);
 if(row?.time!==s.time){row={time:s.time,list:Object.values(s.drops).filter(d=>d.corpse?.wild&&cargoNonempty(d))};carcassSighting.set(s,row);}
 return row.list;
}
const haulableWild=(s,n,d)=>!!d?.corpse?.wild&&s.drops[d.id]===d&&cargoNonempty(d)&&corpseOnGround(d)&&
 !d.inside&&!d.bodyBench&&d.ownerRole==null&&!d.ownerPerson&&(d.unclaimed||d.flag===n.flag)&&(!d.reserved||d.reserved===n.id)&&
 (!sector(s,d.x,d.y)||sector(s,d.x,d.y)===n.flag);
function haulWildBody(s,n,b,dt){
 const held=corpseOnActor(s,n),owned=buildingsOf(s,'gatherer',b.flag).filter(g=>g.hp>0&&!g.buried);
 let target=owned.find(g=>g.id===n.task?.gatherer)??nearest(owned,n);
 if(held){
  if(!target){putDownBody(s,held,n);delete n.bodyCarry;n.task=null;return true;}
  const door=atBuilding(target);
  const spot=[door,...[.55,-.55,1.1,-1.1].map(a=>roomWorld(target,(target.radius+.6)*Math.cos(a),(target.radius+.6)*Math.sin(a)))]
   .find(q=>sameRealmLand(s,target,q)&&!wetPlacementTile(s,q.x,q.y)&&!blocked(s,q.x,q.y)&&!roomAt(s,q.x,q.y));
  if(!spot)return true;
  n.task={kind:'carry-carcass',gatherer:target.id};
  if(walk(s,n,spot,dt,2.45)&&distance(n,spot)<.25&&putDownBody(s,held,n,target)){
   n.task=null;delete n.bodyCarry;civicWork(s,n,1);
  }
  return true;
 }
 if(!target||(n.workAt??0)>s.time)return false;
 let d=n.task?.kind==='seek-carcass'?s.drops[n.task.drop]:null;
 if(n.task?.kind==='haul')return false;
 if(d&&(!haulableWild(s,n,d)||n.task.until<=s.time)){
  if(d.reserved===n.id)d.reserved=null;
  d=null;n.task=null;n.carcassRetry=s.time+8;
 }
 if(!haulableWild(s,n,d)){
  if((n.carcassRetry??0)>s.time)return false;
  d=nearest(knownWildBodies(s).filter(q=>haulableWild(s,n,q)&&distance(n,q)<19&&distance(target,q)<22&&sameRealmLand(s,n,q)),n);
  if(!d){n.carcassRetry=s.time+5;return false;}
  d.reserved=n.id;n.task={kind:'seek-carcass',drop:d.id,gatherer:target.id,until:s.time+30};
 }
 if(distance(n,d)<=1.05&&canReachDrop(s,n,d)){
  if(holdBody(s,n,d))n.task={kind:'carry-carcass',gatherer:target.id};
 }else walk(s,n,d,dt,2.6);
 return true;
}
function processWildBody(s,n,b,dt){
 if((n.workAt??0)>s.time)return false;
 const d=nearest(knownWildBodies(s).filter(q=>s.drops[q.id]===q&&corpseOnGround(q)&&q.bodyBench===b.id&&
   q.flag===b.flag&&!q.inside&&!q.reserved&&distance(b,q)<=b.radius+2),n);
 if(!d)return false;
 if(distance(n,d)>.95||!canReachDrop(s,n,d)){walk(s,n,d,dt,2.6);return true;}
 const meat=d.corpse.meat>0,item=meat?'meat':things(d.pack).find(([k])=>COMMODITIES.includes(k))?.[0];
 if(!item)return false;
 // Withdraw precisely one item only when a physical output pile was placed.
 const nearby=Object.values(s.drops).find(q=>!q.corpse&&q.flag===b.flag&&!q.reserved&&!q.ownerRole&&!q.ownerPerson&&
   !q.inside&&distance(q,n)<.65&&q.carcassOutput&&((q.qualities?.[item]??0)===(d.qualities?.[item]??0)));
 const q=nearby??depositDrop(s,n,{[item]:1},b.flag);
 if(!q)return true;
 if(nearby)add(q.pack,item,1);
 q.carcassOutput=true;
 if(d.qualities?.[item]){q.qualities??={};q.qualities[item]=d.qualities[item];}
 if(meat)d.corpse.meat--;else add(d.pack,item,-1);
 removeSpentCorpse(s,d);civicWork(s,n,1);n.workAt=s.time+rate(s,1.35,'workSpeed');
 return true;
}
function eraseTracks(s,cx,cy){
 if(!s.footpaths&&!s.treads)return;
 for(let y=cy*SIDE;y<(cy+1)*SIDE;y++)for(let x=cx*SIDE;x<(cx+1)*SIDE;x++){
  const k=cellKey(x,y);if(s.footpaths)delete s.footpaths[k];if(s.treads)delete s.treads[k];
 }
}
function recordTraffic(s,n){
 const x=Math.floor(n.x),y=Math.floor(n.y),k=cellKey(x,y);
 if(n.tread?.tile===k)return;
 n.tread={tile:k};
 if(roadAt(s,x,y)||waterTile(surfaceAt(s,x,y))||buildingAt(s,x+.5,y+.5,.16))return;
 const counts=s.treads??={};
 const old=counts[k];
 if(old&&old.at+1.4>s.time)return;
 // Different visits count once; standing, adjacent-cell shuffling and a single herd tick do not dig a trench.
 if(!old&&Object.keys(counts).length>=1800)delete counts[Object.keys(counts)[0]];
 const count=Math.min(100,(old?.count??(s.footpaths[k]??0)*10)+1);
 counts[k]={count,at:s.time};
 const depth=Math.floor(count/10),prev=s.footpaths[k]??0;
 if(depth>prev){s.footpaths[k]=depth;bumpMap(s);}
}
const tiers=['foot','home','town','major'];
const streetRank=k=>tiers.indexOf(k);
function setStreet(s,x,y,kind,tier,force=false){
 const k=cellKey(x,y),old=roadTier(s,x,y);
 if(!force&&streetRank(old)>streetRank(tier))return;
 if(s.roads[k]===kind&&s.roadTypes[k]===tier)return;
 s.roads[k]=kind;s.roadTypes[k]=tier;
 if(s.footpaths)delete s.footpaths[k];if(s.treads)delete s.treads[k];
 bumpMap(s);
}
function roadClear(s,x,y,except=null){
 return !buildingAt(s,x+.5,y+.5,.08,except)&&!wallBlocks(s,x+.5,y+.5,.68)&&!wetPlacementTile(s,x,y);
}
function localStreet(s,path,kind='dirt',tier='town'){
 if(!path.length||path.some(t=>!roadClear(s,t.x,t.y)))return false;
 for(let i=0;i<path.length;i++){const t=path[i];setStreet(s,t.x,t.y,kind,tier);addRoadLink(s,path[i-1],t);}
 return true;
}
function connectToRoad(s,start,target,limit=1400,lot=null){
 const tx=Math.floor(target.x),ty=Math.floor(target.y),x=Math.floor(start.x),y=Math.floor(start.y);
 const stack=[{x,y,p:null,depth:0}],seen=new Set([cellKey(x,y)]);
 let winner=null;
 for(let i=0;i<stack.length&&i<limit;i++){
  const n=stack[i],t=roadTier(s,n.x,n.y);
  if(t==='town'||t==='major'||n.x===tx&&n.y===ty){winner=n;break;}
  if(n.depth>26)continue;
  const dirs=mainDirs.slice().sort(([a,b],[c,d])=>Math.hypot(tx-n.x-a,ty-n.y-b)-Math.hypot(tx-n.x-c,ty-n.y-d));
  for(const [dx,dy] of dirs){
   const u=n.x+dx,v=n.y+dy,k=cellKey(u,v);
   if(!seen.has(k)&&(!lot||distance(lot,{x:u+.5,y:v+.5})>lot.radius-.03)&&roadClear(s,u,v)){seen.add(k);stack.push({x:u,y:v,p:n,depth:n.depth+1});}
  }
 }
 if(!winner)return null;
 const result=[];for(let n=winner;n;n=n.p)result.push({x:n.x,y:n.y});return result.reverse();
}
function straightApron(s,b,facing,angle){
 const lot={...b,facing,angle},front=doorPoint(lot,.55),[dx,dy]=dirOf(lot);
 const ray=trail(front,{x:front.x+dx*4,y:front.y+dy*4}),path=[];
 if(!ray.some(({x,y})=>['major','town'].includes(roadTier(s,x,y))))return null;
 for(const {x:u,y:v} of ray){
  if(!roadClear(s,u,v,b.id))break;
  path.push({x:u,y:v});
  if(['major','town'].includes(roadTier(s,u,v)))return {facing,angle,path,score:path.length};
 }
 return null;
}
function streetApron(s,b,facing,t,angle){
 const straight=straightApron(s,b,facing,angle);if(straight)return straight;
 const lot={...b,facing,angle},entrance=doorPoint(lot,.55),q={x:Math.floor(entrance.x),y:Math.floor(entrance.y)};
 if(!roadClear(s,q.x,q.y,b.id))return null;
 const flag=s.buildings[b.flag]??t;
 const road=nearestRoad(s,b,14);
 const target=road??(flag?nearestRoad(s,flag,6)??atBuilding(flag):null);
 if(!target)return null;
 const path=connectToRoad(s,entrance,target,550,lot);
 if(!path)return null;
 const [dx,dy]=dirOf(lot),alignment=(target.x-b.x)*dx+(target.y-b.y)*dy;
 return {facing,angle,path,score:path.length-alignment*.035};
}
function nearestRoad(s,b,r){
 let out=null,best=Infinity;
 for(let y=Math.floor(b.y-r);y<=Math.floor(b.y+r);y++)for(let x=Math.floor(b.x-r);x<=Math.floor(b.x+r);x++){
  const d=(b.x-x-.5)**2+(b.y-y-.5)**2;
  if(d>=best||d>r*r)continue;
  if(!['major','town'].includes(roadTier(s,x,y)))continue;
  if(!roadClear(s,x,y))continue;
  out={x:x+.5,y:y+.5};best=d;
 }
 return out;
}
function queueAccessLane(s,flag,path,tier='home',extra={}){
 const tiles=path.filter(t=>{
  if(roadAt(s,t.x,t.y))return false;
  return !Object.values(s.roadJobs).some(r=>r.phase!=='complete'&&r.flag===flag.id&&r.project!=='wall'&&r.tiles.slice(r.i).some(k=>k.x===t.x&&k.y===t.y));
 });
 if(!tiles.length)return;
 const id=next(s,'r');
 s.roadJobs[id]={id,flag:flag.id,kind:'dirt',tier,tiles,route:path,phase:'waiting',material:{},i:0,worker:null,auto:true,...extra};
}
function ensureHub(s,b){
 const original=nearestRoad(s,b,6);
 if(original)return original;
 if(s.retribution&&!b.generated){
  const queued=Object.values(s.roadJobs).find(r=>r.flag===b.id&&r.hub&&r.phase!=='complete')?.route?.[0];
  if(queued)return {x:queued.x+.5,y:queued.y+.5};
 }
 const p=atBuilding(b);
 for(const [dx,dy] of mainDirs){
  const first={x:Math.floor(b.x+dx*(b.radius+.6)),y:Math.floor(b.y+dy*(b.radius+.6))};
  const last={x:first.x+dx*3,y:first.y+dy*3};
  const spine=trail(first,last);
  if(s.settlementGen>=3&&!b.generated&&spine.some(q=>!pavedVergeClear(s,q)))continue;
  if(s.retribution&&!b.generated){
   if(spine.every(t=>roadClear(s,t.x,t.y)&&!wetPlacementTile(s,t.x,t.y))){
    queueAccessLane(s,b,spine,'town',{hub:true});return {x:first.x+.5,y:first.y+.5};
   }
  }else if(localStreet(s,spine))return {x:first.x+.5,y:first.y+.5};
 }
 return {x:p.x,y:p.y};
}
function pavedVergeClear(s,p){
 return RESOURCE_VERGE.every(([dx,dy])=>!Object.hasOwn(clearMode,nodeAt(s,p.x+dx,p.y+dy)));
}
function frontageChoices(s,b){
 if(s.settlementGen<3)return [0,1,2,3].map(facing=>({facing}));
 const shift=(hash(s.seed,Math.floor(b.x),Math.floor(b.y),343)-.5)*.30;
 return Array.from({length:12},(_,i)=>({facing:Math.round(i/3)%4,angle:i*Math.PI/6+shift}));
}
function attachStreet(s,b,{keep=false}={}){
 if(b.type==='flag')return !!ensureHub(s,b);
 const flag=s.buildings[b.flag];if(!flag)return false;
 ensureHub(s,flag);
 const f=keep?[{facing:b.facing??0,angle:b.angle}]:frontageChoices(s,b);
 const routeClear=p=>s.settlementGen<3||b.generated||p.path.every(tile=>pavedVergeClear(s,tile));
 const candidates=f.map(({facing,angle})=>straightApron(s,b,facing,angle)).filter(p=>p&&routeClear(p)).sort((a,b)=>a.score-b.score);
 if(!candidates.length)for(const {facing,angle} of f.filter((_,i)=>i%3===0||f.length<5)){
  const route=streetApron(s,b,facing,flag,angle);if(route&&routeClear(route))candidates.push(route);
 }
 candidates.sort((a,b)=>a.score-b.score);
 const choice=candidates[0];if(!choice)return false;
 b.facing=choice.facing;if(Number.isFinite(choice.angle))b.angle=choice.angle;
 if(s.retribution&&!b.generated){
  b.access=choice.path.map(t=>cellKey(t.x,t.y));
  queueAccessLane(s,flag,choice.path);
  return true;
 }
 const last=choice.path.at(-1),hub=roadTier(s,last.x,last.y);
 if(hub!=='major'&&hub!=='town')setStreet(s,last.x,last.y,'dirt','town');
 const material=b.type==='tent'?'dirt':b.type==='market'?'stone':'dirt';
 b.access=choice.path.map(t=>cellKey(t.x,t.y));
 for(let i=0;i<choice.path.length;i++){const t=choice.path[i],tier=roadTier(s,t.x,t.y);if(tier!=='major'&&tier!=='town')setStreet(s,t.x,t.y,material,'home');addRoadLink(s,choice.path[i-1],t);}
 return true;
}
function constructionPayment(s,p,flag,point,cost){
 const banner=flag&&s.buildings[flag],local=owner=>owner?.type==='flag'&&(banner?canBuildProperty(s,p,owner):ownsProperty(s,p,owner)&&owner.hp>0);
 const stores=buildingsOf(s,'store').filter(b=>(banner?b.flag===flag:distance(b,point)<=12)&&local(s.buildings[b.flag]))
  .sort((a,b)=>distance(a,point)-distance(b,point)||a.id.localeCompare(b.id));
 const payment=[];
 for(const [item,amount] of things(cost)){
  let due=amount;
  for(const b of stores){
   const take=Math.min(due,freeAt(s,b,item));
   if(take){payment.push({stock:b.stock,item,take});due-=take;}
   if(!due)break;
  }
  if(due){if((p.pack[item]??0)<due)return null;payment.push({stock:p.pack,item,take:due});}
 }
 return payment;
}
function commitConstructionPayment(rows){for(const {stock,item,take} of rows)add(stock,item,-take);}
function stakeConstruction(s,p,job,cost){
 if(p.ghost)return 'Turn off ghost mode before building.';
 const sites=s.construction??={};
 if(Object.keys(sites).length>=24)return 'Finish or cancel a construction site first.';
 if(job.target&&Object.values(sites).some(q=>q.target===job.target))return 'This building already has a queued upgrade.';
 const payment=s.retribution?[]:constructionPayment(s,p,job.flag,job,cost);
 if(!payment)return 'Not enough materials in the settlement storehouses and your pack.';
 const id=next(s,'plot');
 commitConstructionPayment(payment);
 const sponsor=job.flag?propertyOwner(s,s.buildings[job.flag]):null;
 sites[id]={...job,id,role:sponsor??p.role,materials:s.retribution?{}:{...cost},required:{...cost},labor:structureLabor(job.type),work:0,
  state:s.retribution&&count(cost)?'Awaiting materials':'Waiting for labor'};
 bumpMap(s);noteWorld(s,'construction.staked',{site:id,town:job.flag,type:job.type,upgrade:job.target??null});
 return null;
}
function clearConstruction(s,job){
 const n=s.people[job.worker];
 if(n?.construction===job.id)delete n.construction;
 if(n?.workApproachId===job.id){delete n.workApproach;delete n.workApproachId;delete n.workApproachAt;}
 delete s.construction[job.id];bumpMap(s);
}
function cancelBuildingSite(s,j){
 // Cancellation releases the lot regardless of the weather. Recover exactly
 // the delivered and in-transit cargo, never the unfilled order.
 const recover=(where,cargo,flag)=>{
  if(!count(cargo))return false;
  const owner={...where,role:j.role};
  if(!depositDrop(s,owner,cargo,flag)){
   // No dry landing is reachable. Keep a sealed pile where the cargo
   // already was. It remains retrievable, even while the area is wet.
   const id=next(s,'d');
   s.drops[id]={id,x:where.x,y:where.y,pack:bags(cargo),flag,reserved:null,ownerRole:j.role,
    ...(where.inside?{inside:where.inside,...(houseLevel(where)?{houseHeight:houseLevel(where)}:{})}:{})};
  }
  return true;
 };
 const onSite=recover(j,j.materials??{},j.flag);
 const carrier=j.haul&&(s.people[j.haul.courier]??s.foes[j.haul.courier]??j);
 const inTransit=carrier&&recover(carrier,j.haul.bag??{},j.flag);
 clearConstruction(s,j);noteWorld(s,'construction.cancelled',{site:j.id,town:j.flag,type:j.type});
 return inTransit?'Construction cancelled. Recover the materials near the site or their carrier.':onSite?'Construction cancelled. Recover the materials near the site.':'Construction cancelled. The site is clear.';
}
function constructionWaterPause(s,j){
 const reason=buildingWaterError(s,j.x,j.y,j.radius);
 if(reason){j.state=reason;return true;}
 return false;
}
function upgradeStructure(s,p,b,project=null){
 if(!canBuildProperty(s,p,b))
  return 'Only your settlement’s housing can be upgraded.';
 const t=HOUSING[HOUSING.indexOf(b.type)+1],def=BUILD[t];
 if(!def||project&&t!==project.type)return 'This housing cannot take that upgrade.';
 if(buildingAt(s,b.x,b.y,def[2]+.25,b.id)||Object.values(s.construction??{}).some(q=>q!==project&&q.target!==b.id&&distance(q,b)<def[2]+q.radius+.35))
  return 'Not enough space to expand.';
 if(s.directed){
  const foundation=foundationFootprint(s,b.x,b.y,def[2]);
  if(!foundation.flat)return foundationAdvice(foundation);
  const water=buildingWaterError(s,b.x,b.y,def[2]);if(water)return water;
 }
 if(s.directed&&s.settlementGen>=3){const reason=buildObstruction(s,b.x,b.y,def[2]*1.09+.85,b.id);if(reason)return reason;}
 const cost=realmCost(s,def[1],'constructionCost');
 if(usesConstruction(s)&&!project)return stakeConstruction(s,p,{x:b.x,y:b.y,type:t,flag:b.flag,target:b.id,radius:def[2]},cost);
 const payment=project?[]:constructionPayment(s,p,b.flag,b,cost);
 if(!payment)return 'Not enough upgrade materials in the settlement storehouses and your pack.';
 const clearing=constructionClearance(s,{...b,type:t,radius:def[2]});
 if(!clearing)return 'Clear a safe space beside the foundation before finishing the upgrade.';
 commitConstructionPayment(payment);
 b.type=t;b.radius=def[2];applyConstructionClearance(s,clearing);resetBuildingQueries(s);if(s.directed)attachStreet(s,b,{keep:true});claim(s,b,1);grant(s,p,10);return null;
}
function demolishStructure(s,p,b){
 if(!canBuildProperty(s,p,b)||b.type==='flag')return msg(false,'Building permission is required. Claim flags cannot be demolished.');
 if(p.inside||houseLevel(p)||distance(p,b)>b.radius+1.35||!sameRealmLand(s,p,b))
  return msg(false,'Stand outside beside the building to demolish it.');
 if([...Object.values(s.players),...Object.values(s.people),...Object.values(s.foes)].some(q=>alive(q)&&
    (q.inside===b.id||inRoom(b,q.x,q.y)||b.type==='well'&&distance(q,b)<b.radius*.72)))
  return msg(false,'Wait for everyone to leave the building.');
 if(Object.values(s.construction??{}).some(j=>j.target===b.id)||
    (b.queue?.length??0)>0||Object.keys(b.gearOrders??{}).length||Object.keys(b.legacyOrders??{}).length||
    Object.keys(b.civicGear??{}).length||
    Object.values(s.markets??{}).some(o=>o.market===b.id&&!['done','cancelled'].includes(o.phase))||
    Object.values(s.people).some(n=>n.job===b.id&&(n.civicStall||n.civicErrand||n.bodyCarry||n.industryCargo))||
    Object.values(s.yardWorks??{}).some(j=>j.id==='yard:'+b.id))
  return msg(false,'Finish or claim the building’s active work and orders before demolishing it.');
 if(things(b.stock??{}).some(([k,n])=>freeAt(s,b,k)<n))
  return msg(false,'This stock is reserved by another job or trade. Finish the reservation first.');
 const stock=b.stock??{},owner=propertyOwner(s,b);
 if(count(stock)){
  const {w}=roomBounds(b),spots=[{x:p.x,y:p.y},doorPoint(b,.80),...clearanceDirections.map(([dx,dy])=>
   ({x:b.x+dx*(b.radius+.55),y:b.y+dy*(b.radius+.55)}))];
  const land=spots.find(q=>distance(q,b)>w+.20&&clearSurface(s,q)&&sameRealmLand(s,b,q)&&
   clearanceLane(s,p,q,{except:b.id}));
  if(!land)return msg(false,'Leave a clear, dry spot beside the building to recover its stock.');
  const pile=depositDrop(s,{...land,role:owner},stock,b.flag);
  if(!pile)return msg(false,'No dry ground is available for the building’s stock.');
  pile.qualities={...b.qualities};b.stock={};b.qualities={};
 }
 // A parked handcart and its cargo are separate possessions, not rubble.
 const cart=bodyCartViews(s).find(q=>q.id===b.id);
 if(cart&&!(s.bodyCarts??={})[b.id])s.bodyCarts[b.id]={...cart};
 b.hp=0;resetBuildingQueries(s);bumpMap(s);
 for(const n of Object.values(s.people)){
  if(n.job===b.id){releaseDuty(s,n);n.job=null;}
  if(n.home===b.id){delete n.home;delete n.bed;}
 }
 for(const hero of Object.values(s.players))if(hero.home===b.id)delete hero.home;
 noteWorld(s,'structure.demolished',{id:b.id,town:b.flag,role:p.role});
 return msg(true,'Building demolished. Any stored goods were left outside for the owner.');
}
function pendingHaul(s,j,point){
 if(!j.haul)return true;
 const actor=s.people[j.haul.courier]??s.foes[j.haul.courier];
 const where=actor??point;
 if(!count(j.haul.bag)||depositDrop(s,where,j.haul.bag,sector(s,where.x,where.y))){
  delete j.haul;return true;
 }
 return false;
}
function moveWorkHand(s,n,j,point,dt){
 if(nearSiteWork(s,n,point))return true;
 if((n.workApproachAt??0)<=s.time||n.workApproachId!==j.id){
  const opts=[{x:point.x,y:point.y}];
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   opts.push({x:point.x+Math.cos(a)*1.27,y:point.y+Math.sin(a)*1.27});
  }
  n.workApproach=opts.filter(q=>!blocked(s,q.x,q.y)&&(!wetPlacementTile(s,q.x,q.y)||roadSurfaceHeight(s,q.x,q.y)!==null)
   &&(point.waterWork||gradeAllows(s,q.x,q.y,point.x,point.y))).sort((a,b)=>distance(n,a)-distance(n,b))[0];
  n.workApproachId=j.id;n.workApproachAt=s.time+2.5;
 }
 if(n.workApproach)walk(s,n,n.workApproach,dt,2.65);
 return nearSiteWork(s,n,point);
}
function deliverWork(s,n,j,need,materials,point,dt){
 if(j.haul&&j.haul.courier!==n.id&&!pendingHaul(s,j,point))return 'Cargo awaiting recovery';
 if(j.haul){
  if(!moveWorkHand(s,n,j,point,dt))return 'Hauling materials to the site';
  const bag=j.haul.bag;
  for(const [item,qty] of things(bag))shift(bag,materials,item,Math.min(qty,Math.max(0,(need[item]??0)-(materials[item]??0))));
  if(count(bag)&&!pendingHaul(s,j,point))return 'Cargo awaiting recovery';
  delete j.haul;
  return siteReady(j,need)?'Ready to build':'Awaiting more materials';
 }
 if(siteReady(j,need))return null;
 if((j.sourceAt??0)>s.time&&!j.source)return 'Awaiting storehouse supplies';
 const missing=things(need).filter(([k,q])=>(materials[k]??0)<q);
 const fits=b=>b?.type==='store'&&b.hp>0&&b.flag===j.flag&&missing.some(([k])=>freeAt(s,b,k)>0);
 let source=s.buildings[j.source];
 if(!fits(source)){
  source=nearest(buildingsOf(s,'store',j.flag).filter(fits),n);
  j.source=source?.id??null;j.sourceAt=s.time+2.2;
 }
 if(!source)return 'Awaiting storehouse supplies';
 const door=atBuilding(source);
 if(distance(n,door)>.85&&!walk(s,n,door,dt,2.65))return 'Walking to the storehouse';
 const bag={};let left=6;
 for(const [k,q] of missing){
  const amount=Math.min(q-(materials[k]??0),freeAt(s,source,k),left);
  left-=shift(source.stock,bag,k,amount);
 }
 if(count(bag))j.haul={courier:n.id,bag};
 j.source=null;return count(bag)?'Hauling materials to the site':'Awaiting storehouse supplies';
}
// Pocket-sized outdoor work orders. A building never conjures props: a
// resident carries real stock from this claim and spends time assembling it.
const YARD_PLANS={
 store:['handcart',{wood:3,fiber:1}],lumber:['timber',{wood:2}],builder:['handcart',{wood:3,fiber:1}],
 gatherer:['baskets',{wood:1,fiber:1}],farmstead:['handcart',{wood:3,fiber:1}],mine:['handcart',{wood:3,fiber:1}],
 tavern:['cookware',{wood:1,stone:1}],bakehouse:['cookware',{wood:1,stone:1}],smith:['toolrack',{wood:2,ore:1}],
 market:['wares',{wood:2,fiber:1}],pottery:['ceramics',{wood:1,stone:2}],joinery:['timber',{wood:2}],
 tannery:['wares',{wood:2,fiber:1}],loomhouse:['wares',{wood:2,fiber:1}],dyehouse:['ceramics',{wood:1,stone:2}],
 hovel:['firewood',{wood:1}],house:['firewood',{wood:1}],home:['firewood',{wood:1}]
};
const yardRoad=(s,x,y)=>roadAt(s,Math.floor(x),Math.floor(y))||s.footpaths?.[cellKey(Math.floor(x),Math.floor(y))];
function yardAllowed(s,b,p){
 if(buildingAt(s,p.x,p.y,.64,b.id)||inRoom(b,p.x,p.y)||yardRoad(s,p.x,p.y)||wetPlacementFootprint(s,p.x,p.y,.28)||
    wallBlocks(s,p.x,p.y,.64)||blocked(s,p.x,p.y,b.id))return false;
 const h=groundHeight(s,p.x,p.y);
 return Math.abs(h-groundHeight(s,p.x+.28,p.y+.24))<.35&&Math.abs(h-groundHeight(s,p.x-.28,p.y-.24))<.35&&
  !['tree','stump','stone','bush'].includes(nodeAt(s,Math.floor(p.x),Math.floor(p.y)));
}
export function yardPropAt(b,p=b.yardClutter){
 if(!p)return null;
 return {...roomWorld(b,p.u,p.v),kind:p.kind,variant:p.variant,angle:buildingAngle(b)+p.turn};
}
function surveyYard(s,b,kind,clear){
 const variant=hash(s.seed,b.x,b.y,1721),sign=variant<.5?-1:1,r=b.radius;
 // Start at side/back so the threshold and building access remain free.
 for(const [u,v,turn] of [[-.3,sign*(r+.68),.09],[-.8,-sign*(r+.65),-.19],[-r-.72,.3,Math.PI*.44],[.4,sign*(r+.78),.11]]){
  const plan={u,v,turn,kind,variant},p=yardPropAt(b,plan);
  if(yardAllowed(s,b,p)&&clear(p))return plan;
 }
 return null;
}
function yardHand(s,n,j){
 if(!(alive(n)&&n.settled&&!n.bed&&!n.event&&!n.messenger&&!n.unit&&!n.watch&&!n.party&&!n.advisor&&!n.campDuty&&!n.watchRecruit&&n.flag===j.flag&&!citizenTalking(s,n)))return false;
 if(n.bodyCarry||n.task?.kind==='seek-carcass'||n.construction||n.roadJob||n.answerDoor||n.civicStall?.phase==='open'||n.civicErrand)return false;
 const order=s.markets?.[n.job];
 return !order||!(order.runner===n.id||Object.hasOwn(order.errands??{},n.id));
}
function returnYardCargo(s,j,p){
 if(!pendingHaul(s,j,p))return false;
 if(count(j.materials)&&!depositDrop(s,p,j.materials,j.flag))return false;
 return true;
}
function yardClutterTick(s,dt){
 if(!s.directed||!s.retribution)return;
 const jobs=s.yardWorks??={},night=isNight(s);
 for(const [id,j] of Object.entries(jobs)){
  const b=s.buildings[id],p=b?yardPropAt(b,j.plan):j.point;
  j.point=p;if(!night)j.elapsed=(j.elapsed??0)+dt;
  if(j.elapsed>90||!(b?.hp>0)||b.buried||b.flag!==j.flag||!s.buildings[j.flag]?.hp||b.yardClutter||
     (!(j.checkAt>s.time)&&!yardAllowed(s,b,p))){
   if(returnYardCargo(s,j,p)){if(b)b.yardAfter=s.time+30;delete jobs[id];}continue;
  }
  if(!(j.checkAt>s.time))j.checkAt=s.time+2.5;
  if(night)continue;
  const n=s.people[j.worker];
  if(!yardHand(s,n,j)){
   if((!alive(n)||n?.flag!==j.flag||n.party||n.unit||n.event||n.advisor)&&returnYardCargo(s,j,p))delete jobs[id];
   continue;
  }
  if(!siteReady(j,j.required)){deliverWork(s,n,j,j.required,j.materials,p,dt);continue;}
  if(!moveWorkHand(s,n,j,p,dt))continue;
  j.work+=dt*option(s,'workSpeed');
  if(j.work+1e-8>=j.labor){b.yardClutter=j.plan;delete jobs[id];}
 }
 if((s.yardSurveyAt??0)>s.time)return;
 s.yardSurveyAt=s.time+4.25;
 if(night||Object.keys(jobs).length>=8)return;
 const eligible=Object.values(s.people).filter(n=>alive(n)&&n.settled&&!n.unit&&!n.party&&!n.event);
 if(!eligible.length)return;
 const buildings=Object.values(s.buildings).filter(b=>b.hp>0&&!b.buried);
 const active=new Set(Object.values(jobs).map(j=>j.flag));
 const primary=new Set(),assigned=new Set(Object.values(jobs).map(j=>j.worker));
 for(const j of Object.values(s.construction??{})){if(!j.autonomous)primary.add(j.flag);if(j.worker)assigned.add(j.worker);}
 for(const j of Object.values(s.roadJobs??{}))if(j.phase!=='complete'&&j.worker)assigned.add(j.worker);
 const spots=new Map(),register=p=>{
  const key=cellKey(Math.floor(p.x/2),Math.floor(p.y/2));
  if(!spots.has(key))spots.set(key,[]);
  spots.get(key).push(p);
 };
 for(const b of buildings)if(b.yardClutter)register(yardPropAt(b));
 for(const j of Object.values(jobs))register(j.point);
 const clear=p=>{
  const x=Math.floor(p.x/2),y=Math.floor(p.y/2);
  for(let v=y-1;v<=y+1;v++)for(let u=x-1;u<=x+1;u++)
   if(spots.get(cellKey(u,v))?.some(q=>distance(p,q)<=1.46))return false;
  return true;
 };
 const supplies=new Map(),crew=new Map(),props=new Map();
 for(const b of buildings){
  if(b.type==='store'&&b.stock){if(!supplies.has(b.flag))supplies.set(b.flag,[]);supplies.get(b.flag).push(b);}
  if(b.yardClutter)props.set(b.flag,(props.get(b.flag)??0)+1);
 }
 for(const n of eligible){if(!crew.has(n.flag))crew.set(n.flag,[]);crew.get(n.flag).push(n);}
 for(const b of buildings){
  if(!b.flag||!s.buildings[b.flag]?.hp||b.yardClutter||jobs[b.id]||b.yardAfter>s.time||active.has(b.flag)||primary.has(b.flag)||(props.get(b.flag)??0)>=16)continue;
  const def=YARD_PLANS[b.type],stores=supplies.get(b.flag);
  if(!def||!stores?.length||!crew.has(b.flag))continue;
  const [kind,cost]=def;
  if(things(cost).some(([item,qty])=>stores.reduce((total,store)=>total+freeAt(s,store,item),0)<qty))continue;
  const plan=surveyYard(s,b,kind,clear);if(!plan)continue;
  const p=yardPropAt(b,plan),id='yard:'+b.id;
  const workers=crew.get(b.flag).filter(n=>!assigned.has(n.id)&&yardHand(s,n,{flag:b.flag}));
  const n=nearest(workers.filter(n=>s.buildings[n.job]?.type==='builder'),p)??
    nearest(workers.filter(n=>!n.job||n.job===b.id||n.home===b.id||s.buildings[n.job]?.type==='store'),p);
  if(!n)continue;
  jobs[b.id]={id,flag:b.flag,plan,point:p,worker:n.id,required:{...cost},materials:{},work:0,labor:kind==='handcart'?5:3,checkAt:s.time+2.5};
  active.add(b.flag);assigned.add(n.id);register(p);
  if(Object.keys(jobs).length>=8)break;
 }
}

function canBuildHere(s,n,flag){
 return alive(n)&&!n.event&&!n.unit&&!n.watch&&!n.party&&!n.messenger&&!n.advisor&&!n.bed&&!citizenTalking(s,n)&&n.flag===flag&&
  !Object.values(s.yardWorks??{}).some(j=>j.worker===n.id)&&
  s.buildings[n.job]?.type==='builder'&&s.buildings[n.job]?.hp>0&&s.buildings[n.job]?.flag===flag;
}
function deliveryConstructionTick(s,dt,active){
 const jobs=Object.values(s.construction??{}).filter(j=>!j.autonomous),roads=Object.values(s.roadJobs??{}).filter(j=>j.phase!=='complete'&&!s.buildings[j.flag]?.generated&&s.buildings[j.flag]?.hp>0).sort((a,b)=>Number(!!a.auto)-Number(!!b.auto));
 if(!jobs.length&&!roads.length)return;
 const carrying=new Map([...jobs,...roads].filter(j=>j.haul).map(j=>[j.haul.courier,j.id]));
 const busy=new Set(),day=!isNight(s),heroes=active.map(role=>s.players[role]).filter(alive),people=day?Object.values(s.people).filter(n=>s.buildings[n.job]?.type==='builder'):[];
 const assign=(j,point)=>{
  let n=s.people[j.worker];
  if(!day)return null;
  if(!canBuildHere(s,n,j.flag)||busy.has(n.id)||carrying.has(n.id)&&carrying.get(n.id)!==j.id){
   if(j.haul&&alive(s.people[j.haul.courier])&&s.people[j.haul.courier].job&&citizenTalking(s,s.people[j.haul.courier]))return null;
   if(!pendingHaul(s,j,point))return null;
   j.worker=null;n=null;
   if((j.seekAt??0)>s.time)return null;
   n=nearest(people.filter(n=>!busy.has(n.id)&&(!carrying.has(n.id)||carrying.get(n.id)===j.id)&&canBuildHere(s,n,j.flag)),point);j.worker=n?.id??null;j.seekAt=s.time+1.6;
  }
  if(n)busy.add(n.id);return n;
 };
 for(const j of jobs){
  const p=s.players[j.role];if(!p)continue;
  // Open projects from earlier releases already paid for their materials.
  j.required??={...j.materials};
  if(s.people[j.worker]?.construction===j.id)delete s.people[j.worker].construction;
  if(j.haul&&!alive(s.people[j.haul.courier]))pendingHaul(s,j,j);
  const n=j.flag?assign(j,j):null;
  const lead=n&&deliverWork(s,n,j,j.required,j.materials,j,dt);
  if(!siteReady(j,j.required)){
   j.state=lead??'Awaiting materials';
   if(n&&lead==='Awaiting storehouse supplies'&&!j.haul){busy.delete(n.id);j.worker=null;}
   continue;
  }
  const hero=heroes.find(h=>canBuildSite(s,h,j.id)&&nearSiteWork(s,h,j,Math.max(2,j.radius+.55)));
  const worker=n&&moveWorkHand(s,n,j,j,dt);
  if((hero||worker||j.work>=j.labor)&&constructionWaterPause(s,j))continue;
  j.state=hero||worker?'Building':n?'Builder on the way':'Ready · stand at the site to build';
  if(hero||worker)j.work=Math.min(j.labor,j.work+dt*option(s,'workSpeed'));
  if(j.work<j.labor)continue;
  if(j.blockedAt===(s.mapRevision??0)&&(j.retryAt??0)>s.time){j.state=j.blockReason;continue;}
  const error=j.target?upgradeStructure(s,p,s.buildings[j.target],j):plot(s,p,j.type,j.x,j.y,j);
  if(error){j.state=j.blockReason=error;j.blockedAt=s.mapRevision??0;j.retryAt=s.time+4;continue;}
  if(worker)civicWork(s,n);noteWorld(s,'construction.finished',{site:j.id,town:j.flag,type:j.type});clearConstruction(s,j);
 }
 for(const r of roads){
  const point=draftRoad(s,r);if(!point)continue;
  if(r.haul&&!alive(s.people[r.haul.courier]))pendingHaul(s,r,point);
  const n=assign(r,point);
  const hero=heroes.find(p=>canBuildSite(s,p,r.id)&&nearSiteWork(s,p,{...point,waterWork:r.kind!=='dirt'&&wetPlacementTile(s,point.x,point.y)}));
  if(n||hero)roadWork(s,n??hero,r,dt);
  if(n&&r.phase==='Awaiting storehouse supplies'&&!r.haul){busy.delete(n.id);r.worker=null;}
 }
}
export function canBuildSite(s,p,id){
 if(!p||p.ghost)return false;
 const j=record(s.construction??{},id),r=record(s.roadJobs??{},id);
 if(j)return !j.autonomous&&(j.flag?canBuildProperty(s,p,s.buildings[j.flag]):j.role===p.role);
 return !!(r&&r.phase!=='complete'&&canBuildProperty(s,p,s.buildings[r.flag]));
}
function depositBuildingMaterials(s,p,id){
 const work=workSite(s,id),j=record(s.construction??{},id)??record(s.roadJobs??{},id);
 if(!work||!s.retribution||!canBuildSite(s,p,id))
  return 'Choose one of your active construction sites.';
 const site={...work,target:j.target,waterWork:work.kind==='road'&&j.kind!=='dirt'&&wetPlacementTile(s,work.x,work.y)};
 if(!nearSiteWork(s,p,site,work.kind==='building'?Math.max(2,j.radius+.55):1.7))return 'Stand beside the active construction stakes to unload.';
 const bank=j.materials??j.material,need=work.required??bank;
 let delivered=0;
 for(const [k,n] of things(need))delivered+=shift(p.pack,bank,k,Math.max(0,n-(bank[k]??0)-(j.haul?.bag[k]??0)));
 if(!delivered)return has(bank,need)?'All materials are already on site. Stand nearby to work.':'Bring missing materials in your pack; a builder may already be carrying some.';
 noteWorld(s,'construction.materials_delivered',{site:id,town:j.flag,units:delivered});
 return null;
}
function constructionTick(s,dt,active){
 if(s.retribution){deliveryConstructionTick(s,dt,active);return;}
 if(!s.construction||!Object.keys(s.construction).length)return;
 for(const job of Object.values(s.construction)){
  if(job.autonomous)continue;
  const p=s.players[job.role];if(!p)continue;
  if(job.blockedAt!=null){
   if((s.mapRevision??0)===job.blockedAt&&(job.retryAt??0)>s.time)continue;
   delete job.blockedAt;
  }
  const hero=active.some(r=>{
   const h=s.players[r];return alive(h)&&canBuildSite(s,h,job.id)&&!h.offline&&!h.ghost&&
    (!h.inside||h.inside===job.target)&&!houseLevel(h)&&distance(h,job)<2.75;
  });
  let n=s.people[job.worker];
  if(!alive(n)||n.child||n.sheltering||n.familyDefense||isNight(s)||n.event||n.job||n.unit||n.party||n.watch||n.messenger){
   if(n?.construction===job.id)delete n.construction;
   job.worker=null;n=null;
  }
  if(!n&&job.flag&&!isNight(s)&&(job.seekAt??0)<=s.time){
   n=nearest(Object.values(s.people).filter(a=>alive(a)&&!a.child&&!a.sheltering&&!a.familyDefense&&a.flag===job.flag&&a.settled&&!a.job&&!a.task&&!a.event&&!a.construction&&!a.unit&&!a.party&&!a.watch&&!a.leader&&!a.messenger&&!a.advisor&&!a.civicVocation&&!a.civicStall),job);
   if(n){n.construction=job.id;job.worker=n.id;}job.seekAt=s.time+3;
  }
  if(n&&citizenTalking(s,n))continue;
  if(n&&distance(n,job)>1.55)walk(s,n,job,dt,2.55);
  const resident=n&&distance(n,job)<=1.55;
  if((hero||resident||job.work>=job.labor)&&constructionWaterPause(s,job))continue;
  job.state=hero||resident?'Building':n?'Worker on the way':'Waiting for labor';
  if(hero||resident)job.work=Math.min(job.labor,job.work+dt*option(s,'workSpeed')*(Number(hero)+Number(!!resident)));
  if(job.work<job.labor)continue;
  const error=job.target?upgradeStructure(s,p,s.buildings[job.target],job):plot(s,p,job.type,job.x,job.y,job);
  if(error){job.state=error;job.blockedAt=s.mapRevision??0;job.retryAt=s.time+4;continue;}
  // Only the resident on site at successful completion earns this task.
  if(resident)civicWork(s,n);
  noteWorld(s,'construction.finished',{site:job.id,town:job.flag,type:job.type});clearConstruction(s,job);
 }
}
function townLanes(s,flag,kind){
 const center=ensureHub(s,flag),grid={x:Math.floor(center.x),y:Math.floor(center.y)};
 if(!localStreet(s,[grid]))return;
 const width=(s.settlementGen>=3?{camp:7,farm:10,village:16,town:23,city:31}:{camp:4,farm:5,village:8,town:11,city:13})[kind]??7;
 const lane=(...cells)=>s.settlementGen>=3?curvingTrail(cells.map(p=>({x:p.x+.5,y:p.y+.5}))):cells.flatMap((p,i)=>i?trail(cells[i-1],p).slice(i===1?0:1):[]);
 const corners=[];
 // Four winding arms fan out from market square. Each suitable arm gets cross-streets.
 for(let i=0;i<4;i++){
  const [dx,dy]=mainDirs[i],[sx,sy]=mainDirs[(i+1)%4];
  const bend=hash(s.seed,Math.floor(flag.x),Math.floor(flag.y)+i,341)>.5?2:-2;
  const a={x:grid.x+dx*4,y:grid.y+dy*4};
  const b={x:grid.x+dx*(width-2)+sx*bend,y:grid.y+dy*(width-2)+sy*bend};
  const c={x:grid.x+dx*width+sx*bend,y:grid.y+dy*width+sy*bend};
  if(!localStreet(s,lane(grid,a,b,c))){
   if(s.settlementGen>=3)localStreet(s,lane(grid,a));
   continue;
  }
  corners.push(c);
  for(const side of [-1,1]){
   const j={x:b.x+sx*side*4,y:b.y+sy*side*4};
   localStreet(s,trail(b,j));
  }
 }
 if(kind==='city'||kind==='town')for(let i=0;i<corners.length;i++){
  const a=corners[i],b=corners[(i+1)%corners.length];if(distance(a,b)>width*1.7)continue;
  const bend={x:a.x+Math.round((b.x-a.x)*.63),y:a.y+Math.round((b.y-a.y)*.19)};
  localStreet(s,lane(a,bend,b));
 }
}
function wallNearLot(s,x,y,r){
 return Object.values(s.walls??{}).some(w=>{
  const ax=Math.min(w.a.x,w.b.x),ay=Math.min(w.a.y,w.b.y),bx=Math.max(w.a.x,w.b.x),by=Math.max(w.a.y,w.b.y);
  return Math.hypot(x-clamp(x,ax,bx),y-clamp(y,ay,by))<r+.20;
 });
}
function legalLot(s,x,y,r,prepare=false,flag=null){
 if(!prepare&&s.frontier&&!foundationFootprint(s,x,y,r).flat)return false;
 if(buildingAt(s,x,y,r+.35)||wallNearLot(s,x,y,r)||wetBuildingFootprint(s,x,y,r))return false;
 for(let v=Math.floor(y-r);v<=Math.floor(y+r);v++)for(let u=Math.floor(x-r);u<=Math.floor(x+r);u++){
  if(distance({x,y},{x:u+.5,y:v+.5})>r+.17)continue;
  if(prepare&&sector(s,u+.5,v+.5)&&sector(s,u+.5,v+.5)!==flag)return false;
  if(terrain(s,u,v)==='peak'||['major','town','home'].includes(roadTier(s,u,v)))return false;
 }
 return true;
}
function continentalLot(s,t,kind,anchor,prepare){
 const r=townBody(s,kind),[cx,cy]=chunkAt(anchor.x,anchor.y),roads=new Map();
 const add=(x,y)=>{
  if(distance(anchor,{x:x+.5,y:y+.5})>42||distance(t,{x:x+.5,y:y+.5})>54)return;
  roads.set(cellKey(x,y),{x:x+.5,y:y+.5});
 };
 for(let j=cy-3;j<=cy+3;j++)for(let i=cx-3;i<=cx+3;i++)
  for(const k of existingRoads(s,i,j,s.settlementGen).keys()){
   const [x,y]=k.split(',').map(Number);add(x,y);
  }
 for(const [k,tier] of Object.entries(s.roadTypes))if(tier==='town'||tier==='major'){
  const [x,y]=k.split(',').map(Number);add(x,y);
 }
 const candidates=[],seen=new Set();
 for(const q of roads.values())for(let i=0;i<12;i++){
  const a=i*Math.PI/6,c=Math.cos(a),z=Math.sin(a);
  for(const gap of [r+1.63,r+2.72]){
   const x=Math.floor(q.x-c*gap)+.5,y=Math.floor(q.y-z*gap)+.5,k=cellKey(x,y);
   if(seen.has(k)||distance(t,{x,y})>55)continue;
   seen.add(k);
   const actual=Math.atan2(q.y-y,q.x-x)+(hash(s.seed,Math.floor(x),Math.floor(y),343)-.5)*.23;
   candidates.push({x,y,angle:actual,facing:(Math.round(actual/(Math.PI/2))+4)%4,score:distance(anchor,{x,y})+hash(s.seed,Math.floor(x),Math.floor(y),346)*2.3});
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 let best=null,valid=0;
 for(const choice of candidates){
  const {x,y,facing,angle}=choice;
  if(!legalLot(s,x,y,r,prepare,t.flag)||!straightApron(s,{x,y,radius:r,flag:t.flag},facing,angle))continue;
  if(!prepare)return choice;
  if(best&&best.projectScore<=choice.score)break;
  const foundation=foundationFootprint(s,x,y,r);
  if(foundation.range>foundation.tolerance+.9||foundation.tiles.some(q=>waterAt(s,q.x,q.y)>0))continue;
  const reach=r*1.09+.85;
  let work=0,foreign=false;
  for(let j=Math.floor(y-reach);j<=Math.floor(y+reach);j++)for(let i=Math.floor(x-reach);i<=Math.floor(x+reach);i++){
   if((i+.5-x)**2+(j+.5-y)**2>reach*reach)continue;
   const claim=sector(s,i+.5,j+.5);if(claim&&claim!==t.flag){foreign=true;continue;}
   const q=resourceNodeAt(s,i,j,{raw:true});
   work+=(q?.amount??0)+(q?.kind==='tree'||q?.kind==='stump'?2:0);
  }
  if(foreign)continue;
  const projectScore=choice.score+work*1.65+Math.max(0,foundation.range-foundation.tolerance)*42;
  if(!best||projectScore<best.projectScore)best={...choice,projectScore};
  if(++valid>=24)break;
 }
 return best;
}
function findLot(s,t,kind,anchor=t,prepare=false){
 if(s.settlementGen>=3)return continentalLot(s,t,kind,anchor,prepare);
 const r=townBody(s,kind);
 const candidates=[];
 lots:for(let radius=3;radius<22;radius++)for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
  if(Math.max(Math.abs(u),Math.abs(v))!==radius)continue;
  const x=Math.floor(anchor.x)+.5+u,y=Math.floor(anchor.y)+.5+v;
  if(distance(t,{x,y})>33)continue;
  const b={x,y,radius:r,flag:t.flag};
  const [fit]=frontageChoices(s,b).map(({facing,angle})=>straightApron(s,b,facing,angle)).filter(Boolean).sort((a,b)=>a.score-b.score);
  if(!fit||!legalLot(s,x,y,r,prepare,t.flag))continue;
  candidates.push({x,y,facing:fit.facing,angle:fit.angle,score:radius+fit.score*.64+hash(s.seed,Math.floor(x),Math.floor(y),346)*1.7});
  if(candidates.length>=8)break lots;
 }
 return candidates.sort((a,b)=>a.score-b.score)[0]??null;
}
function wallGateway(s,w){
 const hor=w.a.y===w.b.y;
 return [-1.45,-.45,.45,1.45].some(n=>[-.86,0,.86].some(v=>{
  const tier=roadTier(s,Math.floor(w.x+(hor?n:v)),Math.floor(w.y+(hor?v:n)));
  return tier==='major'||tier==='town'||tier==='home';
 }));
}
function wallContour(s,t,lots,cx,cy,radius,padding,belt){
 const size=2,sectors=16,shape=Array(sectors).fill(radius);
 // Fit the contour to the surveyed lots, but add seeded bulges so every district has a different silhouette.
 for(const lot of lots){
  const a=(Math.atan2(lot.y-cy,lot.x-cx)+Math.PI*2)%(Math.PI*2);
  const i=Math.round(a/(Math.PI*2)*sectors)%sectors,d=distance(lot,{x:cx,y:cy})+lot.radius+padding;
  shape[i]=Math.max(shape[i],d);
  for(const j of [-1,1])shape[(i+j+sectors)%sectors]=Math.max(shape[(i+j+sectors)%sectors],d*.83);
 }
 const baseX=Math.floor(cx/size)*size,baseY=Math.floor(cy/size)*size,r=Math.ceil((Math.max(...shape)+7)/size);
 const cells=new Set,xy=(u,v)=>({x:baseX+u*size,y:baseY+v*size});
 for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
  const q=xy(u,v),x=q.x+1-cx,y=q.y+1-cy,k=(Math.atan2(y,x)+Math.PI*2)%(Math.PI*2)/(Math.PI*2)*sectors;
  const i=Math.floor(k),p=k-i,d=Math.hypot(x,y),bulge=(hash(s.seed,Math.floor(t.x)+i,Math.floor(t.y)+belt,620)-.48)*padding*.9;
  if(d<=shape[i]*(1-p)+shape[(i+1)%sectors]*p+bulge)cells.add(cellKey(u,v));
 }
 const wall=[];
 for(const cell of cells){
  const [u,v]=cell.split(',').map(Number),at=xy(u,v),x=at.x,y=at.y;
  const sides=[[-1,0,{x,y},{x,y:y+2}],[1,0,{x:x+2,y},{x:x+2,y:y+2}],
   [0,-1,{x,y},{x:x+2,y}],[0,1,{x,y:y+2},{x:x+2,y:y+2}]];
  for(const [dx,dy,a,b] of sides)if(!cells.has(cellKey(u+dx,v+dy))){
   const [w]=wallRun(a,b);if(w&&!s.walls[w.id]&&clearWall(s,w)&&!wallGateway(s,w))wall.push(w);
  }
 }
 return wall;
}
function ringWalls(s,t){
 if(!['city','town'].includes(t.kind)||t.wallLayers)return;
 const lots=t.structures.map(id=>s.buildings[id]).filter(Boolean);
 const city=t.kind==='city',roll=hash(s.seed,Math.floor(t.x),Math.floor(t.y),621);
 const layers=[{cx:t.x,cy:t.y,lots,radius:city?15:10,padding:4,name:'outer'}];
 if(roll<(city?.8:.42)){
  const inner=lots.filter(b=>distance(t,b)<(city?11:7));
  layers.unshift({cx:t.x+1,cy:t.y-1,lots:inner,radius:city?8:5.7,padding:2.9,name:'inner'});
 }
 if(city&&roll<.33&&lots.length>15){
  const far=lots.slice().sort((a,b)=>distance(b,t)-distance(a,t))[0];
  if(distance(far,t)>18){
   const ward=lots.filter(b=>distance(far,b)<8);
   layers.splice(1,0,{cx:far.x,cy:far.y,lots:ward,radius:5.2,padding:3,name:'ward'});
  }
 }
 t.wallLayers=[];
 for(const [belt,p] of layers.entries()){
  const draft=wallContour(s,t,p.lots,p.cx,p.cy,p.radius,p.padding,belt);
  if(draft.length<4)continue;
  t.wallLayers.push({name:p.name,sections:draft.length});
  for(const w of draft){s.walls[w.id]={...w,kind:p.name==='ward'?'wood':'stone',flag:t.flag,generated:true,layer:p.name};bumpMap(s);}
 }
}
function clearWall(s,w){
 return [0,.25,.5,.75,1].every(k=>{
  const x=w.a.x+(w.b.x-w.a.x)*k,y=w.a.y+(w.b.y-w.a.y)*k;
  return !buildingAt(s,x,y,.20)&&!wetPlacementFootprint(s,x,y,.17);
 });
}
function planWall(s,p,a){
 const b=record(s.buildings,a.flag);
 if(!s.directed||b?.type!=='flag'||!canBuildProperty(s,p,b)||distance(p,b)>8||!['wood','stone'].includes(a.kind))return 'Choose timber or stone at your own flag.';
 const start={x:a.sx,y:a.sy},end={x:a.x,y:a.y};
 if(!Number.isFinite(start.x+start.y+end.x+end.y)||distance(start,b)>95||distance(end,b)>95)return 'Choose a wall run within 95 tiles.';
 const tiles=wallRun(start,end).filter(t=>!s.walls[t.id]&&!Object.values(s.roadJobs).some(j=>j.project==='wall'&&j.phase!=='complete'&&j.tiles.slice(j.i).some(w=>w.id===t.id)));
 if(!tiles.length||tiles.length>48||tiles.some(t=>sector(s,t.x,t.y)!==b.id||!clearWall(s,t)))return 'Choose up to 48 snap sections on dry, claimed ground clear of buildings.';
 if(tiles.some(t=>[-.71,0,.71].some(k=>{
  const hor=t.a.y===t.b.y;
  return [-.51,.51].every(v=>['major','town','home'].includes(roadTier(s,Math.floor(t.x+(hor?k:v)),Math.floor(t.y+(hor?v:k)))));
 })))return 'Leave an opening where the wall crosses a street or doorway approach.';
 const id=next(s,'wall');s.roadJobs[id]={id,flag:b.id,tiles,kind:a.kind,project:'wall',i:0,worker:null,phase:'waiting',material:{},due:null};return null;
}
function roadSiteError(s,x,y,material){
 if(buildingAt(s,x+.5,y+.5)||s.directed&&wallBlocks(s,x+.5,y+.5,.63))return 'Route around buildings and walls; use a gap at the gate.';
 if(wetPlacementTile(s,x,y)&&material==='dirt')return 'Use wood or stone to bridge water. Dirt roads need dry ground.';
 return null;
}
function roadTargetError(s,p,a,end,start=null){
 const b=record(s.buildings,a.flag);
 if(b?.type!=='flag'||!canBuildProperty(s,p,b)||distance(p,b)>8||!['dirt','wood','stone'].includes(a.kind)||!Number.isFinite(end.x+end.y)||distance(b,end)>100)return 'Start a road order at your flag and choose an endpoint within 100 tiles.';
 if(start&&distance(start,b)>100)return 'Start point is outside work range.';
 return null;
}
export function inspectRoadTile(s,p,a,x,y){
 const reason=roadTargetError(s,p,a,{x:x+.5,y:y+.5})??roadSiteError(s,x,y,a.kind);
 return {ok:!reason,reason};
}
export function inspectRoadPlacement(s,p,a){
 const b=record(s.buildings,a.flag),end={x:a.x,y:a.y};
 const start=Number.isFinite(a.sx+a.sy)?{x:a.sx,y:a.sy}:b?atBuilding(b):null;
 const problem=roadTargetError(s,p,a,end,start);
 if(problem)return {ok:false,reason:problem,route:[],tiles:[]};
 const tier=s.directed&&['major','town','home'].includes(a.tier)?a.tier:'town';
 const route=trail(start,end),tiles=[];
 if(route.some(q=>wetPlacementTile(s,q.x,q.y))){
  if(wetPlacementTile(s,route[0].x,route[0].y)||wetPlacementTile(s,route.at(-1).x,route.at(-1).y))
   return {ok:false,reason:'A bridge needs a dry landing at both ends.',route,tiles:[]};
  let span=0;
  for(const q of route){
   span=wetPlacementTile(s,q.x,q.y)?span+1:0;
   if(span>(a.kind==='stone'?24:16))return {ok:false,reason:'That crossing is too wide. Find closer banks for this bridge.',route,tiles:[]};
  }
 }
 const cells=route.map(t=>{
  const claim=s.buildings[sector(s,t.x+.5,t.y+.5)];
  if(claim&&!claim.generated&&!canBuildProperty(s,p,claim))return {...t,ok:false,error:'Another player’s territory protects this road tile.'};
  const {x,y}=t,obstacle=buildingAt(s,x+.5,y+.5)||s.directed&&wallBlocks(s,x+.5,y+.5,.63);
  const current=roadTier(s,x,y),qualifies=!obstacle&&(!s.directed||streetRank(current)<=streetRank(tier))&&(roadAt(s,x,y)!==a.kind||s.directed&&current!==tier);
  if(qualifies)tiles.push(t);
  const error=obstacle&&s.directed?'Route around buildings and walls; use a gap at the gate.':qualifies?roadSiteError(s,x,y,a.kind):null;
  return {...t,ok:!error,error};
 });
 const reason=cells.find(t=>t.error)?.error??(!tiles.length?'Choose an open route with at least one new or upgradable road tile.':null);
 return {ok:!reason,reason,tier,route,tiles,cells};
}
function planRoad(s,p,a){
 const {ok,reason,route,tiles,tier}=inspectRoadPlacement(s,p,a);
 if(!ok)return reason;
 const b=s.buildings[a.flag];
 const stands=new Map();
 if(a.kind==='wood'||a.kind==='stone')for(let i=1;i<route.length-1;i++){
  if(!wetPlacementTile(s,route[i].x,route[i].y))continue;
  const start=i,bed=q=>groundHeight(s,q.x+.5,q.y+.5);
  let top=bed(route[i-1])+.12;
  while(i<route.length-1&&wetPlacementTile(s,route[i].x,route[i].y)){
   const q=route[i++],h=bed(q);
   top=Math.max(top,h+.39,(waterSurfaceLevel(s,q.x,q.y,h)??h)+.18);
  }
  top=Math.max(top,bed(route[i])+.12);
  for(let j=start;j<i;j++)stands.set(cellKey(route[j].x,route[j].y),top);
 }
 const jobTiles=tiles.map(t=>stands.has(cellKey(t.x,t.y))?{...t,bridgeZ:stands.get(cellKey(t.x,t.y))}:t);
 const id=next(s,'r');s.roadJobs[id]={id,flag:b.id,tiles:jobTiles,route:s.directed?route:null,kind:a.kind,tier,i:0,worker:null,phase:'waiting',material:{},due:null};return null;
}
function roadWork(s,n,r,dt){
 const tile=r.tiles[r.i];if(!tile){n.task=null;r.worker=null;return;}
 const isWall=r.project==='wall',tx=Math.floor(tile.x),ty=Math.floor(tile.y);
 const k=cellKey(tx,ty),point=isWall?{x:tile.x,y:tile.y}:{x:tx+.5,y:ty+.5},req=r.kind==='dirt'?null:r.kind;
 if(isWall?!clearWall(s,tile):!!roadSiteError(s,tx,ty,r.kind)){r.phase='blocked';return;}
 const delivered=s.retribution===1;
 if(delivered){
  point.waterWork=!isWall&&r.kind!=='dirt'&&wetPlacementTile(s,tx,ty);
  if(n.role){
   if(!siteReady(r,roadNeed(r))){r.phase='Awaiting materials at this segment';return;}
  }else{
   const phase=deliverWork(s,n,r,roadNeed(r),r.material,point,dt);
   if(phase){r.phase=phase;return;}
  }
 }
 if(req&&!r.material[req]){
  const b=s.buildings[r.flag],source=findStock(s,b,req);
  if(!source){r.phase='awaiting '+req;return;}
  r.phase='fetching '+req;
  if(walk(s,n,atBuilding(source),dt))shift(source.stock,r.material,req,1);
  return;
 }
 const verge=s.settlementGen>=3&&!isWall?RESOURCE_VERGE:[[0,0]];
 const obstruction=verge.map(([dx,dy])=>({x:tx+dx,y:ty+dy}))
  .map(q=>({...q,kind:s.settlementGen>=3?resourceAt(s,q.x,q.y):nodeAt(s,q.x,q.y)}))
  .find(q=>s.settlementGen>=3?Object.hasOwn(clearMode,q.kind):q.kind==='tree'||q.kind==='stump');
 if(obstruction){
  if(delivered&&n.role){r.phase='Clear nearby resources before building';return;}
  const {x,y,kind}=obstruction,target={x:x+.5,y:y+.5};
  if(distance(n,target)>1.35){walk(s,n,target,dt);return;}
  if(r.phase!=='clearing'){r.due=s.time+rate(s,3,'workSpeed');r.phase='clearing';return;}
  if(s.time>=r.due){harvest(s,n,cellKey(x,y),clearMode[kind],s.settlementGen>=3);r.due=null;r.phase='walking';}
  return;
 }
 let workPoint=point;
 if(isWall){
  const h=tile.a.y===tile.b.y,normal=h?n.y-point.y:n.x-point.x;
  const sign=Math.sign(normal)||1;
  workPoint={x:point.x+(h?0:.63*sign),y:point.y+(h?.63*sign:0)};
 }
 if(delivered){
  if(n.role?!nearSiteWork(s,n,point):!moveWorkHand(s,n,r,point,dt)){r.phase='Walking to the site';return;}
  const limit=r.kind==='stone'?4:2.5;
  r.work=Math.min(limit,(r.work??0)+dt*option(s,'workSpeed'));
  r.phase='Building '+(isWall?'wall':point.waterWork?'bridge':'road');
  if(r.work<limit)return;
 }else{
  if(!walk(s,n,workPoint,dt)){r.phase='walking';return;}
  if(!r.due){r.due=s.time+rate(s,r.kind==='stone'?4:2.5,'workSpeed');r.phase='laying '+r.kind;return;}
  if(s.time<r.due)return;
 }
 if(isWall&&[...Object.values(s.players),...Object.values(s.people)].filter(v=>delivered||v!==n).some(o=>{
  const horizontal=tile.a.y===tile.b.y;
  return horizontal?Math.abs(o.y-tile.y)<.24&&Math.abs(o.x-tile.x)<1.15:Math.abs(o.x-tile.x)<.24&&Math.abs(o.y-tile.y)<1.15;
 })){r.phase='waiting for a clear work area';return;}
 if(req)add(r.material,req,-1);
 if(isWall){s.walls[tile.id]={...tile,kind:r.kind,flag:r.flag};if(tile.shifted)s.movedWalls=true;bumpMap(s);}
 else if(s.directed){
  if((Number.isFinite(tile.bridgeZ)||wetPlacementTile(s,tx,ty))&&(r.kind==='wood'||r.kind==='stone')){
   const h=groundHeight(s,point.x,point.y),surface=waterSurfaceLevel(s,tx,ty,h);
   (s.roadBridges??={})[k]=Math.min(64,Math.max(.39,(tile.bridgeZ??h)-h,(surface??h)-h+.18));
  }
  setStreet(s,tx,ty,r.kind,r.tier??'town');
  const route=r.route??r.tiles,i=route.findIndex(t=>t.x===tx&&t.y===ty);
  for(const adj of [route[i-1],route[i+1]])if(adj&&roadAt(s,adj.x,adj.y))addRoadLink(s,tile,adj);
 }
 else{s.roads[k]=r.kind;bumpMap(s);}
 r.i++;r.due=null;r.work=0;if(!n.role)civicWork(s,n,1);
 if(r.i>=r.tiles.length){
  r.phase='complete';r.worker=null;if(!n.role){n.task=null;if(!delivered)dropBag(s,n);}log(s,display(r.kind)+(isWall?' wall completed.':' road completed.'));
 }
}

function openOrder(s,p,b,a){
 if(s.markets[b.id]&&!['done','cancelled'].includes(s.markets[b.id].phase))return 'Trade in progress.';
 const sell={},buy={};
 for(const [name,out] of [['sell',sell],['buy',buy]])for(const [k,n] of Object.entries(a[name]??{})){
  if(!COMMODITIES.includes(k)||k==='gold'||!Number.isInteger(n)||n<0||n>500)return 'Use counts from 0 to 500 for trade goods.';
  if(n)out[k]=n;
 }
 if(!count(sell)&&!count(buy))return 'Enter a buy or sell quantity.';
 if(things(buy).some(([k])=>sell[k]))return 'Do not buy and sell the same good in a single order.';
 if(!has(totals(s,b),sell))return 'The storehouse cannot cover the sale.';
 const buyPrices=Object.fromEntries(things(buy).map(([k])=>[k,realmTradePrice(s,k)]));
 const sellPrices=Object.fromEntries(things(sell).map(([k])=>[k,realmTradePrice(s,k,'sell')]));
 const budget=things(buy).reduce((v,[k,n])=>v+buyPrices[k]*n,0);
 if(!has(totals(s,b,'bank'),{gold:budget}))return 'The bank cannot cover the purchases.';
 const target=nearSites(s,b.x,b.y,s.settlementGen>=3?190*realmSettlementSpacing(s.settlementGen):s.settlementGen===2?36:7,s.settlementGen).find(q=>q.kind!=='camp'&&sameRealmLand(s,b,q));if(!target)return 'No settlement is in trade range.';
 const reserves={};
 for(const [k,c] of things({...sell,gold:budget})){
  let left=c;
  for(const q of stockFor(s,b,k==='gold'?'bank':'store')){
   const available=Math.min(left,freeAt(s,q,k));if(!available)continue;
   (reserves[q.id]??={})[k]=available;left-=available;if(!left)break;
  }
  if(left)return 'Some '+display(k).toLowerCase()+' is reserved for another caravan.';
 }
 s.markets[b.id]={id:next(s,'m'),flag:b.flag,market:b.id,phase:'loading',target:target.id,sell,buy,buyPrices,sellPrices,budget,staged:{},cargo:{},runner:null,errands:{},reserves,exchange:null,abort:false};
 log(s,'Market order opened for '+target.name+'.');return null;
}
function unloadMarket(s,n,b,o){
 for(const [k,c] of things(o.cargo))shift(o.cargo,o.staged,k,c);
 for(const x of Object.values(o.errands))for(const [k,c] of things(x.carry))shift(x.carry,o.staged,k,c);
 depositDrop(s,atBuilding(b),o.staged,b.flag);o.staged={};o.errands={};o.reserves={};
 o.phase=o.abort?'cancelled':'done';n.task=null;o.runner=null;
 log(s,o.abort?'Trade cancelled. The goods and gold that remained were unloaded.':'Caravan returned. The market unloaded its goods and gold.');
}
function exchangeMarket(s,o,q){
 const stock=q.stock,receipt={sold:{},bought:{},earned:0,spent:0};
 for(const [k,n] of things(o.sell)){
  const price=o.sellPrices?.[k]??realmTradePrice(s,k,'sell'),c=Math.min(n,o.cargo[k]??0,Math.floor((stock.gold??0)/price));
  shift(o.cargo,stock,k,c);shift(stock,o.cargo,'gold',c*price);if(c)receipt.sold[k]=c;receipt.earned+=c*price;
 }
 for(const [k,n] of things(o.buy)){
  const price=o.buyPrices?.[k]??realmTradePrice(s,k),c=Math.min(n,stock[k]??0,Math.floor((o.cargo.gold??0)/price));
  shift(stock,o.cargo,k,c);shift(o.cargo,stock,'gold',c*price);if(c)receipt.bought[k]=c;receipt.spent+=c*price;
 }
 o.exchange=receipt;
}
function marketWorker(s,n,b,dt){
 const o=s.markets[b.id], door=atBuilding(b);
 if(!o||['done','cancelled'].includes(o.phase)){walkToWork(s,n,b,dt);return;}
 if(o.runner===n.id){
  if(s.royalRealms===1&&royalEscortDelaysTrade(s,o))return;
  // A market runner stays on the road under pressure, never completes a sale
  // while the cart is contested. A surviving runner heads back afterward.
  const band=s.director?.events[o.ambushedBy];
  if(band&&!band.finished&&band.intercept?.market===b.id)return;
  if(o.ambushedBy){delete o.ambushedBy;o.abort=true;if(o.phase==='outbound')o.phase='returning';}
  const q=touchSite(s,sitesFor(s,...o.target.split(',').map(Number),s.settlementGen));
  if(o.abort&&o.phase==='outbound')o.phase='returning';
  if(o.phase==='outbound'){
   if(walk(s,n,q,dt,2.4,true)){exchangeMarket(s,o,q);o.phase='returning';log(s,'Caravan reached '+q.name+' and made its exchange.');}
  }else if(walk(s,n,door,dt,2.4,true))unloadMarket(s,n,b,o);
  return;
 }
 let err=o.errands[n.id];
 if(o.abort){
  if(err){
   if(walk(s,n,door,dt)){
    for(const [k,v] of things(err.carry))shift(err.carry,o.staged,k,v);
    delete o.errands[n.id];
   }
   return;
  }
  if(!o.runner&&Object.keys(o.errands).length===0&&walk(s,n,door,dt))unloadMarket(s,n,b,o);
  return;
 }
 if(o.phase!=='loading'){walk(s,n,door,dt);return;}
 if(err){
  if(count(err.carry)){
   if(walk(s,n,door,dt)){
    shift(err.carry,o.staged,err.k,err.qty);delete o.errands[n.id];
   }
  }else{
   const source=s.buildings[err.source];
   if(!source?.stock[err.k]){delete o.errands[n.id];return;}
   if(walk(s,n,atBuilding(source),dt)){
    const booked=o.reserves?.[source.id], qty=Math.min(err.qty,booked?.[err.k]??0);
    const moved=shift(source.stock,err.carry,err.k,qty);if(booked&&moved)add(booked,err.k,-moved);
   }
  }
  return;
 }
 const required={...o.sell,gold:o.budget};
 if(has(o.staged,required)){
  if(walk(s,n,door,dt)){
   o.cargo=o.staged;o.staged={};o.phase='outbound';o.runner=n.id;n.task={kind:'caravan'};log(s,'The market cart departed.');
  }
  return;
 }
 for(const [k,v] of things(required)){
  const reserved=Object.values(o.errands).filter(e=>e.k===k).reduce((a,e)=>a+e.qty,0);
  const remaining=v-(o.staged[k]??0)-reserved;if(remaining<=0)continue;
  const source=stockFor(s,b,k==='gold'?'bank':'store').find(q=>{
   const allocated=Object.values(o.errands).filter(e=>e.k===k&&e.source===q.id&&!count(e.carry)).reduce((v,e)=>v+e.qty,0);
   return (o.reserves?.[q.id]?.[k]??0)>allocated;
  });
  if(!source)continue;
  const atSource=Object.values(o.errands).filter(e=>e.k===k&&e.source===source.id&&!count(e.carry)).reduce((a,e)=>a+e.qty,0);
  const qty=Math.min(remaining,Math.max(0,(o.reserves?.[source.id]?.[k]??0)-atSource),12);if(qty===0)continue;
  o.errands[n.id]={k,source:source.id,qty,carry:{}};return;
 }
 walk(s,n,door,dt);
}
function addProduct(o,q,k,grade=1,n=1){add(o,k,n);q[k]=Math.max(q[k]??0,grade);}
function smithOrder(s,p,b,a){
 const gear=record(GEAR,a.item);
 if(!gear)return 'Choose a weapon, armor, or tool.';
 const cost=realmCost(s,gear.cost,'gearCost');
 if(a.self){
  if(!pay(p.pack,cost))return 'Bring the required materials in your pack.';
  const grade=Math.min(4,1+Math.floor((p.stats[gear.stat]-1)/2));
  addProduct(p.pack,p.quality,a.item,grade);grant(s,p,8);log(s,'You forged '+gear.name+' ('+grades[grade]+').');return null;
 }
 if(b.queue.length>=12)return 'The forge already has twelve orders queued.';
 const fromPack=a.source==='pack';
 if(fromPack&&!pay(p.pack,cost))return 'Your pack does not contain the full commission cost.';
 if(!fromPack&&!has(totals(s,b),cost))return 'The storehouse does not yet hold the required materials.';
 b.queue.push({item:a.item,req:cost,loaded:fromPack?bags(cost):{},progress:0,role:fromPack?p.role:null});return null;
}
const grades=['','Plain','Fine','Superior','Masterwork','Legendary'];
function smithWork(s,n,b,dt){
 const o=b.queue[0]??maybeCivicSmithOrder(s,n,b,{freeAt});
 if(!o){walkToWork(s,n,b,dt);return;}
 if(!has(o.loaded,o.req)){
  const carried=o.lockpickBatch?things(o.req).map(([k,c])=>[k,Math.min(n.pack[k]??0,Math.max(0,c-(o.loaded[k]??0)))]).filter(([,c])=>c>0):things(n.pack);
  if(carried.length){
   if(walkToWork(s,n,b,dt))for(const [k,c] of carried)shift(n.pack,o.loaded,k,c);
   return;
  }
  const [k,c]=things(o.req).find(([k,v])=>v>(o.loaded[k]??0)&&findStock(s,b,k))??[];
  if(k){
   const source=findStock(s,b,k);
   if(walk(s,n,atBuilding(source),dt))shift(source.stock,n.pack,k,Math.min(freeAt(s,source,k),c-(o.loaded[k]??0)));
  }else walkToWork(s,n,b,dt);
  return;
 }
 if(!walkToWork(s,n,b,dt))return;
 o.progress+=dt;
 if(o.lockpickBatch){
  const recipe=INDUSTRY_RECIPES.lockpick;
  if(o.progress<rate(s,recipe.seconds,'workSpeed'))return;
  // Drop the output by the forge so the usual porter carries it to the store.
  const goods=depositDrop(s,atBuilding(b),{[recipe.item]:recipe.count},b.flag);
  if(!goods)return;
  b.civicForge.lockpickDrop=goods.id;b.queue.shift();civicWork(s,n,1);
  return;
 }
 if(o.civic){if(o.progress>=Math.min(65,realmCommissionSeconds(s))){civicForgeOutput(s,n,b,o);b.queue.shift();}return;}
 if(o.modular){
  if(!gearFinishCommission(s,b,o,realmCommissionSeconds(s)))return;
  b.queue.shift();civicWork(s,n,1);log(s,'Master '+display(o.item)+' finished at the forge.');return;
 }
 if(o.progress<realmCommissionSeconds(s))return;
 if(o.role){
  addProduct(b.stock,b.qualities,o.item,5);
  add((b.legacyOrders??={})[o.role]??={},o.item,1);
 }
 else{
  const d=depositDrop(s,n,{[o.item]:1},b.flag);
  if(!d){addProduct(b.stock,b.qualities,o.item,5);}else d.qualities={[o.item]:5};
 }
 b.queue.shift();civicWork(s,n,1);log(s,'Legendary '+display(o.item)+' finished at the forge.');
}
function recruit(s,p,b,id){
 const n=record(s.people,id),m=MILITARY[b.type];
 if(!m||!n||n.flag!==b.flag||!n.settled||n.party||n.unit)return 'Choose a resident who is not already in service or in a party.';
 if(n.civicStall)return 'Wait for the merchant to close their stall.';
 if(s.markets[n.job]&&s.markets[n.job].runner===id)return 'Wait for the caravan to return.';
 if(Object.values(s.markets).some(o=>own(o.errands,id)))return 'That merchant is loading a caravan.';
 if(count(n.pack))dropBag(s,n);
 releaseDuty(s,n);n.job=null;n.unit={kind:m.line,base:b.id,camp:null,stage:'equipment'};n.quality={};return null;
}
function soldier(s,n,dt){
 delete n.marchFacing;
 const unit=n.unit, b=s.buildings[unit.base],arm=b&&MILITARY[b.type];
 if(!arm||b.hp<=0){if(!usesDuels(s)||!localBattle(s,n,null,dt))npcAttack(s,n);return;}
 if(!n.weapon||!n.armor){
  const list=n.weapon?arm.armor:arm.arms,slot=n.weapon?'armor':'weapon';
  const source=nearest(stockFor(s,b).filter(a=>list.some(k=>freeAt(s,a,k)>0)),n);
  if(!source){walk(s,n,atBuilding(b),dt);return;}
  if(walk(s,n,atBuilding(source),dt)){
   const k=list.find(k=>freeAt(s,source,k)>0);if(k){shift(source.stock,n.pack,k,1);n[slot]=k;n.quality[k]=source.qualities[k]??1;}
  }
  return;
 }
 const weapon=WEAPONS[n.weapon];
 if(weapon.ammo&&(n.pack[weapon.ammo]??0)<option(s,'ammoUse')){
  const src=findStock(s,b,weapon.ammo);
  if(src){
   n.inside=null;
   if(walk(s,n,atBuilding(src),dt))shift(src.stock,n.pack,weapon.ammo,Math.min(16,freeAt(s,src,weapon.ammo)));
   return;
  }
 }
 const formation=s.formations[unit.camp];
 if(usesDuels(s)&&formation&&formation.order!=='charge'&&localBattle(s,n,null,dt,true))return;
 if(!formation){
  if(usesDuels(s)&&!n.inside&&localBattle(s,n,null,dt))return;
  const tower=s.buildings[n.inside];
  if(n.inside&&!tower?.hp)n.inside=null;
  if(unit.kind!=='melee'&&!n.inside){
   const free=nearest(buildingsOf(s,'tower',n.flag).filter(t=>Object.values(s.people).filter(a=>a.inside===t.id).length<4),n);
   if(free&&walk(s,n,free,dt,2.85))n.inside=free.id;
   if(free)return;
  }
  if(!n.inside)walk(s,n,atBuilding(b),dt);
  npcAttack(s,n,tower?.hp?1.5:1);return;
 }
 n.inside=null;
 if(formation.order==='follow'){
  const king=s.players[formation.role],slot=marchPosition(formation,n.id,king);
  if(slot){
   walk(s,n,slot,dt,marchPace(s,king,n,slot,option));
   if(distance(n,slot)<.24){aimToward(n,slot.heading.x,slot.heading.y);n.marchFacing=true;}
  }
  npcAttack(s,n);return;
 }
 const center=formation.base;
 if(formation.order==='charge'){
  if(usesDuels(s)&&localBattle(s,n,null,dt))return;
  const target=nearest(Object.values(s.foes).filter(f=>f.hp>0&&distance(f,n)<28),n);
  if(target){
   const range=WEAPONS[n.weapon]?.range??1;
   if(distance(n,target)>range*.9)walk(s,n,target,dt,3.8);
   npcAttack(s,n);return;
  }
 }
 if(formation.order==='hold'&&formation.anchored?.[n.id]){
  const slot=formation.anchored[n.id];walk(s,n,slot,dt,3.3);
  if(formation.holdHeading&&distance(n,slot)<.24){aimToward(n,formation.holdHeading.x,formation.holdHeading.y);n.marchFacing=true;}
  npcAttack(s,n);return;
 }
 const j=formation.members.indexOf(n.id),cols=Math.min(5,formation.members.length);
 const pos={x:center.x+((j%cols)-(cols-1)/2)*.62+formation.followOffset.x*(formation.order==='follow'?1:0),y:center.y+Math.floor(j/cols)*.7+formation.followOffset.y*(formation.order==='follow'?1:0)};
 walk(s,n,pos,dt,3.3);npcAttack(s,n);
}
export function formationLayout(n){
 const width=Math.ceil(Math.sqrt(n)),result=[];
 for(let row=0,i=0;i<n;row++){
  const qty=Math.min(width,n-i);
  for(let col=0;col<qty;col++,i++)result.push({x:(col-(qty-1)/2)*4.2,y:row*3.9});
 }
 return result;
}
function muster(s,p,b){
 if(b.type!=='flag')return 'Select a claim flag.';
 const people=Object.values(s.people).filter(n=>n.flag===b.id&&n.unit&&n.weapon&&n.armor&&n.hp>0&&!n.royalRegiment&&!n.royalDuty&&!n.royalDeployment&&!n.royalDeputy);
 if(!people.length)return 'Recruit and equip soldiers first.';
 for(const [k,f] of Object.entries(s.formations))if(f.flag===b.id)delete s.formations[k];
 const plan=[];
 for(const kind of ['melee','ranged','magic']){
  const ids=people.filter(n=>n.unit.kind===kind).map(n=>n.id);
  for(let i=0;i<ids.length;i+=20)plan.push({kind,members:ids.slice(i,i+20)});
 }
 const layout=formationLayout(plan.length);
 const furthest=Math.max(6,...buildingsOf(s,null,b.flag).map(a=>a.y+a.radius-b.y));
 for(let i=0;i<plan.length;i++){
  const id=next(s,'f'),offset=layout[i];
  s.formations[id]={id,flag:b.id,...plan[i],base:{x:b.x+offset.x,y:b.y+furthest+3+offset.y},followOffset:{x:offset.x,y:3+offset.y},order:'hold',role:p.role};
  for(const j of plan[i].members){s.people[j].unit.camp=id;s.people[j].inside=null;}
 }
 return null;
}

function enemy(s,key,x,y,tier=1){
 if(s.foes[key])return s.foes[key];
 const e=actor(key,x,y,null);
 Object.assign(e,{x0:x,y0:y,hp:27+tier*15,maxHp:27+tier*15,tier,creature:tier===1?'Briar goblin':tier===2?'Wight bowman':'Ogre hexer',dead:false});
 e.hostileBirth=realmCalendarTime(s);s.foes[key]=e;return e;
}
function quest(s,p,q,a){
 const rng=hash(s.seed,Math.floor(q.x),Math.floor(q.y),57);
 const kind=rng<.35?'supplies':rng<.65?'scout':'hunt';
 let v=p.quests[q.id];
 if(!v){
  const d={x:q.x+5+(rng*9),y:q.y+4+Math.floor(rng*7)};
  const item=q.kind==='farm'?'stone':rng<.2?'food':'wood';
  v=p.quests[q.id]={kind,name:kind==='hunt'?'Briar trouble':kind==='scout'?'Survey the old road':'Supplies for '+q.name,site:q.id,target:d,item,qty:5,state:'offered',foe:'q'+q.id};
 }
 if(a.choice==='accept'&&v.state==='offered'){
  v.state='active';if(kind==='hunt')enemy(s,v.foe,v.target.x,v.target.y,q.kind==='city'?3:1);
  log(s,v.name+' accepted.');return null;
 }
 if(a.choice==='finish'&&v.state==='active'){
  if(kind==='supplies'&&!pay(p.pack,{[v.item]:v.qty}))return 'Bring '+v.qty+' '+display(v.item).toLowerCase()+'.';
  if(kind==='scout'&&!v.visited)return 'Visit the marked survey point first.';
  if(kind==='hunt'&&!s.foes[v.foe]?.dead)return 'The creature is still out there.';
  if(kind==='supplies')add(q.stock,v.item,v.qty);
  v.state='complete';const reward=Math.min(q.stock.gold??0,12+(q.kind==='city'?8:0));shift(q.stock,p.pack,'gold',reward);grant(s,p,45);
  log(s,v.name+' complete.');return null;
 }
 return a.choice?'This quest is not ready for that action.':null;
}
function hit(s,attacker,target,w,k,mult=1,sound=true){
 const armorItem=gearEquippedItem(target,'armor'),armor=armorItem?gearStats(armorItem).defense:GEAR[target.armor]?.defense??0;
 const guarded=(target.buffs?.guard??0)>s.time;
 const slime=oozeType(target),affinity=w.element==='fire'?(slime?.fire??1):w.line==='melee'?(slime?.melee??1):1;
 const wasAlive=target.hp>0&&!target.dead;
 const hostileSource=s.foes[attacker.id],power=hostileSource?hostilePower(hostileSource):1;
 const author=attacker.role?s.players[attacker.role]??attacker:attacker;
 const tune=damageScale(s,w)*affinity*power,force=(tune===0?0:Math.max(1,(w.damage*mult+(w.modular?1:attacker.quality?.[k]??1)*2+(legacySpecialRank(attacker,w.stat)+(s.royalRealms===1?civicRankSpecial(s.people[attacker.id],w.stat):0))*1.2-armor-(guarded?8:0))*tune))*treeDamage(s,author,target,w,k);
 const earned=wasAlive&&!!hostileSource&&isEnemyOf(s,hostileSource,target);
 const hpBefore=target.hp;
 target.hp=Math.max(0,target.hp-force);
 if(force>0&&target.role)target.lastHurt=s.time;
 if(target.hp===0&&hpBefore>0&&target.buffs?.treeBorrow>s.time){target.hp=1;delete target.buffs.treeBorrow;}
 if(s.royalRealms===1&&wasAlive&&hpBefore>target.hp){
  const resident=s.people[attacker.id];
  if(resident&&isEnemyOf(s,resident,target)){
   const gain=awardCivicCombat(s,resident,{damage:hpBefore-target.hp,defeated:target.hp<=0,stat:w.stat});
   if(gain?.promoted)noteWorld(s,'crown.captain_promoted',{person:resident.id,town:resident.town??resident.flag});
  }
  if(target.hp<=0&&(target.royalTitle||target.royalCrown))recordRoyalFall(s,target,attacker);
 }
 if(earned&&target.hp===0)creditHostileVictory(s,hostileSource);
 if(force>0){
  gearWear(armorItem);if(target.rest)delete target.rest;warnWarband(s,target,attacker);
  if(realmWildHostiles(s)&&!target.dead&&target.bandId)wildBandDamage(s,attacker,target,target.hp===0,message=>log(s,message));
 }
 if(target.hp===0&&s.foes[target.id]){
  if(target.dead)return;target.dead=true;
  if(oozeType(attacker)&&slime&&w.oozeBite&&oozeTouches(attacker,target)){
   const count=Math.min(8,(attacker.oozeAbsorbed??0)+1),gain=count>(attacker.oozeAbsorbed??0)?5:0;
   attacker.oozeAbsorbed=count;attacker.maxHp=(attacker.maxHp??oozeType(attacker).hp)+gain;
   attacker.hp=Math.min(attacker.maxHp,attacker.hp+gain+3);
   attacker.food=Math.min(100,(attacker.food??100)+30);
   attacker.water=Math.min(100,(attacker.water??100)+20);
   eventPoint(s,'melee',attacker.x,attacker.y,target.x,target.y,target,'absorb');
   target.absorbedAt=s.time;
   log(s,attacker.creature+' absorbed '+target.creature.toLowerCase()+'.');return;
  }
  if(oozeType(attacker))attacker.food=Math.min(100,(attacker.food??100)+15);
  leaveHostileBody(s,target,true);
  const luckyGold=Number(!!specialBuff(author,'lootGold')&&specialBuff(author,'lootGold')>hash(s.seed,s.serial,Math.floor(s.time*20),6491))+
   Number(!!specialBuff(author,'goldEcho')&&specialBuff(author,'goldEcho')>hash(s.seed,s.serial,Math.floor(s.time*20),6493));
  if(luckyGold){const body=s.drops[target.corpseId];if(body)add(body.pack,'gold',luckyGold);}
  if(author.role&&typeof author.xp==='number'){
   grant(s,author,24,specialBuff(author,'killXP'));
   const recover=specialBuff(author,'staminaOnKill');
   if(recover)author.stamina=Math.min(100,(author.stamina??0)+recover);
  }else if(attacker.party)grant(s,s.players[attacker.party],15);
  log(s,target.creature+' defeated.');
 }
 eventPoint(s,w.line,attacker.x,attacker.y,target.x,target.y,target,'actor',sound);
}
// Corpses use the normal authoritative ground-inventory channel. Keep the
// container after it is looted, even when it was empty on death.
const wildMeat={wolf:2,tusker:4,spider:1,manticore:3,raptor:2};
function leaveHostileBody(s,target,hunted){
 if(target.corpseId)return;
 const beast=wildType(target),equipment=beast?{...beast.loot}:{
  gold:4+(target.tier??1)*2,...((target.tier??1)>1?{crystal:1}:{})
 };
 if(!target.warKind&&target.creature==='Ogre hexer')equipment.hide=1;
 delete equipment.food; // edible flesh is finite, separate from carried supplies
 if(!beast&&hostileVeteran(target)&&target.weapon&&Object.hasOwn(GEAR,target.weapon)&&!(target.pack?.[target.weapon]>0))
  equipment[target.weapon]=1;
 const pack=hunted?{...realmCost(s,equipment,'lootYield')}:{};
 for(const [item,n] of things(target.pack??{}))if(COMMODITIES.includes(item))add(pack,item,n);
 target.pack={};
 const id=next(s,'d'),wound=target.aimX||target.aimY?Math.atan2(target.aimY??0,target.aimX??1):hash(s.seed,Math.floor(target.x),Math.floor(target.y),2806)*Math.PI*2;
 const body={id,x:target.x,y:target.y,flag:null,reserved:null,unclaimed:true,pack,
  corpse:{name:target.creature??beast?.label??'Hostile',wild:target.wild??null,shape:beast?.shape??'person',
   color:beast?.color??(smartHostileKin(target)==='Orc'?'#795948':'#82734d'),
   meat:hunted?(record(wildMeat,target.wild)??0):0,angle:wound,fadesAt:realmCalendarTime(s)+DAY*4}};
 if(!hunted&&!count(pack))return;
 if(target.inside&&s.buildings[target.inside]?.hp>0)body.inside=target.inside;
 if(body.inside&&houseLevel(target))body.houseHeight=houseLevel(target);
 target.corpseId=id;s.drops[id]=body;
}
export const corpseOnGround=d=>!d?.carriedByRole&&!d?.carriedByPerson&&!d?.cartId;
const cargoNonempty=d=>!!d?.corpse&&((d.corpse.meat??0)>0||count(d.pack??{})>0);
const cartCapacity=3;
function removeSpentCorpse(s,d){
 if(d?.corpse&&!cargoNonempty(d))delete s.drops[d.id];
}
function canLandBody(s,p){
 // Bodies can be put back exactly where their carrier stands, including
 // an indoor floor or a ford. Neither transfer creates a new body.
 return Number.isFinite(p?.x)&&Number.isFinite(p?.y);
}
function putDownBody(s,d,p,bench=null){
 if(!cargoNonempty(d)||!canLandBody(s,p))return false;
 d.x=p.x;d.y=p.y;d.reserved=null;d.corpse.fadesAt=Math.max(d.corpse.fadesAt??0,realmCalendarTime(s)+DAY);
 delete d.carriedByRole;delete d.carriedByPerson;delete d.cartId;
 if(p.inside){d.inside=p.inside;d.houseHeight=houseLevel(p);}
 else{delete d.inside;delete d.houseHeight;}
 if(bench){d.bodyBench=bench.id;d.flag=bench.flag;d.unclaimed=false;}
 else delete d.bodyBench;
 return true;
}
function holdBody(s,p,d){
 if(p.bodyCarry||!cargoNonempty(d))return false;
 p.bodyCarry=d.id;d.reserved=null;
 delete d.bodyBench;
 if(p.role)d.carriedByRole=p.role;
 else d.carriedByPerson=p.id;
 return true;
}
export function corpseOnActor(s,p){
 const d=s.drops?.[p?.bodyCarry];
 return d?.corpse&&(p.role?d.carriedByRole===p.role:d.carriedByPerson===p.id)?d:null;
}
export function corpseCarryPose(d,p,offset=.32){
 const x=p.aimX??1,y=p.aimY??0;
 return {...d,x:p.x+x*offset,y:p.y+y*offset,inside:p.inside,houseHeight:p.houseHeight,
  corpse:{...d.corpse,angle:Math.atan2(y,x)+Math.PI/2}};
}
function baseBodyCart(b){
 if(b?.hp>0&&!b.buried&&b.yardClutter?.kind==='handcart'){
  const q=yardPropAt(b);
  return {...q,id:b.id,flag:b.flag,bodyIds:[]};
 }
 return null;
}
function bodyCartRecord(s,id){
 if(typeof id!=='string'||id.length>180)return null;
 return record(s.bodyCarts??{},id)??baseBodyCart(record(s.buildings,id));
}
export function bodyCartPose(c,p=null){
 if(!c.driverRole)return c;
 if(!p||p.bodyCart!==c.id||p.ghost||p.inside||!alive(p))return null;
 const x=p.bodyCartX??c.x,y=p.bodyCartY??c.y;
 return {...c,x,y,angle:distance(p,{x,y})>.12?Math.atan2(p.y-y,p.x-x):c.angle};
}
export function bodyCartViews(s,units=null){
 const landed=Object.values(s.bodyCarts??{}),out=[];
 for(const c of landed){
  const p=s.players[c.driverRole];
  const pose=p&&units?.get(p.id);
  const found=bodyCartPose(c,pose?{...p,...pose,bodyCartX:pose.bodyCartX??((p.bodyCartX??c.x)+pose.x-p.x),bodyCartY:pose.bodyCartY??((p.bodyCartY??c.y)+pose.y-p.y)}:p);
  if(found)out.push(found);
 }
 for(const b of Object.values(s.buildings))if(!Object.hasOwn(s.bodyCarts??{},b.id)&&b.yardClutter?.kind==='handcart'){
  const c=baseBodyCart(b);if(c)out.push(c);
 }
 return out;
}
export function canReadCartCargo(s,p,c){return alive(p)&&!p.ghost&&!!c&&(!c.driverRole||c.driverRole===p.role)&&canTakeDrop(s,p,c);}
export function canReachBodyCart(s,p,c){
 if(!alive(p)||p.ghost||p.inside||houseLevel(p)||!c||c.driverRole&&c.driverRole!==p.role)return false;
 const at=bodyCartPose(c,c.driverRole?p:null);
 return !!at&&distance(p,at)<=1.85&&sameRealmLand(s,p,at)&&canTakeDrop(s,p,c)&&
  [.25,.5,.75].every(q=>!wallBlocks(s,p.x+(at.x-p.x)*q,p.y+(at.y-p.y)*q));
}
function haltBodyCart(s,p){
 const c=s.bodyCarts?.[p?.bodyCart];if(!c||c.driverRole!==p.role){if(p){delete p.bodyCart;delete p.bodyCartX;delete p.bodyCartY;}return;}
 // Set it down on the last point it actually reached. The caller may now
 // go inside, fall, or change the character on this seat.
 const at=bodyCartPose(c,{...p,hp:Math.max(1,p.hp),inside:null,ghost:false});
 if(at&&!blocked(s,at.x,at.y)&&!wagonWaterBarrier(s,Math.floor(at.x),Math.floor(at.y)))Object.assign(c,{x:at.x,y:at.y,angle:at.angle});
 delete p.bodyCart;delete p.bodyCartX;delete p.bodyCartY;delete c.driverRole;
}
function looseBodyCart(s,p,a,type){
 if(p.ghost)return msg(false,'Turn off ghost mode to handle a cart.');
 const c=bodyCartRecord(s,a.id);
 if(!canReachBodyCart(s,p,c))return msg(false,'Stand by a cart you are allowed to use.');
 if(!c.bodyIds)c.bodyIds=[];
 const parked=()=>(s.bodyCarts??={})[c.id]??=(c);
 if(type==='cartStore'||type==='cartTake'){
  if(!cappedCargo(s))return msg(false,'Item cargo is not enabled in this realm.');
  const store=type==='cartStore',item=COMMODITIES.includes(a.item)?a.item:null;
  if(!item)return msg(false,'Choose an item from the cart or your pack.');
  const n=Number.isSafeInteger(a.qty)&&a.qty>0&&a.qty<=500?a.qty:1;
  const live=parked(),cargo=live.cargo??={},from=store?p.pack:cargo,to=store?cargo:p.pack;
  const space=store?(item==='gold'?Infinity:Math.max(0,CART_CARGO-cargoWeight(cargo))):packRoom(s,p,item);
  if(!space)return store?msg(false,'The handcart is full.'):packFull();
  const moved=shift(from,to,item,Math.min(space,n));
  if(!moved)return msg(false,'None of that item is available to move.');
  const qualities=live.cargoQualities??={},src=store?(p.quality??={}):qualities,dst=store?qualities:(p.quality??={});
  if(src[item])dst[item]=Math.max(dst[item]??0,src[item]);
  if(!from[item])delete src[item];
  if(store){
   if(!p.pack[item]&&p.weapon===item&&!gearEquippedItem(p,'weapon'))p.weapon=null;
   if(!p.pack[item]&&p.armor===item&&!gearEquippedItem(p,'armor'))p.armor=null;
  }
  return msg(true,(store?'Loaded ':'Unloaded ')+moved+' '+display(item)+'.');
 }
 if(type==='hitchBodyCart'){
  if(p.bodyCart===c.id){haltBodyCart(s,p);return msg(true,'Handcart set down.');}
  if(p.bodyCart||p.bodyCarry)return msg(false,'Set your current load down first.');
  if(distance(p,c)>1.85||wagonWaterBarrier(s,Math.floor(p.x),Math.floor(p.y))||!gradeAllows(s,c.x,c.y,p.x,p.y))
   return msg(false,'Hitch the handcart from firm, even ground.');
  const dx=p.x-c.x,dy=p.y-c.y,gap=Math.hypot(dx,dy);
  if(gap>.24){p.marchX=dx/gap;p.marchY=dy/gap;}
  parked().driverRole=p.role;p.bodyCart=c.id;p.bodyCartX=c.x;p.bodyCartY=c.y;p.goal=null;p.task=null;
  return msg(true,'Handcart hitched. Walk to move it; use the cart again to set it down.');
 }
 if(type==='loadBodyCart'){
  if(c.bodyIds.length>=cartCapacity)return msg(false,'This handcart is full.');
  const held=corpseOnActor(s,p),current=held&&(!a.body||a.body===held.id)?held:null,d=current??record(s.drops,a.body);
  if(!cargoNonempty(d)||!current&&!canReachCorpse(s,p,d)||!canTakeDrop(s,p,d))
   return msg(false,'Carry a body or stand beside both the cart and the remains.');
  if(!current&&distance(d,bodyCartPose(c,p))>2.2)return msg(false,'Bring the body closer to the cart.');
  parked().bodyIds.push(d.id);d.cartId=c.id;
  delete d.carriedByRole;delete d.carriedByPerson;delete d.bodyBench;if(current)delete p.bodyCarry;
  return msg(true,'Body loaded onto the handcart.');
 }
 const d=record(s.drops,a.body);
 if(!c.bodyIds.includes(a.body)||d?.cartId!==c.id||!cargoNonempty(d)||!canTakeDrop(s,p,d))return msg(false,'That body cannot be unloaded.');
 if(!putDownBody(s,d,p))return msg(false,'There is no clear place to unload.');
 c.bodyIds.splice(c.bodyIds.indexOf(d.id),1);
 return msg(true,'Body unloaded at your feet.');
}
function bodyCartStep(s,p,to){
 if(!p.bodyCart)return true;
 const c=s.bodyCarts?.[p.bodyCart];if(!c||c.driverRole!==p.role)return true;
 if(roomAt(s,to.x,to.y)||wagonWaterBarrier(s,Math.floor(to.x),Math.floor(to.y)))return false;
 const x=p.bodyCartX??c.x,y=p.bodyCartY??c.y,gap=Math.hypot(to.x-x,to.y-y);
 if(gap<1.06)return true;
 const n=Math.min(gap-1.06,Math.hypot(to.x-p.x,to.y-p.y)*1.6),u=x+(to.x-x)*n/gap,v=y+(to.y-y)*n/gap;
 if(blocked(s,u,v)||wagonWaterBarrier(s,Math.floor(u),Math.floor(v))||!gradeAllows(s,x,y,u,v))return gap<=1.74;
 p.bodyCartX=u;p.bodyCartY=v;return true;
}
function releaseDeadBodyLoad(s,p){
 const body=corpseOnActor(s,p);
 if(body)putDownBody(s,body,p);
 if(p?.bodyCarry)delete p.bodyCarry;
 if(p?.bodyCart)haltBodyCart(s,p);
}
const corpseSurvey=new WeakMap();
function settleOldCorpses(s){
 if((corpseSurvey.get(s)??-Infinity)>s.time)return;
 corpseSurvey.set(s,s.time+12);
 const now=realmCalendarTime(s);
 for(const [id,d] of Object.entries(s.drops))if(d.corpse){
  if(!cargoNonempty(d)){delete s.drops[id];continue;}
  if(d.reserved&&s.people[d.reserved]?.task?.drop!==id)d.reserved=null;
  if(d.carriedByRole||d.carriedByPerson){
   const carrier=d.carriedByRole?s.players[d.carriedByRole]:s.people[d.carriedByPerson];
   if(!alive(carrier)||carrier.bodyCarry!==id){
    if(canLandBody(s,carrier))putDownBody(s,d,carrier);
    else putDownBody(s,d,d);
   }
  }
  if(d.cartId&&!s.bodyCarts?.[d.cartId])putDownBody(s,d,d);
  if(corpseOnGround(d)&&d.corpse.fadesAt<=now){
   if(count(d.pack))delete d.corpse;else delete s.drops[id];
  }
 }
 for(const c of Object.values(s.bodyCarts??{})){
  c.bodyIds=c.bodyIds.filter(id=>s.drops[id]?.cartId===c.id);
  if(!c.driverRole)continue;
  const p=s.players[c.driverRole];
  if(!alive(p)||p.bodyCart!==c.id||p.ghost||p.inside||p.offline){
   if(p?.bodyCart===c.id)haltBodyCart(s,p);else delete c.driverRole;
  }
 }
}
export function canReachCorpse(s,p,d){
 return !!(p?.hp>0&&!p.ghost&&d?.corpse&&corpseOnGround(d)&&!d.reserved&&canTakeDrop(s,p,d)&&canReachDrop(s,p,d));
}
function towerHit(s,tower,force){
 tower.hp=Math.max(0,tower.hp-force);
 if(tower.hp===0){
  for(const n of Object.values(s.people))if(n.inside===tower.id)n.inside=null;
  log(s,'A watchtower has fallen.');
 }
}
function loseSoldier(s,target){
 if(target.unit&&target.hp<=0){dropBag(s,target);target.inside=null;}
}
function launch(s,attacker,target,w,k,mult=1,splash=false){
 if(w.line==='melee'){
  hit(s,attacker,target,w,k,mult);
  if(splash)for(const e of Object.values(s.foes))if(e!==target&&!e.dead&&distance(target,e)<1.45)hit(s,attacker,e,w,k,mult*.6);
  loseSoldier(s,target);return;
 }
 const speed=k==='ballista'?25:w.line==='ranged'?20:13;
 (s.shots??=[]).push({x:attacker.x,y:attacker.y,tx:target.x,ty:target.y,id:target.id,source:attacker.id,
  w,k,mult,splash,speed,expires:s.time+Math.max(1.2,distance(attacker,target)/speed+1),actor:{id:attacker.id,x:attacker.x,y:attacker.y,
  role:attacker.role,party:attacker.party,quality:attacker.quality,stats:attacker.stats}});
}
function projectiles(s,dt){
 const living=[];
 for(const shot of s.shots??[]){
  const target=record(s.foes,shot.id)??record(s.people,shot.id)??Object.values(s.players).find(p=>p.id===shot.id);
  if(!target||target.hp<=0||shot.expires<s.time)continue;
  const shelter=s.buildings[target.inside],t=shelter?.type==='tower'&&shelter.hp>0?shelter:target;
  if(shot.w.line==='magic'){shot.tx=t.x;shot.ty=t.y;}
  const dx=shot.tx-shot.x,dy=shot.ty-shot.y,d=Math.hypot(dx,dy),m=shot.speed*dt;
  if(d>m){
   shot.x+=dx/d*m;shot.y+=dy/d*m;living.push(shot);continue;
  }
  if(distance(t,{x:shot.tx,y:shot.ty})>(t.radius??.65))continue;
  if(t!==target){towerHit(s,t,shot.w.damage*shot.mult*damageScale(s,shot.w));continue;}
  const source=record(s.people,shot.source)??record(s.foes,shot.source)??Object.values(s.players).find(p=>p.id===shot.source);
  hit(s,shot.actor,target,shot.w,shot.k,shot.mult);
  if(target.dead&&source?.role)grant(s,source,24);
  if(shot.splash)for(const e of Object.values(s.foes))if(e!==target&&!e.dead&&distance(e,target)<1.45){
   hit(s,shot.actor,e,shot.w,shot.k,shot.mult*.6);if(e.dead&&source?.role)grant(s,source,24);
  }
  loseSoldier(s,target);
 }
 s.shots=living;
}
/* Directional combat uses a telegraphed wind-up, an authoritative impact, then recovery. */
const bareHand={damage:5,time:.72,line:'melee',range:1,stat:'strength'};
const usesDuels=s=>s.combatRules===2;
const combatActors=s=>[...Object.values(s.players),...Object.values(s.people),...Object.values(s.foes)].filter(n=>n.hp>0&&!n.dead&&!n.offline&&!n.ghost);
const BATTLE_CELL=6;
const battleFields=new WeakMap();
const battleKey=(x,y)=>cellKey(Math.floor(x/BATTLE_CELL),Math.floor(y/BATTLE_CELL));
function combatTile(map,key,obj){
 let bucket=map.get(key);if(!bucket){bucket=[];map.set(key,bucket);}bucket.push(obj);
}
function fieldCombat(s){
 const actors=combatActors(s),units=new Map(),walls=new Map();
 for(const a of actors)combatTile(units,battleKey(a.x,a.y),a);
 for(const b of Object.values(s.buildings))if(b.hp>0&&b.type!=='flag'){
  const r=b.radius*1.1+.32;
  for(let y=Math.floor((b.y-r)/BATTLE_CELL);y<=Math.floor((b.y+r)/BATTLE_CELL);y++)
   for(let x=Math.floor((b.x-r)/BATTLE_CELL);x<=Math.floor((b.x+r)/BATTLE_CELL);x++)combatTile(walls,cellKey(x,y),b);
 }
 const f={actors,units,walls,orders:new Map(),acted:new Set()};
 battleFields.set(s,f);return f;
}
function nearCombat(s,x,y,r){
 const f=battleFields.get(s);if(!f)return combatActors(s);
 const pad=r+1.6,out=[];
 for(let y0=Math.floor((y-pad)/BATTLE_CELL);y0<=Math.floor((y+pad)/BATTLE_CELL);y0++)
  for(let x0=Math.floor((x-pad)/BATTLE_CELL);x0<=Math.floor((x+pad)/BATTLE_CELL);x0++)
   for(const n of f.units.get(cellKey(x0,y0))??[])if(n.hp>0&&!n.dead)out.push(n);
 return out;
}
export function combatIsHot(s,role=2){
 if(!usesDuels(s))return false;
 const p=s.players[role];if(!p||p.hp<=0||p.offline)return false;
 if(p.guardHeld||p.combat||(p.combatCue?.end??0)+.55>s.time)return true;
 for(const n of Object.values(s.foes))if(n.hp>0&&!n.dead&&(n.x-p.x)**2+(n.y-p.y)**2<19**2)return true;
 return s.shots?.some(q=>(q.x-p.x)**2+(q.y-p.y)**2<18**2)??false;
}
const inSameSpace=(s,a,b)=>matchingHouseFloor(a,b)&&(!a.inside&&!b.inside||a.inside===b.inside||
 s.buildings[a.inside]?.type==='tower'||s.buildings[b.inside]?.type==='tower');
function aimToward(n,x,y){
 const len=Math.hypot(x,y);if(len<1e-5)return;
 n.aimX=x/len;n.aimY=y/len;if(Math.abs(x)>.02)n.face=Math.sign(x);
}
// A hero may walk independently of a validated, explicit facing direction.
export function setRealmFacing(p,vector){
 if(!p||p.hp<=0||!Array.isArray(vector)||vector.length!==2)return false;
 const [x,y]=vector;
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1||Math.hypot(x,y)<.01)return false;
 aimToward(p,x,y);p.mouseFacing=true;return true;
}
function aimVector(n){
 const x=n.aimX??n.face??1,y=n.aimY??0,l=Math.hypot(x,y);
 return l>.0001?{x:x/l,y:y/l}:{x:1,y:0};
}
function isEnemyOf(s,a,b){
 if(a===b||a.id===b.id)return false;
 if(wildPackAllies(s,a,b))return false;
 if(wildPackRivals(s,a,b))return true;
 if(s.royalRealms===1&&!wildType(a)&&!wildType(b)&&(a.royalDuty||b.royalDuty||Boolean(a.creature)!==Boolean(b.creature))){
  const fa=royalActorFaction(s,a),fb=royalActorFaction(s,b);
  if(fa&&fb&&fa===fb)return false;
  if(fa&&fb&&fa!==fb){
   const ac=royalCampaignActive(s,fa),bc=royalCampaignActive(s,fb);
   const target=c=>s.director?.towns[c?.targetTown??c?.target];
   if(ac&&target(ac)?.faction===fb||bc&&target(bc)?.faction===fa)return true;
  }
 }
 if(wildType(a)||wildType(b))return wildFoes(a,b);
 if(rivalWildWarbands(s,a,b))return true;
 if(a.creature||b.creature){
  const d=s.director,from=d?.towns[a.camp],to=d?.towns[b.camp];
  if(from&&to&&(from.faction===to.faction||alliedTowns(s,d,from,to)))return false;
  if(a.warKind==='Orc'&&b.warKind==='Orc')return Boolean(from&&to&&(orcPactAt(d,from.faction,to.faction)?.state==='feud'||orcChief(s,from)&&orcChief(s,to)));
  if(a.warKind||b.warKind){
   const raider=a.warKind?a:b,other=raider===a?b:a,origin=d?.towns[raider.camp];
   const peer=d?.towns[other.camp??other.town]??(other.flag?knownBannerTown(s,other.flag):null);
   if(origin&&peer&&alliedTowns(s,d,origin,peer))return false;
   if(from&&to&&from.faction!==to.faction)return true;
  }
 }
 if(a.event||b.event){
  const missions=s.director?.events;
  for(const [unit,target] of [[a,b],[b,a]]){
   const m=missions?.[unit.event];
   if(m&&!m.finished&&m.stage==='resolve'&&m.plan.kind==='relief'&&m.plan.destination.foe===target.id)return true;
  }
 }
 if(!!a.creature!==!!b.creature)return true;
 if(a.creature){
  const x=s.director?.towns[a.camp],y=s.director?.towns[b.camp];
  return !!(x&&y&&x.faction!==y.faction&&x.flag&&y.flag&&
   s.director.wars?.[warKey(x.flag,y.flag)]?.state==='active');
 }
 if(a.flag&&b.role&&heroAtWar(s,b,a.flag)||b.flag&&a.role&&heroAtWar(s,a,b.flag))return true;
 if(a.flag&&b.flag&&a.flag!==b.flag&&(a.unit||a.watch||a.event||a.familyDefense||a.sheltering)&&(b.unit||b.watch||b.event||b.familyDefense||b.sheltering)&&
    s.director?.wars?.[warKey(a.flag,b.flag)]?.state==='active')return true;
 // Resident hostility only becomes armed war at the lowest standing, not ordinary diplomacy penalties.
 const foe=a.role||a.party?b:b.role||b.party?a:null;
 if(foe?.flag)return Object.values(s.director?.towns??{}).some(t=>t.flag===foe.flag&&(t.relation??0)<=-75);
 return false;
}
function eventPoint(s,k,x,y,tx=x,ty=y,space=null,contact=null,sound=true,material=null){
 // A dedicated sequence follows the authoritative presentation event, not
 // world generation or rendering. Old saves simply start at the first ID.
 s.impactSerial=(s.impactSerial??0)+1;
 s.fx.push({k,x,y,tx,ty,t:s.time,impactId:s.impactSerial,inside:space?.inside??null,houseHeight:space?.houseHeight??0,...(contact?{contact}:{}),...(!sound?{sound}:{}),...(material?{material}:{})});
 if(s.fx.length>45)s.fx.shift();
}
function healSpell(s,n,target){
 const cost=manaCost(s,17,n);if((n.mana??0)<cost)return 'Healing needs '+cost+' mana.';
 const max=maxHealth(s,target);
 if(target.hp<=0||target.hp>=max)return 'That ally does not need healing.';
 n.mana-=cost;target.hp=Math.min(max,target.hp+(27+legacySpecialRank(n,'intelligence')*2)*option(s,'healingPower')*(1+specialBuff(n,n===target?'healSelf':'healOther')));
 eventPoint(s,'heal',n.x,n.y,target.x,target.y,target);return null;
}
function shieldSpell(s,n){
 const cost=manaCost(s,21,n);if((n.mana??0)<cost)return 'Shield needs '+cost+' mana.';
 if((n.wardHP??0)>0)return 'Your ward is already active.';
 n.mana-=cost;n.wardHP=(28+legacySpecialRank(n,'intelligence')*3)*option(s,'healingPower')*(1+specialBuff(n,'ward'));
 eventPoint(s,'ward',n.x,n.y,n.x,n.y,n);return null;
}
function learnedRealmSpells(raw){
 return Array.isArray(raw)?Object.keys(REALM_SPELLS).filter(k=>raw.includes(k)):[];
}
function learnsRealmSpell(n,k){return !!record(REALM_SPELLS,k)&&Array.isArray(n.learnedSpells)&&n.learnedSpells.includes(k);}
function projectileSpell(w,spec){
 // Retain the casting implement's gear effects; spell identity sets delivery and base cost.
 return {...w,mana:spec.mana,range:spec.range,spellId:spec===REALM_SPELLS.lance?'lance':null,damage:Math.max(1,w.damage+spec.damage-WEAPONS.wand.damage),time:spec.time,blast:spec.blast,speed:spec.speed,element:spec.element};
}
function playerSpell(s,n,spell,target){
 const {w,modular}=heroWeapon(n,n.weapon);
 if(!w)return 'Repair your weapon at a forge.';
 if(w.line!=='magic')return 'Equip a wand, runed staff or grimoire to cast.';
 if(attackInProgress(n,s.time)||(n.nextHit??0)>s.time)return 'Your magic is recovering.';
 if(n.guardHeld)return 'Lower your guard first.';
 const spec=record(REALM_SPELLS,spell);
 if(spec){
  if(!learnsRealmSpell(n,spell))return 'Learn this spell from a scroll first.';
  const err=startDuelAttack(s,n,n.weapon,projectileSpell(w,spec));
  if(!err)gearWear(modular);
  return err;
 }
 let err;
 if(spell==='heal'){
  const a=target?(record(s.people,target)??Object.values(s.players).find(x=>x.id===target)):n;
  if(!a||isEnemyOf(s,n,a)||distance(n,a)>6||!inSameSpace(s,n,a))return 'Healing needs a living ally within six tiles.';
  err=healSpell(s,n,a);
 }else if(spell==='shield')err=shieldSpell(s,n);
 else return 'Choose a spell from your spellbook.';
 if(!err){
  gearWear(modular);supportTurn(s,n,spell);
 }
 return err;
}
function supportTurn(s,n,spell){
 n.nextHit=s.time+1.6*option(s,'attackRecovery')*(1-specialBuff(n,'magicTempo'));
 n.combatCue={kind:spell,start:s.time,impact:s.time+.15,end:s.time+.75,...aimVector(n)};
}
const MELEE_CONTACT=.125;
function attackInProgress(n,now){
 const a=n.combat;return a&&now<(a.w?.line==='melee'?(a.contactEnd??a.impact+MELEE_CONTACT):a.impact);
}
function setGuard(s,n,held){
 if(!held){n.guardHeld=false;return null;}
 const {w}=heroWeapon(n,n.weapon);
 if(!w)return 'Repair or unequip your broken weapon before blocking.';
 if(w.line!=='melee')return 'Use a melee weapon or empty hands to block.';
 if(attackInProgress(n,s.time)||(n.combatCue?.kind==='melee'&&n.combatCue.contactEnd>s.time)||(n.stamina??0)<=0)return 'Recover before raising your guard.';
 n.goal=null;
 n.guardHeld=true;return null;
}
function strikeTiming(s,w,n){
 // Equivalent weapons use the same cadence in player and NPC hands.
 const melee=w.line==='melee',pace=melee?.5:1;
 const cooldown=Math.max(.87,w.time??1)*1.4*option(s,'attackRecovery');
 const wind=melee?.25:w.line==='ranged'?.32:.42;
 const contact=melee?MELEE_CONTACT:0;
 // Compress all melee phases together to keep the immediate wind-up,
 // visible midpoint and follow-through aligned with authoritative contact.
 const faster=specialBuff(n,w.line==='melee'?'meleeTempo':w.line==='ranged'?'rangedTempo':'magicTempo')+(w.line==='melee'?treeMeleeTempo(s,n):0);
 return {cooldown:cooldown*pace*Math.max(.35,1-faster),wind:wind*pace,contact:contact*pace,
  duration:Math.max(wind+contact+.10,Math.min(.95,cooldown))*pace};
}
function attackCue(s,n,k,w,at){
 const {wind,contact,duration}=strikeTiming(s,w,n),v=aimVector(n),impact=at+wind,contactEnd=impact+contact;
 return {kind:w.line,start:at,impact,contactEnd,...(contact?{hitAt:impact+contact*.5}:{}),end:at+duration,x:v.x,y:v.y,range:w.range};
}
export function previewCombatCue(s,p,a,at=s.time){
 if(!usesDuels(s)||p.hp<=0||p.guardHeld||attackInProgress(p,at)||(p.nextHit??0)>at+.035)return null;
 const spell=a.action==='spell'?a.spell:null;
 const meleeAbility=a.action==='ability'&&a.stat==='strength';
 if(a.action!=='attack'&&!meleeAbility&&!spell)return null;
 const {x,y}=aimVector(p);
 if(spell){
  const {w}=heroWeapon(p,p.weapon),spec=record(REALM_SPELLS,spell);
  if(w?.line!=='magic')return null;
  if(spec)return learnsRealmSpell(p,spell)&&(p.mana??0)>=manaCost(s,spec.mana,p)?attackCue(s,p,p.weapon,{...projectileSpell(w,spec),range:spec.range*(1+specialBuff(p,'magicRange'))},at):null;
  if(!['heal','shield'].includes(spell))return null;
  if(spell==='shield'?(p.mana??0)<manaCost(s,21,p)||p.wardHP>0:(p.mana??0)<manaCost(s,17,p))return null;
  return {kind:spell,start:at,impact:at+.15,end:at+.75,x,y};
 }
 const door=a.door?record(s.buildings,a.door):null;
 const gun=!door&&nearest(Object.values(s.ballistae).filter(b=>b.role===p.role&&b.aim&&distance(p,b)<1.4),p);
 if(!gun&&p.weapon==='ballista')return null;
 const {w}=heroWeapon(p,gun?'ballista':p.weapon,gun);
 if(!w)return null;
 if(door&&(!door.door?.hp||distance(p,doorPoint(door))>1.65||w.line!=='melee')||
    w.ammo&&(p.pack?.[w.ammo]??0)<option(s,'ammoUse')||
    w.line==='magic'&&(p.mana??0)<manaCost(s,Math.max(8,w.mana??10),p)||
    w.line==='melee'&&(p.stamina??100)<treeSwingCost(s,p))return null;
 return attackCue(s,p,gun?'ballista':p.weapon,w,at);
}
function startDuelAttack(s,n,k,w,options={}){
 if(attackInProgress(n,s.time)||(n.nextHit??0)>s.time)return 'Weapon is recovering.';
 if(n.guardHeld)return 'Lower your guard before attacking.';
 const ammo=option(s,'ammoUse');
 if(w.ammo&&!options.unlimited&&(n.pack?.[w.ammo]??0)<ammo)return 'Not enough '+w.ammo+' in your pack.';
 const mana=w.line==='magic'?manaCost(s,Math.max(8,w.mana??10),n):0;
 if(mana&&(n.mana??0)<mana)return 'Not enough mana.';
 if(w.line==='melee'&&(n.stamina??100)<treeSwingCost(s,n))return 'Not enough stamina.';
 if(w.ammo&&!options.unlimited&&ammo)add(n.pack,w.ammo,-ammo);
 if(mana)n.mana-=mana;
 if(w.line==='melee')n.stamina=(n.stamina??100)-treeSwingCost(s,n);
 const {cooldown}=strikeTiming(s,w,n),cue=attackCue(s,n,k,w,s.time),v={x:cue.x,y:cue.y};
 const strong=options.strong??false,crit=(n.buffs?.fortune??0)>s.time||consumeLoadedDice(s,n);
 const arcane=w.line==='magic'&&(n.buffs?.arcane??0)>s.time;
 if(crit)n.buffs.fortune=0;if(arcane)n.buffs.arcane=0;
 n.nextHit=s.time+cooldown;
 n.combat={w:{...w,range:w.range*(options.reach??1)*(w.line==='magic'&&w.spellId!==undefined?1+specialBuff(n,'magicRange'):1)},k,impact:cue.impact,contactEnd:cue.contactEnd,hitAt:cue.hitAt,dir:v,mult:(crit?1.55+specialBuff(n,'critical'):1)*(strong?1.3:1)*(arcane?1.3:1),wide:strong,door:options.door??null,gun:options.gun?.id??null};
 n.combatCue=cue;
 return null;
}
function playerDuelAttack(s,n,a,strong=false){
 let k=n.weapon;
 const door=a.door?record(s.buildings,a.door):null;
 if(door&&WEAPONS[k]?.line&&WEAPONS[k].line!=='melee')return 'Equip a melee weapon to strike a door.';
 const gun=door?null:nearest(Object.values(s.ballistae).filter(b=>b.role===n.role&&b.aim&&distance(n,b)<1.4),n);
 if(gun){
  k='ballista';
 }else if(k==='ballista')return 'Deploy and aim the mini-ballista before firing.';
 const {w,modular}=heroWeapon(n,k,gun);
 if(!w)return 'Repair the broken weapon at a forge first.';
 if(door&&(!door.hp||!door.door?.hp||distance(n,doorPoint(door))>1.65||houseLevel(n)))return 'Stand within reach of a solid door.';
 const err=startDuelAttack(s,n,k,w,{strong,gun,door:door?.id,reach:w.line==='ranged'?((n.buffs?.eye??0)>s.time?(w.range+4)/w.range:1)*(1+specialBuff(n,'range')+((n.buffs?.eye??0)>s.time?specialBuff(n,'eyeRange'):0)):1});
 if(!err)gearWear(modular);
 return err;
}
function rayCircle(x,y,vx,vy,run,actor,r){
 const dx=actor.x-x,dy=actor.y-y,t=dx*vx+dy*vy;
 const d2=dx*dx+dy*dy-t*t;if(d2>r*r)return Infinity;
 const edge=Math.sqrt(Math.max(0,r*r-d2));
 if(t+edge<0||t-edge>run)return Infinity;
 return Math.max(0,t-edge);
}
function firstCover(s,x,y,vx,vy,run,exclude=null,shot=null){
 // Sample a thin swept segment rather than teleporting across doors, trees and walls on a slow update.
 if(run<.02)return null;
 const n=Math.ceil(run/.10),walls=battleFields.get(s)?.walls;
 for(let i=1;i<=n;i++){
  const t=run*i/n,nx=x+vx*t,ny=y+vy*t;
  if(shot&&houseLevel(shot)&&(!s.buildings[shot.inside]||!inRoom(s.buildings[shot.inside],nx,ny)))return {t};
  const candidates=walls?(walls.get(battleKey(nx,ny))??[]):null;
  if(blocked(s,nx,ny,exclude,candidates)){
   const b=candidates?candidates.find(q=>q.hp>0&&q.id!==exclude&&Math.hypot(q.x-nx,q.y-ny)<q.radius*1.10+.25):buildingAt(s,nx,ny,.25,exclude);
   return {t,b};
  }
 }
 return null;
}
function closeInArc(s,from,to,v,range,cos=.55){
 const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
 if(len>range+.10)return false;
 if(len<.12)return true;
 if((dx*v.x+dy*v.y)/len<cos)return false;
 if(to.inside&&s.buildings[to.inside]?.type==='tower'&&from.inside!==to.inside)return true;
 return !firstCover(s,from.x,from.y,dx/len,dy/len,len-.12);
}
function duelHit(s,a,b,w,k,mult,incoming=null,sound=true){
 if(b.hp<=0)return;
 if((b.stamina??90)>0&&(b.guardHeld||(b.guardUntil??0)>s.time)){
  // Incoming direction points toward the source of the contact, which may no longer be where the shooter stands.
  const v=aimVector(b),dx=incoming?.x??a.x-b.x,dy=incoming?.y??a.y-b.y,l=Math.hypot(dx,dy);
  if(l<.1||(dx*v.x+dy*v.y)/l>.45){
   b.stamina=Math.max(0,(b.stamina??90)-18*(1-specialBuff(b,'impactEffort')));
   gearWear(gearEquippedItem(b,'weapon'));
   if(specialBuff(b,'guardRegen'))b.lastSpecialBlock=s.time;
   warnWarband(s,b,a);
   if(b.stamina<=0){b.guardHeld=false;b.guardUntil=0;eventPoint(s,'break',b.x,b.y,b.x,b.y,b,'guard');}
   else eventPoint(s,'block',b.x,b.y,b.x,b.y,b,'guard');
   // A guard that was up at contact protects HP, even if that contact empties the stamina bar.
   return;
  }
 }
 hit(s,a,b,w,k,mult,sound);
 loseSoldier(s,b);
}
function finishDuelAttacks(s,actors){
 for(const n of actors){
  if(n.hp<=0||n.dead)continue;
  const a=n.combat;
  if(!a||(a.hitAt??a.impact)>s.time+1e-8)continue;
  if(a.oozeTarget&&a.w.line==='melee'){
   n.combat=null;
   finishOozeBite(s,n,a);
   continue;
  }
  if(a.w.line==='melee'){
   // Use the live player heading at the one scheduled contact. NPC attack
   // tells and projectile trajectories still use their committed direction.
   const dir=n.role?aimVector(n):a.dir;
   const end=a.contactEnd??a.impact+MELEE_CONTACT, hitIds=(a.contacts??=[]);
   if(s.time>end+1e-7){
    if(!hitIds.length&&n.role)eventPoint(s,'whiff',n.x,n.y,n.x+dir.x*a.w.range*.69,n.y+dir.y*a.w.range*.69,n);
    n.combat=null;continue;
   }
   const door=a.door?record(s.buildings,a.door):null;
   if(door?.door?.hp>0&&!hitIds.includes(door.id)){
    const d=doorPoint(door),dist=distance(n,d);
    if(dist<=a.w.range+.45&&!houseLevel(n)&&(dist<.1||((d.x-n.x)*dir.x+(d.y-n.y)*dir.y)/dist>.5)){
     hitIds.push(door.id);
     door.door.hp=Math.max(0,door.door.hp-Math.max(7,a.w.damage*(1+specialBuff(n,'doorForce')))*damageScale(s,a.w));
     if(!door.door.hp){door.door.open=true;door.door.locked=false;noteWorld(s,'door.broken',{building:door.id,town:door.flag});}
     eventPoint(s,'strike',n.x,n.y,d.x,d.y,null,'door');
    }
   }
   // Check positions, cover and guarding at the middle of the displayed swing.
   for(const target of nearCombat(s,n.x,n.y,a.w.range+1)){
    if(target===n||(!n.role||wildType(n)||n.warKind)&&!isEnemyOf(s,n,target)||hitIds.includes(target.id)||!inSameSpace(s,n,target)||!closeInArc(s,n,target,dir,a.w.range,a.wide?.30:.55))continue;
    hitIds.push(target.id);
    const tower=s.buildings[target.inside];
    if(tower?.type==='tower'&&tower.hp>0&&n.inside!==target.inside){
     if(!hitIds.includes(tower.id)){hitIds.push(tower.id);towerHit(s,tower,a.w.damage*a.mult*damageScale(s,a.w)*(1+specialBuff(n,'fortForce')));}
    }else duelHit(s,n,target,a.w,a.k,a.mult);
   }
   // Older in-flight swings can finish under their old rules.
   if(a.hitAt!=null){
    if(!hitIds.length&&n.role)eventPoint(s,'whiff',n.x,n.y,n.x+dir.x*a.w.range*.69,n.y+dir.y*a.w.range*.69,n);
    n.combat=null;
   }
   continue;
  }
  n.combat=null;
  const gun=a.gun?record(s.ballistae,a.gun):null,origin=gun??n;
  if(a.gun&&(!gun||distance(gun,n)>=1.55))continue;
  const speed=a.k==='ballista'?18:a.w.line==='ranged'?(a.w.speed??12):(a.w.speed??7.5),room=s.buildings[n.inside];
  s.shots.push({free:true,source:n.id,ref:next(s,'missile'),x:origin.x,y:origin.y,x0:origin.x,y0:origin.y,born:s.time,vx:a.dir.x,vy:a.dir.y,left:a.w.range,w:a.w,k:a.k,mult:a.mult,
   speed,skip:room?.type==='tower'?room.id:null,inside:n.inside,houseHeight:houseLevel(n),expires:s.time+Math.max(2,a.w.range/speed+1)});
 }
}
function endShot(s,q,x,y){
 // A short terminal trace allows the client to animate fast shots between cloud snapshots.
 s.fx.push({k:'trace',ref:q.ref,x:q.x0,y:q.y0,tx:x,ty:y,t:s.time,born:q.born,line:q.w.line,...(q.w.spit?{spit:q.w.spit}:{}),inside:q.inside,houseHeight:q.houseHeight});
 if(s.fx.length>45)s.fx.shift();
}
function freeShot(s,shot,dt){
 const n=record(s.foes,shot.source)??record(s.people,shot.source)??Object.values(s.players).find(p=>p.id===shot.source);
 if(!n||shot.expires<s.time||shot.left<.02)return false;
 const run=Math.min(shot.left,shot.speed*dt),{x,y,vx,vy}=shot;
 let target=null,range=run;
 for(const o of nearCombat(s,x+vx*run*.5,y+vy*run*.5,run*.5+1)){
  if(o.hp<=0||o.dead||o.id===n.id||n.warKind&&!isEnemyOf(s,n,o)||!matchingHouseFloor(shot,o)||shot.skip&&o.inside===shot.skip)continue;
  const building=s.buildings[o.inside];
  if(building?.type==='tower'&&building.hp>0)continue;
  const d=rayCircle(x,y,vx,vy,run,o,(o.wardHP??0)>0?.61:oozeType(o)?oozeRadius(o):.35);
  if(d<range){target=o;range=d;}
 }
 const cover=firstCover(s,x,y,vx,vy,range,shot.skip,shot);
 const blast=shot.w.blast??1.10,loud=shot.w.line!=='magic'||!(blast>0);
 let center;
 if(cover){
  center={x:x+vx*cover.t,y:y+vy*cover.t};
  if(cover.b?.type==='tower')towerHit(s,cover.b,shot.w.damage*shot.mult*damageScale(s,shot.w));
  else eventPoint(s,'strike',center.x,center.y,center.x,center.y,shot,'cover',loud);
 }else if(target){
  center={x:x+vx*range,y:y+vy*range};
  if(target.wardHP>0){
   target.wardHP=Math.max(0,target.wardHP-shot.w.damage*shot.mult*damageScale(s,shot.w));
   eventPoint(s,target.wardHP?'ward':'break',target.x,target.y,target.x,target.y,target,'shield');
   endShot(s,shot,x+vx*range,y+vy*range);return false;
  }
  duelHit(s,n,target,shot.w,shot.k,shot.mult,{x:-vx,y:-vy},loud);
 }else{
  shot.x=x+vx*run;shot.y=y+vy*run;shot.left-=run;
  if(shot.left>.02)return true;
  // Exhausted range is a miss, not a magic collision or an area hit.
  endShot(s,shot,shot.x,shot.y);return false;
 }
 endShot(s,shot,center.x,center.y);
 if(shot.w.line==='magic'&&blast>0){
  eventPoint(s,'burst',center.x,center.y,center.x,center.y,target??shot,'magic');
  for(const other of nearCombat(s,center.x,center.y,blast))if(other!==target&&other!==n&&(!n.warKind||isEnemyOf(s,n,other))&&other.hp>0&&inSameSpace(s,target??n,other)){
   const gap=distance(other,center);
   if(gap>blast)continue;
   if(gap>.2&&firstCover(s,center.x,center.y,(other.x-center.x)/gap,(other.y-center.y)/gap,gap-.12))continue;
   if(other.wardHP>0)other.wardHP=Math.max(0,other.wardHP-shot.w.damage*.42*damageScale(s,shot.w));
   else duelHit(s,n,other,shot.w,shot.k,shot.mult*.45,{x:center.x-other.x,y:center.y-other.y},false);
  }
 }
 return false;
}
function duelProjectiles(s,dt){
 if(!s.shots.length)return;
 s.shots=s.shots.filter(q=>q.free&&freeShot(s,q,dt));
}
function perhapsGuard(s,n,w){
 if(w.line!=='melee'||(n.stamina??100)<=0||(n.guardUntil??0)>s.time||(n.blockBackAt??0)>s.time||attackInProgress(n,s.time))return false;
 const threatening=nearest(nearCombat(s,n.x,n.y,2).filter(o=>isEnemyOf(s,n,o)&&o.combat?.w?.line==='melee'&&inSameSpace(s,n,o)&&
  o.combat.impact-s.time<.32&&distance(o,n)<2&&closeInArc(s,o,n,o.combat.dir,o.combat.w.range)),n);
 if(!threatening)return false;
 n.blockBackAt=s.time+1.9;
 if(hash(s.seed,Math.floor(s.time*8),n.id.length,538)<.28)return false;
 aimToward(n,threatening.x-n.x,threatening.y-n.y);n.guardUntil=s.time+.53;return true;
}
function aimNPC(s,n,target,w,k,bonus=1){
 if(attackInProgress(n,s.time)||(n.guardUntil??0)>s.time)return false;
 if(!wildType(n)&&perhapsGuard(s,n,w))return true;
 if((n.nextHit??0)>s.time)return false;
 const allies=w.line==='melee'?[]:nearCombat(s,n.x,n.y,Math.max(6,w.range*bonus)).filter(o=>o!==n&&!isEnemyOf(s,n,o)&&inSameSpace(s,n,o));
 if(w.line==='magic'){
  const patient=[n,...allies].filter(o=>o.hp<maxHealth(s,o)*(o.battleRetreat?.80:.70)&&distance(n,o)<=5.8&&seenWarEnemy(s,n,o)).sort((a,b)=>Number(!!b.battleRetreat)-Number(!!a.battleRetreat)||battleHealth(s,a)-battleHealth(s,b))[0];
  if(patient&&(n.mana??0)>=manaCost(s,17)&&!healSpell(s,n,patient)){supportTurn(s,n,'heal');return true;}
  if(!n.wardHP&&(n.mana??0)>=manaCost(s,21)&&s.shots.some(q=>q.free&&q.source!==n.id&&rayCircle(q.x,q.y,q.vx,q.vy,Math.min(q.left,6),n,.55)<Infinity)&&!shieldSpell(s,n)){
   supportTurn(s,n,'shield');return true;
  }
 }
 if(!target||distance(n,target)>w.range*bonus+.15||!inSameSpace(s,n,target))return false;
 aimToward(n,target.x-n.x,target.y-n.y);const v=aimVector(n);
 if(w.line!=='melee'&&allies.some(o=>rayCircle(n.x,n.y,v.x,v.y,Math.min(w.range*bonus,distance(n,target)),o,.43)<Infinity))return false;
 if(w.line==='magic'){
  const crowded=allies.some(o=>distance(o,target)<1.8);
  const spec=crowded||distance(n,target)>REALM_SPELLS.ember.range*bonus?REALM_SPELLS.lance:REALM_SPELLS.ember;
  if(distance(n,target)<=spec.range*bonus+.15&&(n.mana??0)>=manaCost(s,spec.mana))
   return !startDuelAttack(s,n,k,projectileSpell(w,spec),{reach:bonus});
 }
 return !startDuelAttack(s,n,k,w,{reach:bonus,unlimited:!!n.creature||!!n.watch?.issued});
}
// Tactical plans are local to one authoritative tick. Only a withdrawal
// persists on a unit, so saving/rejoining cannot make a wounded guard rally.
const battleHealth=(s,n)=>n.hp/Math.max(1,maxHealth(s,n));
function battleNerve(s,n){
 let code=0;for(const c of n.id)code=(Math.imul(code,31)+c.charCodeAt(0))|0;
 const roll=hash(s.seed,code,0,9137);
 return roll<(n.chieftain?.43:.22)?0:.19+roll*.29;
}
function battleKit(n){
 const k=n.weapon??n.watch?.issued??(n.adventurer?'fist':'quarterstaff');
 return n.creature?{k:'enemy',w:enemyStyle(n)}:{k,w:WEAPONS[k]??bareHand};
}
function battleGroup(n){
 if(n.orcChallenge||n.bed||n.arriving||n.role||n.frontierNeed||n.messenger||n.campDuty)return null;
 if(n.event)return 'event:'+n.event;
 if(n.creature)return (!wildType(n)&&(smartHostileKin(n)||/^(Wight|Ogre)\b/.test(n.creature)))?
  (n.camp?'camp:'+n.camp:n.bandId?'band:'+n.bandId:'kin:'+String(n.flag??'wild')):null;
 if(n.unit?.camp)return 'formation:'+n.unit.camp;
 if(n.party)return 'party:'+n.party;
 return (n.watch||n.unit)&&n.flag?'town:'+n.flag:null;
}
function battleAllies(s,n,o){
 if(isEnemyOf(s,n,o))return false;
 if(n.creature||o.creature)return !!(n.creature&&o.creature)&&
  (warbandAllies(s,n,o)||!!battleGroup(n)&&battleGroup(n)===battleGroup(o));
 if(n.flag&&o.flag&&n.flag===o.flag||n.party&&n.party===o.party)return true;
 if(n.event&&n.event===o.event)return true;
 if(n.flag&&o.flag){
  const d=s.director,a=knownBannerTown(s,n.flag),b=knownBannerTown(s,o.flag);
  return !!(d&&a&&b&&alliedTowns(s,d,a,b));
 }
 return battleGroup(n)===battleGroup(o);
}
function battleVisible(s,n,o,r){
 return alive(o)&&!o.bed&&!o.ghost&&!o.offline&&distance(n,o)<=r&&inSameSpace(s,n,o)&&isEnemyOf(s,n,o);
}
function battleStep(s,n,to,dt,pace){
 if(distance(n,to)>.16)walk(s,n,to,dt,pace);
}
function fallBackBattle(s,n,w,threats,dt,trigger=true){
 if(s.goblinBands===1&&n.goblinResolve?.holdsUntil>s.time&&!n.goblinFear){delete n.battleRetreat;return false;}
 const old=n.battleRetreat,ratio=battleHealth(s,n),nerve=battleNerve(s,n);
 if(!old&&(!trigger||!nerve||ratio>nerve||!threats.length))return false;
 if(old&&ratio>=.73){delete n.battleRetreat;return false;}
 const threat=nearest(threats.filter(alive),n),r=n.battleRetreat??={until:s.time+1.8,x:n.x,y:n.y,ax:0,ay:0};
 if(threat){
  const dx=n.x-threat.x,dy=n.y-threat.y,len=Math.hypot(dx,dy),v=aimVector(n);
  if(len<5.6||!r.ax&&!r.ay){
   r.ax=len>.08?dx/len:-v.x;r.ay=len>.08?dy/len:-v.y;
   r.until=s.time+1.8;
  }
 }
 if(attackInProgress(n,s.time)||(n.guardUntil??0)>s.time)return true;
 if(w.line==='magic'&&(n.nextHit??0)<=s.time&&(!threat||distance(n,threat)>3.2)
    &&(n.mana??0)>=manaCost(s,17)&&!healSpell(s,n,n)){
  supportTurn(s,n,'heal');return true;
 }
 const healer=nearest(nearCombat(s,n.x,n.y,10).filter(o=>o!==n&&!o.role&&!o.bed&&battleGroup(o)&&
   battleKit(o).w.line==='magic'&&(o.mana??0)>=manaCost(s,17)&&distance(n,o)<=10&&
   inSameSpace(s,n,o)&&battleAllies(s,n,o)&&seenWarEnemy(s,n,o)&&(!threat||distance(o,threat)>4.8&&distance(o,threat)>distance(n,threat)+.35)),n);
 if(healer){
  if(distance(n,healer)>2.3)battleStep(s,n,healer,dt,3.15);
  else aimToward(n,healer.x-n.x,healer.y-n.y);
  return true;
 }
 if(threat&&distance(n,threat)<5.6){
  const choices=[0,.65,-.65,1.23,-1.23].map(a=>({x:n.x+3.7*(r.ax*Math.cos(a)-r.ay*Math.sin(a)),
   y:n.y+3.7*(r.ay*Math.cos(a)+r.ax*Math.sin(a))}));
  if((r.routeAt??0)<=s.time||distance(n,r)<.5){
   const to=choices.find(p=>!blocked(s,p.x,p.y)&&gradeAllows(s,n.x,n.y,n.x+(p.x-n.x)*.3,n.y+(p.y-n.y)*.3));
   if(to){r.x=to.x;r.y=to.y;r.routeAt=s.time+.95;}
   else {r.x=n.x;r.y=n.y;r.routeAt=s.time+.5;}
  }
  battleStep(s,n,r,dt,3.25);return true;
 }
 if(s.time>=r.until&&(!n.creature||Math.min(n.food??100,n.water??100)>23)){
  // Catching one's breath is intentionally much slower than healing magic.
  n.hp=Math.min(maxHealth(s,n),n.hp+dt*2.7*option(s,'healingPower'));
 }
 return true;
}
function battlePosition(s,n,point,axis,side){
 if(!blocked(s,point.x,point.y))return point;
 for(const pad of [.42,.8,1.2]){
  const p={x:point.x-axis.x*pad-axis.y*side*pad,y:point.y-axis.y*pad+axis.x*side*pad};
  if(!blocked(s,p.x,p.y))return p;
 }
 return null;
}
function buildBattleLine(s,army,targets){
 const fighters=[...new Map(army.filter(n=>alive(n)&&!n.frontierNeed&&!n.bed).map(n=>[n.id,n])).values()];
 const active=fighters.filter(n=>!n.battleRetreat),center=active[0]??fighters[0];
 const out=new Map();
 if(!center||!targets.length)return out;
 const avg=a=>({x:a.reduce((z,n)=>z+n.x,0)/a.length,y:a.reduce((z,n)=>z+n.y,0)/a.length});
 const home=avg(active.length?active:fighters),enemyCenter=avg(targets),dx=enemyCenter.x-home.x,dy=enemyCenter.y-home.y;
 const gap=Math.hypot(dx,dy),axis=gap>.30?{x:dx/gap,y:dy/gap}:aimVector(center);
 const along=n=>(n.x-home.x)*axis.x+(n.y-home.y)*axis.y;
 const lateral=n=>-(n.x-home.x)*axis.y+(n.y-home.y)*axis.x;
 const lines=(a,b)=>lateral(a)-lateral(b)||a.id.localeCompare(b.id);
 const melee=active.filter(n=>battleKit(n).w.line==='melee');
 // Engage with the closest rank first, then match left to right. Extra
 // fighters shoulder up around the front rather than all homing on one body.
 const candidates=new Map(melee.map(n=>[n,targets.filter(o=>battleVisible(s,n,o,19))]));
 const reach=n=>Math.min(...candidates.get(n).map(o=>distance(n,o)));
 const front=[...melee].sort((a,b)=>reach(a)-reach(b)||along(b)-along(a)||lines(a,b));
 const claimed=new Set();
 for(const n of front){
  const valid=candidates.get(n).filter(o=>!claimed.has(o.id));
  const score=o=>distance(n,o)+.62*Math.abs(lateral(o)-lateral(n));
  const target=valid.sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id))[0];
  if(target){claimed.add(target.id);out.set(n.id,{target,axis,side:lateral(n)<0?-1:1});}
 }
 for(const n of front){
  if(out.has(n.id))continue;
  const target=nearest(targets.filter(o=>battleVisible(s,n,o,19)),n);
  if(!target)continue;
  const others=[...out.values()].filter(q=>q.target===target);
  if(!others.length){out.set(n.id,{target,axis,side:lateral(n)<0?-1:1});continue;}
  let side=lateral(n)<lateral(target)?-1:1;
  if(others.some(q=>q.flank&&q.side===side)&&!others.some(q=>q.flank&&q.side===-side)&&Math.abs(lateral(n)-lateral(target))<2.4)side=-side;
  const j=others.filter(q=>q.flank&&q.side===side).length;
  const offset=(j===0?.86:1.12)*side,back=j===0?.63:1.65+Math.min(4,j-1)*.58;
  const point={x:target.x-axis.x*back-axis.y*offset,y:target.y-axis.y*back+axis.x*offset};
  out.set(n.id,{target,axis,side,point,flank:true,reserve:j>0});
 }
 const archers=active.filter(n=>battleKit(n).w.line==='ranged').sort(lines);
 const magic=active.filter(n=>battleKit(n).w.line==='magic').sort(lines);
 for(const group of [archers,magic]){
  const width=Math.min(5,group.length);
  for(const [i,n] of group.entries()){
   const {w}=battleKit(n),side=i%width-(Math.min(width,group.length-Math.floor(i/width)*width)-1)/2;
   const target=nearest(targets.filter(o=>battleVisible(s,n,o,19)),n);
   if(!target)continue;
   if(group.length===1){out.set(n.id,{target,axis,side:side<0?-1:1});continue;}
   const lateralOffset=side*.95+(group===magic?.4:0);
   const back=w.range*(group===magic?.67:.73)+Math.floor(i/width)*.72;
   let point={x:enemyCenter.x-axis.x*back-axis.y*lateralOffset,y:enemyCenter.y-axis.y*back+axis.x*lateralOffset};
   // Do not pull the firing line backwards from a distant front if the
   // far side happens to have another target far outside bow range.
   if(distance(point,target)>w.range*.91)point={x:target.x-axis.x*back-axis.y*lateralOffset,y:target.y-axis.y*back+axis.x*lateralOffset};
   out.set(n.id,{target,axis,side:side<0?-1:1,point,volley:group===archers&&group.length>1});
  }
 }
 return out;
}
function executeBattleOrder(s,n,order,dt){
 if(!order||!alive(order.target)||!isEnemyOf(s,n,order.target))return false;
 const {target,axis,side,point,reserve,volley}=order,{w,k}=battleKit(n);
 if(attackInProgress(n,s.time)||(n.guardUntil??0)>s.time)return true;
 if(w.line==='magic'&&aimNPC(s,n,null,w,k))return true;
 const tower=s.buildings[target.inside],tow=tower?.type==='tower'&&tower.hp>0?tower:null;
 const gap=distance(n,tow??target);
 const reach=w.range+(tow?.radius??0);
 const slot=point&&!n.inside&&!tow?battlePosition(s,n,point,axis,side):null;
 if(reserve&&slot){
  battleStep(s,n,slot,dt,2.95);return true;
 }
 if(slot&&distance(n,slot)>(volley?.57:.36)&&(w.line!=='melee'||gap>reach*.86)){
  battleStep(s,n,slot,dt,3.25);return true;
 }
 if(gap<=reach*.93+.1&&inSameSpace(s,n,target)){
  aimToward(n,target.x-n.x,target.y-n.y);
  // Members draw/fire on the same repeating beat, but still obey their
  // own cooldown, line of fire, mana and ammo. Early arrows don't steer.
  if(volley&&s.time%1.55>.41)return true;
  if(aimNPC(s,n,target,w,k))return true;
  if(volley&&(n.nextHit??0)<=s.time&&slot){
   const p={x:slot.x-axis.y*side*.55,y:slot.y+axis.x*side*.55};
   if(!blocked(s,p.x,p.y))battleStep(s,n,p,dt,2.3);
  }
  return true;
 }
 // Stand within weapon reach instead of steering at a target's center.
 const d=Math.max(.001,gap),q=tow??target,stand=Math.min(d,Math.max(.35,reach*.78));
 battleStep(s,n,{x:q.x+(n.x-q.x)/d*stand,y:q.y+(n.y-q.y)/d*stand},dt,3.3);
 return true;
}
function localBattle(s,n,mark,dt,retreatOnly=false){
 const f=battleFields.get(s),group=battleGroup(n);
 if(!f||!group||f.acted.has(n))return false;
 const view=n.creature?8.5:n.watch?(isNight(s)?9:13):n.unit?.camp&&!retreatOnly?19:10;
 const pool=nearCombat(s,n.x,n.y,view+4);
 const seen=pool.filter(o=>battleVisible(s,n,o,view)&&seenWarEnemy(s,n,o));
 if(mark&&battleVisible(s,n,mark,view)&&!seen.includes(mark))seen.push(mark);
 if(fallBackBattle(s,n,battleKit(n).w,seen,dt)){
  f.acted.add(n);return true;
 }
 if(retreatOnly)return false;
 let rank=f.orders.get(n);
 if(!rank&&seen.length){
  const allies=[n,...pool.filter(o=>o!==n&&battleGroup(o)===group&&distance(n,o)<=8&&inSameSpace(s,n,o)&&
    !f.orders.has(o)&&!isEnemyOf(s,n,o)&&seen.some(target=>distance(o,target)<=view+.05))].slice(0,20);
  // Only share contacts an ally could actually observe. Nearby cells
  // do not let a regiment look through the next building.
  const contacts=seen.sort((a,b)=>distance(n,a)-distance(n,b)||a.id.localeCompare(b.id)).slice(0,20);
  const orders=buildBattleLine(s,allies,contacts);
  for(const ally of allies){const order=orders.get(ally.id);if(order)f.orders.set(ally,order);}
  rank=f.orders.get(n);
 }
 if(rank&&executeBattleOrder(s,n,rank,dt)){
  f.acted.add(n);return true;
 }
 return false;
}

function combatStamina(s,dt,actors){
 for(const n of actors){
  if(n.guardHeld){
   n.stamina=Math.max(0,(n.stamina??100)-10*dt*(1-specialBuff(n,'guardEffort')));
   if(n.stamina<=0)n.guardHeld=false;
  }else if(!n.role)n.stamina=Math.min(100,(n.stamina??100)+9*dt*option(s,'staminaRegen'));
 }
}

function playerAttack(s,p,targetId,strong=false){
 const target=record(s.foes,targetId);
 if(!target||target.dead)return 'Select a living hostile creature.';
 let k=p.weapon, attacker=p, gun;
 if(k==='ballista')return 'Deploy the mini-ballista before firing.';
 gun=nearest(Object.values(s.ballistae).filter(b=>b.role===p.role&&distance(p,b)<1.4),p);
 if(gun&&gun.aim){k='ballista';attacker={...p,x:gun.x,y:gun.y};}
 const {w,modular}=heroWeapon(p,k,k==='ballista'?gun:null);
 if(!w)return 'Repair the broken weapon at a forge first.';
 const reach=w.line==='ranged'?(w.range+(p.buffs.eye>s.time?4:0))*(1+specialBuff(p,'range')+(p.buffs.eye>s.time?specialBuff(p,'eyeRange'):0)):w.range;
 if(distance(attacker,target)>reach)return 'Target outside weapon range.';
 if(p.nextHit>s.time)return 'Weapon is not ready.';
 const ammo=option(s,'ammoUse'),mp=manaCost(s,w.mana??0,p);
 if(w.ammo&&(p.pack[w.ammo]??0)<ammo)return 'Not enough '+w.ammo+' in your pack.';
 if(p.mana<mp)return 'Not enough mana.';
 if(w.line==='melee'&&p.stamina<4)return 'Not enough stamina.';
 if(w.ammo&&ammo)add(p.pack,w.ammo,-ammo);if(mp)p.mana-=mp;if(w.line==='melee')p.stamina-=4;
 const crit=p.buffs.fortune>s.time||hash(s.seed,s.serial,Math.floor(s.time*20),19)<legacySpecialRank(p,'luck')*.02;
 if(crit)p.buffs.fortune=0;
 const surge=p.buffs.arcane>s.time&&w.line==='magic';if(surge)p.buffs.arcane=0;
 p.nextHit=s.time+w.time*option(s,'attackRecovery');if(gun)gun.ready=p.nextHit;
 const fortune=crit||consumeLoadedDice(s,p);
 const mult=(fortune?1.75+specialBuff(p,'critical'):1)*(surge?1.5:1);
 gearWear(modular);launch(s,gun?{...p,x:gun.x,y:gun.y}:p,target,w,k,mult,k==='book'||strong);
 return null;
}
function npcAttack(s,n,bonus=1){
 if(usesDuels(s)){
  const w=WEAPONS[n.weapon]??bareHand;
  const e=nearest(nearCombat(s,n.x,n.y,w.range*bonus).filter(f=>isEnemyOf(s,n,f)&&distance(n,f)<=w.range*bonus+.15&&inSameSpace(s,n,f)),n);
  aimNPC(s,n,e,w,n.weapon??'fist',bonus);return;
 }
 const w=WEAPONS[n.weapon];if(!w||n.nextHit>s.time)return;
 const ammo=option(s,'ammoUse'),mp=manaCost(s,w.mana??0,n);
 if(w.ammo&&(n.pack[w.ammo]??0)<ammo||(n.mana??100)<mp)return;
 const e=nearest(Object.values(s.foes).filter(f=>!f.dead&&distance(n,f)<=w.range*bonus),n);
 if(!e)return;
 if(w.ammo&&ammo)add(n.pack,w.ammo,-ammo);if(mp)n.mana=(n.mana??100)-mp;
 n.nextHit=s.time+w.time*1.6*option(s,'attackRecovery');launch(s,n,e,w,n.weapon);
}
function specialFootPace(s,p,road){
 const buff=p.buffs,forest=specialBuff(p,'forestFeet'),snow=specialBuff(p,'snowFeet'),river=specialBuff(p,'riverFeet');
 const ground=forest||snow||river?terrain(s,Math.floor(p.x),Math.floor(p.y)):null;
 const covered=snow&&(s.snowWater?.[cellKey(Math.floor(p.x),Math.floor(p.y))]>0||realmClimate(s).snowCover>.35);
 const terrainPace=(ground==='forest'?forest:ground==='river'&&!road?river:0)+(covered&&!waterTile(ground)?snow:0);
 return (1+terrainPace+((p.lastHurt??-Infinity)+4>s.time?specialBuff(p,'walkingWounded'):0)+specialBuff(p,'walk')+specialBuff(p,road?'roadMove':'wildMove')+(p.hp<30?specialBuff(p,'nearDeathMove'):0))*
  (buff?.treeWind>s.time?1.30:1)*(buff?.treeSlow>s.time?.75:1);
}
function treeCompany(s,p,radius){
 return nearCombat(s,p.x,p.y,radius).filter(n=>n!==p&&(n.role>=2||n.party===p.role)&&
  alive(n)&&!n.offline&&!n.ghost&&distance(n,p)<=radius&&inSameSpace(s,p,n)&&!isEnemyOf(s,p,n));
}
function treeDamage(s,a,b,w,k){
 const effect=(n,k)=>specialBuff(n,k),before=b.hp/maxHealth(s,b),melee=w.line==='melee',range=w.line==='ranged',magic=w.line==='magic';
 let power=1+effect(a,w.line)+(before>=.8?effect(a,'opening'):0)+(before<.25?effect(a,'finish'):0)+(a.stamina<25?effect(a,'emptyPower'):0);
 if(melee)power+=(a.hp>maxHealth(s,a)*.85?effect(a,'meleeFresh'):0)+(k==='axe'?effect(a,'axeForce'):0)+((a.lastHurt??-Infinity)+4>s.time?effect(a,'meleeReprisal'):0)+(a.hp<maxHealth(s,a)/2?effect(a,'meleeHurt'):0)+(before<.5?effect(a,'meleeLow'):0);
 if(range)power+=(effect(a,'rangedClose')&&distance(a,b)<=3?effect(a,'rangedClose'):0)+(k==='crossbow'?effect(a,'boltForce'):0)+
  (b.buffs?.treeMarked>s.time?effect(a,'markedForce'):0)+(effect(a,'highShot')&&
  (houseLevel(a)>houseLevel(b)||groundHeight(s,a.x,a.y)-groundHeight(s,b.x,b.y)>.3)?effect(a,'highShot'):0)+((a.strideLease??0)<=s.time?effect(a,'rangedStill'):0)+(a.stamina>=80?effect(a,'rangedFull'):0)+(effect(a,'rangedFar')&&distance(a,b)>=5?effect(a,'rangedFar'):0);
 if(magic)power+=(w.spellId==='lance'?effect(a,'lanceForce'):0)+(w.element==='fire'?effect(a,'fire'):0)+(a.mana>=80?effect(a,'magicFull'):0);
 if(a.buffs?.rally>s.time)power+=effect(a,'rallyDamage');
 if(a.buffs?.treeDice>s.time)power+=effect(a,'diceForce');
 power=Math.min(1.65,power);
 if(a.buffs?.treeBanner>s.time)power+=.20;
 if(melee&&a.buffs?.treeFury>s.time)power+=.30;
 if(b.buffs?.treeMarked>s.time)power+=.20;
 let resist=effect(b,w.line+'Armor')+(b.buffs?.treeBanner>s.time?effect(b,'bannerResist'):0)+
  (b.buffs?.fortune>s.time?effect(b,'fortuneArmor'):0)+(melee&&b.wardHP>0?effect(b,'wardMeleeArmor'):0)+(before<.3?effect(b,'dangerArmor'):0);
 if(effect(b,'companyArmor')&&treeCompany(s,b,6).length)resist+=effect(b,'companyArmor');
 if(effect(b,'homeArmor')&&s.buildings[sector(s,b.x,b.y)]?.owner===b.role)resist+=effect(b,'homeArmor');
 return power*(1-Math.min(.50,resist))*(b.buffs?.treeStone>s.time?.55:1)*(range&&b.buffs?.treeEvade>s.time?.45:1);
}
function treeSwingCost(s,n){return 7*(1-specialBuff(n,'meleeEffort')-(n.stamina<30?specialBuff(n,'lowMeleeEffort'):0))*(n.buffs?.treeDance>s.time?.70:1);}
function treeMeleeTempo(s,n){return (n?.stamina>75?specialBuff(n,'fullTempo'):0)+(n?.buffs?.treeDance>s.time?.35:0)+(n?.buffs?.treeFury>s.time?.20:0);}
function consumeLoadedDice(s,p){
 if(!(p.buffs?.treeDice>s.time)||!(p.treeDiceLeft>0))return false;
 p.treeDiceLeft--;return true;
}
function useTreeMove(s,p,id){
 const n=specialNode(id);if(!n?.cooldown||!ownsSpecial(p,id))return 'Learn that final-tier move first.';
 if((p.cooldowns?.[id]??0)>s.time)return 'That move is recovering.';
 if(p.guardHeld||attackInProgress(p,s.time))return 'Finish your swing or lower your guard first.';
 const end=s.time+n.amount,heal=(b,h)=>b.hp=Math.min(maxHealth(s,b),b.hp+h*option(s,'healingPower')),
  stamina=(b,h)=>b.stamina=Math.min(100,(b.stamina??100)+h),buff=(b,k,time=end)=>(b.buffs??={})[k]=time;
 const opponents=(r,front)=>nearCombat(s,p.x,p.y,r).filter(b=>b!==p&&alive(b)&&!b.ghost&&!b.offline&&
  isEnemyOf(s,p,b)&&inSameSpace(s,p,b)&&closeInArc(s,p,b,aimVector(p),r,front?.42:-1)).
  sort((a,b)=>distance(p,a)-distance(p,b)||a.id.localeCompare(b.id));
 const pulse=(k='rally')=>eventPoint(s,k,p.x,p.y,p.x,p.y,p);
 const impact=(b,k,damage,element)=>duelHit(s,p,b,{line:k,damage,stat:n.stat,element},id,1);
 switch(n.effect){
 case 'quake':case 'break':case 'pin':case 'burst':{
  const targets=opponents(n.amount,n.effect==='break'||n.effect==='pin').slice(0,n.effect==='break'?1:n.effect==='pin'?3:12);
  if(!targets.length)return 'There are no foes in reach of that move.';
  const mana=n.effect==='burst'?manaCost(s,20,p):0;
  if(p.mana<mana)return 'Not enough mana for Arcane Burst.';
  p.mana-=mana;
  pulse(n.effect==='burst'?'magic':'rally');
  for(const b of targets){
   if(n.effect==='break'){
    b.stamina=Math.max(0,(b.stamina??100)-35);
    if(!b.stamina){b.guardHeld=false;b.guardUntil=0;}
   }
   impact(b,n.effect==='pin'?'ranged':n.effect==='burst'?'magic':'melee',
    n.effect==='quake'?20:n.effect==='break'?29:n.effect==='pin'?16:25,n.effect==='burst'?'fire':undefined);
   if(n.effect==='quake')b.nextHit=Math.max(b.nextHit??0,s.time+1.2);
   if(n.effect==='pin')buff(b,'treeSlow',s.time+5);
  }
  break;
 }
 case 'fury':buff(p,'treeFury');pulse();break;
 case 'survey':buff(p,'treeSurvey');reveal(s,p);pulse();break;
 case 'mark':{
  const b=opponents(n.amount,true)[0];if(!b)return 'Face a foe within 7 tiles to mark it.';
  buff(b,'treeMarked',s.time+9);eventPoint(s,'rally',b.x,b.y,b.x,b.y,b);break;
 }
 case 'renew':heal(p,30);stamina(p,55);pulse('heal');break;
 case 'stone':buff(p,'treeStone');pulse('ward');break;
 case 'march':buff(p,'treeMarch');pulse();break;
 case 'banner':for(const b of [p,...treeCompany(s,p,6)])buff(b,'treeBanner');pulse();break;
 case 'mercy':for(const b of [p,...treeCompany(s,p,n.amount)])heal(b,25);pulse('heal');break;
 case 'rally':for(const b of [p,...treeCompany(s,p,6)]){stamina(b,35);buff(b,'rally',Math.max(b.buffs?.rally??0,end));}pulse();break;
 case 'spring':p.mana=Math.min(100,p.mana+25);buff(p,'treeSpring');pulse('heal');break;
 case 'aegis':for(const b of [p,...treeCompany(s,p,n.amount)])b.wardHP=Math.max(b.wardHP??0,45);pulse('ward');break;
 case 'wind':buff(p,'treeWind');pulse();break;
 case 'evade':buff(p,'treeEvade');pulse('ward');break;
 case 'dance':buff(p,'treeDance');pulse();break;
 case 'dice':buff(p,'treeDice');p.treeDiceLeft=3;pulse();break;
 case 'borrow':buff(p,'treeBorrow');pulse('ward');break;
 case 'reversal':
  heal(p,n.amount);for(const stat of Object.keys(STATS))delete (p.cooldowns??={})[stat];pulse('heal');break;
 default:return 'That move is unavailable.';
 }
 (p.cooldowns??={})[id]=s.time+n.cooldown;
 return null;
}

function ability(s,p,a){
 const k=a.stat;
 if(!own(STATS,k)||p.stats[k]<4)return 'Raise that SPECIAL stat to 4 first.';
 if((p.cooldowns?.[k]??0)>s.time)return 'That ability is recovering.';
 if(k==='strength'){
  if((!usesDuels(s)&&!a.target)||p.weapon&&WEAPONS[p.weapon]?.line!=='melee')return 'Equip a melee weapon and face your foe.';
  const result=usesDuels(s)?playerDuelAttack(s,p,a,true):playerAttack(s,p,a.target,true);if(result)return result;
 }else if(k==='perception'){p.buffs.eye=s.time+22+specialBuff(p,'eyeTime');reveal(s,p);}
 else if(k==='endurance'){p.hp=Math.min(maxHealth(s,p),p.hp+30*option(s,'healingPower'));p.stamina=Math.min(100,p.stamina+40);p.buffs.guard=s.time+10;}
 else if(k==='charisma'){
  for(const n of Object.values(s.people))if(n.party===p.role&&distance(n,p)<10){n.hp=Math.min(maxHealth(s,n),n.hp+40*option(s,'healingPower'));n.buffs.rally=s.time+20+specialBuff(p,'rallyTime');}
  for(const n of Object.values(s.players))if(n!==p&&distance(n,p)<8&&n.hp>0){n.hp=Math.min(maxHealth(s,n),n.hp+15*option(s,'healingPower'));n.buffs.rally=s.time+12+specialBuff(p,'rallyTime');}
 }else if(k==='intelligence'){p.mana=Math.min(100,p.mana+40);p.buffs.arcane=s.time+25;}
 else if(k==='agility')p.buffs.fleet=s.time+18+specialBuff(p,'fleetTime');
 else if(k==='luck')p.buffs.fortune=s.time+35+specialBuff(p,'fortuneTime');
 (p.cooldowns??={})[k]=s.time+35;return null;
}
const veteranRecovery=(n,w)=>hostilePower(n)===1?w:{...w,time:w.time/hostilePower(n)};
function enemyStyle(e){
 const beast=wildType(e);if(beast)return veteranRecovery(e,wildWeapon(beast));
 if(e.chieftain&&smartHostileKin(e)==='Orc')return veteranRecovery(e,WEAPONS.spellstaff);
 const profile=WAR_KIN[smartHostileKin(e)];
 return veteranRecovery(e,e.tier===1?{damage:profile?.melee??9,time:profile?.recovery??1.03,line:'melee',stat:'strength',range:1.2}
 :e.tier===2?{damage:profile?.ranged??13,time:profile?.bowRecovery??1.4,line:'ranged',stat:'agility',range:7.4,ammo:'arrows'}
 :{damage:18,time:1.8,line:'magic',stat:'intelligence',range:7.0,mana:13});
}
const WAR_CRY_RADIUS=12,WAR_CRY_LEASH=17,WAR_CRY_DURATION=6,warSightRetry=new WeakMap();
function warbandAllies(s,n,peer){
 if(peer===n||!smartHostileKin(peer)||!alive(peer)||peer.offline||peer.ghost||peer.orcChallenge)return false;
 if(n.camp||peer.camp){
  const d=s.director,a=d?.towns[n.camp],b=d?.towns[peer.camp];
  if(!a||!b)return false;
  if(a===b)return true;
  if(a.flag&&b.flag&&d.wars?.[warKey(a.flag,b.flag)]?.state==='active')return false;
  return !isEnemyOf(s,n,peer)&&alliedTowns(s,d,a,b);
 }
 // No calls between ownerless actors with an explicit conflicting origin.
 if(n.flag||peer.flag)return !!n.flag&&n.flag===peer.flag&&!isEnemyOf(s,n,peer);
 if(s.goblinBands===1&&n.bandId&&peer.bandId&&n.bandId!==peer.bandId)return false;
 return !isEnemyOf(s,n,peer);
}
function seenWarEnemy(s,n,enemy){
 const dx=enemy.x-n.x,dy=enemy.y-n.y,len=Math.hypot(dx,dy);
 return inSameSpace(s,n,enemy)&&(len<.15||!firstCover(s,n.x,n.y,dx/len,dy/len,len-.15));
}
function warnWarband(s,n,enemy,sighting=false){
 const kin=smartHostileKin(n);
 if(!realmWildHostiles(s)||!kin||!alive(n)||!alive(enemy)||enemy.ghost||enemy.offline||n.orcChallenge||
    n.battleRally?.until>s.time||(n.nextBattleCry??0)>s.time||!isEnemyOf(s,n,enemy)||
    sighting&&n.event&&s.director?.events?.[n.event]?.stage!=='resolve')return;
 if(sighting){
  const prior=warSightRetry.get(n);
  if(prior?.target===enemy&&prior.time>s.time)return;
  if(!seenWarEnemy(s,n,enemy)){
   // Forest cover can block the same ray on many consecutive frames.
   warSightRetry.set(n,{target:enemy,time:s.time+.55});
   return;
  }
 }
 n.nextBattleCry=s.time+12;
 eventPoint(s,'rally',n.x,n.y,n.x,n.y,n,kin.toLowerCase());
 const allies=nearCombat(s,n.x,n.y,WAR_CRY_RADIUS).filter(peer=>distance(n,peer)<=WAR_CRY_RADIUS&&
  warbandAllies(s,n,peer)&&houseLevel(n)===houseLevel(peer)&&(n.inside??null)===(peer.inside??null)&&
  sameRealmLand(s,n,peer)&&isEnemyOf(s,peer,enemy));
 // One cry silences another from the whole local allied cluster, even
 // when only a bounded subset is free to move or needed as reinforcement.
 for(const peer of allies)peer.nextBattleCry=Math.max(peer.nextBattleCry??0,s.time+12);
 const responders=allies.filter(p=>!p.bed&&!p.arriving&&!(p.battleRally?.until>s.time)&&
  (!p.event||s.director?.events?.[p.event]?.stage==='resolve'));
 responders.sort((a,b)=>distance(a,n)-distance(b,n)||a.id.localeCompare(b.id));
 for(const peer of responders.slice(0,8)){
  // Remember where the call came from, not the enemy's future footsteps.
  peer.battleRally={target:enemy.id,x:enemy.x,y:enemy.y,fromX:n.x,fromY:n.y,until:s.time+WAR_CRY_DURATION};
 }
}
function battleRallyGoal(s,n){
 const rally=n.battleRally;if(!rally)return null;
 const target=record(s.foes,rally.target)??record(s.people,rally.target)??Object.values(s.players).find(p=>p.id===rally.target);
 if(s.time>=rally.until||Math.hypot(n.x-rally.fromX,n.y-rally.fromY)>WAR_CRY_LEASH||
    !alive(target)||target.offline||target.ghost||!isEnemyOf(s,n,target)||distance(n,rally)<.95){
  delete n.battleRally;return null;
 }
 return rally;
}
const oozeRadius=e=>.37*oozeMass(e);
const oozeTouches=(a,b)=>distance(a,b)<=oozeRadius(a)+(oozeType(b)?oozeRadius(b):.32)+.025;
function oozeActorContact(s,a,b){
 if(!inSameSpace(s,a,b)||!oozeTouches(a,b))return false;
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
 return d<.12||!firstCover(s,a.x,a.y,dx/d,dy/d,d-.12);
}
function oozeBuildingContact(s,e,b){
 if(!b||b.hp<=0||b.type==='tower'&&e.inside===b.id)return null;
 const q=roomLocal(b,e.x,e.y),r=roomBounds(b),pad=oozeRadius(e);
 if(b.type==='flag')return distance(e,b)<=.23+pad?{x:b.x,y:b.y}:null;
 const u=Math.max(-r.w,Math.min(r.w,q.u)),v=Math.max(-r.h,Math.min(r.h,q.v));
 const outside=Math.hypot(q.u-u,q.v-v);
 if(outside>pad)return null;
 if(e.inside===b.id&&Math.min(r.w-Math.abs(q.u),r.h-Math.abs(q.v))>pad)return null;
 // The open doorway itself is not a collision; the adjacent shell is.
 if(!b.door?.hp||b.door.open){
  const door=doorPoint(b);
  if(distance(e,door)<pad+.13)return null;
 }
 return {x:b.x,y:b.y};
}
function oozeTerrainContact(s,e){
 const r=oozeRadius(e);
 const wall=wallContactAt(s,e.x,e.y,r+.14);
 if(wall)return {kind:'wall',id:wall.id,x:(wall.a.x+wall.b.x)/2,y:(wall.a.y+wall.b.y)/2};
 for(const b of nearbyBuildings(s,e.x,e.y,r))if(oozeBuildingContact(s,e,b))
  return {kind:'building',id:b.id,x:b.x,y:b.y};
 if(e.inside)return null;
 for(let y=Math.floor(e.y-r-.26);y<=Math.floor(e.y+r+.26);y++)
  for(let x=Math.floor(e.x-r-.26);x<=Math.floor(e.x+r+.26);x++){
   const q={x:x+.5,y:y+.5};
   if(distance(e,q)>r+.23)continue;
   const kind=resourceAt(s,x,y);
   if(['tree','bush','stone','stump','sapling'].includes(kind))return {kind:'node',id:cellKey(x,y),x:q.x,y:q.y};
  }
 return null;
}
function oozeMeleeTouch(s,n,target){
 const {kind,id}=target,r=oozeRadius(n);
 if(kind==='actor'){
  const q=record(s.foes,id)??record(s.people,id)??Object.values(s.players).find(o=>o.id===id);
  return q?.hp>0&&!q.dead&&oozeActorContact(s,n,q)?q:null;
 }
 if(kind==='building')return oozeBuildingContact(s,n,record(s.buildings,id))?s.buildings[id]:null;
 if(kind==='wall'){
  const wall=wallContactAt(s,n.x,n.y,r+.14);
  return wall?.id===id?wall:null;
 }
 if(kind==='node'&&!n.inside){
  const [x,y]=id.split(',').map(Number),q={x:x+.5,y:y+.5};
  return distance(n,q)<=r+.23?{x,y,at:q,kind:resourceAt(s,x,y)}:null;
 }
 return null;
}
function finishOozeBite(s,n,a){
 const t=a.oozeTarget,q=oozeMeleeTouch(s,n,t);
 if(!q)return;
 if(t.kind==='actor'){duelHit(s,n,q,a.w,a.k,a.mult);return;}
 const force=a.w.damage*damageScale(s,a.w);
 if(force<=0)return;
 if(t.kind==='building'){
  const d=q.door&&!passableDoor(q)&&distance(n,doorPoint(q))<oozeRadius(n)+.22?q.door:null;
  if(d){d.hp=Math.max(0,d.hp-force);if(d.hp<=0){d.open=true;d.locked=false;bumpMap(s);}}
  else{if(q.type==='tower')towerHit(s,q,force);else q.hp=Math.max(0,q.hp-force);if(q.hp<=0)bumpMap(s);}
 }else if(t.kind==='wall'){
  q.hp=(q.hp??(q.kind==='stone'?85:45))-force;
  if(q.hp<=0){delete s.walls[q.id];bumpMap(s);}
 }else{
  const pocket={...n,pack:{},quality:{}};
  const mode=q.kind==='stone'?'haul':q.kind==='stump'||q.kind==='sapling'?'uproot':'cut';
  if(harvest(s,pocket,t.id,mode))return;
  n.food=Math.min(100,(n.food??100)+(pocket.pack.food??0)*18+(q.kind==='tree'?4:0));
 }
 eventPoint(s,'strike',n.x,n.y,t.x,t.y,n,t.kind,true,t.kind==='node'?'foliage':null);
}
function oozeTick(s,e,dt){
 const type=oozeType(e),r=oozeRadius(e),hungry=(e.food??100)<35,thirsty=(e.water??100)<35;
 if(attackInProgress(e,s.time))return;
 // Touch, never sight, acquires a target. A ranged glob is committed at
 // that touch, but travels with its own speed after the wind-up.
 const touch=nearest(nearCombat(s,e.x,e.y,r+1).filter(a=>a!==e&&a.hp>0&&!a.dead&&isEnemyOf(s,e,a)&&oozeActorContact(s,e,a)),e);
 if(touch){
  if(e.nextHit>s.time)return;
  const spit=type.line==='ranged'&&!oozeType(touch);
  const w={damage:type.damage*oozeStrength(e),time:type.time/hostilePower(e),line:spit?'ranged':'melee',range:spit?6.2:1.5,
   stat:'strength',...(spit?{speed:8,spit:e.oozeColor,element:'acid'}:{oozeBite:true})};
  aimToward(e,touch.x-e.x,touch.y-e.y);
  if(!startDuelAttack(s,e,spit?'oozeSpit':'oozeBite',w,{unlimited:true}))
   e.combat.oozeTarget={kind:'actor',id:touch.id};
  return;
 }
 if(e.nextHit<=s.time&&(e.oozeTouchAt??0)<=s.time){
  e.oozeTouchAt=s.time+.34;
  const target=oozeTerrainContact(s,e);
  if(target){
   const w={damage:type.damage*oozeStrength(e),time:type.time/hostilePower(e),line:'melee',range:1.5,stat:'strength',oozeBite:true};
   aimToward(e,target.x-e.x,target.y-e.y);
   if(!startDuelAttack(s,e,'oozeBite',w))e.combat.oozeTarget=target;
   return;
  }
 }
 // Only alpha packs use a long-range direction; a strike still begins at contact.
 const band=s.hostileBands?.[e.bandId];
 if((band?.alphaClash?.until>s.time||band?.alpha&&wildPackAllies(s,e,s.foes[band.alpha]))&&hostileBandWalk(s,e,dt,blocked,walk))return;
 // Blind drift. Reds roam faster and more often, not farther by sight.
 if(!e.wanderGoal&&s.time>=(e.wanderAt??0)){
  const phase=Math.floor(s.time/2),a=hash(s.seed,Math.floor(e.x*3),Math.floor(e.y*3),phase+981)*Math.PI*2;
  const distance=(e.oozeColor==='red'?5:3)+(hungry||thirsty?1:0);
  e.wanderGoal={x:e.x+Math.cos(a)*distance,y:e.y+Math.sin(a)*distance};
  e.wanderLimit=s.time+4.5;e.wanderAt=s.time+(e.oozeColor==='red'?2:3.8);
 }
 if(e.wanderGoal&&(s.time>=e.wanderLimit||walk(s,e,e.wanderGoal,dt,type.speed)))delete e.wanderGoal;
}
const FORAGER_BAND_SIZE=6;
const goblinAttrition=initial=>Math.max(2,Math.ceil(initial/3));
const goblinForager=(n,band)=>n.bandJob==='forager'||n.orcJob==='forager'||band?.foragers?.includes(n.id);
function goblinForagerMorale(s,n,nearby,band){
 if(!goblinForager(n,band))return 0;
 const group=n.camp?'camp:'+n.camp:n.bandId?'band:'+n.bandId:null;
 if(!group)return 0;
 const together=o=>n.camp?o.camp===n.camp:o.bandId===n.bandId;
 const peers=nearby.filter(o=>o!==n&&o.creature&&alive(o)&&together(o)&&
  distance(n,o)<=8.5&&inSameSpace(s,n,o)&&warbandAllies(s,n,o));
 let record=n.goblinResolve;
 if(record?.group!==group||record.until<s.time){
  if(peers.length+1<FORAGER_BAND_SIZE){delete n.goblinResolve;return 0;}
  record=n.goblinResolve={group,roster:[n.id,...peers.map(o=>o.id)].slice(0,20)};
 }
 record.until=s.time+12;
 // Count the original companions who actually fell. A scout briefly
 // circling out of range is not a casualty.
 const losses=record.roster.reduce((n,id)=>n+Number(!alive(s.foes[id])),0);
 record.holdsUntil=0;
 if(losses>=goblinAttrition(record.roster.length))return -1;
 if(peers.length<2)return 0; // separated from the protective group
 record.holdsUntil=s.time+.45;
 return 1;
}
function goblinCaution(s,n,foes,dt,noticed){
 if(s.goblinBands!==1||smartHostileKin(n)!=='Goblin'||!n.goblinFear&&!noticed)return false;
 const old=n.goblinFear,band=s.hostileBands?.[n.bandId],mixed=band?.mixed||band?.kind==='orc'||s.director?.towns[n.camp]?.warKind==='Orc';
 const threat=nearest(foes.filter(o=>battleVisible(s,n,o,8.2)&&seenWarEnemy(s,n,o)),n);
 const range=threat?distance(n,threat):Infinity;
 const ratio=battleHealth(s,n),fighters=old||range>4?null:foes.filter(o=>battleVisible(s,n,o,5.5)&&seenWarEnemy(s,n,o));
 const allies=fighters?.length>=2?foes.filter(o=>o!==n&&alive(o)&&distance(n,o)<5.5&&warbandAllies(s,n,o)&&
  (n.bandId?o.bandId===n.bandId:n.camp&&o.camp===n.camp)).length:0;
 const pressured=fighters?.length>=Math.max(2,Math.ceil((allies+1)*(mixed?1.85:1.38)));
 const fleeingRaid=band?.harass?.phase==='withdraw';
 const resolve=threat?goblinForagerMorale(s,n,foes,band):0;
 if(resolve>0&&!fleeingRaid){delete n.goblinFear;delete n.battleRetreat;return false;}
 if(!old&&!(range<8.2&&(resolve<0||ratio<=(mixed?.50:.63)||pressured||fleeingRaid)))return false;
 const panic=n.goblinFear??={safeAt:s.time+4.5,repath:0};
 delete n.battleRally;delete n.battleRetreat;
 if(range<7.1){
  panic.safeAt=s.time+(mixed?3.5:5);
  if(s.time>=panic.repath||!panic.dest||distance(n,panic.dest)<.45){
   const a=Math.atan2(n.y-threat.y,n.x-threat.x);
   const turns=[0,.48,-.48,.99,-.99,1.45,-1.45,2.03,-2.03],base=range<2.6?4.7:3.8;
   const friends=band?.members?.map(id=>s.foes[id]).filter(o=>o!==n&&alive(o)&&distance(n,o)<10)??[];
   const pick=turns.flatMap(o=>[base,base*.52].map(r=>({x:n.x+Math.cos(a+o)*r,y:n.y+Math.sin(a+o)*r})))
    .filter(p=>!blocked(s,p.x,p.y)&&!wetPlacementTile(s,p.x,p.y)&&sameRealmLand(s,n,p)&&distance(p,threat)>range+.5)
    .sort((a,b)=>distance(b,threat)-distance(a,threat)+(friends.length?
      (Math.min(...friends.map(f=>distance(f,a)))-Math.min(...friends.map(f=>distance(f,b))))*-.21:0))[0];
   panic.dest=pick??null;panic.repath=s.time+(pick?.x==null?.35:1);
  }
 }
 if(panic.dest&&distance(n,panic.dest)>.37){walk(s,n,panic.dest,dt,3.70);return true;}
 if(s.time>=panic.safeAt){delete n.goblinFear;return false;}
 return true;
}
function goblinOnlyTown(t){return !!t&&(t.warKind==='Goblin'||t.faction==='Mossfang');}
function unableToClaim(s,t,actors=[]){
 return s.goblinBands===1&&(goblinOnlyTown(t)||actors.length>0&&actors.every(n=>smartHostileKin(n)==='Goblin'));
}
function goblinRaidAudit(s){
 const d=s.director;if(s.goblinBands!==1||!d||(d.goblinRaidAt??0)>s.time)return;
 d.goblinRaidAt=s.time+1.7;
 const bands=Object.values(s.hostileBands??{}).filter(b=>b.kind==='goblin'&&!b.mixed&&!b.settled&&!b.mergedInto);
 if(!bands.length)return;
 const hostileFlags=new Set(Object.values(d.towns).filter(t=>t.kind==='warcamp').map(t=>t.flag));
 const towns=buildingsOf(s,'flag').filter(b=>!hostileFlags.has(b.id));
 const raidCount=bands.filter(b=>b.harass&&b.harass.phase!=='withdraw').length;
 let allowed=Math.max(0,3-raidCount);
 const start=(d.goblinRaidCursor??0)%bands.length;d.goblinRaidCursor=start+6;
 for(let i=0;i<bands.length;i++){
  const band=bands[(i+start)%bands.length];
  if(i>=6&&!band.harass)continue;
  const live=goblinBandMembers(s,band),lead=live[0];
  const retreat=reason=>{
   const r=band.harass;r.phase='withdraw';r.point={...r.home};r.until=s.time+24;
   noteWorld(s,'goblin.harass_withdrawn',{band:band.id,town:r.flag,reason,loot:r.looted??0});
  };
  if(!lead||live.some(n=>smartHostileKin(n)!=='Goblin')||band.clash||band.founding){delete band.harass;continue;}
  const r=band.harass;
  if(r){
   const flag=s.buildings[r.flag];
   if(r.phase==='withdraw'){
    if(r.until<=s.time||live.every(n=>distance(n,r.home)<5)){
     delete band.harass;band.goal=null;band.moveAt=s.time;band.harassAfter=s.time+55;
    }
    continue;
   }
   const losses=r.initial-live.length;
   const large=r.cohesive??(r.initial>=FORAGER_BAND_SIZE&&live.some(n=>goblinForager(n,band)));
   const shaken=large?losses>=goblinAttrition(r.initial):losses>0||live.some(n=>n.goblinFear);
   if(!alive(flag)||shaken||r.until<=s.time){retreat('the band would not risk staying');continue;}
   if(r.phase==='approach'){
    if(live.some(n=>distance(n,r.point)<3.4)){
     r.phase='skirmish';r.until=s.time+8;
     noteWorld(s,'goblin.harass_reached',{band:band.id,town:r.flag,members:live.length});
    }
    continue;
   }
   const carry=live.find(n=>n.bandJob==='forager'&&!n.combat)??lead;
   if(!carry.combat&&!carry.inside){
    const drops=Object.values(s.drops).filter(o=>!o.corpse&&!o.inside&&!o.reserved&&
     (o.flag===flag.id||sector(s,o.x,o.y)===flag.id)&&distance(carry,o)<9&&
     ['food','water','gold'].some(k=>(o.pack?.[k]??0)>0));
    const crate=nearest(drops,carry);
    if(crate&&distance(carry,crate)<1.35&&(r.looted??0)<3){
     const k=['food','water','gold'].find(k=>crate.pack[k]>0);
     r.looted=(r.looted??0)+shift(crate.pack,carry.pack,k,1);
     if(!count(crate.pack))delete s.drops[crate.id];
     if(r.looted>=2){retreat('they carried off exposed supplies');continue;}
    }else if(crate&&distance(crate,flag)<8&&!blocked(s,crate.x,crate.y))r.point={x:crate.x,y:crate.y};
   }
   continue;
  }
  if(!allowed||!option(s,'raidFrequency')||live.length<3||(band.harassAfter??0)>s.time||
     live.some(n=>n.goblinFear||n.combat)||!towns.length)continue;
  band.harassAfter=s.time+12;
  const town=nearest(towns.filter(b=>distance(b,lead)>=6&&distance(b,lead)<=43&&sameRealmLand(s,b,lead)),lead);
  if(!town)continue;
  const dir=Math.atan2(lead.y-town.y,lead.x-town.x),home={x:lead.x,y:lead.y};
  const point=[0,.35,-.35,.7,-.7].map((q,i)=>({x:town.x+Math.cos(dir+q)*(5+i*.7),y:town.y+Math.sin(dir+q)*(5+i*.7)}))
   .find(o=>!wetPlacementTile(s,o.x,o.y)&&!blocked(s,o.x,o.y)&&!roomAt(s,o.x,o.y)&&sameRealmLand(s,lead,o));
  if(!point)continue;
  // Closed, isolated stock never moves. They must physically get to loose
  // supplies, and the band leaves the settlement banner untouched.
  band.harass={flag:town.id,home,point,phase:'approach',initial:live.length,cohesive:live.length>=FORAGER_BAND_SIZE&&live.some(n=>goblinForager(n,band)),looted:0,until:s.time+32};allowed--;
  noteWorld(s,'goblin.harass_departed',{band:band.id,town:town.id,members:live.length});
 }
}

function duelFoes(s,dt){
 for(const e of Object.values(s.foes)){
  if(e.dead||e.hp<=0)continue;
  const kin=smartHostileKin(e),profile=WAR_KIN[kin];
  if(e.chieftain&&kin==='Orc')equipOrcChieftain(e);
  const oldTop=e.wild==='raptor'?33:profile?.formerHp;
  if(oldTop&&hostilePower(e)===1&&e.maxHp===oldTop){
   const top=e.wild==='raptor'?WILD_BEASTS.raptor.hp:profile.hp;
   e.hp=Math.min(top,top*e.hp/oldTop);e.maxHp=top;
  }
  const recovering=attackInProgress(e,s.time)||(e.guardUntil??0)>s.time;
  if(e.event&&stewardData(s).events[e.event]?.stage!=='resolve'){
   if(recovering||realmWildHostiles(s)&&hostileNeeds(s,e,dt))foeDrivenAt.set(e,s.time);
   continue;
  }
  if(oozeType(e)){oozeTick(s,e,dt);continue;}
  e.mana=Math.min(100,(e.mana??100)+2.7*dt*option(s,'manaRegen'));
  if(recovering){foeDrivenAt.set(e,s.time);continue;}
  const beast=wildType(e),w=enemyStyle(e),sustained=realmWildHostiles(s);
  const desperate=sustained&&Math.min(e.food??100,e.water??100)<24;
  const sight=beast?.sight??(e.event?10:7.4),reach=desperate?Math.min(sight,3.4):sight;
  const nearby=nearCombat(s,e.x,e.y,Math.max(10,reach));
  if(e.chieftain&&e.bandId&&!e.camp&&!e.event&&(e.nextEliteSurvey??0)<=s.time){
   e.nextEliteSurvey=s.time+5;
   const seen=nearCombat(s,e.x,e.y,15).filter(n=>alive(n)&&!n.bed&&!n.offline&&!n.ghost&&isEnemyOf(s,e,n)&&seenWarEnemy(s,e,n));
   wildEliteScout(s,e,seen);
  }
  let danger=nearest(nearby.filter(p=>isEnemyOf(s,e,p)&&distance(p,e)<reach&&!p.bed&&inSameSpace(s,e,p)),e);
  if(danger&&kin)warnWarband(s,e,danger,true);
  if(goblinCaution(s,e,nearby,dt,danger)){foeDrivenAt.set(e,s.time);continue;}
  const harass=s.goblinBands===1&&kin==='Goblin'?s.hostileBands?.[e.bandId]?.harass:null;
  if(harass&&(harass.phase==='withdraw'||danger&&distance(danger,harass.point)>(harass.phase==='approach'?9:7))){
   if(hostileBandWalk(s,e,dt,blocked,walk)){foeDrivenAt.set(e,s.time);continue;}
  }
  // A nearby fight takes priority over the campaign route. The later
  // campaign pass may move members without a local combat assignment.
  if(!beast&&(e.battleRetreat||!desperate)&&!e.orcChallenge&&localBattle(s,e,null,dt)){
   foeDrivenAt.set(e,s.time);continue;
  }
  if(sustained&&(!danger||distance(e,danger)>1.5)){
   if(!danger)shareBandRations(s,e);
   if(hostileNeeds(s,e,dt,!danger)){foeDrivenAt.set(e,s.time);continue;}
  }
  const assist=kin?battleRallyGoal(s,e):null;
  if(!danger&&assist){
   foeDrivenAt.set(e,s.time);
   walk(s,e,assist,dt,2.65);
   continue;
  }
  if(sustained&&hostileDiet(e)==='meat'&&e.food<46&&(e.water??100)>20){
   const prey=nearest(nearby.filter(p=>p!==e&&hostilePrey.has(p.wild)&&p.wild!==e.wild&&distance(e,p)<sight&&inSameSpace(s,e,p)),e);
   if(prey&&(!danger||distance(e,danger)>1.5))danger=prey;
  }
  if(!danger){
   if(campStep(s,e,dt))continue;
   if(sustained&&hostileBandWalk(s,e,dt,blocked,walk))continue;
   if(beast){wildIdle(s,e,dt,blocked,walk);continue;}
   if(!e.bandId&&distance(e,{x:e.x0,y:e.y0})>.6&&!e.event&&!e.campDuty)walk(s,e,{x:e.x0,y:e.y0},dt,2.1);
   continue;
  }
  foeDrivenAt.set(e,s.time);
  if(!beast&&perhapsGuard(s,e,w))continue;
  const tower=s.buildings[danger.inside];
  const stage=tower?.type==='tower'&&tower.hp>0?tower:danger;
  if(distance(e,stage)>(stage.radius??0)+w.range*.85){walk(s,e,stage,dt,beast?.speed??2.65);continue;}
  aimNPC(s,e,danger,w,beast?'bite':'enemy');
 }
}
function townGuardPlan(s,f,pop){
 const t=Object.values(s.director?.towns??{}).find(t=>t.flag===f.id);
 if(t?.kind==='warcamp')return {total:0,melee:0,ranged:0,magic:0};
 const population=pop.length,tiers={camp:3,farm:4,village:8,town:13,city:18},kind=t?.kind??'village';
 const stages={founding:.20,gathering:.20,growing:.25,recovering:.23,established:.33,flourishing:.37};
 const trained=!!buildingsOf(s,'barracks',f.id).length;
 const trainedRanged=!!buildingsOf(s,'range',f.id).length;
 const trainedMagic=!!buildingsOf(s,'university',f.id).length;
 const reserve=Math.max(3,Math.ceil(population*.57));
 const desired=Math.max(population>=7?2:0,Math.floor(population*(stages[t?.stage]??.28))+(trained?1:0));
 const total=Math.min(Math.max(0,population-reserve),trained||trainedRanged||trainedMagic?tiers[kind]??10:3,desired);
 const magic=trainedMagic&&total>=6?Math.max(1,Math.floor(total*.16)):0;
 const ranged=trainedRanged&&total>=4?Math.max(1,Math.floor(total*.30)):0;
 return {total,melee:total-ranged-magic,ranged,magic};
}
const defaultWatchKit={melee:'quarterstaff',ranged:'bow',magic:'wand'};
function musterStock(s,f,pop){
 // Retain a modest town-wide buffer, including food already promised
 // to caravans. A recruit cannot eat the colony's remaining rations.
 const stock=buildingsOf(s,'store',f.id),reserve=Math.max(4,Math.ceil(pop*.34));
 if(!['food','water'].every(item=>stock.reduce((n,b)=>n+freeAt(s,b,item),0)>=reserve+1))return [];
 return stock;
}
function musterKit(s,f,kind,pop){
 const stock=musterStock(s,f,pop),key=defaultWatchKit[kind],need={food:1,water:1};
 const arms=kind==='magic'?MILITARY.university.arms:kind==='ranged'?MILITARY.range.arms:MILITARY.barracks.arms;
 for(const b of stock){
  const weapon=arms.find(item=>freeAt(s,b,item)>=1);
  const budget=weapon?{...need,[weapon]:1}:{...need,...WEAPONS[key].cost};
  if(things(budget).every(([k,n])=>freeAt(s,b,k)>=n))return {id:b.id,weapon:weapon??key,budget};
 }
 return null;
}
function trainTownWatch(s,n,f,dt){
 const q=n.watchRecruit;if(!q)return false;
 const depot=s.buildings[q.depot];
 if(!f.generated||q.flag!==f.id||n.child||n.party||n.event||n.unit||n.watch||n.advisor||!alive(depot)||s.time>q.until){
  delete n.watchRecruit;return false;
 }
 if(isNight(s)){n.bed=false;return true;}
 n.bed=false;
 const at=atBuilding(depot);
 if(distance(n,at)>.85&&!walk(s,n,at,dt,2.55))return true;
 q.ready??=s.time+rate(s,2.4,'workSpeed');
 if(s.time<q.ready)return true;
 const pop=Object.values(s.people).filter(a=>a.flag===f.id&&a.settled&&alive(a)&&!a.party&&!a.messenger).length;
 const source=musterKit(s,f,q.kind,pop);
 if(!source||source.id!==depot.id){delete n.watchRecruit;return false;}
 if(!pay(depot.stock,source.budget)){delete n.watchRecruit;return false;}
 const post=Object.values(s.people).filter(a=>a.flag===f.id&&a.watch&&alive(a)).length;
 n.job=null;releaseDuty(s,n);n.goal=null;n.bed=false;n.watch={post,issued:source.weapon,kind:q.kind,since:s.time};
 delete n.watchRecruit;
 const town=Object.values(s.director?.towns??{}).find(t=>t.flag===f.id);
 noteWorld(s,'army.recruited',{town:town?.id??f.id,member:n.id,role:q.kind,weapon:source.weapon});
 return true;
}
function watchAssignments(s){
 if((s.nextWatchAt??0)>s.time)return;
 s.nextWatchAt=s.time+6;
 const people=Object.values(s.people),districts=new Map(),flags=Object.values(s.buildings).filter(f=>f.type==='flag'&&f.hp>0);
 for(const n of people)if(alive(n)&&n.settled&&!n.child&&!n.party&&!n.messenger){
  const list=districts.get(n.flag)??[];list.push(n);districts.set(n.flag,list);
 }
 const refs=Object.values(s.foes).filter(e=>!e.dead);
 const players=Object.values(s.players).filter(p=>!p.offline);
 const near=flags.filter(f=>players.some(p=>distance(f,p)<=70)||refs.some(n=>distance(n,f)<20));
 const remote=flags.filter(f=>f.generated&&!near.includes(f));
 const start=(s.watchCursor??0)%(remote.length||1);s.watchCursor=start+2;
 const batch=s.frontier?near.concat(remote.slice(start,start+2)):near,orders=Object.values(s.markets);
 for(const f of batch){
  if(!f.generated&&s.people[f.advisor]?.hp>0)continue;
  const pop=districts.get(f.id)??[],roster=pop.filter(n=>n.watch||n.unit);
  const want=f.generated?townGuardPlan(s,f,pop).total:Math.min(3,Math.floor(pop.filter(n=>!n.leader&&!n.advisor).length/4));
  if(want<=roster.length)continue;
  const candidates=pop.filter(n=>!n.watch&&!n.watchRecruit&&!n.unit&&!n.leader&&!n.captainFor&&!n.advisor&&!n.event&&!n.arriving&&
   !n.adventurer&&s.buildings[n.job]?.type!=='tavern'&&!n.customJob&&!n.civicVocation&&!n.civicStall&&
   n.task?.kind!=='road'&&!n.campDuty&&!n.construction&&!n.rest&&!n.bed&&
   !orders.some(a=>a.runner===n.id||own(a.errands,n.id)));
  if(!f.generated){
   candidates.sort((a,b)=>Number(!!a.job)-Number(!!b.job)||a.id.localeCompare(b.id));
   for(const [i,n] of candidates.slice(0,want-roster.length).entries()){
    n.watch={post:i+roster.length,issued:null,kind:'melee'};n.goal=null;n.bed=false;
   }
   continue;
  }
  if(isNight(s)||(f.nextWatchRecruit??0)>s.time||pop.some(n=>n.watchRecruit))continue;
  // Preserve the only worker on critical supply lines while gradually
  // building a full group from unemployed and surplus workers.
  const staffed=new Map();
  for(const n of pop)if(n.job&&!n.watch&&!n.unit)staffed.set(n.job,(staffed.get(n.job)??0)+1);
  const recruit=candidates.filter(n=>!n.job||(staffed.get(n.job)??0)>1||!['gatherer','store','lumber','smith','market','mine','farmstead','builder'].includes(s.buildings[n.job]?.type))
   .sort((a,b)=>Number(!!a.job)-Number(!!b.job)||a.id.localeCompare(b.id))[0];
  if(!recruit)continue;
  const plan=townGuardPlan(s,f,pop),mustered={melee:0,ranged:0,magic:0};
  for(const n of roster){
   const k=n.watch?.kind??n.unit.kind;if(own(mustered,k))mustered[k]++;
  }
  const preference=mustered.melee<2?['melee']:['ranged','magic','melee'];
  for(const kind of preference){
   if(mustered[kind]>=plan[kind])continue;
   const kit=musterKit(s,f,kind,pop.length);if(!kit)continue;
   recruit.watchRecruit={flag:f.id,depot:kit.id,kind,until:s.time+70};
   f.nextWatchRecruit=s.time+rate(s,16*strategicPace(s),'workSpeed');
   break;
  }
 }
}
// The hosted realm is serialized after each request. Keep route progress
// and heard orders in its private director state, and only index transiently.
const securityRoadBins=new WeakMap(),securityPairs=new WeakMap();
const townSecurityData=s=>s.director&&(s.director.securityWatch??={routes:{},pairs:{},orders:{},visible:{}});
const SECURITY_CALL_RANGE=14,SECURITY_THREAT_RADIUS=35,SECURITY_MAX_CONTACTS=16,SECURITY_LARGE=6;
const securityArmed=n=>Boolean(n.watch||n.unit&&n.weapon&&!n.unit.camp);
const securityFree=n=>alive(n)&&n.settled&&securityArmed(n)&&!n.party&&!n.event&&!n.messenger&&!n.campDuty&&!n.construction&&!n.royalDuty&&!n.royalDeployment&&!n.royalTitle&&!n.royalDeputy;
function securityStreets(s,f){
 let index=securityRoadBins.get(s);
 if(!index||index.rebuildAt<=s.time||index.source!==s.roads){
  index={source:s.roads,rebuildAt:s.time+28,bins:new Map()};
  for(const [id,kind] of Object.entries(s.roadTypes??{})){
   if(kind==='foot'||!s.roads[id])continue;
   const [x,y]=id.split(',').map(Number),key=cellKey(...chunkAt(x,y));
   let bin=index.bins.get(key);
   if(!bin)index.bins.set(key,bin=[]);
   bin.push({x:x+.5,y:y+.5,tier:kind});
  }
  securityRoadBins.set(s,index);
 }
 const [cx,cy]=chunkAt(f.x,f.y),out=[];
 for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++){
  for(const p of index.bins.get(cellKey(x,y))??[])if(distance(p,f)<=28)out.push(p);
 }
 return out;
}
function townSecurityPath(s,f){
 const paths=townSecurityData(s).routes;
 let entry=paths[f.id];
 if(entry&&entry.check>s.time&&entry.fx===f.x&&entry.fy===f.y)return entry.points;
 const points=[],size=buildingsOf(s,null,f.id).length,outer=Math.min(24,Math.max(10,8+Math.sqrt(size)*2.4));
 const inner=Math.max(3.5,outer*.35),streets=securityStreets(s,f).map(p=>({...p,r:distance(p,f),theta:Math.atan2(p.y-f.y,p.x-f.x)}));
 const sectors=8,angle0=hash(s.seed,Math.floor(f.x),Math.floor(f.y),4623)*Math.PI/sectors;
 const clear=p=>!blocked(s,p.x,p.y)&&!wetPlacementTile(s,p.x,p.y)&&!roomAt(s,p.x,p.y);
 const push=p=>{if(p&&points.every(o=>distance(o,p)>1.25))points.push(p);};
 for(let i=0;i<sectors;i++){
  const a=angle0+i*2*Math.PI/sectors;
  for(const wanted of (i%2?[outer]:[inner,outer])){
   let road=null;
   const rank=streets.filter(p=>p.r>=2&&Math.abs(p.r-wanted)<=5).map(p=>({
    p,turn:Math.abs(Math.atan2(Math.sin(p.theta-a),Math.cos(p.theta-a)))
   })).filter(p=>p.turn<=.68).sort((l,r)=>
    (Math.abs(l.p.r-wanted)+l.turn*5+(l.p.tier==='home'?2:0))-
    (Math.abs(r.p.r-wanted)+r.turn*5+(r.p.tier==='home'?2:0)));
   road=rank.slice(0,5).find(({p})=>clear(p))?.p;
   if(road)push(road);
   else search:for(const slide of [0,.23,-.23,.46,-.46])for(const dr of [0,-2,2,-4,4]){
    const r=wanted+dr;if(r<2)continue;
    const x=Math.floor(f.x+Math.cos(a+slide)*r),y=Math.floor(f.y+Math.sin(a+slide)*r),p={x:x+.5,y:y+.5};
    if(clear(p)){push(p);break search;}
   }
  }
 }
 if(points.length<2){
  for(const [x,y] of [[1.8,.5],[-1.8,-.5],[.7,2],[-.8,-1.65]]){const p={x:f.x+x,y:f.y+y};if(clear(p))push(p);}
 }
 entry={fx:f.x,fy:f.y,check:s.time+44,points};paths[f.id]=entry;
 return points;
}
function townPatrolPairs(s,npcs){
 const memory=townSecurityData(s);
 if(!memory)return null;
 let index=securityPairs.get(s);
 if((memory.pairAt??0)<=s.time){
  const old=memory.pairs,pairs={},byFlag=new Map();
  for(const n of npcs){
   if(!n.watch||!securityFree(n))continue;
   let group=byFlag.get(n.flag);
   if(!group)byFlag.set(n.flag,group=[]);
   group.push(n);
  }
  for(const [flag,group] of byFlag){
   group.sort((a,b)=>(a.watch.post??1e4)-(b.watch.post??1e4)||a.id.localeCompare(b.id));
   const f=s.buildings[flag];if(!alive(f))continue;
   const points=townSecurityPath(s,f);
   if(!points.length)continue;
   const waiting=new Map(group.map(n=>[n.id,n]));let i=0;
   const priorByLead=new Map(Object.values(old).filter(p=>p.flag===flag).map(p=>[p.lead,p]));
   function addPair(lead,wing){
    const id=[lead.id,wing?.id??''].join('|'),prior=old[id];
    let index=Math.min(prior?.index??0,points.length-1);
    if(!prior){
     // Returning hands rejoin a nearby beat rather than being placed
     // into the middle of another team's corridor.
     const slot=Math.floor(i*2*points.length/Math.max(2,group.length))%points.length;
     const near=nearest(points,lead);
     index=distance(lead,points[slot])>9&&distance(lead,near)<5?points.indexOf(near):slot;
    }
    pairs[id]={flag,lead:lead.id,wing:wing?.id??null,index,sign:prior?.sign??(i%2?-1:1),progress:prior?.progress??null};
    waiting.delete(lead.id);if(wing)waiting.delete(wing.id);i++;
   }
   // Don't swap partners when an unrelated guard enlists or falls.
   for(const n of group){
    const prior=priorByLead.get(n.id);
    if(prior?.wing&&waiting.has(n.id)&&waiting.has(prior.wing))addPair(n,waiting.get(prior.wing));
   }
   const available=[...waiting.values()];
   for(let j=0;j<available.length;j+=2)addPair(available[j],available[j+1]??null);
  }
  memory.pairs=pairs;memory.pairAt=s.time+1.35;
  for(const key of Object.keys(memory.routes))if(!byFlag.has(key))delete memory.routes[key];
  for(const key of ['orders','visible'])for(const [id,p] of Object.entries(memory[key]))
   if(!alive(s.people[id])||p.until<=s.time)delete memory[key][id];
  index=null;
 }
 if(!index){
  const byGuard=new Map();
  for(const p of Object.values(memory.pairs)){
   byGuard.set(p.lead,p);if(p.wing)byGuard.set(p.wing,p);
  }
  index={byGuard,routes:memory.routes};securityPairs.set(s,index);
 }
 return index;
}
function securityFoe(s,n,q,f,r){
 return alive(q)&&q!==n&&!q.offline&&!q.bed&&!q.ghost&&distance(n,q)<=r&&distance(f,q)<=SECURITY_THREAT_RADIUS&&
  inSameSpace(s,n,q)&&isEnemyOf(s,n,q);
}
function securityFoeAt(s,id){
 return record(s.foes,id)??record(s.people,id)??Object.values(s.players).find(p=>p.id===id);
}
function securitySight(s,n,f,t,dt,urgent=false){
 const night=isNight(s),armed=securityArmed(n),sight=armed?(night?9:13):(night?6:9);
 if(!t||t.kind==='warcamp'||n.bed||distance(n,f)>SECURITY_THREAT_RADIUS||!n.settled)return;
 // Stable phase staggering survives serialized host turns without writing a
 // scan timestamp every few seconds into every civilian actor record.
 const pace=armed?1.1:2.55,salt=Number(n.id.split(':').at(-1));
 const phase=Number.isFinite(n.watch?.post)?n.watch.post*.371:Number.isFinite(salt)?salt*.309:(n.id.charCodeAt(n.id.length-1)||0)*.119;
 const memory=townSecurityData(s);
 if(!urgent&&Math.floor((s.time+phase)/pace)===Math.floor((s.time-dt+phase)/pace)&&memory.firstSight!==s.time)return;
 const nearestFoes=nearCombat(s,n.x,n.y,sight).filter(q=>securityFoe(s,n,q,f,sight)).sort((a,b)=>distance(a,n)-distance(b,n)||a.id.localeCompare(b.id));
 if(!nearestFoes.length){delete memory.visible[n.id];return;}
 const lead=nearestFoes.slice(0,4).find(q=>sameRealmLand(s,n,q)&&seenWarEnemy(s,n,q));
 if(!lead){delete memory.visible[n.id];return;}
 if(armed)memory.visible[n.id]={target:lead.id,until:s.time+pace+.35};
 const q=t.security??=(Object.create(null)),p=q.alarm,recent=p&&p.until>s.time&&distance(p,lead)<10;
 // Only real visible actors count; terrain, doors or an intervening
 // building cannot inflate the number by hiding a second column nearby.
 const visible=nearestFoes.slice(0,SECURITY_MAX_CONTACTS).filter(e=>e===lead||distance(e,lead)<=10&&seenWarEnemy(s,n,e));
 const members=visible.map(e=>e.id),threat=members.length;
 const strongest=recent&&p.maxSeen>threat?p.maxSeen:threat;
 const retained=recent?(p.targets??[]).filter(id=>{
  const o=securityFoeAt(s,id);return alive(o)&&distance(o,lead)<12&&isEnemyOf(s,n,o);
 }):[];
 q.alarm={x:lead.x,y:lead.y,target:lead.id,targets:[...new Set([...members,...retained])].slice(0,SECURITY_MAX_CONTACTS),
   strength:threat,maxSeen:strongest,source:n.id,until:s.time+24};
 const escalate=threat>=SECURITY_LARGE&&(!recent||p.maxSeen<SECURITY_LARGE);
 if(threat>=SECURITY_LARGE){
  const sounding=f.familyBellUntil>s.time;
  f.familyBellUntil=s.time+19;f.familyBellTargets=q.alarm.targets;
  if(!sounding){eventPoint(s,'townBell',f.x,f.y,f.x,f.y,null,'siege');
   log(s,(t.name??'The settlement')+(s.dynasty===1?' rings the town bell: a large force approaches. Mothers, take your children home!':' rings the town bell: a large force approaches.'));
   noteWorld(s,'family.town_bell',{town:t.id,flag:f.id,threat});}
 }
 if((q.cryAfter??0)>s.time&&!escalate)return;
 q.cryAfter=s.time+9;
 eventPoint(s,'townAlarm',n.x,n.y,n.x,n.y,n,armed?'watch':'resident');
 const responders=nearCombat(s,n.x,n.y,SECURITY_CALL_RANGE).filter(o=>o!==n&&o.flag===f.id&&securityFree(o)&&!o.bed&&
  distance(n,o)<=SECURITY_CALL_RANGE&&inSameSpace(s,n,o)&&sameRealmLand(s,n,o)&&isEnemyOf(s,o,lead));
 responders.sort((a,b)=>distance(a,n)-distance(b,n)||a.id.localeCompare(b.id));
 for(const o of responders.slice(0,6))memory.orders[o.id]={target:lead.id,x:lead.x,y:lead.y,until:s.time+7.5};
 noteWorld(s,'watch.alarm',{town:t.id,actor:n.id,count:threat,responders:Math.min(6,responders.length)});
}
function answerSecurityCall(s,n,dt){
 const memory=townSecurityData(s),order=memory?.orders[n.id];if(!order)return false;
 if(attackInProgress(n,s.time)||(n.guardUntil??0)>s.time)return true;
 const q=securityFoeAt(s,order.target);
 if(order.until<=s.time||distance(n,order)<.85||!alive(q)||!isEnemyOf(s,n,q)){delete memory.orders[n.id];return false;}
 walk(s,n,order,dt,2.9);return true;
}
function watchPatrol(s,n,f,dt,watch){
 const w=WEAPONS[n.weapon??n.watch.issued]??bareHand,k=n.weapon??n.watch.issued??'fist';
 if(attackInProgress(n,s.time)||(n.guardUntil??0)>s.time)return;
 const sight=isNight(s)?9:13;
 const sighting=townSecurityData(s)?.visible[n.id],foe=sighting?.until>s.time?securityFoeAt(s,sighting.target):null;
 if(localBattle(s,n,foe&&securityFoe(s,n,foe,f,sight)?foe:null,dt))return;
 if(foe&&securityFoe(s,n,foe,f,sight)){
  if(distance(n,foe)>w.range*.90){walk(s,n,foe,dt,3.15);return;}
  if(aimNPC(s,n,foe,w,k))return;
 }
 if(answerSecurityCall(s,n,dt))return;
 if(w.line==='magic'&&aimNPC(s,n,null,w,k))return;
 const state=watch?.byGuard.get(n.id),points=watch?.routes[state?.flag]?.points;
 if(!state||!points?.length){walk(s,n,atBuilding(f),dt,2.35);return;}
 const lead=s.people[state.lead],wing=s.people[state.wing];
 const marker=points[state.index];
 const pace=isNight(s)?2.15:2.4;
 if(n!==lead&&securityFree(lead)){
  const aim=aimVector(lead),nearGap=distance(n,lead);
  const flank={x:lead.x-aim.x*.88-aim.y*.34,y:lead.y-aim.y*.88+aim.x*.34};
  if(nearGap>.95||nearGap<.48){
   const point=blocked(s,flank.x,flank.y)?lead:flank;
   if(point!==lead||nearGap>1.05)walk(s,n,point,dt,pace*1.14);
  }
  return;
 }
 const nearWing=wing&&securityFree(wing)&&distance(n,wing)>3.4;
 const gap=distance(n,marker),prior=state.progress;
 if(!prior||gap<prior.distance-.23)state.progress={distance:gap,at:s.time};
 if(gap<.53||blocked(s,marker.x,marker.y)||prior&&s.time-prior.at>8){
  state.index=(state.index+state.sign+points.length)%points.length;state.progress=null;
  return;
 }
 if(!nearWing||distance(n,wing)>6)walk(s,n,marker,dt,nearWing?pace*.53:pace);
}
function settlementSecurityCompanies(s,d){
 if((d.securityCheckAt??0)>s.time)return;
 d.securityCheckAt=s.time+1.1;
 const towns=Object.values(d.towns).filter(t=>t.kind!=='warcamp'&&t.flag&&alive(s.buildings[t.flag]));
 if(!towns.length)return;
 const troops=new Map();
 for(const n of Object.values(s.people)){
  if(!alive(n)||!n.settled||!securityArmed(n)||n.party||n.messenger||n.royalTitle||n.royalDeputy)continue;
  let group=troops.get(n.flag);
  if(!group)troops.set(n.flag,group=[]);
  group.push(n);
 }
 const active=Object.values(d.events).filter(e=>!e.finished);
 for(const t of towns){
  const military=troops.get(t.flag)??[];
  let captain=military.find(n=>isCivicCaptain(n)&&securityFree(n))??military.find(n=>n.id===t.captain&&securityFree(n));
  if(captain)t.captain=captain.id;
  if(!captain){
   military.sort((a,b)=>Number(Boolean(b.unit))-Number(Boolean(a.unit))||a.id.localeCompare(b.id));
   captain=military.find(securityFree);t.captain=captain?.id??null;
  }
  const policy=t.security,alarm=policy?.alarm;
  if(!alarm||alarm.until<=s.time)continue;
  const f=s.buildings[t.flag],lead=alarm.targets.map(id=>securityFoeAt(s,id)).find(o=>alive(o)&&!o.ghost&&!o.offline&&
   distance(o,f)<=SECURITY_THREAT_RADIUS&&military.some(n=>isEnemyOf(s,n,o)));
  if(!lead)continue;
  const targets=alarm.targets.filter(id=>{const o=securityFoeAt(s,id);return alive(o)&&!o.ghost&&!o.offline&&
   distance(o,f)<=SECURITY_THREAT_RADIUS&&distance(o,lead)<12&&military.some(n=>isEnemyOf(s,n,o));});
  const large=targets.length>=SECURITY_LARGE;
  if((large?(policy.musterAt??0):(policy.dispatchAt??0))>s.time)continue;
  // Major calls may use two extra emergency party slots. Existing wars,
  // trade and patrols keep their actors; no remote army is teleported home.
  if(active.length>=(large?6:4)||active.some(e=>e.plan.origin===t.id&&e.securityTargets?.length&&(!large||e.securityKind==='muster')))continue;
  const volunteers=large?Object.values(s.people).filter(n=>n.flag===f.id&&n.familyDefense&&alive(n)&&!n.event&&
    !n.watch&&!n.unit&&!n.party&&!n.messenger&&!n.campDuty&&!n.construction&&distance(n,f)<=SECURITY_THREAT_RADIUS):[];
  const available=[...military.filter(securityFree),...volunteers],reserve=Math.max(2,Math.floor(available.length/4));
  if(available.length-reserve<2||large&&(!captain||!available.includes(captain)))continue;
  const keep=available.filter(n=>n!==captain&&n.watch).sort((a,b)=>(a.watch.post??1e4)-(b.watch.post??1e4)||a.id.localeCompare(b.id)).slice(0,reserve);
  for(const n of available)if(keep.length<reserve&&n!==captain&&!keep.includes(n))keep.push(n);
  const ready=available.filter(n=>!keep.includes(n)).sort((a,b)=>distance(a,alarm)-distance(b,alarm)||a.id.localeCompare(b.id));
  const commanderIndex=ready.indexOf(captain);
  if(large){if(commanderIndex>0){ready.splice(commanderIndex,1);ready.unshift(captain);}}
  else if(commanderIndex>=0&&ready.length>2){ready.splice(commanderIndex,1);ready.push(captain);}
  if(ready.length<2)continue;
  const wanted=large?ready.length:Math.min(6,Math.max(2,targets.length+1+
   Math.floor(hash(s.seed,Math.floor(f.x),Math.floor(f.y),4672+Math.floor(s.time/12))*2)));
  const company=ready.slice(0,wanted);
  const depot=buildingsOf(s,'store',t.flag)[0];
  const cargo={food:Math.max(2,Math.ceil(company.length/2)),water:Math.max(2,Math.ceil(company.length/2))};
  if(!depot||!has(depot.stock,cargo)){policy[large?'musterAt':'dispatchAt']=s.time+4;continue;}
  const e=planEvent(s,t,'patrol',company,{x:alarm.x,y:alarm.y,foe:lead.id,exactCargo:true,cargo});
  if(!e)continue;
  e.securityTargets=targets;e.securityKind=large?'muster':'sortie';
  policy[large?'musterAt':'dispatchAt']=s.time+(large?31:23);
  if(large)eventPoint(s,'watchMuster',captain.x,captain.y,captain.x,captain.y,captain,'muster');
  noteWorld(s,large?'watch.muster':'watch.sortie',{town:t.id,actor:large?captain.id:company[0].id,event:e.plan.id,
   count:company.length,reserve:keep.length,threat:targets.length});
  active.push(e);
 }
}

const advisorApi={canManageFactionJobs,walk,chooseHousing,chooseWork,feed,recruit,releaseDuty,dropBag,buildingsOf,atBuilding,noteWorld,pushReport,isNight,matchingHouseFloor,civicWork,civicEat,talk:citizenExchange};
const civicApi={walk,atBuilding,workPoint,walkToWork,freeAt,price:realmTradePrice,note:noteWorld,talk:citizenExchange};
function peopleTick(s,dt){
 sweepCivicResidents(s,depositDrop);
 if(usesDuels(s))watchAssignments(s);
 const npcs=Object.values(s.people),security=usesDuels(s)?townSecurityData(s):null;
 const yardHands=new Map(Object.values(s.yardWorks??{}).filter(j=>yardHand(s,s.people[j.worker],j)).map(j=>[j.worker,j]));
 if(security&&!Number.isFinite(security.firstSight))security.firstSight=s.time;
 familyChronicle(s,npcs,dt);
 const watch=usesDuels(s)?townPatrolPairs(s,npcs):null;
 let townsByFlag=null,roadsByFlag=null,residentsByFlag=null;
 const townFor=flag=>{
  if(!townsByFlag){
   townsByFlag=new Map();
   for(const t of Object.values(s.director?.towns??{}))if(!townsByFlag.has(t.flag))townsByFlag.set(t.flag,t);
  }
  return townsByFlag.get(flag);
 };
 const vacantRoad=flag=>{
  if(!roadsByFlag){
   roadsByFlag=new Map();
   for(const r of Object.values(s.roadJobs)){
    if(!roadsByFlag.has(r.flag))roadsByFlag.set(r.flag,[]);
    roadsByFlag.get(r.flag).push(r);
   }
  }
  return roadsByFlag.get(flag)?.find(r=>!r.worker&&r.phase!=='complete');
 };
 const countResidents=flag=>{
  if(!residentsByFlag){
   residentsByFlag=new Map();
   for(const n of npcs)if(alive(n)&&!n.child&&(n.home||n.mode==='visiting'))residentsByFlag.set(n.flag,(residentsByFlag.get(n.flag)??0)+1);
  }
  return residentsByFlag.get(flag)??0;
 };
 for(const b of buildingsOf(s,'flag')){
  if(!option(s,'visitorRate')||(b.nextVisitor??0)>s.time)continue;
  const t=b.generated&&townFor(b.id);
  if(b.generated&&(!t||t.kind==='warcamp'))continue;
  const rooms=buildingsOf(s,null,b.id).filter(k=>HOUSING.includes(k.type)&&k.reservedHome==null).reduce((v,a)=>v+BUILD[a.type][3],0);
  const residents=countResidents(b.id);
  if(residents<rooms&&residents<36&&(!t||buildingsOf(s,'store',b.id).some(d=>has(d.stock,{food:3,water:3}))))visitor(s,b,t);
  b.nextVisitor=s.time+rate(s,t?55:8,'visitorRate');
 }
 for(const n of npcs){
  if(s.royalRealms===1&&n.hp>0){
   const gain=advanceCivicLife(s,n);
   if(gain?.promoted)noteWorld(s,'crown.captain_promoted',{person:n.id,town:n.town??n.flag});
   if(n.royalDuty||royalRegimentMemberBusy(s,n))continue;
   if(n.royalDeputy){
    const t=s.director?.towns[n.royalDeputy],flag=t&&s.buildings[t.flag];
    if(!alive(flag)||t.regent!==n.id){delete n.royalDeputy;n.leader=false;}
    else{if(!localBattle(s,n,null,dt)&&distance(n,flag)>2)walk(s,n,flag,dt,2.5);continue;}
   }
  }
  if(n.hp<=0&&n.bodyCarry)releaseDeadBodyLoad(s,n);
  if(n.hp<=0||n.event||n.messenger||n.campDuty)continue;
  if(familyPersonTick(s,n,dt))continue;
  if(s.construction?.[n.construction])continue;
  if(citizenTalking(s,n))continue;
  if(n.answerDoor&&tickDoorAnswer(s,n,dt))continue;
  if(n.mana!=null)n.mana=Math.min(100,n.mana+dt*3.5*option(s,'manaRegen'));
  if(n.party){
   const p=s.players[n.party];
   if(!p||p.offline)continue;
   const i=npcs.filter(a=>a.party===n.party&&alive(a)).indexOf(n),d={x:p.x-(i%3)*.62-1.2,y:p.y+Math.floor(i/3)*.6+.5};
   if(usesDuels(s)&&localBattle(s,n,null,dt))continue;
   if(distance(n,d)>1.15)walk(s,n,d,dt,3.6);npcAttack(s,n);continue;
  }
  const f=s.buildings[n.flag];if(!f||f.hp<=0)continue;
  if(!n.settled){
   const dest=n.dest??=atBuilding(f);
   if(!walk(s,n,dest,dt))continue;
   if(n.welcome<12){
    const marks=buildingsOf(s,null,n.flag).filter(b=>b.type!=='flag');
    n.welcome+=4;const v=marks[Math.floor(n.welcome/4)%marks.length]??f;n.dest=atBuilding(v);continue;
   }
   if(advisorWelcomes(s,n,f))continue;
   const h=chooseHousing(s,n);if(!h||!feed(s,n,f)){
    if(!n.workAt)n.workAt=s.time+20;
    if(s.time<n.workAt)continue;
    n.dest=nearSites(s,n.x,n.y,s.settlementGen>=3?165:s.settlementGen===2?18:3,s.settlementGen).find(q=>sameRealmLand(s,n,q))??dest;n.mode='leaving';
    if(walk(s,n,n.dest,dt))delete s.people[n.id];continue;
   }
   n.home=h.id;n.settled=true;n.mode='resident';n.workAt=0;
   if(n.town){const t=s.director?.towns[n.town];if(t&&!t.roster.includes(n.id))t.roster.push(n.id);}
   log(s,n.name+' moved into town.');continue;
  }
  if((n.town||n.partySettler)&&!(homeOf(s,n)?.hp>0)&&(n.homeSearch??0)<=s.time){
    n.home=chooseHousing(s,n)?.id??null;n.homeSearch=s.time+(n.partySettler?8:38);
  }
  if(usesDuels(s)&&n.watchRecruit&&trainTownWatch(s,n,f,dt))continue;
  if(usesDuels(s))securitySight(s,n,f,townFor(f.id),dt);
  if(usesDuels(s)&&n.watch){n.bed=false;watchPatrol(s,n,f,dt,watch);continue;}
  if(usesDuels(s)&&n.unit&&answerSecurityCall(s,n,dt))continue;

  const b=s.buildings[n.job],order=s.markets[n.job],urgent=order && (order.runner===n.id||order.abort&&own(order.errands,n.id));
  if(n.unit){n.bed=false;soldier(s,n,dt);continue;}
  // Meals still come due when a stall proprietor or shopper is on an
  // errand. Prefer purchased supplies; the depot is the fallback.
  const mealBlocked=s.localDialogue&&!isNight(s)&&n.mealUntil<s.time&&!civicEat(s,n)&&!feed(s,n,f);
  if(s.localDialogue&&tickCivicResident(s,n,f,b,dt,{...civicApi,urgent}))continue;
  if(advisorTick(s,n,f,dt,advisorApi))continue;
  if(n.town&&s.directed&&!s.localDialogue&&!n.party&&!isNight(s)&&townLeisure(s,n,dt))continue;
  if(isNight(s)&&!urgent){
   const h=homeOf(s,n);if(n.leisure){n.leisure=null;n.socialAt=s.time+30;}if(h?.hp>0&&walk(s,n,s.directed?bedPoint(s,n,h):h,dt,2.7)){n.bed=true;n.inside=h.id;}
   else if(!(h?.hp>0)&&n.partySettler)walk(s,n,atBuilding(f),dt);
   continue;
  }
  if(n.bed){n.bed=false;if(!s.directed)n.inside=null;}
  if(!urgent&&yardHands.get(n.id)?.flag===n.flag)continue;
  if(mealBlocked||!s.localDialogue&&n.mealUntil<s.time&&!feed(s,n,f)){
   const h=homeOf(s,n);if(h?.hp>0)walk(s,n,atBuilding(h),dt);else if(n.partySettler)walk(s,n,atBuilding(f),dt);continue;
  }
  if(n.customJob){plantingWork(s,n,dt);continue;}
  if(s.retribution&&!f.generated&&b?.type==='builder'){
   const assigned=Object.values(s.construction??{}).some(j=>j.worker===n.id)||Object.values(s.roadJobs).some(j=>j.worker===n.id&&j.phase!=='complete');
   if(!assigned)walk(s,n,atBuilding(b),dt,2.45);
   continue;
  }
  if(n.task?.kind==='road'){
   if(s.retribution&&!f.generated){const old=s.roadJobs[n.task.id];if(old?.worker===n.id)old.worker=null;n.task=null;}
   else{
   const r=s.roadJobs[n.task.id];if(r&&r.phase!=='complete'){roadWork(s,n,r,dt);continue;}n.task=null;
   }
  }
  if(n.job&&(!b||b.hp<=0))n.job=null;
  if(!n.job){
   const r=vacantRoad(n.flag);
   if(r&&!n.partySettler&&(!s.retribution||f.generated)){r.worker=n.id;n.task={kind:'road',id:r.id};roadWork(s,n,r,dt);continue;}
   if((!s.directed||f.generated)&&!n.partySettler)n.job=chooseWork(s,n)?.id??null;
   else if(!n.leader){walk(s,n,atBuilding(f),dt);if(!n.askedJob&&distance(n,f)<2){n.askedJob=true;pushReport(s,n.name,'I’m looking for work. What job should I take?', 'dialogue',{person:n.id,town:f.id});}}
  }else if(b){
   const r=vacantRoad(n.flag);
   if(r&&(!s.retribution||f.generated)&&b.type!=='market'&&!(b.type==='smith'&&b.queue?.length)&&!count(n.pack)&&!n.task&&!n.inside){
    r.worker=n.id;n.task={kind:'road',id:r.id};roadWork(s,n,r,dt);continue;
   }
   if(b.type==='lumber')forester(s,n,b,dt);
   else if(b.type==='mine')miner(s,n,b,dt);
   else if(b.type==='gatherer')provisioner(s,n,b,dt);
   else if(b.type==='store'||b.type==='bank')hauler(s,n,b,dt,b.type==='bank');
   else if(b.type==='market')marketWorker(s,n,b,dt);
   else if(b.type==='smith')smithWork(s,n,b,dt);
   else if(b.type==='school'){
    n.bed=false;
    if(walk(s,n,schoolRoomPoint(b,-1),dt,2.65)&&n.inside===b.id){
     const pupils=Object.values(s.people).filter(p=>alive(p)&&p.child&&p.inside===b.id);
     const pupil=nearest(pupils,n);
     if(pupil)aimToward(n,pupil.x-n.x,pupil.y-n.y);
     const day=Math.floor(realmCalendarTime(s)/DAY);
     if(pupil&&n.taughtDay!==day){n.taughtDay=day;civicWork(s,n);}
    }
   }
   else if(industryStation(b.type))industryWorker(s,n,b,dt);
   else if(s.directed&&['barracks','range','university'].includes(b.type))walkToWork(s,n,b,dt);
  }
 }
}
const hostileCarnivores=new Set(['wolf','spider','manticore','raptor']);
const hostilePrey=new Set(['tusker','raptor','wolf']);
function hostileDiet(e){
 return e.wild==='slime'?'contact':hostileCarnivores.has(e.wild)?'meat':e.wild==='crawler'?'minerals':'fruit';
}
function nibbleSupplies(s,e,source=e.pack){
 let used=false;
 for(const [kind,restore] of [['water',36],['food',32]]){
  if(e[kind]>73||(source?.[kind]??0)<1)continue;
  add(source,kind,-1);e[kind]=Math.min(100,e[kind]+restore);used=true;
 }
 if(used)e.nextMeal=s.time+1.5;
 return used;
}
const meatLeft=d=>d?.corpse?.meat??(d?.wildPrey?d.pack.food??0:0);
function hostileCorpse(s,e,r){
 return nearest(Object.values(s.drops).filter(d=>meatLeft(d)>0&&corpseOnGround(d)&&!d.reserved&&
  distance(d,e)<=r&&matchingHouseFloor(d,e)&&(d.inside??null)===(e.inside??null)),e);
}
function eatCarcass(s,e,d){
 if(meatLeft(d)<=0)return false;
 if(d.corpse){d.corpse.meat--;removeSpentCorpse(s,d);}else{
  add(d.pack,'food',-1);if(!count(d.pack))delete s.drops[d.id];
 }
 e.food=Math.min(100,e.food+32);e.nextMeal=s.time+1.5;return true;
}
function drinkablePool(s,x,y){
 const t=terrain(s,x,y);return t!=='ocean'&&!marineWaterAt(s,x,y,t)&&waterAt(s,x,y)>=1;
}
function hostileEatAtContact(s,e){
 const body=hostileCorpse(s,e,.84);
 if(body&&e.food<74)eatCarcass(s,e,body);
 const x=Math.floor(e.x),y=Math.floor(e.y);
 if(e.water<74&&drinkablePool(s,x,y)){harvest(s,e,cellKey(x,y),'scoop');nibbleSupplies(s,e);}
}
function hostileMetabolism(s,e,dt){
 if(e.dead||e.hp<=0)return;
 const elapsed=dt/realmClockPace(s),hunger=option(s,'hunger'),thirst=option(s,'thirst');
 e.food=Math.max(0,(e.food??100)-elapsed*(e.wild==='slime'?.115:.245)*hunger);
 e.water=Math.max(0,(e.water??100)-elapsed*(e.wild==='slime'?.15:.335)*thirst);
 if((e.nextMeal??0)<=s.time&&(e.food<=73||e.water<=73)){
  if(!nibbleSupplies(s,e)&&e.wild==='slime')hostileEatAtContact(s,e);
 }
 const pressure=Number(e.food<=0&&hunger>0)+Number(e.water<=0&&thirst>0);
 if(!pressure)return;
 e.hp=Math.max(0,e.hp-elapsed*pressure*.6*option(s,'starvationDamage'));
 if(e.hp>0)return;
 e.dead=true;e.wildFellDay=realmCalendarTime(s)/DAY;e.frontierNeed=null;e.combat=null;e.guardHeld=false;
 leaveHostileBody(s,e,false);
 if(Object.values(s.players).some(p=>!p.offline&&distance(p,e)<18))log(s,e.creature+(e.water<=0?' died of thirst.':' starved.'));
}
function shareBandRations(s,e){
 if(!e.bandId||e.camp||e.event)return;
 const band=s.hostileBands?.[e.bandId];
 if(e.bandJob!=='forager'&&!band?.foragers?.includes(e.id))return;
 for(const id of band?.members??[]){
  const peer=s.foes[id];
  if(peer===e||!peer?.hp||peer.bandId!==e.bandId||distance(e,peer)>1.9)continue;
  for(const k of ['water','food'])if(e[k]>62&&(e.pack[k]??0)>0&&peer[k]<63&&!(peer.pack[k]>0))shift(e.pack,peer.pack,k,1);
 }
}
function hostileNeeds(s,e,dt,collect=false){
 const diet=hostileDiet(e);
 if(diet==='contact')return false;
 const hungry=e.food<46,thirsty=e.water<50;
 const band=collect&&!e.camp&&!e.event?s.hostileBands?.[e.bandId]:null;
 const forager=band&&!band.clash?band.foragers?.indexOf(e.id)??-1:-1;
 const reserve=forager>=0&&!hungry&&!thirsty;
 const wantFood=hungry||reserve&&(e.pack?.food??0)<2,wantWater=thirsty||reserve&&(e.pack?.water??0)<2;
 if(!wantFood&&!wantWater){e.frontierNeed=null;return false;}
 let goal=e.frontierNeed;
 if(goal&&(goal.kind==='food'?!wantFood:!wantWater)){e.frontierNeed=null;goal=null;}
 if(goal&&(s.time>=goal.until||goal.stock&&!(s.buildings[goal.stock]?.stock?.[goal.kind]>0)||goal.kind==='water'&&!goal.stock&&!drinkablePool(s,Math.floor(goal.x),Math.floor(goal.y))||
  goal.pile&&!meatLeft(s.drops[goal.pile]))){
  e.frontierNeed=null;goal=null;
 }
 if(!goal&&(e.nextNeedSearch??0)<=s.time){
  const q={x:Math.floor(e.x)+.5,y:Math.floor(e.y)+.5};
  e.nextNeedSearch=s.time+3+hash(s.seed,Math.floor(e.x),Math.floor(e.y),2291)*3;
  const waterFirst=reserve?forager===1:thirsty&&(!hungry||e.water<=e.food+8);
  const order=waterFirst?['water','food']:['food','water'];
  const access=e.warKind?(e.flag??'wild-hostile'):null;
  for(const kind of order){
   if(kind==='water'&&!wantWater||kind==='food'&&!wantFood)continue;
   let source=null;
   if(e.flag){
    const depot=buildingsOf(s,'store',e.flag).find(b=>(b.stock[kind]??0)>0);
    const at=depot&&atBuilding(depot);
    if(at&&distance(e,at)<21)source={...at,stock:depot.id};
   }
   if(!source&&kind==='water'){
    source=nearNode(s,q,'water',15,null,access,null,(_point,x,y)=>drinkablePool(s,x,y));
    if(source){
     const {x,y}=source,candidates=[[0,-1],[1,0],[0,1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]]
      .map(([dx,dy])=>({x:x+dx,y:y+dy})).filter(p=>!blocked(s,p.x,p.y)&&!wetPlacementTile(s,p.x,p.y)&&sameRealmLand(s,e,p));
     const approach=nearest(candidates,e);
     if(approach)source={...source,approach};else if(distance(e,source)>1.45)source=null;
    }
   }else if(!source&&kind==='food'){
    if(diet==='meat'){
     const carcass=hostileCorpse(s,e,14);if(carcass)source={x:carcass.x,y:carcass.y,pile:carcass.id};
    }else source=nearNode(s,q,diet==='minerals'?'stone':'bush',13,null,access,'food');
   }
   if(source){goal=e.frontierNeed={...source,kind,until:s.time+(reserve?12:25),...(reserve?{provision:true}:{})};break;}
  }

 }
 if(!goal)return false;
 const at=goal.approach??goal;
 if(distance(e,goal)>(goal.approach?1.59:1.25)){walk(s,e,at,dt,2.35);return true;}
 if((e.nextMeal??0)>s.time)return true;
 const key=cellKey(Math.floor(goal.x),Math.floor(goal.y));
 let success=false;
 if(goal.stock){
  const b=s.buildings[goal.stock];if(b?.hp>0&&(b.stock[goal.kind]??0)>0){shift(b.stock,e.pack,goal.kind,1);success=nibbleSupplies(s,e);}
 }else if(goal.pile){
  const pile=s.drops[goal.pile];
  success=!!pile&&eatCarcass(s,e,pile);
 }else if(goal.kind==='water'){
  if(drinkablePool(s,Math.floor(goal.x),Math.floor(goal.y))&&!harvest(s,e,key,'scoop')){success=true;nibbleSupplies(s,e);}
 }else if(diet==='minerals'){
  const prior=e.pack.stone??0;if(!harvest(s,e,key,'stone')&&(e.pack.stone??0)>prior){
   add(e.pack,'stone',-1);e.food=Math.min(100,e.food+32);e.nextMeal=s.time+1.5;success=true;
  }
 }else if(!harvest(s,e,key,'food')){success=true;nibbleSupplies(s,e);}
 if(success&&goal.provision)eventPoint(s,'gather',e.x,e.y,goal.x,goal.y,e,'gather',false,goal.kind==='water'?'water':'foliage');
 if(success&&goal.provision)e.nextNeedSearch=Math.max(e.nextNeedSearch??0,s.time+2.8);
 e.frontierNeed=null;
 if(!success)e.nextNeedSearch=s.time+2;
 return true;
}
function foesTick(s,dt){
 const rankAudit=(s.hostileRankAt??-Infinity)<=s.time;
 if(rankAudit){
  s.hostileRankAt=s.time+2;
  for(const e of Object.values(s.foes))if(alive(e)){
   growHostileRank(s,e);
   if(!hostileVeteran(e))continue;
   if(promoteVeteranOrc(s,e))noteWorld(s,'orc.veteran_chieftain',{id:e.id,camp:e.camp??null,band:e.bandId??null});
   const hometown=s.director?.towns[e.camp],band=s.hostileBands?.[e.bandId];
   const chief=hometown?.roster?.map(id=>s.foes[id]).find(n=>alive(n)&&n.chieftain)??(!hometown&&band?.members?.map(id=>s.foes[id]).find(n=>alive(n)&&n.bandId===band.id&&n.chieftain));
   const superior=chief&&chief!==e?chief.id:null;
   if(superior&&e.eliteUnder!==superior){e.eliteUnder=superior;noteWorld(s,'hostile.elite',{id:e.id,chief:superior});}
   else if(!superior&&e.eliteUnder)delete e.eliteUnder;
  }
 }
 if(realmWildHostiles(s)){
  advanceWildAlphaPacks(s,n=>nearCombat(s,n.x,n.y,13));
  for(const e of Object.values(s.foes))hostileMetabolism(s,e,dt);
  advanceWildWarbands(s,n=>nearCombat(s,n.x,n.y,23),message=>log(s,message));
  goblinRaidAudit(s);
 }
 if(usesDuels(s)){duelFoes(s,dt);return;}
 for(const e of Object.values(s.foes)){
  if(e.dead)continue;
  if(e.event&&stewardData(s).events[e.event]?.stage!=='resolve')continue;
  const target=nearest([...Object.values(s.players),...Object.values(s.people).filter(n=>n.unit||n.party)].filter(p=>p.hp>0&&!p.bed&&(!p.role||!p.inside)&&distance(p,e)<5.8),e);
  if(!target){if(distance(e,{x:e.x0,y:e.y0})>.6)walk(s,e,{x:e.x0,y:e.y0},dt,2.1);continue;}
  const tower=s.buildings[target.inside],d=tower?.type==='tower'&&tower.hp>0?tower:target;
  const style=e.tier===1?'melee':e.tier===2?'ranged':'magic';
  const w={damage:5+e.tier*2,line:style,stat:'strength',range:e.tier===1?.85:e.tier===2?4.8:5.5};
  if(distance(e,d)>(d.radius??0)+w.range){walk(s,e,d,dt,2.65);continue;}
  if(e.nextHit>s.time)continue;
  e.nextHit=s.time+(e.tier===1?1.3:1.6)*option(s,'attackRecovery');
  if(style==='melee'&&d!==target)towerHit(s,d,(w.damage+2)*damageScale(s,w));else launch(s,e,target,w,'enemy');

 }
}
function refreshEntities(s,p){
 const [cx,cy]=chunkAt(p.x,p.y);
 for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++){
  const q=sitesFor(s,x,y,s.settlementGen);if(q&&distance(p,q)<14)touchSite(s,q);
  const roll=hash(s.seed,x,y,75),id='w'+cellKey(x,y),ex=x*SIDE+8.5,ey=y*SIDE+8.5,t=terrain(s,Math.floor(ex),Math.floor(ey));
  if(!realmWildHostiles(s)&&Math.abs(x)+Math.abs(y)>1&&!q&&roll>.52&&t!=='ocean'&&!sector(s,ex,ey)&&distance(p,{x:ex,y:ey})<23)enemy(s,id,ex,ey,roll>.93?3:roll>.72?2:1);
 }
 if(realmWildHostiles(s))scoutWildPacks(s,p,blocked,(id,q)=>enemy(s,id,q.x,q.y,1));
 const quests=Object.values(p.quests);
 let successors;
 for(const q of quests){
  const flag=hubHandoffFlag(s,q);
  // Only scan residents once, and only when a pending quest actually needs someone.
  if(flag&&!successors)successors=hubSuccessors(s);
  refreshHubGiver(s,p,q,flag,successors);
  if(q.state==='active'&&q.kind==='scout'&&!q.visited&&distance(p,q.target)<1.6){q.visited=true;log(s,'Survey recorded. Return to the quest giver.');}
 }
}
// Consume each input segment exactly once, alongside substeps instead of after a full combat tick.
function moveDuringBattle(s,p,path,budget){
 let i=0,offset=0,used=0;
 return {
  get used(){return used;},
  next(ms){
   while(ms>1e-6&&used+1e-6<budget&&i<path.length&&p.hp>0){
    const [x,y,n,sprint]=path[i],remain=n-offset,part=Math.min(remain,ms,budget-used);
    replayRealmMotion(s,p,[[x,y,part,sprint]]);
    offset+=part;used+=part;ms-=part;
    if(n-offset<=1e-6){i++;offset=0;}
   }
  }
 };
}
export function advanceRealmCombatMotion(s,seconds,active,role,path,budget){
 const p=s.players[role],moves=moveDuringBattle(s,p,p.rest?[]:path,budget);
 advanceRealm(s,seconds*REALM_PLAY_RATE,active,false,moves);
 if(p.hp>0)moves.next(budget-moves.used);
 return moves.used;
}
export function advanceRealm(s,seconds,active=[1,2],frameDriven=false,moves=null){
 if(s.goblinBands===1)registerGoblinBandEvents(s,(kind,details)=>goblinBandJournal(s,kind,details));
 const cargoBefore=cargoStoreSnapshot(s);
 beginBuildingQueries(s);
 try{
 for(let left=Math.max(0,seconds);left>1e-6;){
  const dt=Math.min(.2,left),start=s.time;left-=dt;
  const duels=usesDuels(s),f=duels?fieldCombat(s):null,pending=f?.actors.filter(n=>n.combat);
  if(duels&&(moves||s.shots.length||pending.length)){
   for(let tick=0;tick+.000001<dt;){
    let slice=Math.min(.045,dt-tick);
    const now=start+tick;
    // Land on a scheduled strike rather than resolving on a later physics step.
    for(const n of pending){
     const at=n.combat?.hitAt;
     if(at>now+1e-8&&at<now+slice)slice=at-now;
    }
    tick+=slice;s.time=start+tick;
    moves?.next(slice*1000/REALM_PLAY_RATE);duelProjectiles(s,slice);finishDuelAttacks(s,pending);
   }
  }
  s.time=start+dt;
  dynastyAging(s);
  settleOldCorpses(s);
  // Resolve delayed visual transitions once, not on every renderer frame.
  if((s.resourceMaturesAfter??0)<=s.time){
   s.resourceMaturesAfter=s.time+.6;
   for(const [k,n] of Object.entries(s.nodes)){
    if(n.kind==='sapling'&&n.ready<=s.time){s.nodes[k]={kind:'tree',ready:0};bumpMap(s);}
    else if(n.kind==='stump'&&n.regrows&&n.ready<=s.time){
     const [x,y]=k.split(',').map(Number),grown=resourceNodeAt(s,x,y,{raw:true});
     if(grown?.kind==='tree'){s.nodes[k]=grown;bumpMap(s);}
    }
   }
  }
  for(const i of active){
   const p=s.players[i];if(!p)continue;
   const strideX=p.x,strideY=p.y;
   if(p.rest)checkHeroRest(s,p,dt);
   if(!frameDriven&&p.hp>0&&!p.rest&&p.goal&&walk(s,p,p.goal,dt,5.2)){
    p.goal=null;
    if(p.task){const result=applyRealm(s,i,p.task);if(!result.ok)log(s,result.message);p.task=null;}
   }
   if(p.hp>0){
    if(p.x!==strideX||p.y!==strideY)noteRealmStride(s,p,false);
    recoverRealmStamina(s,p,start,dt);
    const company=(specialBuff(p,'companyRegen')||specialBuff(p,'companyMend'))&&treeCompany(s,p,6).length>0;
    p.mana=Math.min(100,p.mana+4*dt*option(s,'manaRegen')*(1+specialBuff(p,'manaRegen')+(p.mana<30?specialBuff(p,'manaLow'):0)+(company?specialBuff(p,'companyRegen'):0)+(p.inside?specialBuff(p,'indoorMana'):0)+(p.buffs?.arcane>s.time?specialBuff(p,'arcaneMana'):0))*(p.buffs?.treeSpring>s.time?3:1));
    const mend=((p.lastHurt??-Infinity)+5<s.time&&p.food>40&&p.water>40?specialBuff(p,'mend')+(company?specialBuff(p,'companyMend'):0):0)+(p.rest?.settled?specialBuff(p,'bedHeal'):0);
    if(mend)p.hp=Math.min(maxHealth(s,p),p.hp+mend*dt);
    const need=(p.stats.endurance>=4?.8:1)*(p.buffs?.treeMarch>s.time?.5:1)*(1-(p.rest?.settled?specialBuff(p,'bedNeed'):0));
    const elapsed=dt/realmClockPace(s);
    const hunger=option(s,'hunger'),thirst=option(s,'thirst');
    p.food=Math.max(0,p.food-elapsed*.053*need*hunger*(1-specialBuff(p,'hunger')-(p.food<30?specialBuff(p,'lowFood'):0)));p.water=Math.max(0,p.water-elapsed*.077*need*thirst*(1-specialBuff(p,'thirst')-(p.water<30?specialBuff(p,'lowWater'):0)-(p.sprinting?specialBuff(p,'runThirst'):0)));
    if(!p.food&&hunger>0||!p.water&&thirst>0)p.hp=Math.max(0,p.hp-elapsed*.35*option(s,'starvationDamage')*(1-specialBuff(p,'starvation')));
   }
   if(p.hp<=0){releaseDeadBodyLoad(s,p);p.goal=null;p.task=null;p.guardHeld=false;delete p.rest;continue;}
   reveal(s,p);
   if((p.nextRefresh??0)<=s.time){refreshEntities(s,p);p.nextRefresh=s.time+1;}
  }

  constructionTick(s,dt,active);yardClutterTick(s,dt);peopleTick(s,dt);foesTick(s,dt);
  updateMeadowGrass(s);
  if(duels)combatStamina(s,dt,f.actors);else projectiles(s,dt);
  if(s.directed){
   if(s.waterCycle&&s.time+1e-7>=Math.min(s.waterCycle.next,s.localDialogue&&s.settlementGen>=3?(s.waterCycle.riverAt??0):Infinity))advanceOceanCycle(s,active,realmClimate(s));
   noticeVoxelSources(s,active);
   if(s.waterFlowPace===2)advanceLiquidWindow(s,start,active,()=>realmClimate(s));
   else{
    tickVoxelTerrain(s);
    if(s.waterCycle&&(!s.waterWaves||s.time+1e-7>=s.waterWaves.next))advanceVoxelWaves(s,active,realmClimate(s));
   }
   directedTick(s,dt,active);
  }
  dynastyFinishFalls(s);
  if(s.fx.length)s.fx=s.fx.filter(e=>e.t+1>s.time);
  if(duels)battleFields.delete(s);
 }
 }finally{cargoStoreFinish(s,cargoBefore);endBuildingQueries(s);battleFields.delete(s);}
 return s;
}
const msg=(ok,message)=>({ok,message});

export const RESIDENT_GIFT_ITEMS=Object.freeze(['food','water','wood','fiber','gold']);
const NPC_QUEST_FAVOR=30, ROYAL_REQUEST_FAVOR=15;
function residentFavorEntry(p,n){
 const k=typeof n==='string'?n:n?.id;
 return typeof k==='string'&&p?.residentFavor&&own(p.residentFavor,k)?p.residentFavor[k]:null;
}
export function residentFavor(p,n){
 const favor=residentFavorEntry(p,n)?.favor;
 return Number.isFinite(favor)?clamp(favor,0,100):0;
}
export function residentGiftReadyAt(p,n){
 const ready=residentFavorEntry(p,n)?.giftAt;
 return Number.isFinite(ready)?ready:0;
}
function awardResidentFavor(s,p,n,amount,source,item){
 const previous=residentFavor(p,n);
 if(source==='quest'&&previous<35)amount+=specialBuff(p,'lowFavorQuest');
 if(source==='gift')amount+=(previous<25?specialBuff(p,'lowFavorGift'):0)+(['wood','fiber'].includes(item)?specialBuff(p,'supplyGift'):0);
 const favor=clamp(previous+amount,0,100),ledger=p.residentFavor??={};
 // Define an own key even for names shared with Object.prototype.
 const entry={favor,...(source==='gift'?{giftAt:s.time+realmDayLength(s)}:
  {giftAt:residentGiftReadyAt(p,n)})};
 Object.defineProperty(ledger,n.id,{value:entry,configurable:true,writable:true,enumerable:true});
 if(s.directed)noteWorld(s,'resident.favor',{hero:p.id,person:n.id,town:n.town??n.flag??null,source,favor,
  ...(item?{item}:{})});
 return favor;
}
function residentGift(s,p,n,item){
 if(p.ghost||p.offline||n.mode==='leaving'||n.messenger)return msg(false,'They cannot accept a personal gift right now.');
 if(!RESIDENT_GIFT_ITEMS.includes(item))return msg(false,'Choose a personal gift from your pack.');
 if(residentGiftReadyAt(p,n)>s.time)return msg(false,'They have already accepted a gift from you today.');
 const before=residentFavor(p,n);if(before>=100)return msg(false,'You already have their full trust.');
 if(!has(p.pack,{[item]:1}))return msg(false,'Keep one '+display(item).toLowerCase()+' in your own pack.');
 // Gifts become personal belongings, never settlement haul stock that
 // would be returned to the player via a storehouse when a worker quits.
 const goods=item==='gold'?((n.civic??={}).purse??={}):(n.householdGoods??={});
 shift(p.pack,goods,item,1);
 const favor=awardResidentFavor(s,p,n,(item===persona(s,n).trade?18+specialBuff(p,'favoriteGift'):12)+specialBuff(p,'gift'),'gift',item);
 return msg(true,n.name+' appreciated the gift. Favor '+favor+'/100 (+'+(favor-before)+').');
}
function residentDuty(s,n,job){
 if(n.leader)return 'I’m responsible for this settlement. I won’t leave it behind.';
 if(n.unit||n.watch)return 'I’m sworn to guard this settlement.';
 if(n.advisor)return 'The settlement needs its advisor. Relieve me of that post first.';
 if(n.messenger||n.event||n.campDuty)return 'I can’t leave while I’m on an assignment.';
 if(n.combat)return 'We can speak about travelling when we’re out of danger.';
 if(n.civicStall||n.civic?.tavernCargo||count(n.civic?.bankCargo??{})||n.industryCargo)
  return 'I must finish my work and return the goods I’m carrying.';
 if(Object.values(s.markets??{}).some(o=>!['done','cancelled'].includes(o.phase)&&
    (o.runner===n.id||own(o.errands??{},n.id))))return 'I’m committed to a caravan order.';
 if([...Object.values(s.construction??{}),...Object.values(s.roadJobs??{})].some(j=>j.phase!=='complete'&&
    (j.worker===n.id||j.haul?.courier===n.id)))return 'I’m committed to a construction or road order.';
 if(job?.type==='smith'&&job.queue?.length)return 'I must fulfill my smithing orders first.';
 if(job?.type==='tavern'&&Object.values(job.tavernGuests??{}).some(until=>until>s.time))
  return 'The inn still has guests to look after.';
 return null;
}
export function residentPartyReadiness(s,p,n){
 const favor=residentFavor(p,n),job=s.buildings[n?.job],ownParty=n?.party===p?.role;
 const employed=job?.hp>0||!!n?.customJob||!!n?.civicVocation;
 const required=employed?65:30;
 const result=reason=>({ok:!reason,favor,required,reason,employed});
 if(n?.child)return result('Children stay with their family.');
 if(!p||p.hp<=0||p.ghost||p.offline||!n||n.hp<=0||(!n.settled&&!ownParty)||n.mode==='leaving'||
    (p.inside??null)!==(n.inside??null)||!matchingHouseFloor(p,n)||distance(p,n)>2.2)
  return result('Ask a nearby resident on the same floor.');
 if(n.party&&!ownParty)return result('I already travel with another adventurer.');
 if(ownParty)return result(null);
 const duty=residentDuty(s,n,job);if(duty)return result(duty);
 if(Object.values(s.people).filter(x=>x.party===p.role&&alive(x)).length>=4)return result('Your party already has four companions.');
 if(favor<required)return result(employed
  ?'I’m not ready to leave my work behind. Favor '+favor+'/'+required+' needed.'
  :'I don’t know you well enough to travel together. Favor '+favor+'/'+required+' needed.');
 return result(null);
}

// A life belongs to the character, not the co-op seat. The existing seat
// retains its invitations, permissions, banner claims and campaign identity.
// A seat ID survives succession; a family identity does not. Preserve the
// person's identity when an advisor or adult child moves to the player seat.
const FAMILY_TRUST=65,FAMILY_ADULT_DAYS=7,FAMILY_MAX_CHILDREN=3;
function familyHash(id){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function familyIdentity(n){return n.familyIdentity??(n.role?n.id+'@'+(n.life??0):n.id);}
export function realmGender(s,n){
 if(!n||n.wild==='slime'||oozeType(n))return null;
 const base=validateHumanAppearance(n.appearance);
 return base?.gender??(n.gender==='male'||n.gender==='female'?n.gender:(familyHash(familyIdentity(n))^(s.seed>>>0))&1?'female':'male');
}
function familyAdults(s,a,b){
 return a!==b&&alive(a)&&alive(b)&&!a.child&&!b.child&&!a.creature&&!b.creature&&
  !a.ghost&&!b.ghost&&!a.offline&&!b.offline&&!a.parents?.includes(familyIdentity(b))&&!b.parents?.includes(familyIdentity(a))&&
  !a.parents?.some(parent=>b.parents?.includes(parent))&&realmGender(s,a)!==realmGender(s,b);
}
function familyBond(a,b){return !!a&&!!b&&a.spouse===familyIdentity(b)&&b.spouse===familyIdentity(a);}
function familyMember(s,id){
 return id&&(Object.values(s.players).find(p=>familyIdentity(p)===id)??s.people[id]);
}
function familyDay(s){return Math.floor(realmCalendarTime(s)/DAY);}
function familyBed(s,a,b){
 if(a.role&&b.role){
  for(const id of new Set([a.home,b.home])){
   const h=s.buildings[id];
   if(!alive(h)||!HOUSING.includes(h.type)||h.publicBeds||!houseSpec(s,h)||
    !architectureBed({...h,familyCot:true},0,houseSpec(s,h))||(!ownsProperty(s,a,h)&&!ownsProperty(s,b,h))||
    (h.reservedHome!=null&&h.reservedHome!==a.role&&h.reservedHome!==b.role))continue;
   if(Object.values(s.people).some(n=>!n.child&&alive(n)&&n.home===id))continue;
   if(Object.values(s.players).some(n=>alive(n)&&n!==a&&n!==b&&(n.home===id||n.rest?.house===id)))continue;
   return h;
  }
  return null;
 }
 const hero=a.role?a:b.role?b:null,person=a.role?b:a;
 const choices=[hero?.home,person.home,b.home];
 for(const id of choices){
  const h=s.buildings[id];if(!alive(h)||!HOUSING.includes(h.type)||!houseSpec(s,h)||!architectureBed({...h,familyCot:true},0,houseSpec(s,h)))continue;
  if(hero&&!ownsProperty(s,hero,h)&&person.home!==h.id)continue;
  if(!hero&&a.flag!==h.flag&&b.flag!==h.flag)continue;
  if(Object.values(s.people).some(n=>!n.child&&alive(n)&&n!==a&&n!==b&&n.home===h.id))continue;
  if(Object.values(s.players).some(n=>alive(n)&&n!==a&&n!==b&&(n.home===h.id||n.rest?.house===h.id)))continue;
  return h;
 }
 return null;
}
export function sharedHeroHome(s,p,b){
 if(!s.social&&s.socialView?.spouse!=null)return !!(b?.hp&&s.socialView.sharedHome===b.id);
 const partner=familyMember(s,p?.spouse);
 return !!(b?.hp&&p?.role>=2&&partner?.role>=2&&alive(partner)&&familyBond(p,partner)&&familyBed(s,p,partner)?.id===b.id);
}
function familyBedPoint(s,h){
 const cot=architectureBed(h,0,houseSpec(s,h));return roomWorld(h,cot.x,cot.y);
}
function familyMarry(s,a,b){
 const h=familyBed(s,a,b);
 a.spouse=familyIdentity(b);b.spouse=familyIdentity(a);
 for(const n of [a,b]){
  if(n.court)delete n.court;
  if(h){h.familyCot=true;n.home=h.id;if(n.role&&ownsProperty(s,n,h))h.reservedHome=n.role;}
 }
 log(s,(a.name??'The wayfarer')+' and '+(b.name??'the wayfarer')+' were married.');
 dynastyRemember(s,a);dynastyRemember(s,b);
 noteWorld(s,'family.marriage',{first:a.spouse,second:b.spouse,home:h?.id??null});
}
function familyAvailable(s,n){
 return alive(n)&&!n.child&&!n.creature&&!n.offline&&!n.ghost&&!n.event&&!n.messenger&&!n.campDuty&&!n.unit&&!n.watch&&!n.watchRecruit&&!n.party&&!n.combat&&!n.leader&&!n.advisor&&
  !n.construction&&!n.civicStall&&!count(n.civic?.bankCargo??{})&&!n.civic?.tavernCargo&&!n.industryCargo&&!n.answerDoor&&!n.sheltering&&!n.familyDefense&&
  (n.role||n.settled&&n.mode!=='leaving');
}
function familyLocal(s,n){return s.localDialogue&&s.directed&&s.settlementGen>=3&&n;}
export function familyOptions(s,p,n){
 if(!familyLocal(s,n)||n.child||n.creature)return null;
 const partner=familyMember(s,n.spouse),heroPartner=familyMember(s,p.spouse),married=familyBond(p,n);
 const free=familyAdults(s,p,n)&&!alive(partner)&&!alive(heroPartner),favor=residentFavor(p,n),attracted=free&&favor>=FAMILY_TRUST;
 return {gender:realmGender(s,n),canAskChild:married&&s.dynasty===1,courting:n.court?.to===familyIdentity(p),married,partner:alive(partner)?partner.name??'the wayfarer':null,attracted,
  free,favor,required:FAMILY_TRUST};
}
function familyPlayerChoice(s,p,n,a){
 const info=familyOptions(s,p,n);
 if(!info||!info.attracted||!familyAvailable(s,n)||!familyAvailable(s,p))
  return msg(false,'You both need to be available, unattached adults, and at least 65 favor is needed.');
 if(a.choice==='court'){
  if(n.court?.to===familyIdentity(p))return msg(false,'You are already courting.');
  if(n.court)return msg(false,'I’m already courting someone else.');
  n.court={to:familyIdentity(p),since:familyDay(s)};
  return msg(true,'I feel the same. Let’s spend some time courting before we decide to marry.');
 }
 if(n.court?.to!==familyIdentity(p)||familyDay(s)<=n.court.since)
  return msg(false,'Court for at least one realm day before proposing.');
 familyMarry(s,p,n);
 return msg(true,'Yes. Find us a private bed if we don’t have one, and we can share it at night.');
}
function familyHeirName(s,child){
 const names=realmGender(s,child)==='female'?['Alda','Mira','Nessa','Talia','Elin','Sera']:['Aren','Rowan','Iven','Toren','Bram','Finn'];
 return names[familyHash(child.id+s.seed)%names.length];
}
function familyBirth(s,mother,father,h,day){
 const id=next(s,'child:'),bed=familyBedPoint(s,h),{u,v}=roomLocal(h,bed.x,bed.y),pt=roomWorld(h,u+.19,v+.33);
 const n={...actor(id,pt.x,pt.y),flag:h.flag,town:mother.town??father.town,home:h.id,inside:h.id,houseHeight:0,
  child:true,bornDay:day,parents:[familyIdentity(mother),familyIdentity(father)],mother:familyIdentity(mother),
  settled:true,mode:'resident',mealUntil:s.time+40,gender:(familyHash(id+s.seed)&1)?'female':'male'};
 n.name=familyHeirName(s,n);s.people[id]=n;
 if(s.dynasty===1){n.birthFlag=h.flag;n.ageOrigin=dynastyYear(s);dynastyRemember(s,n);}
 for(const p of [mother,father]){
  p.children=[...(p.children??[]),id];
  if(p.role){p.heirs=[...(p.heirs??[]),id];p.lineageRoot??=familyIdentity(p);}
  dynastyRemember(s,p);
 }
 const town=s.director?.towns[n.town];if(town?.roster&&!town.roster.includes(id))town.roster.push(id);
 log(s,n.name+' was born to '+(mother.name??'the wayfarer')+' and '+(father.name??'the wayfarer')+'.');
 noteWorld(s,'family.birth',{child:id,mother:n.mother,father:familyIdentity(father),home:h.id});
}
// Count completed nights, not clicks, ticks, short naps or reloads.
function familySharedNight(s,a,b,h,ready){
 const now=realmCalendarTime(s),day=familyDay(s),time=now-day*DAY;
 const mother=realmGender(s,a)==='female'?a:b,father=mother===a?b:a;
 const key=familyIdentity(father);
 const valid=familyAdults(s,a,b)&&familyBond(a,b)&&alive(h)&&!a.sheltering&&!b.sheltering&&
  (!(a.role&&b.role)||(!restUnsafe(s,a)&&!restUnsafe(s,b)&&familyBed(s,a,b)?.id===h.id))&&
  a.inside===h.id&&b.inside===h.id&&houseLevel(a)===0&&houseLevel(b)===0;
 let q=mother.sharedNight;
 if(q&&q.partner===key&&q.home===h.id&&!valid){delete mother.sharedNight;return;}
 if(!valid)return;
 if(q&&q.partner===key&&q.home===h.id&&day===q.end&&time>=10){
  delete mother.sharedNight;mother.lastFamilyNight=day;
  if(ready&&(!a.role||a.rest?.mode==='family')&&(!b.role||b.rest?.mode==='family')&&q.rested>=8&&
   (mother.children?.length??0)<FAMILY_MAX_CHILDREN&&(father.children?.length??0)<FAMILY_MAX_CHILDREN&&
   (mother.lastBirthDay??-99)+2<=day&&hash(s.seed,familyHash(familyIdentity(mother)),familyHash(key),day+6800)<.31){
   mother.lastBirthDay=day;familyBirth(s,mother,father,h,day);
  }
  return;
 }
 if(!ready||!isNight(s)){if(q)delete mother.sharedNight;return;}
 if(mother.lastFamilyNight===day)return;
 if(time>=140){
  if(!q||q.end!==day+1||q.home!==h.id||q.partner!==key)mother.sharedNight=q={partner:key,home:h.id,end:day+1,rested:0,last:now};
 }else if(!q||q.end!==day)return;
 q.rested+=Math.min(.9,Math.max(0,now-q.last));q.last=now;
}
function familyChronicle(s,npcs,dt){
 if(!familyLocal(s,true))return;
 const day=familyDay(s),now=realmCalendarTime(s),auditing=(s.familyAudit??-1)<=s.time;
 if(auditing)s.familyAudit=s.time+2.5;
 const registry=auditing?new Map():null;
 for(const n of [...npcs,...Object.values(s.players)]){
  if(!alive(n))continue;
  if(auditing&&n.court&&!alive(familyMember(s,n.court.to)))delete n.court;
  if(s.dynasty!==1&&n.child&&day-n.bornDay>=FAMILY_ADULT_DAYS){delete n.child;n.mode='resident';n.workAt=0;
   noteWorld(s,'family.adulthood',{child:n.id,home:n.home});}
  if(n.role&&n.sharedNight&&familyMember(s,n.spouse)?.role&&
    (n.rest?.mode!=='family'||familyMember(s,n.spouse)?.rest?.mode!=='family'))delete n.sharedNight;
  if(n.spouse&&(!n.role||n.rest?.mode==='family')){
   const b=familyMember(s,n.spouse);
   if(b&&familyBond(n,b)&&(!b.role||b.rest?.mode==='family')&&(n.role?(!b.role||n.role<b.role):!b.role&&n.id<b.id)){
    const h=s.buildings[n.role?n.rest?.house:n.home],cot=h?.hp&&houseSpec(s,h)&&architectureBed(h,0,houseSpec(s,h))&&familyBedPoint(s,h);
    if(cot)familySharedNight(s,n,b,h,distance(n,cot)<.45&&distance(b,cot)<.45&&
      (n.role?n.rest?.settled:n.bed)&&(b.role?b.rest?.settled:b.bed));
   }
  }
  if(registry&&familyAvailable(s,n)&&!n.role&&!alive(familyMember(s,n.spouse))&&n.flag){
   let list=registry.get(n.flag);if(!list)registry.set(n.flag,list=[]);list.push(n);
  }
 }
 if(!registry||isNight(s)||now%DAY>109)return;
 // Pair only within a town, once per audit; reserve one partner per pair.
 // The meeting itself is physical and nothing changes hands at a distance.
 for(const list of registry.values()){
  const possible=list.filter(n=>(n.familyVisitDay??-1)<day&&!n.familyVisit&&!(s.buildings[n.flag]?.familyBellUntil>s.time));
  const taken=new Set();
  for(const n of possible){
   if(taken.has(n.id))continue;
   const b=possible.filter(b=>!taken.has(b.id)&&familyAdults(s,n,b)&&(!n.court||n.court.to===b.id)&&(!b.court||b.court.to===n.id))
    .sort((a,b)=>Number(b.id===n.court?.to)-Number(a.id===n.court?.to)||
     (Number(n.familyFavor?.[b.id]??0)-Number(n.familyFavor?.[a.id]??0))||distance(n,a)-distance(n,b))[0];
   if(!b||distance(n,b)>20||hash(s.seed,familyHash(n.id),day,6712)<.24)continue;
   const point=atBuilding(s.buildings[n.flag]),until=s.time+Math.min(36,realmDayLength(s)/6);
   n.familyVisit={to:b.id,point,until};b.familyVisit={to:n.id,point,until};taken.add(n.id);taken.add(b.id);
   n.familyVisitDay=b.familyVisitDay=day;
  }
 }
}
function familyContribution(s,from,to){
 const purse=from.civic?.purse,preferred=persona(s,to).trade;
 const key=[preferred,'food','water','fiber','wood','gold'].find(k=>RESIDENT_GIFT_ITEMS.includes(k)&&((k==='gold'?purse:from.householdGoods)?.[k]??0)>=1);
 const source=key==='gold'?purse:from.householdGoods;
 if(key)shift(source,key==='gold'?((to.civic??={}).purse??={}):(to.householdGoods??={}),key,1);
 else {
  const good=['food','water','fiber','wood'].find(k=>(from.pack?.[k]??0)>=2&&!(to.householdGoods?.[k]>0));
  // Deliver a personal request from spare carried goods; never use haul cargo.
  if(good&&!from.job&&!from.task)shift(from.pack,to.householdGoods??={},good,1);
 }
 const ledger=to.familyFavor??={};
 // Sharing time builds trust slowly; a real gift does more.
 ledger[from.id]=Math.min(100,(ledger[from.id]??0)+(key?18:9));
}
function familyVisitTick(s,n,dt){
 const v=n.familyVisit;if(!v)return false;
 const b=s.people[v.to];
 if(!familyAvailable(s,n)||!familyAvailable(s,b)||s.time>=v.until||isNight(s)||!familyAdults(s,n,b)||b.familyVisit?.to!==n.id){
  delete n.familyVisit;return false;
 }
 if(distance(n,v.point)>.65){walk(s,n,v.point,dt,2.7);return true;}
 if(distance(b,v.point)>.65||!inSameSpace(s,n,b))return true;
 aimToward(n,b.x-n.x,b.y-n.y);aimToward(b,n.x-b.x,n.y-b.y);delete n.familyVisit;delete b.familyVisit;
 familyContribution(s,n,b);familyContribution(s,b,n);
 if((n.familyFavor[b.id]??0)>=FAMILY_TRUST&&(b.familyFavor[n.id]??0)>=FAMILY_TRUST){
  const day=familyDay(s);
  if(n.court?.to===b.id&&b.court?.to===n.id&&day>n.court.since&&familyBed(s,n,b)&&
   hash(s.seed,familyHash(n.id),day,6780)>.24)familyMarry(s,n,b);
  else if(!n.court&&!b.court){n.court={to:b.id,since:day};b.court={to:n.id,since:day};}
 }
 return true;
}
function familyPersonTick(s,n,dt){
 if(!familyLocal(s,true))return false;
 const f=s.buildings[n.flag],home=s.buildings[n.home],bell=alive(f)&&f.familyBellUntil>s.time&&(f.familyBellTargets??[]).some(id=>{const e=securityFoeAt(s,id);return alive(e)&&distance(e,f)<SECURITY_THREAT_RADIUS;});
 if(n.child){
  if(dynastySchool(s,n,dt))return true;
  delete n.schooling;
  const mother=familyMember(s,n.mother),father=familyMember(s,n.parents?.find(p=>p!==n.mother));
  const parent=[mother,father].find(p=>alive(p)&&!p.offline&&!p.ghost);
  n.bed=false;
  if(parent&&parent.inside===n.inside&&distance(n,parent)<=.58)return true;
  const shelter=alive(home)&&(bell||!parent)?bedPoint(s,n,home):null;
  const to=parent?{x:parent.x,y:parent.y}:shelter;
  if(to)walk(s,n,to,dt,parent?.sheltering?4:3.3);
  return true;
 }
 const young=n.children?.some(id=>alive(s.people[id])&&s.people[id].child);
 const near=young&&(bell||n.sheltering||n.familyDefense)?nearCombat(s,n.x,n.y,9).filter(e=>alive(e)&&isEnemyOf(s,{...n,familyDefense:true},e)&&inSameSpace(s,n,e)):null;
 const danger=young&&realmGender(s,n)==='female'&&(bell||near?.length||(!n.event&&!n.messenger&&nearCombat(s,n.x,n.y,5).some(e=>alive(e)&&isEnemyOf(s,n,e)&&inSameSpace(s,n,e))));
 if(danger&&alive(home)&&n.settled){
  n.sheltering=true;n.bed=false;delete n.sharedNight;
  const children=n.children.map(id=>s.people[id]).filter(c=>alive(c)&&c.child);
  const shelter=familyBedPointSafe(s,n,home);
  if(walk(s,n,shelter,dt,5.25)&&n.inside===home.id){
   const door=home.door??={hp:45,open:false,locked:false};
   if(door.hp>0&&children.every(c=>c.inside===home.id)&&![n,...children].some(c=>inJamb(home,c))){
    home.familyShelterUntil=s.time+2;door.open=false;door.locked=true;delete door.closeAt;
   }
  }
  return true;
 }
 if(danger&&n.settled){
  n.sheltering=true;n.bed=false;delete n.sharedNight;
  if(!n.familyEscape||distance(n,n.familyEscape)<.75||n.familyEscape.until<=s.time){
   const threat=nearest(near?.length?near:nearCombat(s,n.x,n.y,12).filter(e=>alive(e)&&isEnemyOf(s,n,e)),n);
   const away=threat?Math.atan2(n.y-threat.y,n.x-threat.x):Math.atan2(n.y-f.y,n.x-f.x);
   const candidates=[0,.45,-.45,.9,-.9].map(a=>({x:n.x+5*Math.cos(away+a),y:n.y+5*Math.sin(away+a)}));
   const free=candidates.find(o=>!blocked(s,o.x,o.y)&&!wetPlacementTile(s,o.x,o.y)&&sameRealmLand(s,n,o));
   n.familyEscape=free?{...free,until:s.time+5}:null;
  }
  if(n.familyEscape)walk(s,n,n.familyEscape,dt,4.8);
  return true;
 }
 delete n.familyEscape;
 delete n.sheltering;
 if(young&&realmGender(s,n)==='male'&&n.settled&&!n.watch&&!n.unit&&(bell||n.familyDefense&&near?.length)){
  n.familyDefense=true;n.bed=false;
  if(attackInProgress(n,s.time))return true;
  const targets=(f?.familyBellTargets??[]).map(id=>securityFoeAt(s,id)).filter(e=>alive(e)&&isEnemyOf(s,n,e)&&distance(e,f)<SECURITY_THREAT_RADIUS);
  const foe=nearest(near?.length?near:targets,n);
  if(foe){
   const k=n.weapon??Object.keys(n.pack??{}).find(id=>n.pack[id]>0&&WEAPONS[id])??'fist',w=WEAPONS[k]??bareHand;
   if(inSameSpace(s,n,foe)&&distance(n,foe)<=w.range*.92)aimNPC(s,n,foe,w,k);
   else walk(s,n,foe,dt,3.4);
  }else if(f)walk(s,n,atBuilding(f),dt,3.2);
  return true;
 }
 delete n.familyDefense;
 if(s.dynasty===1){
  if(n.familyPlan){
   const plan=n.familyPlan,guest=familyMember(s,plan.hero),bed=s.buildings[plan.home];
   if(bell||!alive(guest)||guest.offline||!alive(bed)||plan.day!==familyDay(s)&&!isNight(s))delete n.familyPlan;
   else if(familyBond(n,guest)&&(timeOf(s)>=114||timeOf(s)<17&&guest.rest?.mode==='family')&&familyAvailable(s,n)){
    n.bed=walk(s,n,familyBedPoint(s,bed),dt,2.85)&&n.inside===bed.id;
    return true;
   }
  }
  if(!isNight(s)&&dynastyGraduate(s,n,dt))return true;
 }
 if(familyVisitTick(s,n,dt))return true;
 if(!n.spouse||!isNight(s)||!alive(home)||!familyAvailable(s,n))return false;
 const spouse=familyMember(s,n.spouse);
 if(!spouse||!familyBond(n,spouse)||!familyAvailable(s,spouse))return false;
 if(spouse.role&&spouse.rest?.mode!=='family')return false;
 const h=familyBed(s,n,spouse);if(!h||h!==home)return false;
 n.bed=walk(s,n,familyBedPoint(s,h),dt,2.8)&&n.inside===h.id;
 return true;
}
function familyBedPointSafe(s,n,h){
 const spec=houseSpec(s,h);
 return spec&&architectureBed(h,0,spec)?familyBedPoint(s,h):bedPoint(s,n,h);
}
export function realmHeirs(s,p){
 if(s.dynasty===1)return familyTree(s,p).filter(n=>n.eligible).map(n=>s.people[n.id]).filter(alive);
 return (p?.heirs??[]).map(id=>s.people[id]).filter(n=>alive(n)&&n.parents?.includes(familyIdentity(p)));
}

// Realm years are the sum of four seasons. The season phase is continuous
// when its duration changes, so adjusting climate never resets a birthday.
function dynastyYear(s){
 const a=s.seasonAnchor;
 return ((a?.phase??0)+(realmCalendarTime(s)/DAY-(a?.day??0))/option(s,'seasonLengthDays'))/4;
}
function dynastyInitialAge(s,n){
 const pick=familyHash(familyIdentity(n)+':birth:'+s.seed);
 if(n.child)return clamp((familyDay(s)-(n.bornDay??familyDay(s)))*18/FAMILY_ADULT_DAYS,0,17.99);
 if(n.role)return 23+pick%9;
 if(n.wild||n.creature&&!n.warKind)return 1+pick%3;
 return 20+pick%24;
}
export function realmAge(s,n){
 return Math.max(0,Math.floor(Number.isFinite(n?.ageOrigin)?dynastyYear(s)-n.ageOrigin+1e-8:
  n?dynastyInitialAge(s,n):0));
}
function dynastyMarkAge(s,n,year=dynastyYear(s)){
 if(!Number.isFinite(n.ageOrigin))n.ageOrigin=year-dynastyInitialAge(s,n);
}
function dynastyMaxAge(s,n){
 const roll=familyHash(familyIdentity(n)+':years:'+s.seed);
 if(n.wild==='slime'||oozeType(n))return 11+roll%13;
 if(n.warKind==='Orc')return 63+roll%23;
 if(n.warKind==='Goblin'||n.warKind==='Hobgoblin')return 46+roll%17;
 if(n.wild||n.creature)return 9+roll%16;
 return 67+roll%25;
}
export function enableDynasty(s){
 if(!s||s.dynasty===1)return false;
 s.dynasty=1;s.lineages??={};s.dynastyId??=globalThis.crypto?.randomUUID?.()??(s.seed+'-'+Date.now());
 const year=dynastyYear(s);
 for(const n of [...Object.values(s.people),...Object.values(s.foes),...Object.values(s.players)]){
  dynastyMarkAge(s,n,year);
  if(n.parents||n.spouse||n.children)dynastyRemember(s,n);
 }
 for(const p of Object.values(s.players))if(p.heirs?.length){
  p.lineageRoot=familyIdentity(p);
  for(const id of p.heirs){const heir=s.people[id];if(heir)dynastyRemember(s,heir);}
 }
 dynastyFinishFalls(s);return true;
}
function dynastyRemember(s,n){
 if(s.dynasty!==1||!n)return;
 const id=familyIdentity(n),keys=s.lineages??={};
 const prior=record(keys,id);
 keys[id]={id,name:n.name??n.creature??'Wayfarer',gender:realmGender(s,n),ageOrigin:n.ageOrigin??prior?.ageOrigin,
  parents:[...(n.parents??[])],spouse:n.spouse??null,alive:alive(n),...(alive(n)?{}:{ageAtDeath:prior?.ageAtDeath??realmAge(s,n),cause:n.deathCause??prior?.cause??'fallen'})};
}
function dynastyRecords(s){
 const ledger=new Map(Object.entries(s.lineages??{}));
 for(const n of [...Object.values(s.players),...Object.values(s.people)])if(n.role||n.parents||n.children||n.spouse){
  const id=familyIdentity(n),prior=ledger.get(id);
  ledger.set(id,{id,name:n.name??prior?.name??'Wayfarer',parents:n.parents??[],spouse:n.spouse??null,
   gender:realmGender(s,n),ageOrigin:n.ageOrigin??prior?.ageOrigin,alive:alive(n),actor:n,
   ageAtDeath:prior?.ageAtDeath});
 }
 return ledger;
}
export function familyTree(s,p){
 if(!p)return [];
 const records=dynastyRecords(s),root=p.lineageRoot??familyIdentity(p),mine=familyIdentity(p);
 const links=new Map(),desc=new Map([[root,0]]),order=[root];
 for(const n of records.values())for(const parent of n.parents??[]){
  let list=links.get(parent);if(!list)links.set(parent,list=[]);list.push(n.id);
 }
 for(let i=0;i<order.length;i++)for(const kid of links.get(order[i])??[])if(!desc.has(kid)){
  desc.set(kid,desc.get(order[i])+1);order.push(kid);
 }
 const included=new Set(order);
 for(const id of order){
  const n=records.get(id);if(n?.spouse)included.add(n.spouse);
  for(const parent of n?.parents??[])included.add(parent);
 }
 included.add(mine);
 return [...included].flatMap(id=>{
  const n=records.get(id);if(!n)return [];
  const actor=n.actor;
  const eligible=Boolean(id!==root&&id!==mine&&desc.has(id)&&alive(actor)&&!actor.role&&!actor.ghost);
  const relation=id===mine?'Current character':id===root?'Founder':desc.has(id)?desc.get(id)===1?'Child':desc.get(id)===2?'Grandchild':'Descendant':'Relative by marriage';
  return [{id,name:n.name,gender:n.gender,parents:n.parents,spouse:n.spouse,alive:n.alive,eligible,relation,
   age:n.ageAtDeath??(actor?realmAge(s,actor):Number.isFinite(n.ageOrigin)?Math.max(0,Math.floor(dynastyYear(s)-n.ageOrigin)):null)}];
 });
}
function dynastyBirthOptions(s,n){
 const flag=s.buildings[n.birthFlag??n.flag];
 if(!alive(flag))return [];
 const buildings=buildingsOf(s,null,flag.id);
 const choices=[...new Set(buildings.map(b=>b.type))].filter(id=>own(JOBS,id)).map(id=>({job:id,label:JOBS[id]}));
 if(own(s.director?.jobs??{},'planter')&&buildings.some(b=>b.type==='store'))choices.push({job:'planter',label:'Planter'});
 for(const [id,label] of [['barracks','Soldier'],['range','Archer'],['university','Mage']])
  if(buildings.some(b=>b.type===id))choices.push({job:id,label});
 return choices.sort((a,b)=>a.label.localeCompare(b.label));
}
function dynastyElder(s,p,n){
 if(!n?.parents?.length||!alive(n)||!alive(p)||p.child||realmAge(s,p)<=realmAge(s,n))return false;
 if(p.parents?.some(id=>n.parents.includes(id)))return false;
 const elder=familyIdentity(p),records=dynastyRecords(s);
 function ancestry(ids){
  const queue=[...(ids??[])],seen=new Set();
  for(let i=0;i<queue.length;i++){
   const id=queue[i];if(seen.has(id))continue;seen.add(id);
   queue.push(...(records.get(id)?.parents??[]));
  }
  return seen;
 }
 const theirs=ancestry(n.parents);
 if(theirs.has(elder))return true;
 return [...ancestry(p.parents)].some(id=>theirs.has(id));
}
export function heirCareerOptions(s,p,n){
 return s.dynasty===1&&dynastyElder(s,p,n)?dynastyBirthOptions(s,n):[];
}
function dynastyCareer(s,p,n,job){
 const choice=heirCareerOptions(s,p,n).find(q=>q.job===job);
 if(!choice)return msg(false,'Only an older relative in your family line can guide you toward a profession available in your birth settlement.');
 if(n.career===job)return msg(false,'I am already pursuing that profession.');
 n.career=job;n.careerLabel=choice.label;n.careerPending=true;n.careerCheck=0;
 noteWorld(s,'family.career',{child:n.id,elder:familyIdentity(p),job});
 return msg(true,'I’ll pursue the work of a '+choice.label.toLowerCase()+'.');
}
function dynastyGraduate(s,n,dt){
 if(!n.parents?.length||n.child||n.role||n.watch&&n.familyDefense||n.unit?.camp||n.advisor||n.leader||n.event||n.party||n.messenger||n.construction||
  !alive(n)||!n.settled||(n.careerCheck??0)>s.time||n.sheltering||n.familyDefense)return;
 const options=dynastyBirthOptions(s,n),f=s.buildings[n.birthFlag??n.flag];
 if(!options.length||!alive(f)||n.flag!==f.id){n.careerCheck=s.time+28;return;}
 if(!n.career){const pick=options[familyHash(familyIdentity(n)+':profession:'+s.seed)%options.length];n.career=pick.job;n.careerLabel=pick.label;n.careerPending=true;}
 if(!n.careerPending){n.careerCheck=s.time+28;return;}
 const b=buildingsOf(s,n.career,f.id)[0];
 if(!b&&n.career!=='planter'){n.careerCheck=s.time+28;return;}
 const assigned=s.people[f.advisor??knownBannerTown(s,f.id)?.advisor],advisor=alive(assigned)&&assigned!==n?assigned:null;
 if(advisor&&(!inSameSpace(s,n,advisor)||distance(n,advisor)>1.6)){
  if(distance(n,advisor)>30||advisor.event||advisor.combat){n.careerCheck=s.time+10;return;}
  walk(s,n,advisor,dt,2.75);return true;
 }
 n.careerCheck=s.time+28;
 const assignment=advisor?.name??'the settlement';
 const inService=n.unit??null,watch=n.watch??null;
 if((inService||watch)&&n.combat)return;
 if(inService||watch){n.unit=null;delete n.watch;}
 const error=own(MILITARY,n.career)?recruit(s,{role:f.owner??2},b,n.id):assignJob(s,n,n.career);
 if(error){if(inService)n.unit=inService;if(watch)n.watch=watch;return;}
 delete n.careerPending;n.careerAssigned=true;if(advisor)citizenExchange(s,n,advisor,1);
 noteWorld(s,'family.apprenticeship_complete',{child:n.id,flag:f.id,advisor:advisor?.id??null,job:n.career});
 log(s,n.name+' was assigned to work as '+(n.careerLabel??n.career).toLowerCase()+' by '+assignment+'.');
}
function dynastySchool(s,n,dt){
 if(s.dynasty!==1||n.role||!n.child||!n.parents?.length||timeOf(s)<10||timeOf(s)>=76)return false;
 const flag=n.birthFlag??n.flag,f=s.buildings[flag];if(f?.familyBellUntil>s.time)return false;
 const candidates=buildingsOf(s,'school',flag);
 const b=s.buildings[n.school];const school=alive(b)&&b.flag===flag?b:nearest(candidates,n);
 if(!school)return false;
 n.school=school.id;
 const seat=schoolRoomPoint(school,familyHash(n.id)%8);n.bed=false;
 n.schooling=walk(s,n,seat,dt,3.15)&&n.inside===school.id;
 return true;
}
function dynastyTryChild(s,p,n){
 if(!familyBond(p,n)||!familyAvailable(s,n)||!familyAvailable(s,p))return msg(false,'Only an available adult spouse can decide to try for a child.');
 const time=timeOf(s),day=familyDay(s);
 if(time<114)return msg(false,'Ask me again when evening comes.');
 if(n.tryChildDay===day)return msg(false,n.tryChildAccepted?'I already said yes for tonight.':'I already gave you my answer for tonight.');
 const home=familyBed(s,p,n);
 if(!home)return msg(false,'We need a private home with a shared bed first.');
 const count=Math.max(p.children?.length??0,n.children?.length??0),chance=[1,.70,.35,0][Math.min(3,count)];
 n.tryChildDay=day;n.tryChildAccepted=hash(s.seed,familyHash(familyIdentity(n)),day,6917)<chance;
 if(!n.tryChildAccepted)return msg(false,count>=3?'Our family is complete. I don’t want another child.':'I don’t want to try for a child tonight.');
 home.familyCot=true;p.home=n.home=home.id;
 n.familyPlan={hero:familyIdentity(p),home:home.id,day};
 return msg(true,'I’d like that. I’ll go to our bed. Come join me there after nightfall.');
}
function dynastySpouseBed(s,p,n,h){
 if(s.dynasty!==1)return true;
 const plan=n?.familyPlan;
 return !!h&&plan?.hero===familyIdentity(p)&&plan.day===familyDay(s)&&plan.home===h.id&&n.inside===h.id&&
  distance(n,familyBedPoint(s,h))<=.45&&!n.sheltering;
}
const dynastyTerminalFrames=new WeakMap();
export function dynastyFallSnapshots(s){return dynastyTerminalFrames.get(s)??{};}
function dynastyFinishFalls(s){
 if(s.dynasty!==1||!Object.values(s.players).some(p=>p.role!==1&&p.hp<=0&&!p.runEnded))return;
 for(const p of Object.values(s.players)){
  if(alive(p)||p.runEnded||p.role===1||realmHeirs(s,p).length)continue;
  dynastyRemember(s,p);p.runEnded=true;
  p.fallDay=familyDay(s);p.fallYear=dynastyYear(s);
  noteWorld(s,'family.line_ended',{hero:familyIdentity(p),role:p.role,day:p.fallDay,cause:p.deathCause??'fallen'});
  let set=dynastyTerminalFrames.get(s);if(!set)dynastyTerminalFrames.set(s,set={});
  set[p.role]=structuredClone(s);
 }
}
function dynastyAging(s){
 if(s.dynasty!==1)return;
 const day=familyDay(s);if(s.dynastyAudit===day)return;
 const first=s.dynastyAudit==null;s.dynastyAudit=day;
 const year=dynastyYear(s);
 for(const n of [...Object.values(s.players),...Object.values(s.people),...Object.values(s.foes)]){
  dynastyMarkAge(s,n,year);
  if(!alive(n)){if(record(s.lineages??{},familyIdentity(n))?.alive)dynastyRemember(s,n);continue;}
  if(n.child&&year-n.ageOrigin>=18-1e-8){
   delete n.child;delete n.schooling;delete n.school;
   if(!n.role){n.mode='resident';n.workAt=0;n.careerPending=true;}
   dynastyRemember(s,n);
   noteWorld(s,'family.adulthood',{child:familyIdentity(n),home:n.home});
  }
  if(first||year-n.ageOrigin<dynastyMaxAge(s,n))continue;
  n.hp=0;n.combat=null;n.guardHeld=false;n.goal=null;n.task=null;n.deathCause='old age';
  if(n.creature){n.dead=true;n.wildFellDay=day;leaveHostileBody(s,n,false);}
  if(n.role){endFamilyRest(s,n);delete n.rest;}
  if(n.parents||n.children||n.spouse||n.role)dynastyRemember(s,n);
  if(n.role||!n.creature)log(s,(n.name??'A resident')+' died of old age.');
  noteWorld(s,'life.old_age',{id:familyIdentity(n),age:realmAge(s,n),flag:n.flag??null});
 }
}

export function successionAdvisors(s,p){
 if(s.dynasty===1)return [];
 return Object.values(s.buildings).filter(f=>f.type==='flag'&&f.hp>0&&!f.generated&&(f.owner??2)===p.role)
  .flatMap(f=>{
   const n=record(s.people,f.advisor);
   return n&&n.hp>0&&!n.dead&&n.advisor&&n.settled&&n.flag===f.id&&!n.unit&&!n.party&&!n.event&&!n.messenger?[n]:[];
  }).sort((a,b)=>distance(p,a)-distance(p,b)||a.id.localeCompare(b.id));
}
function freshArrival(s,role){
 const x=role===1?1.4:-.2,y=0;
 const dry=(x,y)=>!wetPlacementTile(s,Math.floor(x),Math.floor(y))&&!blocked(s,x,y)&&!roomAt(s,x,y);
 const threats=Object.values(s.foes).filter(n=>alive(n)&&Math.hypot(n.x-x,n.y-y)<28);
 const safe=(x,y)=>dry(x,y)&&threats.every(n=>(n.x-x)**2+(n.y-y)**2>5**2);
 if(safe(x,y))return {x,y};
 let dryFallback=null;
 for(let r=1;r<=18;r++)for(let i=0;i<8;i++){
  const a=i*Math.PI/4,u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;
  if(safe(u,v))return {x:u,y:v};
  if(!dryFallback&&dry(u,v))dryFallback={x:u,y:v};
 }
 return dryFallback;
}
function continueAfterDeath(s,p,a){
 if(p.hp<=0)releaseDeadBodyLoad(s,p);
 if(p.hp>0)return msg(false,'Your current character is still alive.');
 if(s.dynasty===1&&(p.runEnded||a.choice!=='heir'))return msg(false,'Only a living heir can continue this run.');
 const role=p.role;
 const heir=a.choice==='heir'?realmHeirs(s,p).find(n=>n.id===a.id):null;
 const advisor=a.choice==='advisor'?successionAdvisors(s,p).find(n=>n.id===a.id):null;
 if(a.choice==='heir'&&!heir)return msg(false,'That heir is no longer alive.');
 if(a.choice==='advisor'&&!advisor)return msg(false,'That advisor is no longer available.');
 if(!['advisor','heir','new'].includes(a.choice))return msg(false,'Choose a new character, an adult heir, or an available advisor.');
 const successor=heir??advisor,spawn=successor??freshArrival(s,role);
 if(!spawn)return msg(false,'No dry arrival point is available for a new character.');
 const replacement=starterCharacter(role,spawn.x,spawn.y);
 replacement.life=(p.life??0)+1;
 if(successor){
  const home=successor.flag;
  for(const k of ['hp','mana','stamina','food','water','name','face','aimX','aimY','inside','houseHeight','houseRamp','home'])
   if(successor[k]!==undefined)replacement[k]=successor[k];
  if(!s.buildings[replacement.inside]?.hp){delete replacement.inside;delete replacement.houseHeight;delete replacement.houseRamp;}
  replacement.hp=Math.min(maxHealth(s,replacement),successor.hp);
  replacement.food=Math.min(option(s,'heroNeeds'),replacement.food);
  replacement.water=Math.min(option(s,'heroNeeds'),replacement.water);
  replacement.stats={...replacement.stats,...successor.stats};
  replacement.pack=bags(successor.pack);replacement.quality=bags(successor.quality);
  replacement.weapon=successor.weapon??null;replacement.armor=successor.armor??null;
  restoreModularGear(replacement,successor);
  replacement.learnedSpells=learnedRealmSpells(successor.learnedSpells);
  replacement.points=0;replacement.vision=p.vision;replacement.fogRevision=(p.fogRevision??0)+1;
  replacement.succeededAdvisor=successor.id;
  replacement.familyIdentity=familyIdentity(successor);
  finishHeroAppearance(replacement,humanAppearance(successor,s.seed),s.seed);
  if(s.dynasty===1){
   dynastyRemember(s,p);
   replacement.ageOrigin=successor.ageOrigin;
   replacement.lineageRoot=p.lineageRoot??familyIdentity(p);
   replacement.deathCause=null;
   for(const k of Object.keys(STATS))replacement.stats[k]=Math.min(10,(successor.stats?.[k]??1)+Math.floor(Math.max(0,legacySpecialRank(p,k)-1)*.35));
  }
  if(successor.parents)replacement.parents=[...successor.parents];
  if(successor.child){replacement.child=true;replacement.bornDay=successor.bornDay;replacement.mother=successor.mother;}
  if(successor.spouse)replacement.spouse=successor.spouse;
  if(successor.children)replacement.children=[...successor.children];
  replacement.heirs=(successor.children??[]).filter(id=>alive(s.people[id]));
  releaseDuty(s,successor);
  for(const town of Object.values(s.director?.towns??{}))if(town.flag===home&&Array.isArray(town.roster))
   town.roster=town.roster.filter(id=>id!==successor.id);
  delete s.people[successor.id];
 }else{
  finishHeroAppearance(replacement,null,s.seed);
  replacement.hp=maxHealth(s,replacement);replacement.food=replacement.water=option(s,'heroNeeds');
  replacement.pack={...realmCost(s,{food:2,water:2},'startingSupplies'),quarterstaff:1};
 }
 s.players[role]=replacement;dynastyRemember(s,replacement);
 reveal(s,replacement,8);
 const line=heir?(heir.name??'Your heir')+' carries on your legacy.':advisor?(advisor.name??'Your advisor')+' takes up the mantle. A new advisor can now be appointed.':'A new wayfarer has arrived. The realm continues.';
 log(s,line);
 if(s.directed)noteWorld(s,'hero.succession',{hero:replacement.id,life:replacement.life,advisor:advisor?.id??null,heir:heir?.id??null});
 return msg(true,line);
}

function dropHeldCorpse(s,p){
 const d=corpseOnActor(s,p);
 if(!d||p.ghost||!putDownBody(s,d,p))return msg(false,'You are not carrying a body.');
 delete p.bodyCarry;return msg(true,'Body placed at your feet.');
}
export function applyRealm(s,role,a){
 if(!cappedCargo(s)||!s.players[role]||!a||typeof a!=='object')return applyRealmAction(s,role,a);
 const p=s.players[role],before={...p.pack},used=playerCargo(p);
 // Only actions that can change world stock need a complete census.
 const stock=['dialogue','npcQuest','quest','industry','forge','market','cancel','party','visit','barter','shopCheckout'].includes(a.action)?cargoStoreSnapshot(s):null;
 const result=applyRealmAction(s,role,a);
 cargoStoreFinish(s,stock);
 if(s.players[role]===p&&playerCargo(p)>Math.max(PLAYER_CARGO,used)){
  const overflow=cargoSplit(p.pack,before,playerCargo(p)-Math.max(PLAYER_CARGO,used));
  if(count(overflow)){
   cargoOverflowPile(s,p,overflow,sector(s,p.x,p.y),'pack:'+p.id,p.quality);
   if(result.ok)result.message=(result.message?result.message+' ':'')+'Your pack is full; excess was left in your belongings nearby.';
  }
 }
 return result;
}
function applyRealmAction(s,role,a){
 if(!a||typeof a!=='object'||!s.players[role])return msg(false,'Invalid action.');
 const p=s.players[role],b=record(s.buildings,a.id),type=String(a.action??'');let err=null;
 if(['socialOffer','socialReply','socialKick','socialLeave','socialFactionPermission'].includes(type))return socialAction(s,p,a,type);
 if(type==='endRun'&&s.dynasty===1){
  if(alive(p)||realmHeirs(s,p).length)return msg(false,'This campaign can still continue.');
  dynastyFinishFalls(s);return msg(true,'Your line has ended. The final world has been archived.');
 }
 if(p.runEnded)return msg(false,'Your line has ended. This campaign snapshot cannot be resumed.');
 if(type==='succession')return continueAfterDeath(s,p,a);
 if(p.rest&&type==='guard'&&a.held===false){p.guardHeld=false;return msg(true,'');}
 if(p.rest&&!['wake','stop','keepSpeak','endSpeak'].includes(type))return msg(false,'Select Wake before moving or doing anything else.');
 if(type==='attack'&&p.bodyCarry&&p.hp>0)return dropHeldCorpse(s,p);
 if(['familyGender','appearance','setAppearance','changeAppearance'].includes(type))
  return msg(false,'A character’s base appearance and gender are permanent.');
 if(type==='guard'&&a.held===false){p.guardHeld=false;return msg(true,'');}
 if(p.ghost&&['attack','guard','spell','ability','specialMove'].includes(type))return msg(false,'Turn off ghost mode before fighting.');
 if(p.hp<=0)return msg(false,'This character has fallen. Choose who will continue.');
 let dialogue=null;
 const near=(r=2)=>b&&b.hp>0&&(s.directed&&b.type!=='flag'?p.inside===b.id:!houseLevel(p)&&distance(p,b)<b.radius+r);
 const item=COMMODITIES.includes(a.item)?a.item:null;
 const qty=Number.isInteger(a.qty)&&a.qty>0&&a.qty<=500?a.qty:1;
 switch(type){
 case 'drawWell':{
  if(!canReachWell(s,p,b))return msg(false,'Stand beside an intact well, outdoors.');
  if(!packRoom(s,p,'water'))return packFull();
  if(!drawWell(s,p,b))return msg(false,'This well has run dry. It needs nearby freshwater to recharge.');
  grant(s,p,2);eventPoint(s,'gather',p.x,p.y,b.x,b.y,null,'gather',true,'water');
  return msg(true,'Drew one Water from the well.');
 }
 case 'door':{
  if(!s.directed||!b||b.type==='flag'||b.type==='well'||b.hp<=0||p.ghost||p.houseRamp!=null||houseLevel(p)||distance(p,doorPoint(b))>1.2){err='Move next to the door at street level.';break;}
  const door=b.door??={hp:45,open:false,locked:false};
  if(door.hp<=0){err='The door has already been broken.';break;}
  if(a.mode==='knock')return knockOnDoor(s,p,b);
  if(a.mode==='pick'){
   if(!door.locked||door.open){err='That door is not locked.';break;}
   if(!pay(p.pack,{lockpick:1})){err='You need a lockpick in your pack.';break;}
   door.locked=false;door.unlockedUntil=s.time+8;
   clearDoorKnock(s,b);
   noteWorld(s,'door.picked',{building:b.id,town:b.flag,actor:p.id});
   return msg(true,'Unlocked. Open the door to enter.');
  }
  if(a.mode==='strike'){
   if(usesDuels(s)){
    const target=doorPoint(b),facing={x:p.aimX,y:p.aimY,face:p.face};aimToward(p,target.x-p.x,target.y-p.y);
    err=playerDuelAttack(s,p,{door:b.id});
    if(err){p.aimX=facing.x;p.aimY=facing.y;p.face=facing.face;}
    break;
   }
   if(p.stamina<4||p.nextHit>s.time){err='Catch your breath before striking again.';break;}
   p.stamina-=4;p.nextHit=s.time+.45*option(s,'attackRecovery');
   door.hp=Math.max(0,door.hp-Math.max(7,WEAPONS[p.weapon]?.damage??7)*option(s,'meleeDamage')*(1+specialBuff(p,'doorForce')));
   if(!door.hp){door.open=true;door.locked=false;noteWorld(s,'door.broken',{building:b.id,town:b.flag});}
   return msg(true,door.hp?'Door health: '+door.hp:'The door breaks.');
  }
  if(door.locked){
   const partner=familyMember(s,p.spouse);
   if(canOpenFactionDoor(s,p,b)||sharedHeroHome(s,p,b)||s.dynasty===1&&p.home===b.id&&familyBond(p,partner)&&partner.home===b.id){door.locked=false;door.open=true;clearDoorKnock(s,b);return msg(true,'You unlocked your own door.');}
   err='Locked. Knock, use a lockpick, or strike the door.';break;
  }
  if(door.open&&[p,...Object.values(s.people)].some(o=>inJamb(b,o))){err='Someone is in the doorway.';break;}
  door.open=!door.open;delete door.closeAt;if(door.open)clearDoorKnock(s,b);
  return msg(true,door.open?'Door opened. Walk through.':'Door closed.');
 }
 case 'captureCamp':{
  const d=stewardData(s),t=Object.values(d.towns).find(x=>x.flag===b?.id&&x.kind==='warcamp');
  if(!t||!b||b.hp<=0||distance(p,b)>2.4||p.inside||p.ghost)return msg(false,'Stand beside the hostile banner.');
  if(campDefenders(s,t).length)return msg(false,'Defeat the camp’s remaining defenders before claiming its banner.');
  takeCamp(s,d,t,null,p.role);
  return msg(true,t.name+' is yours. Its surviving buildings, stock and territory now follow your banner.');
 }
 case 'parley':{
  if(!s.directed||!b?.generated||b.type!=='flag'||b.hp<=0||houseLevel(p)||distance(p,b)>2.4){err='Stand beside the foreign banner.';break;}
  const d=stewardData(s),t=Object.values(d.towns).find(x=>x.flag===b.id),n=s.people[t?.leader];
  if(!t||!n||n.hp<=0){err='No leader is available.';break;}
  npcDialogue(s,p,n,a,t);break;
 }
 case 'speak':{
  if(!s.directed){err='NPC conversations are not active.';break;}
  const n=record(s.people,a.id);
  if(!canSpeakToCitizen(s,p,n)){err='Talk face to face or wait for someone to answer the door.';break;}
  npcDialogue(s,p,n,a);break;
 }
 case 'keepSpeak':{
  const n=record(s.people,a.id);
  if(n?.talking?.role===p.role&&citizenTalking(s,n))holdCitizenTalk(s,n,p,35);
  break;
 }
 case 'endSpeak':{
  const n=record(s.people,a.id);
  if(n?.talking?.role===p.role)delete n.talking;
  break;
 }
 case 'dialogue':{
  dialogue=chooseDialogue(s,p,a);
  if(!dialogue.ok)err=dialogue.message;
  break;
 }
 case 'hubOffer':err=offerHubQuest(s,p,a);break;
 case 'npcQuest':{
  err=advanceNpcQuest(s,p,a);
  if(!err&&s.localDialogue){
   const gained=record(p.quests,a.id)?.favorGained??0;
   dialogue=msg(true,a.choice==='accept'?'Quest accepted. Check the journal for the objective.':
    'Quest completed.'+(gained?' Favor with the quest giver +'+gained+'.':''));
  }
  break;
 }
 case 'earth':if(['dig','collectMaterial'].includes(a.mode)&&!packRoom(s,p,'dirt'))return packFull();err=alterGround(s,p,a);if(!err&&a.mode==='flatten')dialogue=msg(true,'Ground rounded to '+groundHeight(s,Math.floor(a.x)+.5,Math.floor(a.y)+.5).toFixed(1)+'.');break;
 case 'industry':{
  if(a.mode!=='recover'&&!canUseFactionService(s,p,b))return msg(false,'This faction has not given you Interaction permission.');
  const result=workshopAction(s,p,b,a);
  if(!result.ok)err=result.message;
  else {if(a.mode==='claim')grant(s,p,4);dialogue=result;}
  break;
 }
 case 'reserveHome':{
  if(!s.retribution||!b||b.hp<=0||!HOUSING.includes(b.type)||!ownsProperty(s,p,b)||p.ghost||houseLevel(p)||(!near()&&distance(p,doorPoint(b))>1.2))return msg(false,'Stand just inside or beside the door of housing you own.');
  if(a.reserve===false){
   if(b.reservedHome!==p.role)return msg(false,'You have not reserved this home.');
   delete b.reservedHome;if(p.home===b.id)delete p.home;return msg(true,'This home is available to residents again.');
  }
  if(b.publicBeds||Object.values(s.people).some(n=>alive(n)&&n.home===b.id))return msg(false,'This home already belongs to its residents.');
  if(Object.values(s.buildings).some(q=>q!==b&&q.hp>0&&q.reservedHome===p.role&&ownsProperty(s,p,q)))return msg(false,'Release your current home before reserving another.');
  b.reservedHome=p.role;p.home=b.id;if(p.spouse)b.familyCot=true;return msg(true,'This is now your private home.');
 }
 case 'sleep':err=startHeroRest(s,p,a.mode);if(!err)dialogue=msg(true,a.mode==='family'&&familyMember(s,p.spouse)?.role?
  'Resting. Both spouses must share this bed through the night for a chance of a child.':'Resting. In multiplayer, time speeds up when everyone is asleep.');break;
 case 'wake':stopRealmRest(s,p);return msg(true,'You are awake.');
 case 'unstuck':return unstuckHero(s,p);
 case 'move':{
  if(p.bodyCart)return msg(false,'Walk with the hitched handcart.');
  const x=Number(a.x),y=Number(a.y);
  if(!Number.isFinite(x+y)||Math.abs(x)>1e8||Math.abs(y)>1e8||distance(p,{x,y})>(s.settlementGen>=3?3900:1000))return msg(false,'Choose a nearer destination.');
  p.goal={x,y};p.task=null;break;
 }
 case 'stop':p.goal=null;p.task=null;break;
 case 'build':err=plot(s,p,a.type,Number(a.x),Number(a.y),null,a.type==='flag'?{name:a.factionName,color:a.factionColor}:null);if(!err&&usesConstruction(s))dialogue=msg(true,s.retribution?'Site staked for free. Deliver supplies or assign a Builder at a Construction Hut.':'Site staked. Stand nearby to work, or let a resident builder finish it.');break;
 case 'deliverConstruction':err=depositBuildingMaterials(s,p,a.id);if(!err)dialogue=msg(true,'Materials unloaded at the site.');break;
 case 'demolish':return demolishStructure(s,p,b);
 case 'upgrade':{
  const beside=b&&!p.inside&&!houseLevel(p)&&sameRealmLand(s,p,b)&&distance(p,doorPoint(b))<=1.35;
  if(!b||(!near()&&!beside)||b.generated||!HOUSING.includes(b.type)||b.type==='home'){err='Choose nearby upgradeable housing.';break;}
  err=upgradeStructure(s,p,b);
  if(!err&&usesConstruction(s))dialogue=msg(true,'Upgrade staked. Work within reach or let a resident builder finish it.');
  break;
 }
 case 'cancelConstruction':{
  const job=record(s.construction??{},a.id);
  if(!job||!canBuildSite(s,p,a.id)){err='Building permission is required to cancel this site.';break;}
  if(distance(p,job)>Math.max(3,job.radius+.7)||p.inside&&p.inside!==job.target){err='Stand next to the construction site to cancel it.';break;}
  dialogue=msg(true,cancelBuildingSite(s,job));break;
 }
 case 'gather':{
  if(!packRoom(s,p,'wood'))return packFull();
  const k=String(a.target),[x,y]=k.split(',').map(Number);
  const kind=/^-?\d+,-?\d+$/.test(k)&&distance(p,{x:x+.5,y:y+.5})<=1.7?nodeAt(s,x,y):null;
  err=houseLevel(p)?'Go downstairs to gather outdoor resources.':harvest(s,p,k,a.mode);
  if(!err){
   grant(s,p,2);
   const material=kind==='water'||kind==='spring'||a.mode==='scoop'?'water':kind==='stone'?'stone':['grass','bush'].includes(kind)?'foliage':'wood';
   eventPoint(s,'gather',p.x,p.y,x+.5,y+.5,null,'gather',true,material);
  }
  break;
 }
 case 'plant':if(houseLevel(p)||!plant(s,p,Math.floor(a.x),Math.floor(a.y)))err='Plant a seed on nearby clear grass or forest soil.';break;
 case 'deposit':case 'withdraw':{
  if(!item||!near()||!['store','bank','smith'].includes(b.type)||b.type==='bank'&&item!=='gold'||b.type==='smith'&&(type!=='withdraw'||!own(GEAR,item))){err='Choose a nearby matching storehouse, bank, or forge output.';break;}
  const owned=canInteractProperty(s,p,b),yourOrder=b.type==='smith'?(b.legacyOrders?.[p.role]?.[item]??0):0;
  if(!owned&&!(type==='withdraw'&&yourOrder)){err='That settlement’s stock is private. Buy goods from one of its vendors.';break;}
  const from=type==='withdraw'?b.stock:p.pack,to=type==='withdraw'?p.pack:b.stock;
  const earmarked=b.type==='smith'&&owned?Object.entries(b.legacyOrders??{}).reduce((sum,[r,bag])=>sum+(Number(r)!==p.role?(bag[item]??0):0),0):0;
  const available=owned?Math.max(0,freeAt(s,b,item)-earmarked):Math.min(yourOrder,b.stock[item]??0);
  const room=type==='withdraw'?packRoom(s,p,item):storeRoom(s,b,item);
  if(!room)return type==='withdraw'?packFull():msg(false,'The storehouse is full.');
  const taken=shift(from,to,item,Math.min(room,type==='withdraw'?Math.min(qty,available):qty));
  if(!taken){err='None available here, or it is reserved for an order.';break;}
  if(type==='withdraw'&&yourOrder){const bag=b.legacyOrders[p.role];add(bag,item,-Math.min(yourOrder,taken));if(!count(bag))delete b.legacyOrders[p.role];}
  if(type==='withdraw'&&b.qualities[item])p.quality[item]=b.qualities[item];
  if(type==='deposit'&&p.quality[item])b.qualities[item]=p.quality[item];
  if(!p.pack[item]&&p.weapon===item&&!gearEquippedItem(p,'weapon'))p.weapon=null;if(!p.pack[item]&&p.armor===item&&!gearEquippedItem(p,'armor'))p.armor=null;
  break;
 }
 case 'carryCorpse':{
  const d=record(s.drops,a.id);
  if(!canReachCorpse(s,p,d))return msg(false,'Stand within reach of an unreserved body you are allowed to move.');
  if(p.bodyCart)return msg(false,'Unhitch the cart before carrying a body.');
  if(!holdBody(s,p,d))return msg(false,'You can carry only one body.');
  return msg(true,'Body carried. Press Attack to put it down, use the Field Menu, or bring it to a handcart.');
 }
 case 'dropCorpse':return dropHeldCorpse(s,p);
 case 'hitchBodyCart':case 'loadBodyCart':case 'unloadBodyCart':case 'cartStore':case 'cartTake':
  return looseBodyCart(s,p,a,type);
 case 'corpseLoot':case 'harvestCorpse':{
  const d=record(s.drops,a.id);
  if(!canReachCorpse(s,p,d))return msg(false,'Stand within reach of the body on the same floor to scavenge.');
  if(type==='harvestCorpse'){
   if(!packRoom(s,p,'meat'))return packFull();
   if(d.corpse.meat<=0)return msg(false,'There is no meat to harvest.');
   d.corpse.meat--;add(p.pack,'meat',1);grant(s,p,2);
   eventPoint(s,'gather',p.x,p.y,d.x,d.y,d,'gather',true,'foliage');removeSpentCorpse(s,d);
   return msg(true,'Harvested one Meat.');
  }
  const loot=things(d.pack).filter(([k])=>COMMODITIES.includes(k));
  const all=a.all===true,stack=a.stack===true;
  if((!all&&!item)||!loot.some(([k])=>all||k===item))return msg(false,'That part of the inventory is already empty.');
  let taken=0;
  for(const [k,n] of loot)if(all||k===item){
   const moved=shift(d.pack,p.pack,k,Math.min(packRoom(s,p,k),all||stack?n:qty));taken+=moved;
   if(moved&&d.qualities?.[k])p.quality[k]=Math.max(p.quality[k]??0,d.qualities[k]);
  }
  removeSpentCorpse(s,d);return taken?msg(true,'Moved loot into your inventory.'):packFull();
 }
 case 'pickup':{
  const d=record(s.drops,a.id);if(d?.corpse)return msg(false,'Open the body’s loot inventory first.');
  if(!d||d.reserved||!canReachDrop(s,p,d)){err='Walk to an unreserved pile.';break;}
  if(!canTakeDrop(s,p,d)){err='Those belongings are not yours to take.';break;}
  let picked=0;
  for(const [k,n] of things(d.pack)){
   const moved=shift(d.pack,p.pack,k,Math.min(n,packRoom(s,p,k)));picked+=moved;
   if(moved&&d.qualities?.[k])p.quality[k]=Math.max(p.quality[k]??0,d.qualities[k]);
  }
  if(!picked)return packFull();
  if(!count(d.pack))delete s.drops[d.id];
  else dialogue=msg(true,'Picked up '+picked+'; the rest stays here.');
  break;
 }
 case 'drop':{
  if(!houseLevel(p)&&wetPlacementTile(s,Math.floor(p.x+.27),Math.floor(p.y))){err='Move onto dry ground before dropping supplies.';break;}
  const bag={};
  if(!item||!shift(p.pack,bag,item,qty)){err='Nothing to drop.';break;}
  const d=depositDrop(s,p,bag,sector(s,p.x,p.y),.27);
  if(!d){shift(bag,p.pack,item,qty);err='No clear ground to set that down.';break;}
  if(p.quality[item])d.qualities={[item]:p.quality[item]};
  if(!p.pack[item]&&p.weapon===item&&!gearEquippedItem(p,'weapon'))p.weapon=null;if(!p.pack[item]&&p.armor===item&&!gearEquippedItem(p,'armor'))p.armor=null;
  break;
 }
 case 'packForage':{
  if(!item||!own(REALM_FORAGE,item)||!pay(p.pack,{[item]:1}))return msg(false,'Gather fruit before packing provisions.');
  add(p.pack,'food',1);return msg(true,'Packed one ration for cooking, trade or town stores.');
 }
 case 'eat':{
  const meal=Object.hasOwn(INDUSTRY_FOOD,item)?INDUSTRY_FOOD[item]:null;
  const need=item==='water'?'water':'food';
  if((!['water','food'].includes(item)&&!meal)||!p.pack[item]){err='No food or water in your pack.';break;}
  add(p.pack,item,-1);
  p[need]=Math.min(option(s,'heroNeeds'),p[need]+(meal??36)*option(s,need==='food'?'foodRestore':'waterRestore')*(1+specialBuff(p,need==='food'?'foodValue':'waterValue')+(need==='water'?((p.stamina<40?specialBuff(p,'drinkTired'):0)+(p.buffs?.fortune>s.time?specialBuff(p,'luckyDrink'):0)):0)));break;
 }
 case 'stat':
  if(!own(STATS,a.stat)||p.points<1||specialRank(p,a.stat)>=SPECIAL_MAX){err='No point available or stat already at '+SPECIAL_MAX+'.';break;}
  p.points--;p.stats[a.stat]=specialRank(p,a.stat)+1;break;
 case 'specialLearn':err=chooseSpecial(p,a.id);break;
 case 'specialSlot':err=assignSpecialSlot(p,a.id??null,a.slot);break;
 case 'specialMove':err=useTreeMove(s,p,a.id);break;
 case 'ability':err=ability(s,p,a);break;
 case 'gearPart':case 'gearAssemble':case 'gearRune':case 'gearSocket':case 'gearRepair':case 'gearSalvage':case 'gearScrapPart':case 'gearCommission':case 'gearClaim':{
  if(!near()||b.type!=='smith'){err='Walk into the blacksmith’s shop.';break;}
  if(!canUseFactionService(s,p,b)&&type!=='gearClaim'){err='This faction has not given you Interaction permission.';break;}
  if(type==='gearCommission'&&!Object.values(s.people).some(n=>n.job===b.id&&n.hp>0&&n.settled)){
   err='No smith is assigned here. You can still make components yourself.';break;
  }
  if(type==='gearClaim'&&!packRoom(s,p,'gear'))return packFull();
  const result=type==='gearCommission'?gearForgeCommission(s,p,b,a.kind):type==='gearClaim'?gearClaimOrder(p,b,a):gearForgeAction(s,p,b,a,net=>net<=packRoom(s,p,'gear'));
  if(!result.ok)err=result.message;
  else {if(result.xp)grant(s,p,result.xp);dialogue=msg(true,result.message);}
  break;
 }
 case 'gearEquip':case 'gearUnequip':{
  if(p.combat||p.guardHeld){err='Lower your guard and finish your attack before changing equipment.';break;}
  const result=gearEquipAction(p,a);
  if(!result.ok)err=result.message;else dialogue=msg(true,result.message);
  break;
 }
 case 'forge':
  if(!near()||b.type!=='smith')err='Walk into the blacksmith’s shop.';
  else if(s.settlementGen>=3&&a.self)err='Craft components first, then assemble them at the forge.';
  else if(!canUseFactionService(s,p,b)||!canInteractProperty(s,p,b)&&!a.self&&a.source!=='pack')err='A foreign smith won’t draw from their town stock for you.';
  else if(s.localDialogue&&!a.self&&!Object.values(s.people).some(n=>n.job===b.id&&n.hp>0&&n.settled))err='No smith is assigned here. You can still forge it yourself.';
  else {err=smithOrder(s,p,b,a);if(!err)dialogue=msg(true,a.self?'The item is in your pack.':'Order accepted. Check the forge again once the smith has finished.');}
  break;
 case 'ammo':
  if(!['arrows','bolts'].includes(item)||!pay(p.pack,realmCost(s,item==='bolts'?{ore:1,wood:1}:{wood:1,fiber:1},'gearCost'))){err='Arrows need wood and fiber; bolts need wood and ore.';break;}
  add(p.pack,item,option(s,'ammoYield'));break;
 case 'equip':
  if(!item||!GEAR[item]||!p.pack[item]||GEAR[item].slot==='tool'){err='Choose gear in your pack.';break;}
  if(p.gearEquipped)delete p.gearEquipped[GEAR[item].slot];p[GEAR[item].slot]=item;break;
 case 'deploy':{
  const modular=a.gear?record(p.gearItems??{},a.gear):null;
  if(a.gear&&(!modular||modular.kind!=='ballista'||!modular.durability)){err='Choose a working mini-ballista from your pack.';break;}
  if(houseLevel(p)||!modular&&!p.pack.ballista||blocked(s,p.x+.75,p.y)||wetPlacementFootprint(s,p.x+.75,p.y,.4)){err='You need a mini-ballista and clear dry ground.';break;}
  if(modular)delete p.gearItems[modular.id];else add(p.pack,'ballista',-1);
  if(p.weapon==='ballista'&&!p.pack.ballista)p.weapon=null;
  const id=next(s,'g');s.ballistae[id]={id,role,x:p.x+.75,y:p.y,aim:true,ready:0,...(modular?{gearItem:modular}:{})};break;
 }
 case 'ballista':{
  const g=record(s.ballistae,a.id);if(!g||g.role!==role||distance(g,p)>1.5){err='Stand beside your deployed ballista.';break;}
  if(a.mode==='pack'){
   if(!packRoom(s,p,'ballista'))return packFull();
   if(g.gearItem)(p.gearItems??={})[g.gearItem.id]=g.gearItem;else add(p.pack,'ballista',1);
   delete s.ballistae[g.id];
  }else g.aim=!g.aim;
  break;
 }
 case 'attack':err=usesDuels(s)?playerDuelAttack(s,p,a):playerAttack(s,p,a.target);break;
 case 'guard':err=usesDuels(s)&&typeof a.held==='boolean'?setGuard(s,p,a.held):'Guard is not available.';break;
 case 'learnSpell':{
  const spec=record(REALM_SPELLS,a.spell),known=learnedRealmSpells(p.learnedSpells);
  if(!spec)return msg(false,'This scroll does not describe a known spell.');
  if(known.includes(a.spell))return msg(false,'You already know '+spec.name+'.');
  if(!pay(p.pack,{[spec.scroll]:1}))return msg(false,'Keep a '+spec.name+' scroll in your pack.');
  p.learnedSpells=[...known,a.spell];return msg(true,'Learned '+spec.name+'. Press X to open your spellbook.');
 }
 case 'readySpell':{
  if(a.spell!==null&&!learnsRealmSpell(p,a.spell))return msg(false,'Learn this spell first.');
  if(a.spell===null)delete p.readySpell;else p.readySpell=a.spell;
  return msg(true,a.spell===null?'Primary attack restored.':REALM_SPELLS[a.spell].name+' ready on left click.');
 }
 case 'spell':err=usesDuels(s)?playerSpell(s,p,a.spell,a.target):'Combat spells are not available.';break;
 case 'revive':
 case 'aid':err='Fallen characters do not revive. Continue with a new character or advisor.';break;
 case 'road':err=planRoad(s,p,a);if(!err&&s.retribution)dialogue=msg(true,'Road staked for free. Start at the first marker.');break;
 case 'cancelRoad':{
  const job=record(s.roadJobs,a.id),point=job&&draftRoad(s,job),flag=s.buildings[job?.flag];
  if(!s.retribution||!point||!flag||!canBuildSite(s,p,a.id)||!nearSiteWork(s,p,{...point,waterWork:job.kind!=='dirt'&&wetPlacementTile(s,point.x,point.y)})){err='Stand beside the active segment of your own project.';break;}
  if(!pendingHaul(s,job,point)||count(job.material)&&!depositDrop(s,point,job.material,job.flag)){err='Clear dry ground for recovering the materials.';break;}
  delete s.roadJobs[job.id];dialogue=msg(true,'Order cancelled. Completed segments remain.');break;
 }
 case 'market-zone':
 case 'marketZone':return defineMarketZone(s,p,a.flag,a.points,canBuildProperty);
 case 'civicStallBuy':if(!packRoom(s,p,'goods'))return packFull();return buyCivicStall(s,p,a.id,a.item,civicApi);
 case 'tavernBuy':if(!packRoom(s,p,'goods'))return packFull();return buyTavernServing(s,p,b,a.item,civicApi);
 case 'civicSmithBuy':if(!packRoom(s,p,'gear'))return packFull();return buyCivicSmithGear(s,p,b,a.gear,civicApi);
 case 'wall':err=planWall(s,p,a);break;
 case 'market':
  if(!near()||b.type!=='market'||!canInteractProperty(s,p,b))err='Visit your settlement market to dispatch a caravan.';
  else if(s.localDialogue&&!Object.values(s.people).some(n=>n.job===b.id&&n.hp>0&&n.settled))err='Assign a merchant to this market before placing an order.';
  else err=openOrder(s,p,b,a);
  break;
 case 'cancel':{
  const o=record(s.markets,a.id);if(!near()||!canInteractProperty(s,p,b)||!o||o.abort||['done','cancelled'].includes(o.phase)){err='No active order to cancel.';break;}
  o.abort=true;if(o.phase==='loading')o.phase='cancelling';break;
 }
 case 'visit':case 'quest':{
  if(s.directed){err='Speak to a resident for local quests.';break;}
  const id=String(a.id);if(!/^-?\d+,-?\d+$/.test(id)){err='Choose a nearby settlement.';break;}
  const q=sitesFor(s,...id.split(',').map(Number),s.settlementGen);
  if(!q||distance(p,q)>4){err='Walk into the settlement.';break;}
  err=quest(s,p,touchSite(s,q),a);break;
 }
 case 'shopCheckout':return checkoutRealmShop(s,p,a,realmTradePrice,net=>net<=packRoom(s,p,'goods'));
 case 'barter':{
  if(item==='lockpick'&&s.localDialogue){err='Buy lockpicks from a stocked market stall.';break;}
  const q=record(s.known,a.id);
  if(!q||(s.directed?!(p.inside&&s.buildings[p.inside]?.type==='market'&&s.buildings[p.inside]?.flag===stewardData(s).towns[q.id]?.flag):distance(p,q)>4)||!item||item==='gold'){err='Visit the trading post.';break;}
  if(a.mode==='buy'&&qty>packRoom(s,p,item))return packFull();
  const buy=a.mode==='buy', from=buy?q.stock:p.pack,to=buy?p.pack:q.stock;
  const rate=realmTradePrice(s,item,buy?'buy':'sell');
  if(!has(from,{[item]:qty})||!has(to,{gold:rate*qty})){err='Not enough stock or gold.';break;}
  shift(from,to,item,qty);shift(to,from,'gold',rate*qty);dialogue=msg(true,(buy?'Bought ':'Sold ')+qty+' '+display(item)+' for '+rate*qty+' gold.');break;
 }
 case 'party':{
  const n=record(s.people,a.id),check=residentPartyReadiness(s,p,n);
  if(!check.ok)return msg(false,check.reason);
  if(n.party===role){
   const destination=companionTownAt(s,p,n);
   n.party=null;releaseDuty(s,n);
   if(s.directed)noteWorld(s,'party.left',{person:n.id,hero:p.id,town:n.town??n.flag,destination:destination?.id??null});
   if(!destination)return msg(true,n.name+' has left your party.');
   settleCompanion(s,p,n,destination);
   return msg(true,n.name+' settled at '+(s.director?.towns?.[n.town]?.name??'your town')+
    (n.home?'. They have a bed and are available for work.':'. They’ll wait for work and look for a free bed.'));
  }
  // Complete critical deliveries before resigning. The old worker pack
  // holds settlement supplies; leave and preserve them under its banner.
  if(check.employed&&count(n.pack)&&!dropBag(s,n))return msg(false,'I need dry ground to leave these work supplies behind.');
  releaseDuty(s,n);n.party=role;n.job=null;n.adventurer=null;n.bed=false;n.leisure=null;
  // Clear the conversation hold rather than leaving a new companion
  // unable to follow for the dialogue timeout.
  delete n.talking;
  if(s.directed)noteWorld(s,'party.joined',{person:n.id,hero:p.id,town:n.town??n.flag,resigned:check.employed});
  return msg(true,n.name+(check.employed?' left their job and joined your party.':' joined your party.'));
 }
 case 'give':{
  const n=record(s.people,a.id);
  if(!n||n.party!==role||!matchingHouseFloor(p,n)||distance(p,n)>2||!item||!p.pack[item]){err='Stand beside your companion with the item in your pack.';break;}
  shift(p.pack,n.pack,item,qty);
  if(GEAR[item]?.slot==='weapon'&&item!=='ballista')n.weapon=item;
  if(GEAR[item]?.slot==='armor')n.armor=item;
  if(p.quality[item])n.quality[item]=p.quality[item];
  if(!p.pack[item]&&p.weapon===item&&!gearEquippedItem(p,'weapon'))p.weapon=null;
  if(!p.pack[item]&&p.armor===item&&!gearEquippedItem(p,'armor'))p.armor=null;
  break;
 }
 case 'recruit':if(!near()||!ownsProperty(s,p,b))err='Walk to the military building.';else err=recruit(s,p,b,a.person);break;
 case 'commissionRegiment':{
  const cap=s.people[a.id],flag=cap&&s.buildings[cap.flag];
  if(s.royalRealms!==1||!alive(cap)||distance(p,cap)>2.5||!inSameSpace(s,p,cap)||!alive(flag)||flag.generated||!ownsProperty(s,p,flag))return msg(false,'Speak to a Captain from your own settlement.');
  return assignRoyalRegiment(s,p,flag.id,cap.id,null,royalRegimentApi);
 }
 case 'muster':if(!near()||!ownsProperty(s,p,b))err='Walk to the flag.';else err=muster(s,p,b);break;
 case 'order':
  if(!['melee','ranged','magic','all'].includes(a.kind)||!['charge','hold','follow'].includes(a.order)){err='Choose a formation and order.';break;}
  for(const f of Object.values(s.formations))if((a.kind==='all'||f.kind===a.kind)&&(!s.directed||f.role===role)){
   if(a.order==='hold'){
    f.holdHeading=marchHeading(p);
    const n=f.members.map(id=>s.people[id]).filter(Boolean);
    f.anchored=Object.fromEntries(n.map(x=>[x.id,{x:x.x,y:x.y}]));
   }
   f.role=role;f.order=a.order;
  }
  break;
 case 'chat':{
  const text=typeof a.text==='string'?a.text.trim().slice(0,160):'';
  if(!text){err='Write a short message first.';break;}
  if(s.directed){pushReport(s,'Dungeon Master',text,'question');break;}
  log(s,(role===1?'Daedalus: ':'Player 2: ')+text);break;
 }
 default:err='Unknown action.';
 }
 return err?msg(false,err):dialogue??msg(true,'');
}

// A shallow well accesses local groundwater connected to a freshwater
// intake. There is no separate infinite or duplicated stock: two wells
// tapping the same water share precisely the same authoritative units.
const wellSurvey=new WeakMap(),WELL_INTAKE_RADIUS=12;
function wellIntakeEligible(s,b,x,y){
 const t=terrain(s,x,y),q={x:x+.5,y:y+.5};
 if(t==='ocean'||marineWaterAt(s,x,y,t)||!sameRealmLand(s,b,q)||distance(b,q)>WELL_INTAKE_RADIUS)return false;
 const owner=sector(s,q.x,q.y);
 return !owner||owner===b.flag;
}
function wellIntakeConnected(s,b,x,y){
 if(!wellIntakeEligible(s,b,x,y))return false;
 const head=groundHeight(s,b.x,b.y),sourceHeight=groundHeight(s,x+.5,y+.5);
 if(sourceHeight>head+.7||head-sourceHeight>2.2)return false;
 // A nearby channel across a high ridge is not hydraulically connected.
 const dx=x+.5-b.x,dy=y+.5-b.y,dist=Math.hypot(dx,dy);
 for(let step=1;step<dist;step+=1.25)
  if(groundHeight(s,b.x+dx*step/dist,b.y+dy*step/dist)>Math.max(head,sourceHeight)+.58)return false;
 return true;
}
export function wellWaterStatus(s,b){
 if(b?.type!=='well'||!(b.hp>0)||b.buried)return null;
 const prior=wellSurvey.get(b),map=s.mapRevision??0,liquid=s.waterRevision??0;
 if(prior?.world===s&&prior.x===b.x&&prior.y===b.y&&prior.until>s.time){
  if(prior.point){
   const {x,y}=prior.point;
   const units=waterAt(s,x,y);
   if(prior.map===map&&units>=1&&wellIntakeEligible(s,b,x,y))return {x,y,units};
  }else if(prior.map===map&&prior.liquid===liquid)return null;
 }
 // Only survey the geology of tiles that already hold actual water;
 // share the Gatherer's bounded distance-ordered search cache.
 const found=nearNode(s,b,'water',WELL_INTAKE_RADIUS,null,b.flag,null,(_q,x,y)=>wellIntakeConnected(s,b,x,y));
 const point=found?{x:Math.floor(found.x),y:Math.floor(found.y)}:null;
 wellSurvey.set(b,{world:s,x:b.x,y:b.y,until:s.time+(point?6:2),map,liquid,point});
 return point?{...point,units:waterAt(s,point.x,point.y)}:null;
}
export function canReachWell(s,n,b){
 if(!b||b.type!=='well'||b.hp<=0||b.buried||!n?.hp||n.ghost||n.inside||distance(n,b)>1.72)return false;
 for(let i=1;i<=3;i++)if(wallBlocks(s,n.x+(b.x-n.x)*i/4,n.y+(b.y-n.y)*i/4))return false;
 return true;
}
function drawWell(s,n,b){
 if(!canReachWell(s,n,b))return false;
 const q=wellWaterStatus(s,b);if(!q)return false;
 const {x,y}=q;
 if(!takeSurfaceWater(s,x,y))return false;
 add(n.pack,'water',1);
 return true;
}
function wellStand(s,n,b){
 const heading=Math.atan2(n.y-b.y,n.x-b.x),length=b.radius+.25;
 for(const k of [0,1,-1,2,-2,3,-3,4]){
  const a=heading+k*Math.PI/4,q={x:b.x+Math.cos(a)*length,y:b.y+Math.sin(a)*length,hp:1};
  if(!blocked(s,q.x,q.y)&&!wetPlacementTile(s,Math.floor(q.x),Math.floor(q.y))&&canReachWell(s,q,b))return {x:q.x,y:q.y};
 }
 return null;
}
function provisioner(s,n,b,dt){
 const bag=(n.pack.food??0)+(n.pack.water??0);
 if(bag>=9||n.task?.kind==='supply-return'){
  if(n.task?.kind==='supply-return'&&(n.workAt??0)>s.time)return;
  n.task={kind:'supply-return'};
  if(walk(s,n,atBuilding(b),dt)){
   const old={};for(const k of ['food','water','fiber'])shift(n.pack,old,k,n.pack[k]??0);
   const units=count(old);
   if(units&&!depositDrop(s,n,old,n.flag)){
    for(const k of ['food','water','fiber'])shift(old,n.pack,k,old[k]??0);
    n.workAt=s.time+1.5;return;
   }
   civicWork(s,n,units);n.task=null;
  }
  return;
 }
 if(processWildBody(s,n,b,dt))return;
 // Balance the basket without waiting forever when one source is absent.
 const waterFirst=(n.pack.water??0)<4&&(n.pack.water??0)<=(n.pack.food??0);
 const order=waterFirst?['water','bush']:['bush','water'];
 let kind=n.task?.kind,goal=['water','bush','well-water'].includes(kind)?n.task.goal:null;
 if(kind==='well-water'&&(!wellWaterStatus(s,s.buildings[goal?.well])||n.task.until<s.time)){
  if(n.task.until<s.time)n.wellRetry=s.time+16;
  n.task=null;goal=null;
 }
 if(!goal&&(n.resourceRetry??0)<=s.time){
  for(const key of order){
   if(key==='water'&&(n.wellRetry??0)<=s.time){
    const wells=buildingsOf(s,'well',n.flag).filter(q=>distance(b,q)<=22&&wellWaterStatus(s,q))
     .sort((a,z)=>distance(n,a)-distance(n,z)||a.id.localeCompare(z.id));
    for(const q of wells){
     const at=wellStand(s,n,q);if(!at)continue;
     goal={...at,well:q.id};kind='well-water';break;
    }
    if(goal)break;
   }
   goal=nearNode(s,b,key,key==='water'?22:13,n.flag,null,key==='bush'?'food':null);
   if(!goal&&key==='water')goal=nearNode(s,b,key,22,null,n.flag);
   if(goal){kind=key;break;}
  }
 }
 if(!goal){
  if((n.resourceRetry??0)<=s.time)n.resourceRetry=s.time+1.65;
  if(bag)n.task={kind:'supply-return'};else walk(s,n,atBuilding(b),dt);
  return;
 }
 if(kind==='well-water'){
  n.task={kind,goal,until:n.task?.kind===kind?n.task.until:s.time+35};
  const well=s.buildings[goal.well];
  if(!canReachWell(s,n,well)){walk(s,n,goal,dt);return;}
  if((n.workAt??0)>s.time)return;
  drawWell(s,n,well);
  n.task=null;n.workAt=s.time+rate(s,1.35,'workSpeed');return;
 }
 n.task={kind,goal};
 if(distance(n,goal)>1.2){walk(s,n,goal,dt);return;}
 if((n.workAt??0)>s.time)return;
 harvest(s,n,cellKey(Math.floor(goal.x),Math.floor(goal.y)),kind==='water'?'scoop':'food');
 n.task=null;n.workAt=s.time+rate(s,1.35,'workSpeed');
}
export function enableDirector(s,{combat=false}={}){
 if(combat)s.combatRules=2;
 s.directed=true;s.earth??={};s.waters??={};s.roadTypes??={};s.roadLinks??={};s.walls??={};s.footpaths??={};
 const d=stewardData(s);
 if(s.players[1])delete s.players[1];
 if(!d.disembodied){d.disembodied=true;reveal(s,s.players[2]);}
 return d;
}
const townBody=(s,k)=>k==='flag'?1:k==='tent'?1.28:k==='tower'?1.42:s.settlementGen>=3?(k==='market'||k==='barracks'?2.55:2.25):2.05;
function townHouse(s,t,kind,x,y,stock={},facing=null,angle=null){
 if(unableToClaim(s,t)&&(kind==='flag'||!t.flag||sector(s,x,y)!==t.flag))return null;
 const r=townBody(s,kind);if(wetBuildingFootprint(s,x,y,r))return null;
 const id='g'+t.id+':'+(++t.count);
 const b={id,type:kind,x,y,flag:t.flag??id,radius:r,hp:kind==='tower'?160:100,stock,qualities:{},queue:[],generated:true};
 const clearing=constructionClearance(s,b);if(!clearing)return null;
 s.buildings[id]=b;resetBuildingQueries(s);t.structures.push(id);if(kind==='flag'){t.flag=id;b.flag=id;b.nextVisitor=Infinity;}
 if(s.directed&&kind!=='flag'){
  if(facing!=null)b.facing=facing;if(Number.isFinite(angle))b.angle=angle;
  if(!attachStreet(s,b,{keep:facing!=null})){delete s.buildings[id];resetBuildingQueries(s);t.structures.pop();return null;}
 }
 applyConstructionClearance(s,clearing);
 if(!unableToClaim(s,t))claim(s,b,t.warKind==='Orc'&&kind==='flag'?0:1);return b;
}
// The continental atlas remains untouched. The local frontier adds a compact
// settled district and actual roads around the starting clearing once per save.
export function enableSlowerClock(s){
 if(s.calendar?.version===1||!Number.isFinite(s.time))return false;
 return retimeRealmCalendar(s,5);
}

export function enableLivingFrontier(s){
 const upgraded=!!s.localDialogue&&s.calendar?.version===1&&enableTectonics(s);
 if(s.frontier?.version||s.settlementGen<3)return upgraded;
 const d=stewardData(s),occupied=Object.values(s.buildings).filter(b=>b.hp>0);
 const spacing=realmSettlementSpacing(s.settlementGen);
 const directions=[0,1,2].map(i=>hash(s.seed,i,0,966)*.28+i*Math.PI*2/3+hash(s.seed,0,0,967)*Math.PI*2);
 const sites={},network={version:1,sites,links:[]};const filled=[];
 const point=(x,y)=>({x:Math.floor(x)+.5,y:Math.floor(y)+.5});
 const room=(x,y)=>occupied.some(b=>Math.hypot(b.x-x-.5,b.y-y-.5)<b.radius+.8)||wallBlocks(s,x+.5,y+.5,.44);
 const viable=u=>!waterTile(terrain(s,u.x,u.y))&&terrain(s,u.x,u.y)!=='peak';
 const path=(a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y,n=distance(a,b);
  if(n<.6)return null;
  for(const bend of [0,4,-4,8,-8,13,-13,20,-20,29,-29]){
   const line=curvingTrail([a,point((a.x+b.x)/2-dy/n*bend,(a.y+b.y)/2+dx/n*bend),b]);
   if(line.every(u=>terrain(s,u.x,u.y)!=='ocean'&&terrain(s,u.x,u.y)!=='peak'&&!room(u.x,u.y)))return line;
  }
  return null;
 };
 const put=(line,tier)=>{
  for(let i=0;i<line.length;i++){
   const v=line[i],k=cellKey(v.x,v.y);
   s.roads[k]??=terrain(s,v.x,v.y)==='river'?'wood':tier==='major'?'stone':'dirt';
   s.roadTypes[k]??=tier;addRoadLink(s,line[i-1],v);
  }
 };
 const anchors=Array.from({length:24},(_,i)=>point(Math.cos(i*Math.PI/12)*15,Math.sin(i*Math.PI/12)*15))
  .filter(u=>viable(u)&&!room(Math.floor(u.x),Math.floor(u.y)));
 for(let i=0;i<directions.length;i++)search:{
  const angle=directions[i];
  for(const delta of [0,.19,-.19,.37,-.37,.57,-.57,.82,-.82,1.02,-1.02])for(const radius of [42,38,46,35,51,56,61,68]){
   const a=angle+delta,u=point(Math.cos(a)*radius*spacing,Math.sin(a)*radius*spacing),[cx,cy]=chunkAt(u.x,u.y),id=cellKey(cx,cy);
   if(s.claims[id]||d.towns[id]||sites[id]||sitesFor(s,cx,cy,s.settlementGen)||occupied.some(b=>distance(u,b)<b.radius+18)||filled.some(q=>distance(u,q)<32*spacing))continue;
   const dry=[[0,0],[6,0],[-6,0],[0,6],[0,-6],[5,5],[-5,-5]].filter(([x,y])=>viable({x:u.x+x,y:u.y+y})).length;
   if(dry<6||!viable(u))continue;
   const prior=filled.slice().sort((a,b)=>distance(a,u)-distance(b,u));
   let route=null,bridge=null,end=null;
   for(const peer of prior){const line=path(peer,u);if(line){route=line;end=peer;break;}}
   if(!route){
    for(const start of anchors.slice().sort((a,b)=>distance(a,u)-distance(b,u))){
     const line=path(start,u);if(!line)continue;
     for(const peer of prior){const join=path(peer,start);if(join){bridge=join;end=peer;break;}}
     if(!prior.length||bridge){route=line;break;}
    }
   }
   if(!route)continue;
   const names=['Alderford','Emberwick','Foxbridge'],stage=i===0?'growing':i===1?'established':'flourishing';
   const q={...u,cx,cy,id,name:names[(i+(s.seed%3))%3],kind:'village',stage,role:'satellite',frontier:true,order:i};
   sites[id]=q;filled.push(q);if(bridge)put(bridge,'major');put(route,'major');
   if(end)network.links.push([end.id,q.id]);
   // A visible lane leads from the starting district to the nearest community.
   if(end&&!bridge&&i===1){
    const start=anchors.slice().sort((a,b)=>distance(a,u)-distance(b,u)).find(v=>path(v,u));
    if(start)put(path(start,u),'town');
   }
   break search;
  }
 }
 s.frontier=network;
 if(filled.length){
  const nearest=filled[0];
  // Extend the local road into the old regional network where the coast permits.
  const connected=nearSites(s,nearest.x,nearest.y,15*spacing,s.settlementGen).filter(q=>!q.frontier&&distance(q,nearest)<=175*spacing);
  for(const q of connected.slice(0,5)){
   const line=path(nearest,q);if(line){put(line,'major');network.links.push([nearest.id,q.id]);break;}
  }
  bumpMap(s);log(s,'Travelers mark '+filled.map(q=>q.name).join(', ')+' on your journal. Follow the road out of the clearing.');
 }
 return true;
}
function materializeTown(s,q,regional=false){
 const d=stewardData(s);if(d.towns[q.id])return d.towns[q.id];
 const clear=(x,y)=>!wetBuildingFootprint(s,x,y,townBody(s,'flag'))&&!buildingAt(s,x,y,.8)&&!wallNearLot(s,x,y,1)&&!sector(s,x,y)&&sameRealmLand(s,q,{x,y});
 let origin=clear(q.x,q.y)?q:null;
 search:for(let r=1;!origin&&r<=16;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
  const x=Math.floor(q.x)+dx+.5,y=Math.floor(q.y)+dy+.5;
  if(clear(x,y)){origin={x,y};break search;}
 }
 if(!origin)return null;
 const t=d.towns[q.id]={...q,x:origin.x,y:origin.y,count:0,structures:[],roster:[],flag:null,leader:null,faction:q.name,generated:true,...(regional?{regional:true}:{}),nextGrowth:s.time+rate(s,150*strategicPace(s),'townGrowth')};
 // If the charted site starts wet, move the new foundation to the nearest bank.
 const flag=townHouse(s,t,'flag',t.x,t.y);
 if(!s.claims[q.id])s.claims[q.id]=flag.id;bumpMap(s);townLanes(s,flag,t.kind);t.streetPlan=2;
 const types=q.kind==='camp'?['tent','gatherer','tent','store']:
  q.kind==='city'?['market','store','bank','smith','tavern','gatherer','home','home','house','barracks','range','university','tower']
  :q.kind==='town'?['market','store','bank','smith','tavern','gatherer','home','house','barracks','tower']
  :q.kind==='village'?['market','store','gatherer','home','house','smith','tower']
  :['market','store','gatherer','house','tent'];
 if(q.stage==='growing'&&q.kind==='town')types.splice(6);
 if(q.stage==='flourishing'&&q.kind==='village')types.push('store','home','bank');
 if(q.stage==='flourishing'&&q.kind==='city')types.push('home','market','store','house','smith');
 if(s.settlementGen>=3){
  const additions={camp:['tent'],farm:['tent','house','gatherer'],village:['home','house','store','lumber','smith','house','range'],town:['home','house','market','store','home','range','lumber','mine','house','tower','gatherer','home'],city:['home','house','home','house','market','store','gatherer','lumber','home','range','tower','bank','home','house','smith','university','mine','house']};
  types.push(...(additions[q.kind]??[]));
 }
 if(s.settlementGen>=4){
  const trades={farm:['farmstead','gristmill','bakehouse'],village:['joinery','loomhouse','pottery'],town:['bloomery','tannery','dyehouse','gristmill'],city:['bloomery','loomhouse','glassworks','bakehouse']};
  types.push(...(trades[q.kind]??[]));
 }
 if(s.dynasty===1&&s.localDialogue&&s.settlementGen>=6&&(['town','city'].includes(q.kind)||q.kind==='village'&&q.stage==='flourishing'))types.push('school');
 const houses=[];
 for(let i=0;i<types.length;i++){
  const k=types[i],plot=findLot(s,t,k);
  if(!plot)continue;
  const {x,y,facing,angle}=plot;
  const st=k==='store'?(q.kind==='camp'?{food:12,water:10,wood:6,stone:3}:{food:85,water:85,wood:26,stone:16,gold:4}):k==='bank'?{gold:95}:k==='market'?{food:12,water:12,wood:10}:{};
  const b=townHouse(s,t,k,x,y,st,facing,angle);
  if(b&&HOUSING.includes(k))houses.push(b);
 }
 // Established settlements can have a small stock made before the world starts.
 // Never seed the market shelf, or give a new camp/empty town manufactured stock.
 if(s.localDialogue&&['town','city'].includes(q.kind)&&q.stage!=='founding'&&t.structures.some(id=>s.buildings[id]?.type==='smith')){
  const depot=t.structures.map(id=>s.buildings[id]).find(v=>v?.type==='store');
  if(depot)Object.assign(depot.stock,{lockpick:q.kind==='city'?4:2,ore:4,charcoal:2});
 }
 if(!houses.length){const lot=findLot(s,t,'tent');if(lot){const h=townHouse(s,t,'tent',lot.x,lot.y,{},lot.facing,lot.angle);if(h)houses.push(h);}}
 ringWalls(s,t);
 const max=(q.stage==='growing'&&q.kind==='town'?7:q.stage==='flourishing'&&q.kind==='village'?11:q.stage==='flourishing'&&q.kind==='city'?22:({camp:3,farm:4,village:8,town:10,city:16}[q.kind]??4));
 const jobs=t.structures.map(x=>s.buildings[x]).filter(b=>own(JOBS,b.type));
 const roleNames=['Keeper','Warden','Merchant','Wayfinder','Craftsperson','Porter'];
 const count=(s.settlementGen>=3?Math.max(max,Math.round(t.structures.length*.95)):max)*option(s,'population');
 for(let i=0;i<Math.max(1,Math.min(36,Math.round(count)));i++){
  const h=houses[i%houses.length]??flag,id='resident:'+q.id+':'+i;
  const name=noms[Math.floor(hash(s.seed,i,Math.floor(q.x)*61+Math.floor(q.y),118)*noms.length)]+' '+roleNames[i%roleNames.length];
  const n=actor(id,h.x,h.y,null);
  Object.assign(n,{name,flag:t.flag,home:h===flag?null:h.id,job:i&&jobs.length?jobs[(i-1)%jobs.length].id:null,party:null,unit:null,mode:'resident',settled:true,mealUntil:s.time+realmDayLength(s),
   bed:false,inside:null,workAt:0,town:q.id,leader:i===0,socialAt:s.time+12+i*2});
  if(i===0)t.leader=id;
  n.pack={gold:2+(i%3),food:1};
  persona(s,n);
  s.people[id]=n;t.roster.push(id);
 }
 // Established settlements can fill actual spare beds after being discovered.
 // No residents are created here beyond the normal initial town population.
 flag.nextVisitor=s.time+rate(s,48,'visitorRate');
 t.initialCount=t.structures.length;noteWorld(s,regional?'town.established':'town.discovered',{town:t.id,name:t.name,kind:t.kind,stage:t.stage??null,leader:t.leader,structures:[...t.structures]});
 return t;
}
function planTradeSpur(s,b){
 const hub=ensureHub(s,b),[cx,cy]=chunkAt(hub.x,hub.y),candidates=[];
 for(let r=0;r<=6;r++){
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
   if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
   for(const [id] of existingRoads(s,cx+i,cy+j,s.settlementGen)){
    const [x,y]=id.split(',').map(Number),p={x:x+.5,y:y+.5},d=distance(hub,p);
    if(d<96)candidates.push({...p,d});
   }
  }
  if(candidates.length>=12)break;
 }
 if(!candidates.length)return;
 const targets=candidates.sort((a,b)=>a.d-b.d);
 if(targets[0].d<.9)return;
 for(const end of targets.slice(0,12)){
  const dx=end.x-hub.x,dy=end.y-hub.y,n=Math.hypot(dx,dy);
  for(const bend of [0,6,-6,13,-13]){
   const mid={x:(hub.x+end.x)/2-dy/n*bend,y:(hub.y+end.y)/2+dx/n*bend};
   const path=[...trail(hub,mid),...trail(mid,end).slice(1)];
   if(path.some(t=>!roadClear(s,t.x,t.y)))continue;
   const tiles=path.filter(p=>!roadAt(s,p.x,p.y));
   if(tiles.length){
    const id=next(s,'r');
    s.roadJobs[id]={id,flag:b.id,tiles,route:path,kind:'dirt',tier:'town',auto:true,i:0,worker:null,phase:'waiting',material:{},due:null};
   }
   return;
  }
 }
}
function participantTown(s,b){
 const d=stewardData(s);
 if(b.generated||b.captured)return Object.values(d.towns).find(t=>t.flag===b.id);
 if(d.towns[b.id]){const t=d.towns[b.id];t.faction??='hero:'+(b.owner??2);return t;}
 const t=d.towns[b.id]={id:b.id,flag:b.id,x:b.x,y:b.y,roster:[],structures:[],name:s.founding,kind:'settlement',leader:'p'+(b.owner??2),faction:'hero:'+(b.owner??2),generated:false};
 if(s.settlementGen>=2)planTradeSpur(s,b);
 noteWorld(s,'town.founded',{town:t.id,name:t.name,x:b.x,y:b.y,leader:t.leader});return t;
}
function neighborsForEvent(s,t){
 return Object.values(stewardData(s).towns).filter(a=>a.id!==t.id&&distance(a,t)<52);
}
function chooseCampaignEvent(s,d){
 const running=Object.values(d.events).filter(e=>!e.finished);
 if(running.length>=3)return;
 const candidates=Object.values(d.towns).filter(t=>t.generated&&t.kind!=='warcamp'&&!running.some(e=>e.plan.origin===t.id)&&
   buildingsOf(s,'store',t.flag).some(b=>b.stock.food>=3));
 if(!candidates.length)return;
 const roll=hash(s.seed,Math.floor(s.time),d.serial,31);
 const t=candidates[Math.floor(roll*candidates.length)],store=buildingsOf(s,'store',t.flag)[0];
 const pool=Object.values(s.people).filter(n=>n.flag===t.flag&&!n.party&&!n.unit&&!n.event&&!n.inside&&n.id!==t.leader&&n.hp>0);
 const peers=neighborsForEvent(s,t);
 if(option(s,'raidFrequency')&&roll>.90&&t.faction!=='Broken Tusk'&&t.faction!=='Mossfang'&&startRaid(s,t,roll))return;
 let type=t.kind==='camp'?'build':roll<.35?'fair':roll<.67?'survey':'build';
 if(type==='build'&&!option(s,'townGrowth')||type==='survey'&&!option(s,'expeditions'))type='fair';
 if(type==='build'){expandTown(s,d,t);return;}
 const sorted=pool.slice().sort((a,b)=>a.id.localeCompare(b.id));
 const workers=sorted.slice(0,Math.min(pool.length,EVENT_PLANS[type].minimum+Math.floor(roll*3)));
 if(workers.length<EVENT_PLANS[type].minimum)return;
 const angle=hash(s.seed,t.count,Math.floor(s.time),23)*Math.PI*2;
 const march={x:t.x+Math.cos(angle)*(type==='fair'?3:type==='build'?12:20),y:t.y+Math.sin(angle)*(type==='fair'?3:type==='build'?12:20)};
 let target=type==='survey'&&peers.length&&roll>.47?peers[0]:type==='build'?findLot(s,t,'lumber',march)??march:type==='fair'?{x:t.x,y:t.y}:march;
 if(waterTile(surfaceAt(s,Math.floor(target.x),Math.floor(target.y))))target={x:t.x,y:t.y+3};
 planEvent(s,t,type,workers,{x:target.x,y:target.y,town:target.id});
}
function growTownStage(s,t){
 if(!t.stage)return;
 const active=t.structures.filter(id=>s.buildings[id]?.hp>0).length;
 const next=t.stage==='founding'&&active>=(t.initialCount??4)+1?'growing':
            t.stage==='growing'&&active>=10?'established':
            t.stage==='established'&&active>=16?'flourishing':null;
 if(next){
  const previous=t.stage;t.stage=next;
  if(t.kind==='camp')t.kind='village';
  noteWorld(s,'town.developed',{town:t.id,previous,stage:next,kind:t.kind});
 }
 const residents=Object.values(s.people).filter(n=>n.flag===t.flag&&n.settled&&alive(n)).length;
 const kind=t.kind==='village'&&active>=22&&residents>=18?'town':t.kind==='town'&&active>=30&&residents>=28?'city':null;
 if(kind){const previous=t.kind;t.kind=kind;noteWorld(s,'town.promoted',{town:t.id,previous,kind,residents,structures:active});}
 const banner=s.buildings[t.flag];if(banner&&!Number.isFinite(banner.nextVisitor))banner.nextVisitor=s.time+rate(s,35,'visitorRate');
}
// On a cancelled march the party leaves its provisions where it actually stood.
function leaveCampaignCargo(s,e,fallback){
 if(!count(e.cargo))return;
 const participants=e.plan.participants.map(id=>s.people[id]??s.foes[id]).filter(n=>n&&Number.isFinite(n.x+n.y));
 const point=participants.find(n=>n.hp>0)??participants[0]??fallback;
 if(!point||!Number.isFinite(point.x+point.y))return;
 depositDrop(s,point,e.cargo,sector(s,point.x,point.y));
 e.cargo={};
}
function clearTavernStop(s,e){
 const q=e.tavernStop,inn=s.buildings[q?.inn];
 if(q&&inn?.tavernGuests)delete inn.tavernGuests[e.plan.id];
 for(const id of e.plan.participants){const n=s.people[id];if(n?.event===e.plan.id&&n.bed)n.bed=false;}
 delete e.tavernStop;
}
function expeditionTavern(s,d,e,t,roster,dt){
 if(!s.localDialogue||e.plan.kind!=='adventure'||!['outbound','return'].includes(e.stage))return false;
 const calendar=realmCalendarTime(s),phase=((calendar%DAY)+DAY)%DAY;
 let stop=e.tavernStop;
 if(!stop){
  if(phase<131||phase>154||e.lodgedDay===Math.floor(calendar/DAY)||(e.tavernRetry??0)>s.time)return false;
  e.tavernRetry=s.time+6;
  const inns=buildingsOf(s,'tavern').filter(b=>b.flag!==t.flag&&distance(roster[0],b)<14&&sameRealmLand(s,roster[0],b)&&
   !Object.values(b.tavernGuests??{}).some(v=>v>s.time)&&
   !Object.values(d.towns).some(other=>other.kind==='warcamp'&&other.flag===b.flag)&&
   b.stock.water>=roster.length&&Math.max(0,b.stock.food??0)+Math.max(0,b.stock.bread??0)+Math.max(0,b.stock.stew??0)>=roster.length&&
   Object.values(s.people).some(n=>alive(n)&&n.job===b.id&&!n.event&&!n.party&&!n.unit));
  const inn=nearest(inns,roster[0]);if(!inn)return false;
  stop=e.tavernStop={inn:inn.id,walkUntil:s.time+28,wake:(Math.floor(calendar/DAY)+1)*DAY+10,guests:{},slots:roster.map(n=>n.id)};
  (inn.tavernGuests??={})[e.plan.id]=s.time+(stop.wake-calendar)*realmClockPace(s)+12;
  e.lodgedDay=Math.floor(calendar/DAY);
 }
 const inn=s.buildings[stop.inn];
 if(!alive(inn)||calendar>=stop.wake){clearTavernStop(s,e);return false;}
 let waiting=false;
 for(const n of roster){
  const state=stop.guests[n.id];
  if(state==='left')continue;
  if(state==='resting'){waiting=true;continue;}
  let arrival=n.inside===inn.id;
  if(!arrival&&s.time<=stop.walkUntil){walk(s,n,inn,dt,2.9);arrival=n.inside===inn.id;}
  if(!arrival){if(s.time<=stop.walkUntil)waiting=true;else stop.guests[n.id]='left';continue;}
  if(!state){
   // Check the wallets the two purchases will use before spending any gold.
   const purse=n.civic?.purse?.gold??0,pack=n.pack?.gold??0,drinkCost=TAVERN_MENU.water;
   const food=['stew','bread','food'].find(k=>{
    const price=TAVERN_MENU[k];
    if(!(inn.stock[k]>0))return false;
    if(purse>=price)return purse-price>=drinkCost||pack>=drinkCost;
    return pack>=price&&(purse>=drinkCost||pack-price>=drinkCost);
   });
   if(!food||!inn.stock.water){stop.guests[n.id]='left';continue;}
   const sold=buyTavernServing(s,n,inn,food,civicApi);
   if(!sold.ok){if(s.time<=stop.walkUntil)waiting=true;else stop.guests[n.id]='left';continue;}
   // Consume the exact purchased unit. Pick the same purse used by the sale
   // (its pre-purchase balance determines which wallet it debited).
   const mealPack=purse>=TAVERN_MENU[food]?n.civic.purse:n.pack;
   if(mealPack?.[food])add(mealPack,food,-1);
   const cashBefore=n.civic?.purse?.gold??0;
   const drink=buyTavernServing(s,n,inn,'water',civicApi);
   if(drink.ok){
    const drinkPack=cashBefore>=drinkCost?n.civic.purse:n.pack;
    add(drinkPack,'water',-1);n.mealUntil=s.time+realmDayLength(s);
   }
   stop.guests[n.id]='fed';
  }
  const slot=TAVERN_COTS[stop.slots.indexOf(n.id)],{w,h}=roomBounds(inn);
  if(!slot){stop.guests[n.id]='left';continue;}
  const bed=roomWorld(inn,w*slot[0],h*slot[1]);
  if(walk(s,n,bed,dt,2.5)){n.bed=true;stop.guests[n.id]='resting';}
  waiting=true;
 }
 if(!waiting){clearTavernStop(s,e);return false;}
 e.at+=dt;return true;
}
const townSorties=new Set(['patrol','adventure','relief']);
const townMarches=new Set([...townSorties,'war']);
const UNREACHABLE_CONTACT=26;
function marchOpen(s,n,x,y){
 return !blocked(s,x,y,n.inside??null)&&!wetPlacementTile(s,x,y);
}
function marchBreadCrumb(m,lead,back){
 let x=lead.x,y=lead.y;
 for(let i=m.trail.length-1;i>=0;i--){
  const q=m.trail[i],gap=Math.hypot(q.x-x,q.y-y);
  if(gap>=back&&gap>0)return {x:x+(q.x-x)*back/gap,y:y+(q.y-y)*back/gap};
  back-=gap;x=q.x;y=q.y;
 }
 return {x:x-m.hx*back,y:y-m.hy*back};
}
function marchTownCompany(s,e,roster,point,dt,pace){
 const marchers=roster.filter(n=>!n.battleRetreat);
 let readyWounded=0;
 for(const n of roster)if(n.battleRetreat){
  const threats=nearCombat(s,n.x,n.y,7).filter(o=>battleVisible(s,n,o,7)&&seenWarEnemy(s,n,o));
  if(fallBackBattle(s,n,battleKit(n).w,threats,dt)){if(distance(n,point)<1.2)readyWounded++;}
  else marchers.push(n);
 }
 const lead=marchers.find(n=>!n.frontierNeed);if(!lead)return readyWounded;
 const gap=distance(lead,point),key=e.stage+':'+point.x+','+point.y;
 let m=e.march;
 if(m?.key!==key||m.lead!==lead.id){
  const length=Math.max(.001,gap);
  m=e.march={key,lead:lead.id,hx:gap>.04?(point.x-lead.x)/length:1,hy:gap>.04?(point.y-lead.y)/length:0,trail:[],narrow:false};
 }
 const previous={x:lead.x,y:lead.y};
 const gx=gap>.5?(point.x-lead.x)/gap:m.hx,gy=gap>.5?(point.y-lead.y)/gap:m.hy;
 const flank=side=>marchOpen(s,lead,lead.x+m.hx*.60-m.hy*.90*side,lead.y+m.hy*.60+m.hx*.90*side);
 const tight=!!lead.inside||(!flank(-1)&&!flank(1));
 const slack=marchers.some(n=>n!==lead&&!n.frontierNeed&&distance(n,lead)>3.5);
 if(gap>.47&&!attackInProgress(lead,s.time))walk(s,lead,point,dt,pace*(slack&&!tight?.52:.84));
 const step=distance(lead,previous);
 if(step>.012){
  const last=m.trail.at(-1);
  if(!last||distance(last,previous)>.43){
   m.trail.push(previous);if(m.trail.length>24)m.trail.shift();
  }
  m.hx=(lead.x-previous.x)/step;m.hy=(lead.y-previous.y)/step;
 }else if(!m.trail.length){m.hx=gx;m.hy=gy;}
 if(tight)m.squeezeUntil=s.time+.75;
 m.narrow=(m.squeezeUntil??0)>s.time;
 const arrived=distance(lead,point)<.58;
 let ready=(arrived?1:0)+readyWounded,j=0;
 for(const n of marchers){
  if(n===lead)continue;
  const index=j++,side=index%2?1:-1,rank=Math.floor(index/2);
  if(n.frontierNeed)continue;
  const back=.39+rank*.79,offset=.91*side;
  const flank={x:lead.x-m.hx*back-m.hy*offset,y:lead.y-m.hy*back+m.hx*offset};
  let dest=flank;
  // Keep ranks when space permits. At a doorway/bridge, follow steps
  // already walked by the leader instead of pathing through a bank or wall.
  if(m.narrow||!marchOpen(s,n,flank.x,flank.y)){
   const file=marchBreadCrumb(m,lead,1.03+index*.72);
   dest=marchOpen(s,n,file.x,file.y)?file:lead;
  }
  if(distance(n,dest)>.23&&!attackInProgress(n,s.time))walk(s,n,dest,dt,pace*1.09);
  if(arrived&&(distance(n,dest)<.53||distance(n,lead)<1.55&&m.narrow))ready++;
 }
 return ready;
}
function expeditionTargets(s,roster,ids){
 const out=new Map();
 for(const id of ids??[]){
  const n=s.foes[id]??s.people[id]??Object.values(s.players).find(p=>p.id===id);
  if(alive(n)&&!n.ghost&&!n.offline&&!n.bed&&roster.some(a=>isEnemyOf(s,a,n)))out.set(n.id,n);
 }
 return out;
}
function campaignFightProgress(s,record,roster,targets){
 let range=Infinity;
 for(const f of targets)for(const n of roster)range=Math.min(range,distance(f,n));
 const units=[...targets,...roster],health=units.map(n=>[n.id,n.hp]),prior=record.progress;
 const previous=new Map(prior?.health??[]);
 // A healer can offset damage to the party total. Individual damage
 // still counts as active combat, and can't be dismissed by a march timer.
 const injured=health.some(([id,hp])=>(previous.get(id)??0)>hp+.05);
 const advancing=!prior||range<prior.range-.18||injured||health.length!==previous.size||health.some(([id])=>!previous.has(id));
 record.progress={range:advancing?range:prior.range,health,at:advancing?s.time:prior.at};
 return s.time-record.progress.at<UNREACHABLE_CONTACT;
}
function roadBattle(s,e,roster,dt){
 let q=e.roadContact;
 const targets=expeditionTargets(s,roster,q?.targets);
 if(!q&&s.time<(e.roadContactAfter??0))return false;
 if((e.roadSurveyAt??0)<=s.time&&(!q||targets.size)){
  e.roadSurveyAt=s.time+.62;
  for(const n of roster){
   if(n.inside||n.frontierNeed)continue;
   for(const f of nearCombat(s,n.x,n.y,8.25)){
    if(targets.size>=12)break;
    if(alive(f)&&!f.bed&&!f.offline&&!f.ghost&&distance(f,n)<=7.8&&sameRealmLand(s,n,f)&&
       isEnemyOf(s,n,f)&&inSameSpace(s,n,f)&&(!q||distance(q,f)<15))targets.set(f.id,f);
   }
  }
 }
 if(!q&&targets.size){
  const lead=roster[0];q=e.roadContact={x:lead.x,y:lead.y,targets:[...targets.keys()]};
  const home=s.director?.towns[e.plan.origin],banner=s.buildings[home?.flag];
  if(home&&alive(banner)&&['patrol','adventure','relief'].includes(e.plan.kind))securitySight(s,lead,banner,home,dt,true);
  noteWorld(s,'patrol.road_contact',{event:e.plan.id,town:e.plan.origin,enemies:q.targets.length,x:q.x,y:q.y});
 }
 if(!q)return false;
 q.targets=[...targets.keys()];
 const close=[...targets.values()].filter(n=>distance(n,q)<17&&roster.some(a=>distance(a,n)<15));
 if(close.length&&campaignFightProgress(s,q,roster,close)){
  engage(s,roster,close,q,dt);e.at+=dt;return true;
 }
 const outcome=targets.size?'the road contact disengaged':'the road contact was defeated';
 noteWorld(s,'patrol.road_result',{event:e.plan.id,town:e.plan.origin,outcome});
 delete e.roadContact;e.roadContactAfter=s.time+5;
 return false;
}
function runCampaignEvent(s,d,e,dt){
 const {plan}=e,t=d.towns[plan.origin],roster=plan.participants.map(k=>s.people[k]??s.foes[k]).filter(n=>n&&n.hp>0);
 if(s.royalRealms===1&&plan.kind==='trade'&&royalEscortDelaysTrade(s,e)){e.at+=dt;return;}
 const phase=EVENT_PLANS[plan.kind],depot=t&&buildingsOf(s,'store',t.flag)[0];
 if(plan.kind==='build'&&t&&depot&&roster.length&&!['return','unload'].includes(e.stage)){
  const job=townWorkSite(s,t,e);
  if(e.stage==='assemble')job.state='Crew assembling at the storehouse';
  else if(e.stage==='load')job.state='Loading supplies';
  else if(e.stage==='outbound')job.state='Crew hauling supplies to the foundation';
 }
 if(!t||!roster.length||!depot||plan.kind==='build'&&!s.buildings[t.flag]?.hp){
  const band=d.events[e.ambushedBy];
  if(!roster.length&&band&&!band.finished&&band.intercept?.event===plan.id&&s.time<band.intercept.until)return;
  leaveCampaignCargo(s,e,depot??s.buildings[t?.flag]??t);
  closeCampaign(s,d,e,plan.kind==='raid'?'the raiders were defeated':plan.kind==='war'?'the army was defeated':['adventure','patrol','relief'].includes(plan.kind)&&!roster.length?'the expedition did not survive':'abandoned');return;
 }
 if(realmWildHostiles(s)&&usesDuels(s)&&['outbound','resolve','return'].includes(e.stage)){
  // Engagement pauses travel for both sides and keeps the expedition's
  // original destination intact. Only actual contact can take cargo.
  const attackers=d.events[e.ambushedBy];
  if(attackers&&!attackers.finished&&attackers.intercept?.event===plan.id){
   engage(s,roster,attackers.plan.participants.map(id=>s.foes[id]).filter(alive),roster[0],dt);
   e.at+=dt;return;
  }
  if(e.ambushedBy)delete e.ambushedBy;
  if(resolveWarbandInterception(s,d,e,t,roster,dt)){e.at+=dt;return;}
 }
 if(plan.coalition&&e.stage==='outbound'&&orcColumnSkirmish(s,e,roster,dt))return;
 if(plan.kind==='adventure')for(const n of roster)if(n.mana!=null)n.mana=Math.min(100,n.mana+dt*3.5*option(s,'manaRegen'));
 if(usesDuels(s)&&(t.kind!=='warcamp'&&townMarches.has(plan.kind)||plan.regiment)&&!e.tavernStop&&
    ['outbound','return'].includes(e.stage)&&roadBattle(s,e,roster,dt))return;
 if(plan.kind==='adventure'&&expeditionTavern(s,d,e,t,roster,dt))return;
 function group(point,rate=3.2,cart=plan.kind==='trade'){
  if((t.kind!=='warcamp'&&townMarches.has(plan.kind)||plan.regiment)&&['outbound','return'].includes(e.stage))
   return marchTownCompany(s,e,roster,point,dt,rate);
  let count=0;
  for(let i=0;i<roster.length;i++){
   const n=roster[i];
   if(n.frontierNeed)continue;
   const cols=plan.coalition?Math.min(5,Math.ceil(Math.sqrt(roster.length))):3;
   const row=Math.floor(i/cols),colCount=Math.min(cols,roster.length-row*cols);
   const spacing=plan.coalition?.73:.38;
   const dest={x:point.x+(i%cols-(plan.coalition?(colCount-1)/2:1))*spacing,y:point.y+row*(plan.coalition?.68:.37)};
   if(distance(n,dest)<.50||walk(s,n,dest,dt,rate,cart&&e.stage!=='assemble'))count++;
  }
  return count;
 }
 const stepTo=x=>eventStage(e,x,s.time);
 const deadline=s.time-e.at;
 const travelLimit=Math.max(60,Math.min(920,distance(t,plan.destination)/1.8+60));
 if(e.stage==='assemble'){
  const n=group(atBuilding(depot));if(n===roster.length)stepTo('load');
  else if(deadline>phase.staging+35){e.outcome='rendezvous failed';stepTo('return');}
 }else if(e.stage==='load'){
  if(!things(plan.cargo).every(([k,n])=>freeAt(s,depot,k)>=n)){e.outcome='unable to assemble supplies';stepTo('return');}
  else{for(const [k,n] of Object.entries(plan.cargo))shift(depot.stock,e.cargo,k,n);stepTo('outbound');}
 }else if(e.stage==='outbound'){
  const target=plan.destination.foe&&(s.foes[plan.destination.foe]??s.people[plan.destination.foe]);
  if(townSorties.has(plan.kind)&&plan.destination.foe&&!alive(target))stepTo('resolve');
  else if(group(plan.destination)===roster.length)stepTo('resolve');
  else if(deadline>travelLimit){e.outcome='route blocked';stepTo('return');}
 }else if(e.stage==='resolve'){
  if(plan.kind==='raid'||plan.kind==='war'){
   if(!e.campaignSupplied){
    e.campaignSupplied=true;
    if(e.cargo.food)add(e.cargo,'food',-Math.min(e.cargo.food,Math.ceil(roster.length/2)));
    if(e.cargo.water)add(e.cargo,'water',-Math.min(e.cargo.water,Math.ceil(roster.length/2)));
   }
   if(plan.kind==='raid')fightRaid(s,d,e,roster,dt);else territorialClash(s,d,e,roster,dt);
   const townBattle=plan.kind==='war'&&t.kind!=='warcamp';
   if(!e.outcome&&townBattle){
    const dst=knownTerritory(d,plan.destination.town),banner=s.buildings[dst?.flag];
    const foes=dst?territorialDefenders(s,dst,t):[];
    if(foes.length||banner){
     const real=foes.length?foes:[banner];
     if(!campaignFightProgress(s,e.objectiveFight??={},roster,real))e.outcome='the army could not reach the defended banner';
    }
   }
   if(e.outcome||!townBattle&&!plan.coalition&&deadline>phase.work+15){e.outcome??='the attackers withdrew';stepTo(e.occupied?'occupy':'return');}
   return;
  }
  if(plan.kind==='warband'){
   if(deadline<phase.work)return;
   pay(e.cargo,{food:1,water:1});e.outcome='the warband scouted the road and returned';
   noteWorld(s,'warband.scouted',{town:t.id,event:plan.id,x:plan.destination.x,y:plan.destination.y});
   stepTo('return');return;
  }
  if(plan.kind==='build'){
   const job=townWorkSite(s,t,e);
   if(job.state!=='Building'){
    if(!has(e.cargo,job.required)){e.outcome='the crew arrived without the required materials';stepTo('return');return;}
    for(const [k,n] of things(job.required))shift(e.cargo,job.materials,k,n);
    job.state='Building';
    noteWorld(s,'construction.materials_delivered',{site:job.id,town:t.id,units:count(job.materials)});
   }
   // The crew's second builder walks to the foundation and contributes
   // labor only when physically beside it, not while still on the road.
   let hands=1;
   for(const n of roster.slice(1)){
    if(nearSiteWork(s,n,job,Math.max(1.85,job.radius)))hands++;
    else moveWorkHand(s,n,job,job,dt);
   }
   const result=prepareLot(s,t,roster[0],job,dt,job.labor,hands);
   job.work=job.worked??0;
   if(!result&&deadline<210)return;
   const b=result===1?townHouse(s,t,job.type,job.x,job.y,{},job.facing,job.angle):null;
   if(b){
    delete s.construction[job.id];pay(job.materials,job.required);
    growTownStage(s,t);
    noteWorld(s,'construction.finished',{site:job.id,town:t.id,structure:b.type,building:b.id});
    noteWorld(s,'town.expanded',{town:t.id,building:b.id,structure:b.type,actorCount:roster.length,need:job.need});
    e.outcome=BUILD[b.type][0]+' constructed';
   }else{releaseTownWorkSite(s,e);e.outcome='foundation unsuitable';}
   stepTo('return');return;
  }
  if(plan.kind==='patrol'||plan.kind==='adventure'||plan.kind==='relief'){
   const objective=plan.destination.foe?(s.foes[plan.destination.foe]??s.people[plan.destination.foe]):null;
   const camp=knownTerritory(d,plan.destination.town);
   const foes=e.securityTargets?e.securityTargets.map(id=>securityFoeAt(s,id)).filter(o=>alive(o)&&!o.offline&&!o.ghost&&distance(o,plan.destination)<24&&roster.some(n=>isEnemyOf(s,n,o))):
    plan.destination.foe?(alive(objective)?[objective]:[]):camp?.kind==='warcamp'?campDefenders(s,camp):[];
   // Resolve victories/casualties in the world. The old phase timer
   // ordered the surviving party home even mid-fight.
   if(foes.length){
    const fight=e.objectiveFight??={};
    if(campaignFightProgress(s,fight,roster,foes)){engage(s,roster,foes,plan.destination,dt);return;}
    e.outcome='the party could not reach the remaining defenders';
   }else{
    if(!plan.destination.foe&&camp?.kind==='warcamp'){
     const banner=s.buildings[camp.flag];
     if(banner?.hp>0&&!roster.some(n=>distance(n,banner)<2)){
      group(banner);const approach=e.bannerApproach??={};
      if(campaignFightProgress(s,approach,roster,[banner]))return;
      e.outcome='the party cleared the defenders but could not reach the banner';
     }
     if(banner?.hp>0&&roster.some(n=>distance(n,banner)<2))takeCamp(s,d,camp,t);
    }
    e.outcome??='the party cleared its objective';
   }
   pay(e.cargo,{food:1,water:1});stepTo('return');return;
  }
  if(deadline<phase.work)return;
  if(plan.kind==='trade'){
   const peer=knownTerritory(d,plan.destination.town),target=peer&&buildingsOf(s,'store',peer.flag)[0],swap=plan.exchange;
   if(target&&swap&&friendlyTrade(s,d,t,peer)&&freeAt(s,target,swap.take)>=swap.in&&has(e.cargo,{[swap.give]:swap.out})){
    shift(e.cargo,target.stock,swap.give,swap.out);shift(target.stock,e.cargo,swap.take,swap.in);
    e.outcome='goods exchanged with '+peer.name;
    noteWorld(s,'trade.exchanged',{origin:t.id,target:peer.id,event:plan.id,...swap});
   }else e.outcome='trade was declined; cargo returned';
  }else if(plan.kind==='colonize'){
   const camp=settleGoblinCamp(s,d,plan.destination,t,roster.slice(0,2));
   if(camp){
    const stock=buildingsOf(s,'store',camp.flag)[0]?.stock;
    if(stock)for(const [k,n] of things(e.cargo))shift(e.cargo,stock,k,n);
    else for(const [k,n] of things(e.cargo))shift(e.cargo,roster[0].pack,k,n);
    e.outcome=camp.name+' was founded';closeCampaign(s,d,e,e.outcome);return;}
   e.outcome='no suitable camp could be supplied';

  }else if(plan.kind==='fair'){
   e.outcome='the gathering took place';e.cargo={};
   log(s,t.name+' held a gathering in the square.');
  }else if(plan.kind==='survey'){
   e.outcome='returned with a surveyed frontier';delete e.cargo.food;delete e.cargo.water;
   const k=cellKey(...chunkAt(plan.destination.x,plan.destination.y));d.regional[k]={surveyedBy:t.id,t:s.time};
   noteWorld(s,'survey.completed',{origin:t.id,event:plan.id,chunk:k});
  }else if(plan.kind==='envoy'){
   const peer=knownTerritory(d,plan.destination.town),war=d.wars?.[plan.conflict];
   const available=peer&&(s.people[peer.leader]??s.foes[peer.leader])?.hp>0&&s.buildings[peer.flag]?.hp>0;
   if(available&&war?.state!=='active'&&t.faction!==peer.faction){
    e.pact={originFaction:t.faction,targetFaction:peer.faction};
    delete e.cargo.food;delete e.cargo.water;e.outcome='the leaders agreed to an alliance';
   }else e.outcome='no treaty could be agreed';
  }else if(plan.kind==='raid'){
   e.outcome=e.outcome??'the band withdrew';
  }
  stepTo('return');
 }else if(e.stage==='occupy'){
  const dst=d.towns[plan.destination.town];
  const store=dst&&buildingsOf(s,'store',dst.flag)[0];
  if(group(store?atBuilding(store):plan.destination)===roster.length){
   if(store)for(const [k,n] of things(e.cargo))shift(e.cargo,store.stock,k,n);
   else depositDrop(s,plan.destination,e.cargo,dst?.flag);
   e.cargo={};for(const n of roster){n.event=null;n.x0=n.x;n.y0=n.y;}
   closeCampaign(s,d,e,e.outcome);
  }
  else if(deadline>travelLimit){if(count(e.cargo))depositDrop(s,roster[0],e.cargo,t.flag);e.cargo={};closeCampaign(s,d,e,e.outcome??'occupation halted');}
 }else if(e.stage==='return'){
  if(group(atBuilding(depot))===roster.length)stepTo('unload');
  else if(deadline>travelLimit){
   if(count(e.cargo))depositDrop(s,roster[0],e.cargo,t.flag);
   e.cargo={};closeCampaign(s,d,e,e.outcome??'the survivors could not return');
  }
 }else if(e.stage==='unload'){
  for(const [k,n] of things(e.cargo))shift(e.cargo,depot.stock,k,n);
  if(plan.kind==='trade'&&plan.exchange&&e.outcome?.startsWith('goods exchanged'))noteWorld(s,'trade.delivered',{origin:t.id,target:plan.destination.town,event:plan.id,item:plan.exchange.take,qty:plan.exchange.in});
  for(const n of roster){
   n.event=null;if(plan.kind==='raid'||plan.kind==='warband'){n.x0=n.x;n.y0=n.y;}
   if(n.raidLoot){
    for(const [k,qty] of things(n.raidLoot))shift(n.pack,depot.stock,k,qty);
    delete n.raidLoot;
   }
  }
  if(plan.kind==='survey'&&e.outcome==='returned with a surveyed frontier')log(s,t.name+'’s scouts returned with a new survey.');
  if(plan.kind==='envoy'&&e.pact){
   const peer=knownTerritory(d,plan.destination.town);
   if(peer&&(s.people[peer.leader]??s.foes[peer.leader])?.hp>0&&peer.faction===e.pact.targetFaction&&t.faction===e.pact.originFaction&&d.wars?.[plan.conflict]?.state!=='active'){
    (d.alliances??={})[plan.conflict]={a:t.id,b:peer.id,originFaction:t.faction,targetFaction:peer.faction,since:s.time,until:s.time+realmDayLength(s)*12};
    const old=d.wars?.[plan.conflict];if(old?.state==='tension')delete d.wars[plan.conflict];
    noteWorld(s,'alliance.formed',{origin:t.id,target:peer.id,event:plan.id});
    log(s,t.name+' and '+peer.name+' formed an alliance.');
   }else e.outcome='the treaty was withdrawn before ratification';
  }
  closeCampaign(s,d,e,e.outcome??'returned');
 }
}
export function enableTectonics(s){
 if(s.geology?.version===1||s.settlementGen<3)return false;
 s.geology={...geologyBase(),nextDrift:s.time+24*realmClockPace(s),nextHazard:s.time+150*realmClockPace(s)};
 bumpMap(s);markWaterChanged(s);return true;
}
function markPlatePose(s,g){
 g.revision=(g.revision??0)+1;
 bumpMap(s);markWaterChanged(s);
}
// Save an explicit fault pose. The two sides move in opposite directions,
// guided by the relative motion of the sampled plates at the epicentre.
function faultChannels(s,f){
 const paths=[];
 for(const side of [-1,1]){
  const sign=hash(s.seed,Math.floor(f.x),Math.floor(f.y),side+845)>.5?1:-1;
  const width=f.polarity<0?1.75:1.20,depth=f.polarity<0?1.67:1.19;
  const along=side;
  // Main break bends twice. Two splits turn off in opposite directions
  // and narrow toward their tips.
  const points=f.polarity<0?[[0,along*3.3],[sign*1.7,along*5.2],[-sign*2.3,along*8.8],[sign*3.1,along*13.8],[-sign*.8,along*17.2]]:
   [[sign*3.6,along*3.1],[sign*6.1,along*6.4],[sign*4.5,along*11],[sign*7.5,along*15]];
  for(let i=1;i<points.length;i++)paths.push([...points[i-1],...points[i],width-(i-1)*.16,depth*(i===1&&f.polarity<0?.42:1.18-i*.088)]);
  const at=points[2],across=at[0]+sign*6.75;
  const bend=[at[0]+sign*3.9,at[1]+along*2.5],tip=[across,at[1]+along*5.5];
  paths.push([...at,...bend,width*.79,depth*.81],[...bend,...tip,width*.57,depth*.54]);
  if(f.polarity<0)paths.push([...points[1],-sign*6.25,along*9.5,width*.64,depth*.67]);
 }
 return paths;
}
function openTectonicFault(s,d,x,y,town=null,manual=false){
 const g=geologyAt(s,x,y,true);
 if(!g)return {ok:false,message:'An open-ocean seam cannot start a land quake.'};
 const near=g.faults.find(f=>distance(f,{x,y})<8);
 if(near?.event)return {ok:false,message:'This fault is still moving.'};
 if(!near&&g.faults.length>=GEOLOGY_FAULT_LIMIT)return {ok:false,message:'This region already has the maximum recorded fault lines.'};
 const q=plateField(s,x/SIDE,y/SIDE);
 if(!Number.isFinite(q.nx+q.ny))return {ok:false,message:'No stable plate boundary was found here.'};
 const polarity=q.stress>=0?1:-1,strength=manual?.92:clamp(.58+Math.abs(q.stress)*.32,.66,1.23);
 const f=near??{x,y,nx:q.nx,ny:q.ny,polarity,shear:clamp(q.slip*.38,-.70,.70),radius:manual?19:23,pose:0};
 if(f.pose>=2.95)return {ok:false,message:'This fault is already fully displaced.'};
 const plan={id:'e'+(++d.serial),kind:'earthquake',origin:town?.id??null,destination:{x:f.x,y:f.y},
  script:['release-plate-strain','deform-fault-over-time','settle-and-record']};
 if(!near){f.channels=faultChannels(s,f);g.faults.push(f);}
 Object.assign(f,{event:plan.id,started:s.time,next:s.time+.75,seconds:manual?18:22,
  startPose:f.pose,targetPose:Math.min(3,f.pose+strength),town:town?.name??null});
 markPlatePose(s,g);
 noteWorld(s,'event.planned',{plan});
 noteWorld(s,'geology.shift',{kind:f.polarity>0?'convergence':'extension',plate:q.plate,neighbor:q.neighbor,x:f.x,y:f.y,event:plan.id});
 pushReport(s,'Geology',f.polarity>0?'A quake began. The plates are moving together.':'A quake began. The plates are pulling apart.','hazard',{x:f.x,y:f.y});
 return {ok:true,message:f.polarity>0?'The plates began pushing together over the next several seconds.':'The plates began pulling apart over the next several seconds.',event:plan.id};
}
// A plate pose is applied as one transaction. Snapshot the riding surface
// first, move all attachments together, then resolve collisions in the new
// pose. Water and missiles are not bolted to the ground.
function carryPlateSurface(s,d,g,mutate,f=null){
 const rows=[],seen=new WeakMap(),tiles=[],oldPose=f?.pose??0;
 const scoped=(x,y)=>Number.isFinite(x+y)&&(!f||(x-f.x)**2+(y-f.y)**2<(f.radius+2)**2)&&geologyAt(s,x,y)===g;
 const elevationAt=(x,y)=>{
  const i=Math.floor(x-.5),j=Math.floor(y-.5),u=x-i-.5,v=y-j-.5;
  const a=groundHeight(s,i+.5,j+.5),b=groundHeight(s,i+1.5,j+.5);
  const c=groundHeight(s,i+.5,j+1.5),e=groundHeight(s,i+1.5,j+1.5);
  return (a+(b-a)*u)*(1-v)+(c+(e-c)*u)*v;
 };
 const point=(o,kind='point',parent=null,use=false)=>{
  if(!o||!Number.isFinite(o.x+o.y)||seen.has(o))return seen.get(o);
  if(!parent&&!scoped(o.x,o.y))return;
  const r={o,kind,parent,x:o.x,y:o.y,old:parent?parent.old:plateDisplacement(s,g,o.x,o.y)};
  seen.set(o,r);rows.push(r);
  if(use&&(f||Math.abs(o.x)+Math.abs(o.y)>67||s.atlas?.length)){
   const span=kind==='building'?Math.max(.6,o.radius*.72):kind==='wall'?.65:.30;
   const v=f?(o.x-f.x)*f.nx+(o.y-f.y)*f.ny:0,side=v<0?-1:1;
   r.samples=[[0,0],[-span,0],[span,0],[0,-span],[0,span]].map(([u,v])=>({u,v,h:elevationAt(o.x+u,o.y+v)}));
   if(f){
    const step=Math.max(7.5,span+2.25)*side;
    r.ref={x:o.x+f.nx*step,y:o.y+f.ny*step};
    r.ref.h=elevationAt(r.ref.x,r.ref.y);
    r.cross=Math.abs(v)<8;
   }
  }
  return r;
 };
 const tilesFields=['nodes','roads','roadTypes','roadLinks','roadBridges','footpaths'];
 const solidFields=['tileEarth','terrainGrade','voxelStrata','sedimentBed'];
 const offsets=s.plateTileOffsets??{},roadPoints=[];
 for(const k of new Set([...tilesFields,...solidFields].flatMap(field=>Object.keys(s[field]??{})))){
  const [i,j]=k.split(',').map(Number),o=offsets[k],x=i+.5+(o?.x??0),y=j+.5+(o?.y??0);
  if(scoped(x,y)){
   const row={k,x,y,old:plateDisplacement(s,g,x,y),h:elevationAt(x,y),road:s.roads[k]};
   tiles.push(row);
  }
 }
 for(const b of buildingsOf(s)){
  point(b,'building',null,true);
  for(const o of [...(b.marketZone?.points??[]),...(b.marketZone?.slots??[])])point(o);
 }
 for(const w of Object.values(s.walls??{})){
  const r=point(w,'wall',null,true);
  if(r){point(w.a);point(w.b);}
 }
 for(const o of Object.values(s.construction??{}))point(o,'site',seen.get(s.buildings[o.target]),true);
 const riders=[['actor',s.players],['actor',s.people],['actor',s.foes],['drop',s.drops],['ballista',s.ballistae]];
 for(const [kind,bank] of riders)for(const o of Object.values(bank??{})){
  if(kind==='drop'&&!corpseOnGround(o))continue;
  const b=s.buildings[o.inside],parent=b?.hp>0?seen.get(b):null;
  point(o,kind,parent,!o.dead&&!o.ghost&&o.hp!==0);
  if(kind==='actor'){
   if(o.civicStall)point(o.civicStall);
   const old=point({x:o.x0,y:o.y0});
   if(old)old.write=r=>{o.x0=r.x+r.dx;o.y0=r.y+r.dy;};
   point(o.goal);point(o.dest);point(o.campDuty?.target);point(o.den);point(o.wanderGoal);
   for(const q of Object.values(o.quests??{}))if(q.state==='active')point(q.target);
  }
 }
 for(const t of Object.values(d.towns??{})){
  point(t,'point',seen.get(s.buildings[t.flag]));
  point(t.project);for(const waypoint of t.scoutStops??[])point(waypoint);
 }
 for(const k of [s.known,s.frontier?.sites])for(const o of Object.values(k??{}))point(o);
 for(const e of Object.values(d.events??{}))if(!e.finished){point(e.site);point(e.plan?.destination);}
 for(const job of Object.values(s.roadJobs??{}))if(job.phase!=='complete'){
  for(const o of new Set([...(job.route??[]),...(job.tiles??[])])){
   if(job.project==='wall'){
    const r=point(o);if(r){point(o.a);point(o.b);}
   }else{
    const k=cellKey(o.x,o.y),prior=o.plateOffset??offsets[k];
    const x=o.x+.5+(prior?.x??0),y=o.y+.5+(prior?.y??0);
    if(scoped(x,y))roadPoints.push({o,x,y,k,old:plateDisplacement(s,g,x,y)});
   }
  }
 }
 for(const o of Object.values(s.formations??{})){point(o.base);for(const p of Object.values(o.anchored??{}))point(p);}
 const delta=(x,y,old)=>{
  const [u,v]=plateDisplacement(s,g,x,y);return [u-old[0],v-old[1]];
 };
 mutate();markPlatePose(s,g);
 const moved=rows.filter(r=>{
  const [dx,dy]=r.parent?[r.parent.dx,r.parent.dy]:delta(r.x,r.y,r.old);
  r.dx=dx;r.dy=dy;
  r.o.x=r.x+dx;r.o.y=r.y+dy;r.write?.(r);
  if(r.kind==='actor'&&(dx||dy)){delete r.o.nav;waypointCache.delete(r.o);}
  return !!(dx||dy);
 });
 for(const job of Object.values(s.roadJobs??{}))if(job.project==='wall'&&job.phase!=='complete'){
  for(const o of job.tiles){
   if(!seen.has(o)||!seen.get(o.a)&&!seen.get(o.b))continue;
   o.x=(o.a.x+o.b.x)/2;o.y=(o.a.y+o.b.y)/2;
   o.shifted=true;
  }
 }
 resetBuildingQueries(s);
 let broken=0;
 const lost=new Set();
 const inspect=r=>{
  if(!r.samples)return {impact:0,fold:0,rift:0};
  const lift=r.samples.map(({u,v,h})=>elevationAt(r.o.x+u,r.o.y+v)-h);
  const local=lift[0],flanks=lift.slice(1);
  // Remove the rigid band's own lift before evaluating mountain growth.
  const outer=r.ref?elevationAt(r.ref.x+r.dx,r.ref.y+r.dy)-r.ref.h:local;
  const fold=f?.polarity>0&&r.cross?Math.max(0,local-outer):0;
  return {impact:Math.max(0,...flanks.map(h=>h-local)),fold,rift:f?.polarity<0&&r.cross?Math.max(0,outer-local):0};
 };
 const localFaultDrop=(r,f,height)=>{
  const along=-(r.o.x-f.x)*f.ny+(r.o.y-f.y)*f.nx;
  if(Math.abs(along)<3.8)return 0;
  return r.samples[0].h-height(r.o.x,r.o.y);
 };
 const fall=r=>{
  const o=r.o;
  if(r.kind==='building'){
   if(!o.hp)return;
   o.hp=0;o.buried=true;lost.add(o.id);
   if(o.type==='flag')for(const [key,flag] of Object.entries(s.claims))if(flag===o.id)delete s.claims[key];
  }else if(r.kind==='wall'){delete s.walls[o.id];if(o.a&&o.b)wakeVoxelEdit(s,Math.floor((o.a.x+o.b.x)/2),Math.floor((o.a.y+o.b.y)/2));}
  else if(r.kind==='site'){if(!s.construction[o.id])return;clearConstruction(s,o);}
  else if(r.kind==='drop')delete s.drops[o.id];
  else if(r.kind==='ballista')delete s.ballistae[o.id];
  else if(r.kind==='actor'){
   if(!o.hp||o.ghost)return;
   o.hp=0;if(!o.role)o.dead=true;
   o.goal=null;o.combat=null;o.guardHeld=false;o.inside=null;delete o.houseHeight;delete o.houseRamp;
   if(s.foes[o.id]===o)leaveHostileBody(s,o,false);
   if(o.role)log(s,'The shifting ground crushed an adventurer.');
  }else return;
  broken++;
 };
 for(const r of rows){
  if(!r.samples||r.parent&&!['building','wall'].includes(r.kind))continue;
  const o=r.o,{impact,fold,rift}=inspect(r);
  const points=[[o.x,o.y],...r.samples.slice(1).map(q=>[o.x+q.u,o.y+q.v])];
  const imp=Math.max(0,impact-.022)+fold*.95;
  if(r.kind==='building'||r.kind==='wall'){
   if(r.kind==='wall'){
    const movedEnds=seen.get(o.a)?.dx||seen.get(o.a)?.dy||seen.get(o.b)?.dx||seen.get(o.b)?.dy;
    if(movedEnds){o.shifted=true;s.movedWalls=true;o.x=(o.a.x+o.b.x)/2;o.y=(o.a.y+o.b.y)/2;}
    if(distance(o.a,o.b)>2.42||distance(o.a,o.b)<1.58){fall(r);continue;}
   }
   const limit=r.kind==='building'?(o.type==='flag'?.42:.53):.42;
   if(imp>.023||fold>.025||rift>.005){
    o.plateStrain=(o.plateStrain??0)+Math.max(0,imp-.022);
    const fissure=(f?.channels?.length&&localFaultDrop(r,f,elevationAt)>.012)?rift*.7:0;
    if(fissure)o.riftStrain=(o.riftStrain??0)+fissure;
    if(o.plateStrain>=limit||(o.riftStrain??0)>.9){fall(r);continue;}
    if(o.hp>0)o.hp=Math.max(1,o.hp-imp*28-rift*13);
   }
  }else{
   const limit=r.kind==='site'?.57:r.kind==='ballista'?.30:.28;
   if(f&&o.plateEvent!==f.event){o.plateEvent=f.event;delete o.plateStrain;}
   if(imp>.065){
    o.plateStrain=(o.plateStrain??0)+Math.max(0,imp-.035);
    if(o.plateStrain>=limit){fall(r);continue;}
   }
  }
  // Lateral collision with already solid ground is possible even without
  // fresh uplift (e.g. a band slides straight into the flank of a ridge).
  if((f?.pose??0)>oldPose&&Math.hypot(r.dx,r.dy)>.015&&points.some(([x,y],i)=>elevationAt(x,y)>Math.max(r.samples[i].h,r.samples[0].h)+.64&&impact>.28))fall(r);
 }
 for(const r of rows)if(r.parent&&lost.has(r.parent.o.id)&&['actor','drop','ballista','site'].includes(r.kind))fall(r);
 for(const o of [...Object.values(s.players),...Object.values(s.people),...Object.values(s.foes),...Object.values(s.drops),...Object.values(s.ballistae)])
  if(lost.has(o.inside)){o.inside=null;delete o.houseHeight;delete o.houseRamp;}
 // Shift categorical tiles only after clearing their old cells, never
 // overwriting a neighbour in iteration order. Residuals permit tiny drift
 // to accumulate; surface water is left for the hydraulic solver.
 const shifted=new Map(),solidMoves=new Map(),tilePos=new Map(),carried=s.plateTileOffsets??={};
 for(const r of tiles){
  const [dx,dy]=delta(r.x,r.y,r.old);
  if(!dx&&!dy)continue;
  const x=r.x+dx,y=r.y+dy,i=Math.floor(x),j=Math.floor(y),k=cellKey(i,j);
  const fold=f?.polarity>0&&Math.abs((x-f.x)*f.nx+(y-f.y)*f.ny)<6&&elevationAt(x,y)-r.h>.115;
  const offset={x:x-i-.5,y:y-j-.5};
  carried[r.k]=offset;tilePos.set(r.k,{k,i,j,offset});
  if(k!==r.k&&solidFields.some(field=>s[field]?.[r.k]!=null))
   solidMoves.set(r.k,{k,offset,data:solidFields.map(field=>s[field]?.[r.k])});
  if(k===r.k&&!fold)continue;
  if(tilesFields.some(field=>s[field]?.[r.k]!=null))
   shifted.set(r.k,{k,i,j,fold,offset,data:tilesFields.map(field=>s[field]?.[r.k])});
 }
 if(shifted.size){
  const links=[];
  for(const [k,r] of shifted)if(s.roads[k]){
   const [x,y]=k.split(',').map(Number);
   for(const [dx,dy] of NAV_EDGES){
    const u=x+dx,v=y+dy,other=cellKey(u,v);
    if(s.roads[other]&&roadLinked(s,x,y,u,v))links.push([r,shifted.get(other)??{i:u,j:v,k:other}]);
   }
  }
  for(const k of shifted.keys()){
   delete carried[k];
   for(const field of tilesFields)if(s[field])delete s[field][k];
  }
  const placed=new Set();
  for(const r of [...shifted.values()].sort((a,b)=>Number(b.data[1]!=null)-Number(a.data[1]!=null))){
   if(r.fold||placed.has(r.k)||tilesFields.some(field=>s[field]?.[r.k]!=null)){if(r.data[0]||r.data[1])broken++;continue;}
   placed.add(r.k);carried[r.k]=r.offset;
   for(let j=0;j<tilesFields.length;j++)if(j!==3&&r.data[j]!=null)(s[tilesFields[j]]??={})[r.k]=r.data[j];
  }
  for(const [a,b] of links)if(placed.has(a.k)&&s.roads[a.k]&&s.roads[b.k])addRoadLink(s,{x:a.i,y:a.j},{x:b.i,y:b.j});
 }
 // A tilted slab can carry a whole edited column, including its stone
 // strata and settled soil. Never discard a column to resolve collisions:
 // when two columns contest one tile, leave the blocked column at source.
 const predecessor=new Map(),accepted=new Map();
 for(const [key,r] of solidMoves)if(!predecessor.has(r.k)){predecessor.set(r.k,key);accepted.set(key,r);}
 const blockedColumns=[];
 for(const [key,r] of accepted)if(!accepted.has(r.k)&&solidFields.some(field=>s[field]?.[r.k]!=null))blockedColumns.push(key);
 for(let i=0;i<blockedColumns.length;i++){
  const key=blockedColumns[i];if(!accepted.delete(key))continue;
  const upstream=predecessor.get(key);if(upstream!=null)blockedColumns.push(upstream);
 }
 for(const key of accepted.keys()){
  for(const field of solidFields)if(s[field])delete s[field][key];
  if(!tilesFields.some(field=>s[field]?.[key]!=null))delete carried[key];
 }
 for(const [key,r] of solidMoves)if(!accepted.has(key))carried[key]={x:0,y:0};
 for(const r of accepted.values()){
  carried[r.k]=r.offset;
  for(let j=0;j<solidFields.length;j++)if(r.data[j]!=null)(s[solidFields[j]]??={})[r.k]=r.data[j];
 }
 // A road order can lie entirely on untouched terrain. Each waypoint
 // takes its own fractional displacement even before anyone builds it.
 for(const r of roadPoints){
  const [dx,dy]=delta(r.x,r.y,r.old);
  if(!dx&&!dy)continue;
  const x=r.x+dx,y=r.y+dy,i=Math.floor(x),j=Math.floor(y);
  const tile=tilePos.get(r.k);
  if(tile&&shifted.has(r.k)&&s.roads[tile.k]){
   r.o.x=tile.i;r.o.y=tile.j;r.o.plateOffset=tile.offset;
  }else{
   r.o.x=i;r.o.y=j;r.o.plateOffset={x:x-i-.5,y:y-j-.5};
  }
 }
 for(const r of moved)if(r.kind==='building'&&r.o.hp>0){
  if(r.o.access)r.o.access=r.o.access.map(k=>shifted.has(k)?shifted.get(k).k:k).filter(k=>s.roads[k]);
  if(r.o.type!=='flag')continue;
  const [cx,cy]=chunkAt(r.x,r.y),[nx,ny]=chunkAt(r.o.x,r.o.y);
  const dx=nx-cx,dy=ny-cy;
  if(!dx&&!dy)continue;
  const claims=Object.keys(s.claims).filter(k=>s.claims[k]===r.o.id);
  for(const k of claims)delete s.claims[k];
  for(const k of claims){
   const [x,y]=k.split(',').map(Number),id=cellKey(x+dx,y+dy);
   s.claims[id]??=r.o.id;
  }
 }
 return broken;
}
function advanceTectonics(s,d,active){
 const primary=s.geology;if(!primary)return;
 const groups=[primary,...(s.atlas??[]).map(a=>a.geology).filter(Boolean)];
 if(s.time+1e-7>=(primary.nextDrift??s.time)){
  primary.nextDrift=s.time+24*realmClockPace(s);
  for(const g of groups){
   const next=Math.min(64,(g.drift??0)+.012);
   if(next===g.drift)continue;
   carryPlateSurface(s,d,g,()=>{g.drift=next;});
  }
 }
 for(const g of groups)for(const f of g.faults){
  if(!f.event||s.time+1e-7<f.next)continue;
  f.next=s.time+.75;
  const t=Math.min(1,Math.max(0,(s.time-f.started)/f.seconds));
  const pose=f.startPose+(f.targetPose-f.startPose)*t*t*(3-2*t);
  if(pose-f.pose>1e-9){
   f.crushed=(f.crushed??0)+carryPlateSurface(s,d,g,()=>{f.pose=pose;},f);
   const a=f.nx,b=f.ny;
   // Wake a few points on both sides, not the entire map. The connected
   // hydraulic pass takes water from the changing real height field.
   const rupture=!f.ruptured&&t>=.56;
   for(const [side,along] of [[0,0],[2,0],[-2,0],[0,4],[0,-4],[4,7],[-4,-7]]){
    const x=Math.floor(f.x+a*side-b*along),y=Math.floor(f.y+b*side+a*along);
    // Keep sediment/rock fracture local to the main rupture, once per
    // event. Smaller continuing poses still wake water on both sides.
    wakeVoxel(s,x,y,rupture&&Math.abs(side)+Math.abs(along)<=2);
   }
   if(rupture){
    f.ruptured=true;
    // Wake each branch so existing rain, rivers and lakes can enter it
    // before a hero visits the far ends.
    for(const [u,v,x,y] of f.channels??[]){
     const cross=(u+x)/2,along=(v+y)/2;
     wakeVoxel(s,Math.floor(f.x+a*cross-b*along),Math.floor(f.y+b*cross+a*along));
    }
    if(!d.wave&&option(s,'voxelDynamics'))d.wave=beginTidalSurge(s,f);
   }
  }
  if(t>=1){
   noteWorld(s,'event.resolved',{kind:'earthquake',event:f.event,crushed:f.crushed??0,x:f.x,y:f.y,
    outcome:f.polarity>0?'A compressional ridge remained.':'An extension trough remained.'});
   pushReport(s,'Geology',f.polarity>0?'The plates settled into a new ridge.':'The plates settled around a new rift.','hazard',{x:f.x,y:f.y});
   if(f.crushed)log(s,f.crushed+' objects were crushed or lost as the plates shifted.');
   for(const key of ['event','started','next','seconds','startPose','targetPose','town','structures','crushed','ruptured'])delete f[key];
  }
 }
 const hazards=option(s,'hazards');
 if(!hazards||s.time<(primary.nextHazard??0))return;
 primary.nextHazard=s.time+36*realmClockPace(s);
 // Stress follows actual relative displacement, not an independent timer.
 // Only inspect settled or observed regions, while drift advances everywhere.
 const observer=active.map(id=>s.players[id]).filter(p=>p?.hp>0&&!p.offline&&!p.ghost);
 const anchors=[...observer,...Object.values(s.buildings).filter(b=>b.type==='flag'&&b.hp>0).slice(0,12)];
 const seen=new Set(),candidates=[];
 for(const anchor of anchors){
  const [cx,cy]=chunkAt(anchor.x,anchor.y);
  for(const [u,v] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]){
   const cell=cellKey(cx+u,cy+v);if(seen.has(cell))continue;seen.add(cell);
   const x=(cx+u+.5)*SIDE,y=(cy+v+.5)*SIDE,plate=plateField(s,x/SIDE,y/SIDE);
   if(plate.border>1.22||Math.abs(plate.stress)<.22||waterTile(surfaceAt(s,Math.floor(x),Math.floor(y))))continue;
   const g=geologyAt(s,x,y);if(!g)continue;
   const strain=Math.hypot(plate.stress,plate.slip*.5)*(1-plate.border*.36);
   const key=[plate.plate,plate.neighbor].sort().join('|');
   const states=g.strain??={};
   if(!Object.hasOwn(states,key)&&Object.keys(states).length>=96)continue;
   const mark=states[key]??={releasedAt:g.drift,after:0};
   const pressure=(g.drift-mark.releasedAt)*strain;
   const threshold=(.22+hash(s.seed,plate.plate.length,plate.neighbor.length,438)*.15)/Math.sqrt(hazards);
   if(s.time>=mark.after&&pressure>=threshold)candidates.push({x,y,mark,g,pressure,threshold});
  }
 }
 candidates.sort((a,b)=>(b.pressure/b.threshold)-(a.pressure/a.threshold));
 for(const q of candidates.slice(0,12)){
  if(!openTectonicFault(s,d,q.x,q.y).ok)continue;
  q.mark.releasedAt=q.g.drift;q.mark.after=s.time+90*realmClockPace(s);
  noteWorld(s,'geology.stress_released',{x:q.x,y:q.y,stress:q.pressure,drift:q.g.drift});
  break;
 }
}
function waterAndPlates(s,d,active=[2]){
 if(s.geology)advanceTectonics(s,d,active);
 const previous=d.hydroTick??0;if(s.time-previous<4*realmClockPace(s))return;d.hydroTick=s.time;
 // Rain replenishes finite stocks; the material solver owns all runoff.
 const rain=s.calendar?.version===1?realmClimate(s).rain:(Math.floor(realmCalendarTime(s)/50)%5===3?1:0),refill=option(s,'rainfall')*rain;
 if(!s.waterCycle&&refill>0)for(const [id,w] of Object.entries(s.waters).slice(-100)){
  if(w.used<=0)continue;
  const [x,y]=id.split(',').map(Number),cap=waterCapacity(s,x,y);
  const n=Math.floor(refill+hash(s.seed,x,y,Math.floor(s.time)));
  if(n&&cap>0){w.used=Math.max(0,w.used-n);if(!w.used)delete s.waters[id];wakeVoxel(s,x,y);markWaterChanged(s);}
 }
 if(s.geology||!option(s,'hazards')||(d.geoAt??0)>s.time)return;
 d.geoAt=s.time+rate(s,150*realmClockPace(s),'hazards');
 const roles=active.filter(i=>s.players[i]);
 const p=s.players[roles[Math.floor(s.time/150)%roles.length]??2],[cx,cy]=chunkAt(p.x,p.y);
 const scope=[];
 for(let j=cy-2;j<=cy+2;j++)for(let i=cx-2;i<=cx+2;i++)scope.push({x:i,y:j});
 const selected=scope[Math.floor(hash(s.seed,Math.floor(s.time),d.serial,167)*scope.length)];
 const q=plateField(s,selected.x,selected.y);
 if(q.border>1.5||Math.abs(q.stress)<.72)return;
 const k=cellKey(selected.x,selected.y),step=q.stress>0?1:-1;
 s.earth[k]=clamp((s.earth[k]??0)+step,-32,32);eraseTracks(s,selected.x,selected.y);wakeVoxelFault(s,selected.x,selected.y);bumpMap(s);
 const record={chunk:k,delta:step/10,plate:q.plate,stress:q.stress};
 noteWorld(s,'geology.shift',{...record});
 if(Math.abs(q.stress)>1.18&&hash(s.seed,selected.x,selected.y,Math.floor(s.time))>.62){
  const kind=step>0?'earthquake':'subsidence';
  for(const b of buildingsOf(s))if(cellKey(...chunkAt(b.x,b.y))===k)b.hp=Math.max(0,b.hp-18);
  noteWorld(s,'geology.hazard',{kind,...record});
  if(distance(p,{x:selected.x*SIDE+8,y:selected.y*SIDE+8})<34)pushReport(s,'Daedalus','The terrain shifted nearby. Check the foundations before building.','hazard');
  if(step<0&&waterTile(surfaceAt(s,selected.x*SIDE+8,selected.y*SIDE+8)))d.wave={x:selected.x*SIDE+8,y:selected.y*SIDE+8,start:s.time,front:0};
 }
}
function beginTidalSurge(s,center){
 const x0=Math.floor(center.x),y0=Math.floor(center.y),wet=[],coast=[],seen=new Map();
 const sea=(x,y)=>{
  const id=cellKey(x,y);
  if(!seen.has(id))seen.set(id,marineWaterAt(s,x,y));
  return seen.get(id);
 };
 for(let r=0;r<=20;r++){
  for(let y=y0-r;y<=y0+r;y++)for(let x=x0-r;x<=x0+r;x++){
   if(Math.max(Math.abs(x-x0),Math.abs(y-y0))!==r)continue;
   if(!sea(x,y)){
    if(r<=8&&waterAt(s,x,y)>=2)wet.push({x,y,dx:Math.sign(x+.5-center.x),dy:Math.sign(y+.5-center.y),energy:.51});
    continue;
   }
   for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
    if(sea(x+dx,y+dy)||groundHeight(s,x+dx+.5,y+dy+.5)>.78)continue;
    coast.push({x,y,dx,dy,d:Math.hypot(x+.5-center.x,y+.5-center.y)});
   }
  }
  if(coast.length&&r>coast[0].d+4)break;
 }
 const nearest=coast.sort((a,b)=>a.d-b.d)[0];
 const shore=nearest?coast.filter(a=>Math.hypot(a.x-nearest.x,a.y-nearest.y)<=5.5).slice(0,11):[];
 if(!shore.length&&!wet.length)return null;
 const origin=nearest?{x:nearest.x+.5,y:nearest.y+.5}:{x:center.x,y:center.y};
 return {version:2,...origin,quake:center.event??null,start:s.time,next:s.time,shore,budget:shore.length?72:0,
  fronts:Object.fromEntries(wet.slice(0,24).map(q=>[cellKey(q.x,q.y),q])),damage:0,lost:0};
}
function advanceWave(s,d,dt){
 let w=d.wave;if(!w)return;
 if(w.version!==2){d.wave=beginTidalSurge(s,w);w=d.wave;if(!w)return;}
 if(s.time+1e-7<w.next)return;
 if(s.time-w.start>13||!option(s,'voxelDynamics')){
  noteWorld(s,'geology.hazard',{kind:'tidal surge',x:w.x,y:w.y,quake:w.quake,damaged:w.damage,lost:w.lost});
  d.wave=null;return;
 }
 w.next=s.time+.42;
 const wet=advanceTidalWater(s,w);
 const depthAt=o=>{
  const x=Math.floor(o.x),y=Math.floor(o.y),bed=groundHeight(s,x+.5,y+.5);
  return Math.max(0,(waterSurfaceLevel(s,x,y,bed)??bed)-bed);
 };
 const hits=(o,pad)=>{
  let hit=null;
  for(const q of wet){
   const x=q.x+.5,y=q.y+.5,dist=Math.hypot(o.x-x,o.y-y);
   if(dist>pad||wallBlocks(s,(o.x+x)*.5,(o.y+y)*.5,.17))continue;
   if(!hit||hit.energy*hit.units<q.energy*q.units)hit=q;
  }
  return hit;
 };
 let breached=false;
 for(const b of Object.values(s.buildings)){
  if(b.hp<=0||distance(b,w)>31)continue;
  const hit=hits(b,Math.max(.63,b.radius+.25)),depth=depthAt(b);
  const strength=Math.max(hit?hit.energy*hit.units:0,depth>.54?(depth-.45)*.82:0);
  if(strength<.10)continue;
  const loss=strength*(b.type==='tent'||b.type==='flag'?44:36)*(b.type==='tower'||b.type==='bank'?.64:1);
  b.hp=Math.max(0,b.hp-loss);w.damage++;
  if(b.hp>0)continue;
  b.flooded=true;w.lost++;breached=true;
  for(const n of [...Object.values(s.players),...Object.values(s.people)])if(n.inside===b.id){n.inside=null;delete n.houseHeight;delete n.houseRamp;}
  if(b.type==='flag')for(const [id,f] of Object.entries(s.claims))if(f===b.id)delete s.claims[id];
 }
 if(breached){bumpMap(s);resetBuildingQueries(s);}
 for(const [id,o] of Object.entries(s.drops)){
  if(!corpseOnGround(o)||distance(o,w)>30)continue;
  const hit=hits(o,.73);if(!hit)continue;
  const strength=hit.energy*hit.units;
  if(strength>.3){delete s.drops[id];w.lost++;}
  else if(strength>.13){o.x+=hit.dx*.18;o.y+=hit.dy*.18;}
 }
 for(const [id,o] of Object.entries(s.ballistae)){
  if(distance(o,w)>30)continue;
  const hit=hits(o,.74);
  if(hit&&hit.energy*hit.units>.44){delete s.ballistae[id];w.lost++;}
 }
 for(const p of Object.values(s.players))if(p.hp>1&&!p.ghost&&distance(p,w)<30){
  const hit=hits(p,.68);if(hit)p.hp=Math.max(1,p.hp-hit.energy*hit.units*6);
 }
}
const REGIONAL_TOWN_RADIUS=96,REGIONAL_TOWN_LIMIT=6,REGIONAL_DISTRICT_SPAN=SIDE*8;
function populateRegionalTowns(s,d,players){
 if(!s.frontier||!players.length||s.time<(d.nextRegionalSurvey??0))return;
 // One real town per interval so placing lots, roads and residents cannot pile up in a single tick.
 d.nextRegionalSurvey=s.time+5;
 const starter=Object.values(s.frontier.sites).find(q=>!d.towns[q.id]&&!s.claims[q.id]);
 if(starter){materializeTown(s,starter,true);return;}
 if(Object.values(d.towns).filter(t=>t.regional&&!t.frontier).length>=REGIONAL_TOWN_LIMIT)return;
 const survey=d.prewarm??={cursor:0,byRole:{}};
 for(let i=0;i<players.length;i++){
  const index=(survey.cursor+i)%players.length,p=players[index],r=p.role;
  const x=Math.floor(p.x/REGIONAL_DISTRICT_SPAN)*REGIONAL_DISTRICT_SPAN+REGIONAL_DISTRICT_SPAN*.5;
  const y=Math.floor(p.y/REGIONAL_DISTRICT_SPAN)*REGIONAL_DISTRICT_SPAN+REGIONAL_DISTRICT_SPAN*.5;
  const key=x+','+y+':'+(s.atlas?.length??0);
  let entry=survey.byRole[r];
  // Store the small search result with the realm so a local host does not rescan after every reload.
  if(entry?.key!==key){
   const origin={x,y};
   const sites=nearSites(s,x,y,REGIONAL_TOWN_RADIUS,s.settlementGen)
    .filter(q=>!q.frontier&&distance(origin,q)<=REGIONAL_TOWN_RADIUS*SIDE).slice(0,2);
   entry=survey.byRole[r]={key,sites};
  }
  const site=entry.sites.find(q=>!d.towns[q.id]&&!s.claims[q.id]);
  if(site){survey.cursor=(index+1)%players.length;materializeTown(s,site,true);return;}
 }
}
// Royal actors share the ordinary movement, contact, settlement, and cargo
// systems, but get exactly one movement owner while under orders.
const royalRegimentApi={
 buildingsOf,atBuilding,walk,blocked,sameRealmLand,isEnemyOf,engage,campaignFightProgress,
 freeAt,depositDrop,noteWorld,pushReport,isNight,isCaptain:(s,n)=>isCivicCaptain(n),marchTownCompany,
 nearCombat,battleVisible,friendlyTrade,
 isMonarch:(s,p,f)=>p.role>=2?!f.generated&&ownsProperty(s,p,f):
  Boolean(s.crowns?.[knownBannerTown(s,f.id)?.faction]?.king===p.id&&!p.child),
 campChanged:s=>{bumpMap(s);resetBuildingQueries(s);}
};
function royalCampaignFoes(s,crown,c,t){
 const flag=s.buildings[t?.flag]??t,king=s.people[crown.king];
 if(!king)return [];
 const unique=new Map();
 if(flag&&t.faction!==crown.faction)for(const n of territorialDefenders(s,t,s.director.towns[crown.town]))
  if(alive(n)&&distance(n,flag)<=48)unique.set(n.id,n);
 const ids=[...(Array.isArray(c.threats)?c.threats:[c.threat].filter(Boolean)),...(s.director.events?.[c.threat]?.plan?.participants??[])];
 for(const id of ids){const n=s.foes[id]??s.people[id];if(alive(n))unique.set(n.id,n);}
 for(const n of nearCombat(s,king.x,king.y,18))if(isEnemyOf(s,king,n)&&alive(n))unique.set(n.id,n);
 return [...unique.values()].filter(n=>alive(n)&&!n.ghost&&!n.offline&&(!n.bed||n.royalTitle));
}
function royalCaptureTown(s,crown,c,origin,dst,army=[]){
 if(!origin||!dst?.generated||origin.faction===dst.faction)return false;
 const d=s.director,prior=dst.faction;
 if(dst.kind==='warcamp'&&!takeCamp(s,d,dst,origin,null,army))return false;
 const occupied=royalAdoptTown(s,dst,crown.faction,royalWorldApi);
 if(occupied){
  dst.capturedFrom=prior;reconcileRoyalTerritory(s,new Set([dst.id]),crown.faction);
  bumpMap(s);log(s,origin.name+' occupied '+dst.name+'.');
 }
 return occupied?origin.name+' occupied '+dst.name:false;
}
function reconcileRoyalTerritory(s,changed,faction){
 const d=s.director;
 for(const e of Object.values(d.events??{})){
  const a=d.towns[e.plan.origin],b=d.towns[e.plan.destination?.town];
  if(e.finished||!a||!b||!changed.has(a.id)&&!changed.has(b.id)||a.faction!==b.faction||!['war','raid','relief'].includes(e.plan.kind))continue;
  if(!['return','unload'].includes(e.stage)){e.outcome='The banners now share a sovereign';eventStage(e,'return',s.time);}
 }
 for(const w of Object.values(d.wars??{}))if(d.towns[w.origin]?.faction===faction&&d.towns[w.target]?.faction===faction){
  w.state='truce';w.tension=0;w.after=s.time+realmDayLength(s);w.outcome='The banners now share a sovereign';
 }
 bumpMap(s);
}
const royalWorldApi={
 ...royalRegimentApi,regimentHooks:royalRegimentApi,engageArmy:engage,
 move:(s,n,q,dt,pace)=>{if(!alive(n)||n.child&&!n.royalTitle||attackInProgress(n,s.time)||(n.guardUntil??0)>s.time)return false;n.bed=false;return walk(s,n,q,dt,pace??2.7);},
 engage:(s,n,foes,point,dt)=>engage(s,Array.isArray(n)?n:[n],foes,point,dt),
 clear:(s,x,y)=>!blocked(s,x,y)&&!wetPlacementTile(s,x,y),sameLand:sameRealmLand,record:noteWorld,log,
 ambientHostile:(s,n,t,king)=>Boolean(king&&isEnemyOf(s,king,n)&&sameRealmLand(s,t,n)),
 seat:(s,t,king)=>{
  const f=s.buildings[t.flag],prior=s.buildings[king.home];
  const home=prior?.flag===t.flag&&alive(prior)?prior:buildingsOf(s,null,t.flag).find(b=>HOUSING.includes(b.type)&&!b.fieldCamp);
  return alive(home)&&home.flag===t.flag?{...atBuilding(home),home:home.id}:f?atBuilding(f):t;
 },
 foes:royalCampaignFoes,capture:royalCaptureTown,reconcile:reconcileRoyalTerritory,releaseDuty,revokeAdvisor,
 finish:(s,crown,c,outcome)=>{
  const wars=s.director.wars??={},w=wars[c.war??warKey(s.director.towns[c.origin]?.flag??c.origin,s.director.towns[c.target]?.flag??c.target)];
  if(w?.royal&&(!w.event||w.event===c.id)){w.state='truce';w.tension=0;w.after=s.time+realmDayLength(s)*2;w.outcome=outcome??'The armies returned home';}
 },
 cancel:(s,crown,reason)=>cancelRoyalCampaign(s,crown,reason,royalWorldApi)
};
function royalCommissionRegiments(s,d){
 if((d.nextRoyalCommission??0)>s.time)return;
 d.nextRoyalCommission=s.time+4;
 const groups=new Map();
 for(const n of Object.values(s.people)){
  if(!isCivicCaptain(n)||n.royalRegiment||n.royalDuty||n.royalTitle||n.royalCrown||n.royalDeputy||n.event||n.party)continue;
  let rows=groups.get(n.flag);if(!rows)groups.set(n.flag,rows=[]);rows.push(n);
 }
 for(const t of Object.values(d.towns)){
  const crown=s.crowns?.[t.faction],f=s.buildings[t.flag],king=s.people[crown?.king];
  if(!groups.has(t.flag)||!alive(f)||!alive(king)||king.child||crown.ended||royalCampaignActive(s,t.faction))continue;
  for(const cap of groups.get(t.flag)){
   const others=royalRegimentCandidates(s,f,royalRegimentApi).filter(n=>n!==cap&&!isCivicCaptain(n));
   const spare=Math.max(0,others.filter(n=>n.watch).length+Number(!!cap.watch)-2);
   let guards=Number(!!cap.watch);
   const roster=[];
   for(const n of others){if(n.watch&&guards>=spare)continue;roster.push(n.id);if(n.watch)guards++;if(roster.length===6)break;}
   if(roster.length)assignRoyalRegiment(s,king,f.id,cap.id,roster,royalRegimentApi);
  }
 }
}
export function enableRoyalRealms(s){
 if(s.royalRealms===1)return false;
 s.royalRealms=1;s.crowns??={};
 return true;
}

function directedTick(s,dt,active=[2]){
 const d=stewardData(s);
 if((d.nextSiteRecovery??0)<=s.time){
  d.nextSiteRecovery=s.time+5;
  for(const job of Object.values(s.construction??{}))if(job.autonomous&&job.state==='Materials awaiting recovery'){
   const e=d.events[job.campaign];if(e)releaseTownWorkSite(s,e);
   else if(!count(job.materials)||depositDrop(s,job,job.materials,job.flag))delete s.construction[job.id];
  }
 }
 if((d.nextDoorCheck??0)<=s.time){updateDoors(s);d.nextDoorCheck=s.time+.3;}
 if(s.time-d.lastSurvey>=2){
  d.lastSurvey=s.time;
  const players=active.map(i=>s.players[i]).filter(Boolean);
  for(const p of players)for(const q of visibleTownSeeds(s,p))materializeTown(s,q);
  populateRegionalTowns(s,d,players);
  for(const b of buildingsOf(s,'flag').filter(b=>!b.generated))participantTown(s,b);
  const old=Object.values(d.towns).find(t=>!t.streetPlan&&t.kind!=='warcamp');
  if(old){
   const flag=s.buildings[old.flag];
   if(flag){const town=buildingsOf(s,null,flag.id);townLanes(s,flag,old.kind);for(const b of town)if(b.type!=='flag'&&!b.access)attachStreet(s,b,{keep:true});}
   old.streetPlan=2;
  }
 }
 if(realmWildHostiles(s)&&(d.nextWildSurvey??0)<=s.time){
  d.nextWildSurvey=s.time+9;
  const towns=Object.values(d.towns).filter(t=>t.flag&&t.stage!=='cleared'&&s.buildings[t.flag]?.hp>0);
  if(towns.length){
   const i=(d.wildSurveyCursor??0)%towns.length;d.wildSurveyCursor=i+1;
   scoutWildPacks(s,towns[i],blocked,(id,q)=>enemy(s,id,q.x,q.y,1));
  }
 }
 if(s.royalRealms===1&&usesDuels(s)){
  checkRoyalSuccession(s,royalWorldApi);
  campaignWalkPass.add(s);
  try{advanceRoyalCampaigns(s,dt,royalWorldApi);royalCommissionRegiments(s,d);advanceRoyalRegiments(s,dt,royalRegimentApi);advanceRoyalGovernors(s,dt,royalWorldApi);}
  finally{campaignWalkPass.delete(s);}
 }
 if(usesDuels(s))settlementSecurityCompanies(s,d);
 if(s.frontier||s.settlementGen>=3)evolutionTick(s,d,dt);
 if(option(s,'worldEvents')&&s.time>=d.nextEvent&&!isNight(s)){d.nextEvent=s.time+rate(s,(70+hash(s.seed,d.serial,0,47)*80)*strategicPace(s),'worldEvents');chooseCampaignEvent(s,d);}
 campaignWalkPass.add(s);
 try{for(const e of Object.values(d.events))if(!e.finished)runCampaignEvent(s,d,e,dt);}
 finally{campaignWalkPass.delete(s);}
 if((d.weatherCheck??0)<=s.time||d.weatherFront&&option(s,'weatherIntensity')===0){
  d.weatherCheck=s.time+1;
  const w=advanceWeatherEvents(s,d,realmClimate(s),noteWorld)?.started;
  if(w&&(w.wet||w.severity==='severe'))log(s,(w.severity==='severe'?'Weather warning: ':'Weather: ')+w.name+' arrived.');
 }
 alliedLetters(s,d);messengerTick(s,d,dt);waterAndPlates(s,d,active);advanceWave(s,d,dt);
}
export function applyAutomaticRadio(s,id,proposal=null,source='local'){
 const c=radioContext(s,id);if(!c||c.mode==='manual')return false;
 const script=radioScript(c),intent=radioMutation(c,proposal??script)??radioMutation(c,script);if(!intent)return false;
 const {reply,acceptedDecision,relation,job,quest}=intent;
 let outcome=null;
 if(job)outcome=applyDirector(s,{action:'dmJob',report:id,job,text:reply});
 const said=outcome?.ok?outcome:applyDirector(s,{action:'radioReply',report:id,text:job?'That job needs a matching workplace and an available worker.':reply,
    ...(acceptedDecision?{decision:acceptedDecision,relation}:{})});
 if(!outcome?.ok&&!said.ok)return false;
 const result=s.director.reports.find(r=>r.id===c.r.reply);if(result)result.source=source;
 delete c.r.radioPending;
 if(quest)applyDirector(s,{action:'dmQuest',person:c.n.id,...quest});
 return true;
}
export function applyDirector(s,a){
 const d=enableDirector(s);
 if(a.action==='status')return {ok:true};
 if(a.action==='dmExport'){
  const after=typeof a.after==='string'?d.journal.findIndex(j=>j.id===a.after):-1;
  const entries=d.journal.slice(after+1,after+101);
  return {ok:true,entries,seed:s.seed,through:entries.at(-1)?.id??a.after??null,more:d.journal.length>after+1+entries.length};
 }
 if(a.action==='dmPlan'){
  const t=record(d.towns,a.town),kind=a.kind;
  if(!t||!['fair','survey','build','raid','war'].includes(kind))return {ok:false,message:'Choose a known town and a supported event.'};
  if(kind==='raid')return startRaid(s,t,.95)?{ok:true}:{ok:false,message:'No active raiding band could be supplied here.'};
  if(kind==='war'){
   const target=record(d.towns,a.rival);
   return target&&startFactionWar(s,d,t,target)?{ok:true}:{ok:false,message:'Choose a reachable rival and assemble a supplied garrison.'};
  }
  const dest={x:Number(a.x),y:Number(a.y)};
  if(!Number.isFinite(dest.x+dest.y)||distance(dest,t)>36||waterTile(surfaceAt(s,Math.floor(dest.x),Math.floor(dest.y))))return {ok:false,message:'Choose a land destination within 36 tiles of the town.'};
  const ready=Object.values(s.people).filter(n=>n.flag===t.flag&&n.settled&&!n.event&&!n.party&&!n.unit&&n.hp>0&&!n.inside);
  const count=EVENT_PLANS[kind].minimum;
  if(ready.length<count)return {ok:false,message:'Not enough available residents.'};
  const e=planEvent(s,t,kind,ready.slice(0,count),dest);
  return e?{ok:true,event:e.plan.id}:{ok:false,message:'This event could not be assembled.'};
 }
 const body=typeof a.text==='string'?a.text.trim().slice(0,400):'';
 if(a.action==='dmMessenger')return dispatchMessenger(s,d,record(d.towns,a.town),body,a);
 if(a.action==='dmJob'){
  const report=d.reports.find(r=>r.id===a.report&&r.kind==='question'&&!r.reply),n=s.people[report?.person];
  if(!report||!n||n.hp<=0||n.messenger||report.banner||s.buildings[n.flag]?.generated)return {ok:false,message:'Choose a job conversation with an available resident of the player’s town.'};
  const def=a.definition==null?null:validateJob(a.definition);
  if(a.definition!=null&&!def)return {ok:false,message:'Use the four supported planting steps, a valid title, and a batch of 1 to 10.'};
  if(def&&findCustomJob(s,def.id))return {ok:false,message:'That job already exists. Reuse its ID.'};
  if(def){(d.jobs??={})[def.id]=def;}
  const id=def?.id??(typeof a.job==='string'&&(own(WORLD_JOBS,a.job)||findCustomJob(s,a.job))?a.job:null)??jobFromWords(d,report.text);
  if(!id)return {ok:false,message:'The job is not recognized. Ask in character which steps the resident should perform.'};
  const fail=assignJob(s,n,id);
  if(fail){if(def)delete d.jobs[def.id];return {ok:false,message:fail};}
  if(def)noteWorld(s,'job.defined',{job:def});
  report.reply=pushReport(s,n.name,body||'I’ll take the '+(def?.label??WORLD_JOBS[id]?.label??findCustomJob(s,id).label)+' job.', 'reply',{for:report.id}).id;
  return {ok:true,job:id};
 }
 if(a.action==='radioReply'){
  const report=d.reports.find(r=>r.id===a.report&&r.kind==='question');
  if(!report||report.reply)return {ok:false,message:'That question is missing or already answered.'};
  if(!body)return {ok:false,message:'Write a reply.'};
  const relation=a.relation==null?0:a.relation;
  if(!Number.isInteger(relation)||Math.abs(relation)>20)return {ok:false,message:'A single conversation can change relations by at most 20.'};
  const t=d.towns[report.town],mission=d.messengers?.[report.mission];
  if(a.decision!=null&&(!mission||mission.phase!=='waiting'||!['accepted','declined','negotiated'].includes(a.decision)))return {ok:false,message:'Choose a valid decision for a waiting messenger.'};
  if(relation&&!report.banner&&!a.decision)return {ok:false,message:'Relations change from a banner parley or a messenger decision.'};
  if(mission&&a.decision){
   mission.relation=relation;mission.decision=a.decision;mission.phase='returning';
   if(a.decision==='accepted'&&mission.kind&&t&&s.people[t.leader]){
    const id='quest:'+mission.id,target={x:t.x+11,y:t.y+5};
    s.players[2].quests[id]={id,person:t.leader,mission:mission.id,description:mission.text,state:'active',
     name:mission.title,kind:mission.kind,item:'wood',qty:5,target,foe:id};
    if(mission.kind==='hunt')enemy(s,id,target.x,target.y,1);
    noteWorld(s,'quest.accepted',{quest:id,mission:mission.id,person:t.leader,town:t.id});
   }
  }
  else if(t&&report.banner&&relation){t.relation=Math.max(-100,Math.min(100,(t.relation??0)+relation));noteWorld(s,'relation.changed',{town:t.id,relation:t.relation,report:report.id});}
  report.reply=pushReport(s,report.speaker,body,'reply',{for:report.id}).id;
  noteWorld(s,'conversation.answered',{report:report.id,person:report.person??null,town:report.town??null,decision:a.decision??null});
  return {ok:true};
 }
 if(a.action==='dmQuest'){
  const n=record(s.people,a.person);
  if(!n||n.hp<=0||!body)return {ok:false,message:'Choose a living quest giver and write a premise.'};
  if(!['supplies','scout','hunt'].includes(a.kind))return {ok:false,message:'Choose supplies, scout, or hunt.'};
  const id='dm'+(++d.serial);
  const title=String(a.title??'A request from '+n.name).trim().slice(0,80);
  const target={x:n.x+5,y:n.y-3};
  s.players[2].quests[id]={id,person:n.id,state:'offered',name:title,description:body,kind:a.kind,item:'wood',qty:5,target,foe:id};
  noteWorld(s,'quest.authored',{id,title,person:n.id,kind:a.kind});
  pushReport(s,n.name,title+': '+body,'quest',{quest:id});
  return {ok:true};
 }
 return {ok:false,message:'The Dungeon Master authors the campaign and has no avatar.'};
}
export function stewardView(s){
 return directorOverview(s);
}

function townLeisure(s,n,dt){
 const t=stewardData(s).towns[n.town];if(!t)return false;
 const place=buildingsOf(s,'market',t.flag)[0];
 if(!place)return false;
 const threshold=n.socialAt??(s.time+35);
 if(!n.leisure&&s.time<threshold||n.task||n.inside&&!n.bed&&!n.leisure)return false;
 if(n.bed){n.bed=false;if(!s.directed)n.inside=null;}
 n.leisure??={at:s.time,trade:false};
 const l=n.leisure;
 if(!l.arrived){
  if(!walk(s,n,place,dt,2.8))return true;
  n.inside=place.id;l.arrived=s.time;
 }
 if(!l.trade){
  l.trade=true;
  const visitors=Object.values(s.people).filter(a=>a!==n&&a.inside===place.id&&a.hp>0);
  const barter=visitors.find(a=>a.pack.food>1&&n.pack.gold);
  if(barter){shift(n.pack,barter.pack,'gold',1);shift(barter.pack,n.pack,'food',1);}
  else if(n.pack.gold&&place.stock.food>0){shift(n.pack,place.stock,'gold',1);shift(place.stock,n.pack,'food',1);}
 }
 if(s.time-l.arrived<6)return true;
 n.leisure=null;n.inside=null;n.socialAt=s.time+46+Math.floor(hash(s.seed,Math.floor(n.x),n.id.length,82)*48);
 return false;
}
function holdCitizenTalk(s,n,other,duration=.8){
 if(!alive(n)||!alive(other)||n.role||n.combat||n.bed||(!inSameSpace(s,n,other)&&!doorAudience(s,other,n))||distance(n,other)>2.4)return;
 if(other.role&&n.talking?.role&&n.talking.role!==other.role&&citizenTalking(s,n))return;
 if(other.role&&doorAudience(s,other,n))s.buildings[n.answerDoor].door.knock.expires=Math.max(s.buildings[n.answerDoor].door.knock.expires,s.time+duration);
 n.talking={until:s.time+duration,...(other.role?{role:other.role}:{person:other.id})};
 aimToward(n,other.x-n.x,other.y-n.y);
}
function citizenTalking(s,n){
 const q=n.talking;if(!q)return false;
 const partner=q.role?s.players[q.role]:s.people[q.person];
 if(q.until<=s.time||!alive(partner)||partner.offline||partner.ghost||n.combat||
    (!inSameSpace(s,n,partner)&&!doorAudience(s,partner,n))||distance(n,partner)>2.4){delete n.talking;return false;}
 aimToward(n,partner.x-n.x,partner.y-n.y);return true;
}
function citizenExchange(s,a,b,duration){
 holdCitizenTalk(s,a,b,duration);holdCitizenTalk(s,b,a,duration);
}
function npcDialogue(s,p,n,a,banner=null){
 if(s.localDialogue&&!banner)holdCitizenTalk(s,n,p,35);
 const profile=persona(s,n),d=stewardData(s);
 const id='npc:'+n.id, town=d.towns[n.town];
 if(!p.quests[id]&&!a.text&&!banner&&!n.messenger){
  const range=7+Math.floor(hash(s.seed,n.id.length,Math.floor(n.x),77)*6);
  const target={x:n.x+range,y:n.y+3};
  p.quests[id]={id,person:n.id,state:'offered',name:profile.quest==='hunt'?'Trouble beyond '+(town?.name??'camp'):profile.quest==='scout'?'A place worth finding':'Supplies for '+n.name,kind:profile.quest,item:profile.trade,qty:4,target,foe:id};
 }
 const q=p.quests[id],active=d.messengers?.[n.messenger];
 const text=typeof a.text==='string'?a.text.trim().slice(0,160):'';
 const scope={person:n.id,town:banner?.id??n.town??n.flag??null,banner:banner?.id??null,privateTo:2,...(active?{mission:active.id}:{})};
 if(!text){
  const local=active?active.text:n.leader?'I keep the settlement’s records.':n.customJob?'I work as a '+n.customJob+'.':n.job?'You’ll usually find me at the '+display(s.buildings[n.job]?.type??'workshop').toLowerCase()+'.':'I’m available for work.';
  pushReport(s,n.name,profile.voice+' '+local+(q?.state==='offered'?' I have a request, if you’re willing.':''),'dialogue',scope);return;
 }
 const r=pushReport(s,n.name,text,'question',scope);
 noteWorld(s,'conversation.opened',{report:r.id,person:n.id,town:scope.town,...(scope.mission?{mission:scope.mission}:{})});
}
// Button IDs represent authored choices, not free text. Recheck the speaker,
 // proximity and ownership on every choice, even when the panel is already open.
function chooseDialogue(s,p,a){
 if(!s.directed||!s.localDialogue)return msg(false,'No conversation is available.');
 const d=stewardData(s),flag=a.banner?record(s.buildings,a.id):null;
 const t=a.banner?Object.values(d.towns).find(v=>v.flag===flag?.id):null;
 const n=record(s.people,a.banner?t?.leader:a.id);
 if(!n||n.hp<=0)return msg(false,'They are not available.');
 if(a.banner?(!flag?.generated||flag.type!=='flag'||flag.hp<=0||distance(p,flag)>2.4):
  !canSpeakToCitizen(s,p,n))return msg(false,a.banner?'Stand beside the foreign banner.':'Talk face to face or wait for someone to answer the door.');
 if(!a.banner)holdCitizenTalk(s,n,p,35);
 if(!a.banner&&a.choice==='tryChild'&&s.dynasty===1)return dynastyTryChild(s,p,n);
 if(!a.banner&&a.choice==='career'&&s.dynasty===1)return dynastyCareer(s,p,n,a.job);
 if(!a.banner&&(a.choice==='court'||a.choice==='propose'))return familyPlayerChoice(s,p,n,a);
 if(!a.banner&&n.child)return ['greet','work'].includes(a.choice)?msg(true,'I’m staying with my family.'):msg(false,'Children do not take jobs or offer services.');
 const home=record(s.buildings,n.flag),work=record(s.buildings,n.job),town=t??d.towns[n.town];
 const mission=d.messengers?.[n.messenger],scope={person:n.id,town:town?.id??n.flag,...(t?{banner:t.id}:{}),...(mission?{mission:mission.id}:{})};
 const reply=(key,line)=>d.catalog?.conversations?.replies?.[key]??line;
 const say=(line,keep=false)=>{
  noteWorld(s,'dialogue.choice',{actor:p.id,choice:a.choice,person:n.id,town:scope.town});
  if(keep)pushReport(s,n.name,line,'dialogue',scope);
  return msg(true,line);
 };
 if(n.messenger&&!t&&mission?.phase==='waiting'){
  const options={accept:['accepted',8,reply('letterAccept','I’ll tell my leader you accepted. Check your quest journal.')],
   decline:['declined',-3,reply('letterDecline','Understood. I’ll carry your answer back.')],
   negotiate:['negotiated',1,reply('letterNegotiate','I’ll return with your request for better terms. Nothing is promised yet.')]};
  const choice=record(options,a.choice);
  if(a.choice==='letter')return say(mission.text);
  if(!choice||p!==s.players[2])return msg(false,'Choose a response to the messenger.');
  const report=pushReport(s,n.name,choice[0],'question',scope);
  const result=applyDirector(s,{action:'radioReply',report:report.id,text:choice[2],decision:choice[0],relation:choice[1]});
  return result.ok?say(choice[2]):result;
 }
 if(a.choice==='greet'){
  npcDialogue(s,p,n,{},t);
  return say(d.reports.at(-1).text);
 }
 if(['royalCounsel','counsel'].includes(a.choice)&&n.advisor&&home&&!home.generated&&(home.owner??2)===p.role)return say(royalCounsel(s,n,home,advisorApi));
 if(['royalFavor','royalFavorHelp','royalFavorDecline'].includes(a.choice)){
  const result=resolveRoyalFavor(s,p,n,a.choice,advisorApi);
  if(result.ok&&a.choice==='royalFavorHelp')awardResidentFavor(s,p,n,ROYAL_REQUEST_FAVOR,'petition');
  return result.ok?say(result.message):result;
 }
 if(a.choice==='civicMerchant'){
  const result=assignCivicMerchant(s,p,n,canManageFactionJobs);return result.ok?say(result.message):result;
 }
 if(a.choice==='work')return say(n.advisor?'I serve as your advisor.':n.civicVocation==='merchant'?'I sell stock at our market zone.':n.leader?reply('leaderWork','I speak for the settlement.'):n.customJob?'My work is '+n.customJob+'.':work?'I work at the '+display(work.type).toLowerCase()+'.':n.party?'I’m travelling with your company.':reply('unassigned','I haven’t taken up a post yet.'));
 if(a.choice==='town')return say(town?(town.name+' is '+(town.stage?'at the '+display(town.stage).toLowerCase()+' stage':'a '+display(town.kind).toLowerCase())+'. Relations stand at '+(town.relation??0)+'.'):'We’re still making a home here.');
 if(t&&['declareWar','offerTruce'].includes(a.choice)){
  const ours=Object.values(d.towns).filter(v=>v.faction==='hero:'+p.role&&v.flag&&s.buildings[v.flag]?.hp>0).sort((a,b)=>distance(a,p)-distance(b,p));
  const home=ours.find(v=>d.wars?.[warKey(t.flag,v.flag)]?.state==='active')??ours[0];
  if(!home)return msg(false,'Raise your own banner before negotiating as a faction.');
  const key=warKey(home.flag,t.flag),wars=d.wars??={},war=wars[key];
  if(a.choice==='declareWar'){
   if(alliedTowns(s,d,home,t))return msg(false,'That faction is allied with yours.');
   if(war?.state==='active'||(war?.after??0)>s.time)return msg(false,'You are already at war or bound by a truce.');
   wars[key]={origin:home.id,target:t.id,state:'active',since:s.time,tension:1,declaredByPlayer:true};
   t.relation=Math.max(-100,(t.relation??0)-30);
   noteWorld(s,'war.declared',{origin:home.id,target:t.id,player:p.role});
   return say(t.name+' now considers your banner at war. Its forces may march against you.');
  }
  if(war?.state!=='active')return msg(false,'Your banners are not at war.');
  if(war.event&&d.events[war.event]&&!d.events[war.event].finished)return msg(false,'They refuse a truce while an army is in the field.');
  Object.assign(war,{state:'truce',after:s.time+realmDayLength(s)*2,tension:0});
  noteWorld(s,'war.ended',{origin:home.id,target:t.id,outcome:'truce'});
  return say('A truce is in force for two days.');
 }
 if(a.choice==='reinforcements'&&t){
  const home=Object.values(d.towns).filter(v=>v.faction==='hero:'+p.role&&v.flag&&alliedTowns(s,d,t,v)).sort((a,b)=>distance(a,p)-distance(b,p))[0];
  if(!home)return msg(false,'Ally this town with one of your own banners first.');
  const threat=Object.values(s.foes).find(n=>alive(n)&&distance(n,home)<30);
  const parties=armedResidents(s,t),depot=buildingsOf(s,'store',t.flag)[0];
  if(!threat)return msg(false,'There is no known threat near your banner.');
  if(parties.length<2||!depot||!has(depot.stock,EVENT_PLANS.relief.goods)||livingEvent(d,e=>e.origin===t.id)||distance(home,t)>155||!sameRealmLand(s,home,t))
   return msg(false,'We cannot spare or supply a relief party for that route.');
  const e=planEvent(s,t,'relief',parties.slice(0,4),{x:threat.x,y:threat.y,foe:threat.id,town:home.id});
  return e?say('We are mustering reinforcements. Follow their march in the ledger.'):msg(false,'No troops are available.');
 }
 if(a.choice==='trade'){
  const market=buildingsOf(s,'market',n.flag)[0];
  return say(market?reply('tradeDirections','The market is open for business. Walk inside and use its counter.'):reply('noMarket','There isn’t a market here yet.'));
 }
 if(a.choice==='job'){
  if(t||!canManageFactionJobs(s,p,home)||!own(JOBS,a.job)&&!['planter','advisor'].includes(a.job))return msg(false,'You can assign work to settled residents in your own town.');
  if(a.job==='advisor'){
   const result=designateAdvisor(s,p,n,advisorApi);return result.ok?say(result.message,true):result;
  }
  let registered=false;
  if(a.job==='planter'&&!findCustomJob(s,'planter')){
   (d.jobs??={}).planter={id:'planter',label:'Planter',steps:[...PLANT_LOOP],batch:4};registered=true;
  }
  const error=assignJob(s,n,a.job);
  if(error){if(registered)delete d.jobs.planter;return msg(false,error);}
  return say('I’ll get to work as '+(a.job==='planter'?'a planter':'the '+JOBS[a.job].toLowerCase())+'.',true);
 }
 if(!a.banner&&a.choice==='gift')return residentGift(s,p,n,a.item);
 if(t&&a.choice==='gift'){
  if((t.giftAgain??0)>s.time)return msg(false,'You’ve already presented a gift today.');
  const depot=buildingsOf(s,'store',t.flag)[0]??buildingsOf(s,'market',t.flag)[0];
  if(!depot)return msg(false,'The town has nowhere to store a gift.');
  if(!has(p.pack,{food:3}))return msg(false,'Bring three food to offer a gift.');
  shift(p.pack,depot.stock,'food',3);t.giftAgain=s.time+realmDayLength(s);
  t.relation=clamp((t.relation??0)+10,-100,100);noteWorld(s,'relation.gift',{town:t.id,relation:t.relation,food:3});
  return say(reply('gift','Three food will go straight to our stores. We’ll remember it.'),true);
 }
 if(t&&a.choice==='pact'){
   const owned=Object.values(d.towns).filter(v=>v.faction==='hero:'+p.role&&v.flag&&s.buildings[v.flag]?.hp>0);
  if(p.role===2&&t.pact||owned.some(v=>alliedTowns(s,d,t,v)))return say('Our pact still stands.');
  if((t.relation??0)<20)return msg(false,'We’ll consider an alliance once relations reach 20.');
  if(p.role!==2&&!owned.length)return msg(false,'Raise your own banner first.');
  if(p.role===2)t.pact=true;
  for(const v of owned)(d.alliances??={})[warKey(t.flag,v.flag)]={a:t.id,b:v.id,originFaction:t.faction,targetFaction:v.faction,since:s.time,until:s.time+realmDayLength(s)*8};
  t.relation=Math.max(25,t.relation);noteWorld(s,'relation.pact',{town:t.id,relation:t.relation});
  return say(reply('pact','We stand together. Watch the roads for our messengers.'),true);
 }
 return msg(false,'That reply is not available here.');
}
function findCustomJob(s,id){
 const d=stewardData(s);return record(d.jobs??{},id)??d.catalog?.jobs?.find(j=>j.id===id)??null;
}
function assignJob(s,n,id){
 const definition=findCustomJob(s,id),b=definition?buildingsOf(s,'store',n.flag)[0]:nearest(buildingsOf(s,id,n.flag),n);
 if(!id||!b)return 'That job needs a suitable workplace in their own settlement.';
 if(n.civicStall)return 'Wait for the merchant to close their stall.';
 if(n.event||n.party||n.unit||n.messenger||Object.values(s.markets).some(o=>o.runner===n.id&&!['done','cancelled'].includes(o.phase)||own(o.errands,n.id)))return 'They are already committed to another duty.';
 if((n.home==null&&!n.partySettler)||!n.settled||n.leader)return 'Choose a settled, available worker.';
 if(count(n.pack)&&!dropBag(s,n))return 'Their supplies must be unloaded on dry ground before they change jobs.';
 n.pack={};releaseDuty(s,n);n.job=b.id;n.customJob=definition?.id??null;n.askedJob=false;
 noteWorld(s,'job.assigned',{person:n.id,town:n.town??n.flag,job:id,workplace:b.id});return null;
}
function plantingWork(s,n,dt){
 const b=s.buildings[n.job],def=findCustomJob(s,n.customJob);
 if(!b||!b.hp||!def)return;
 if(!n.pack.seed){
  if(freeAt(s,b,'seed')<=0||(n.workAt??0)>s.time)return;
  if(walk(s,n,{x:b.x-.36,y:b.y-.2},dt)){shift(b.stock,n.pack,'seed',Math.min(def.batch,freeAt(s,b,'seed')));n.task=null;}
  return;
 }
 let dest=n.task?.kind==='planting'?n.task.dest:null;
 if(!dest){
  const tree=nearNode(s,b,'tree',14);if(!tree){n.workAt=s.time+3;return;}
  find:for(let r=1;r<=5;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   if(Math.max(Math.abs(x),Math.abs(y))!==r)continue;
   const u=Math.floor(tree.x)+x,v=Math.floor(tree.y)+y,cell=nodeAt(s,u,v);
   if((cell&&cell!=='clear'&&cell!=='grass')||buildingAt(s,u+.5,v+.5,.28)||roadAt(s,u,v)||wetPlacementTile(s,u,v))continue;
   if(s.claims[cellKey(...chunkAt(u,v))]!==n.flag)continue;
   dest={x:u+.5,y:v+.5};break find;
  }
  if(!dest){n.workAt=s.time+3;return;}
  n.task={kind:'planting',dest};
 }
 if(walk(s,n,dest,dt,2.9)){
  const k=cellKey(Math.floor(dest.x),Math.floor(dest.y)),node=nodeAt(s,Math.floor(dest.x),Math.floor(dest.y));
  if((!node||node==='clear')&&!wetPlacementTile(s,dest.x,dest.y)){add(n.pack,'seed',-1);s.nodes[k]={kind:'sapling',ready:s.time+65};bumpMap(s);}
  n.task=null;n.workAt=s.time+.8;
 }
}
function dispatchMessenger(s,d,t,body,a={}){
 if(!t?.generated||!t.flag||!body)return {ok:false,message:'Choose a foreign town and write the messenger’s request.'};
 const q=d.messengers??={};
 if(Object.values(q).some(j=>j.town===t.id&&!['done','lost'].includes(j.phase)))return {ok:false,message:'This town already has a messenger abroad.'};
 const n=Object.values(s.people).find(v=>v.flag===t.flag&&v.settled&&!v.leader&&!v.event&&!v.unit&&!v.party&&!v.task&&!v.messenger&&!v.customJob&&v.hp>0&&
  !Object.values(s.markets).some(o=>o.runner===v.id&&!['done','cancelled'].includes(o.phase)||own(o.errands,v.id)));
 if(!n)return {ok:false,message:'This town has no available messenger.'};
 const id='m'+(++d.serial),title=(typeof a.title==='string'?a.title:'A letter from '+t.name).slice(0,80);
 const kind=['scout','supplies','hunt'].includes(a.kind)?a.kind:null;
 n.messenger=id;q[id]={id,town:t.id,person:n.id,title,text:body,phase:'outbound',kind};
 noteWorld(s,'messenger.dispatched',{mission:id,town:t.id,person:n.id,title,kind});return {ok:true,id};
}
function alliedLetters(s,d){
 if(!option(s,'diplomacy')||(d.nextLetter??0)>s.time||isNight(s))return;
 d.nextLetter=s.time+rate(s,(180+hash(s.seed,d.serial,32,64)*180)*strategicPace(s),'diplomacy');
 const allies=Object.values(d.towns).filter(t=>t.relation>=25&&t.generated&&distance(t,s.players[2])<120);
 const t=allies[Math.floor(hash(s.seed,d.serial,63,64)*allies.length)];if(!t)return;
 const briefs=[
  {kind:'supplies',title:'Timber for '+t.name,text:'Our stores are running low. Can you bring five bundles of wood to our leader?'},
  {kind:'scout',title:'The old ridge path',text:'Our scouts found a promising route. Can you mark the survey point and report to our leader?'},
  {kind:'hunt',title:'The edge of the road',text:'Travellers vanished outside town. Can you confront what’s out there and report to our leader?'}
 ];
 const letter=briefs[Math.floor(hash(s.seed,d.serial,13,84)*briefs.length)];
 dispatchMessenger(s,d,t,letter.text,letter);
}
function messengerTick(s,d,dt){
 const p=s.players[2];
 for(const q of Object.values(d.messengers??{})){
  if(q.phase==='done'||q.phase==='lost')continue;
  const t=d.towns[q.town],n=s.people[q.person],flag=s.buildings[t?.flag];
  if(!n||n.hp<=0||!flag?.hp){
   if(n)n.messenger=null;q.phase='lost';noteWorld(s,'messenger.lost',{mission:q.id,town:q.town});continue;
  }
  if(q.phase==='outbound'){
   if(p.inside||p.hp<=0)continue;
   if(distance(n,p)>1.55)walk(s,n,p,dt,3.65);
   else if(!n.inside){
    q.phase='waiting';const r=pushReport(s,n.name,q.text,'message',{person:n.id,town:t.id,mission:q.id});
    q.report=r.id;noteWorld(s,'messenger.delivered',{mission:q.id,town:t.id,person:n.id});
   }
  }else if(q.phase==='returning'&&walk(s,n,atBuilding(flag),dt,3.55)){
   q.phase='done';n.messenger=null;
   if(q.relation){t.relation=Math.max(-100,Math.min(100,(t.relation??0)+q.relation));}
   noteWorld(s,'messenger.returned',{mission:q.id,town:t.id,person:n.id,decision:q.decision,relation:t.relation??0});
  }
 }
}
function offerHubQuest(s,p,a){
 const n=record(s.people,a.id);
 if(!canSpeakToCitizen(s,p,n))return 'Speak to the quest giver in person.';
 const q=hubQuestOffers(s,p,n).find(v=>v.id===a.quest);
 if(!q)return 'That Hub quest is not offered here.';
 const id='hub:'+q.id;
 let target=null;
 if(q.kind!=='supplies'){
  const origin=s.buildings[n.flag],base=hash(s.seed,Math.floor(origin.x),Math.floor(origin.y),q.id.length+677)*Math.PI*2;
  let best=null;
  for(let i=0;i<18;i++){
   const angle=base+i*Math.PI/9,x=Math.floor(origin.x+Math.cos(angle)*q.distance)+.5,y=Math.floor(origin.y+Math.sin(angle)*q.distance)+.5;
   const candidate={x,y};
   if(!sameRealmLand(s,origin,candidate)||blocked(s,x,y)||waterTile(surfaceAt(s,x,y)))continue;
   if(!trail(origin,candidate).every(u=>terrain(s,u.x,u.y)!=='ocean'))continue;
   if(!best)best=candidate;
   if(distance(candidate,n)>6&&!sector(s,x,y)){best=candidate;break;}
  }
  if(!best)return 'There is no reachable objective nearby. Ask a resident in another settlement.';
  target=best;
 }
 const objective=q.kind==='supplies'?'Bring '+q.quantity+' '+display(q.item).toLowerCase()+'.':q.kind==='scout'?'Walk to the surveyed location and return.':'Defeat the foe at the marked location and report back.';
 p.quests[id]={id,person:n.id,state:'offered',name:q.title,description:q.brief+' '+objective,kind:q.kind,
  ...(target?{target,foe:'hub:'+p.id+':'+q.id}:{item:q.item,qty:q.quantity}),hubRevision:s.director.hub.pack.revision,hubFlag:n.flag};
 noteWorld(s,'hub.quest_offered',{quest:id,person:n.id,hero:p.id,revision:s.director.hub.pack.revision});
 return null;
}
function pendingHubQuest(q){
 return q?.id?.startsWith('hub:')&&typeof q.hubRevision==='string'&&(q.state==='offered'||q.state==='active');
}
function hubResident(n,flag){
 return n?.hp>0&&n.settled&&n.flag===flag&&!n.party&&!n.messenger&&!n.unit&&n.mode!=='leaving';
}
function hubHandoffFlag(s,q){
 if(!pendingHubQuest(q))return null;
 const n=record(s.people,q.person),flag=q.hubFlag??n?.flag;
 return flag&&record(s.buildings,flag)?.hp>0&&!hubResident(n,flag)?flag:null;
}
function hubSuccessors(s){
 const byFlag=new Map();
 for(const n of Object.values(s.people)){
  if(!n.flag||!hubResident(n,n.flag))continue;
  const prior=byFlag.get(n.flag);
  if(!prior||Number(!!n.leader)>Number(!!prior.leader)||(!!n.leader===!!prior.leader&&n.id<prior.id))byFlag.set(n.flag,n);
 }
 return byFlag;
}
function refreshHubGiver(s,p,q,handoff,successors){
 if(!pendingHubQuest(q))return;
 const n=record(s.people,q.person),flag=q.hubFlag??n?.flag;
 if(flag&&record(s.buildings,flag)?.hp>0){
  q.hubFlag??=flag; // Backfill older offers before a resident can leave the simulation.
  if(!handoff){delete q.hubWaiting;return;}
  const heir=successors.get(handoff);
  if(!heir){q.hubWaiting=true;return;}
  delete q.hubWaiting;
  const previous=q.person;
  q.person=heir.id;q.hubOutcome=heir.name+' took over this request.';
  noteWorld(s,'hub.quest_reassigned',{quest:q.id,hero:p.id,flag,previous,person:heir.id});
  return;
 }
 // A surviving banner can appoint someone later; a lost banner cannot.
 q.state='failed';delete q.hubWaiting;
 q.hubOutcome=flag?'The original settlement was lost. No one can accept the turn-in.':'The original quest giver is gone and this old offer has no settlement record.';
 noteWorld(s,'hub.quest_failed',{quest:q.id,hero:p.id,person:q.person,flag:flag??null});
}
function advanceNpcQuest(s,p,a){
 const q=record(p.quests,a.id);
 if(pendingHubQuest(q)){
  const flag=hubHandoffFlag(s,q);
  refreshHubGiver(s,p,q,flag,flag?hubSuccessors(s):null);
 }
 if(q?.state==='failed'&&q.hubOutcome)return q.hubOutcome;
 if(q?.hubWaiting)return 'No one at the original settlement can take over yet.';
 const n=q&&record(s.people,q.person);
 if(!q||!canSpeakToCitizen(s,p,n))return 'Speak to the quest giver in person.';
 if(a.choice==='accept'&&q.state==='offered'){
  q.state='active';
  if(q.kind==='hunt')enemy(s,q.foe,q.target.x,q.target.y,1);
  noteWorld(s,'quest.accepted',{quest:q.id,person:n.id});return null;
 }
 if(a.choice==='finish'&&q.state==='active'){
  if(q.kind==='supplies'&&!has(p.pack,{[q.item]:q.qty}))return 'Bring '+q.qty+' '+display(q.item).toLowerCase()+'.';
  if(q.kind==='hunt'&&!s.foes[q.foe]?.dead)return 'The foe is still out there.';
  if(q.kind==='scout'&&!q.visited)return 'Walk to the marked survey location.';
  if(q.kind==='supplies')shift(p.pack,n.pack,q.item,q.qty);
  const reward=Math.min(6,n.pack.gold??0);if(reward)shift(n.pack,p.pack,'gold',reward);
  const before=residentFavor(p,n);
  grant(s,p,42);q.state='complete';noteWorld(s,'quest.completed',{quest:q.id,person:n.id});
  q.favorGained=awardResidentFavor(s,p,n,NPC_QUEST_FAVOR+specialBuff(p,'questFavor'),'quest')-before;return null;
 }
 return 'That quest is not ready for this action.';
}
const EARTH_EPSILON=1e-9;
function caveInDonor(s,x,y,claim,depth,edits){
 const center={x:x+.5,y:y+.5};
 let best=null;
 // Row-major order (north before south, west before east) breaks equal-height ties.
 for(let ny=y-1;ny<=y+1;ny++)for(let nx=x-1;nx<=x+1;nx++){
  if(nx===x&&ny===y)continue;
  const tile=cellKey(nx,ny),chunk=cellKey(...chunkAt(nx,ny)),owner=s.claims[chunk];
  if((owner&&(owner!==claim||s.buildings[owner]?.generated))||(edits[tile]??0)<=-VOXEL_HAND_LIMIT||voxelType(s,nx,ny)!=='dirt')continue;
  const neighbor={x:nx+.5,y:ny+.5};
  if(!sameRealmLand(s,center,neighbor))continue;
  const height=groundHeight(s,neighbor.x,neighbor.y);
  if(height<=depth+EARTH_EPSILON||depth>height/2+EARTH_EPSILON)continue;
  if(!best||height>best.height+EARTH_EPSILON)best={tile,height};
 }
 return best;
}
export function industryEarthMaterial(s,x,y){
 if(voxelType(s,x,y)!=='dirt')return null;
 if(surfaceAt(s,x,y)==='sand'&&!waterTile(surfaceAt(s,x,y)))return 'sand';
 if(waterTile(surfaceAt(s,x,y)))return null;
 if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>waterAt(s,x+dx,y+dy)>0))return 'clay';
 return null;
}
const EARTH_WORK_COOLDOWN=REALM_PLAY_RATE; // one second of normal play
function roundGroundTenth(n){return Math.sign(n)*Math.round(Math.abs(n)*10+EARTH_EPSILON)/10;}
function flattenRealmTile(s,p,x,y,key){
 if(p.ghost||roadAt(s,x,y)||wallBlocks(s,x+.5,y+.5,.65)||buildingAt(s,x+.5,y+.5,.6)||
    Object.values(s.construction??{}).some(q=>Math.hypot(q.x-x-.5,q.y-y-.5)<(q.radius??1)+.6))
  return 'Choose an open tile clear of buildings, construction, walls, and roads.';
 const height=groundHeight(s,x+.5,y+.5),wanted=roundGroundTenth(height),delta=wanted-height;
 if(Math.abs(delta)<EARTH_EPSILON)return 'This tile is already rounded to the nearest tenth.';
 const grade=s.terrainGrade??={},prior=grade[key]??0,next=prior+delta;
 if(!Object.hasOwn(grade,key)&&Object.keys(grade).length>=VOXEL_EDIT_MAX||Math.abs(next)>1)
  return 'This tile cannot be graded farther by hand.';
 if(Math.abs(next)<EARTH_EPSILON)delete grade[key];else grade[key]=next;
 wakeVoxelEdit(s,x,y);bumpMap(s);
 noteWorld(s,'terrain.shaped',{tile:key,x,y,delta,height:wanted,mode:'flatten'});
 return null;
}
function alterGround(s,p,a){
 if(!s.directed||p.inside)return 'Work on the terrain outdoors.';
 const x=Math.floor(Number(a.x)),y=Math.floor(Number(a.y));
 if(!Number.isFinite(x+y)||distance(p,{x:x+.5,y:y+.5})>3)return 'Choose a tile within three tiles of you.';
 const chunk=cellKey(...chunkAt(x,y)),tile=cellKey(x,y),claim=s.claims[chunk];
 if(claim&&!canBuildProperty(s,p,s.buildings[claim]))return 'Another faction protects this ground.';
 if((p.earthReady??0)>s.time+EARTH_EPSILON)return 'Wait a moment before working the terrain again.';
 const worked=()=>{p.earthReady=s.time+EARTH_WORK_COOLDOWN;return null;};
 if(a.mode==='flatten'){
  const err=flattenRealmTile(s,p,x,y,tile);
  return err??worked();
 }
 if(a.mode==='pour'){
  if(!has(p.pack,{water:1}))return 'You need one water in your pack.';
  if(!(s.waterCycle&&marineWaterAt(s,x,y)&&returnOceanWater(s,1))&&!placeLooseWater(s,x,y,1))return 'This tile cannot hold more water.';
  pay(p.pack,{water:1});
  noteWorld(s,'terrain.water_poured',{tile,units:1});return worked();
 }
 const field=a.mode==='collectMaterial'?industryEarthMaterial(s,x,y):null;
 if(a.mode==='collectMaterial'&&(!field||field!==a.item||p.ghost||roadAt(s,x,y)||buildingAt(s,x+.5,y+.5)))return 'Choose a clear deposit with matching soil.';
 const change=a.mode==='dig'||field?-1:a.mode==='fill'||a.mode==='stone'?1:0;
 if(!change)return 'Choose dig, fill, place stone, pour water, or flatten.';
 const edits=s.tileEarth??={},current=edits[tile]??0,top=voxelType(s,x,y);
 if(Object.keys(edits).length>=VOXEL_EDIT_MAX&&!Object.hasOwn(edits,tile))return 'The realm has reached its terrain edit limit.';
 // Shaping removes existing path wear. Earth can cave manually; bare stone does not.
 const depth=change<0?groundHeight(s,x+.5,y+.5)+(s.footpaths?.[tile]??0)/100-VOXEL_HEIGHT:null;
 const donor=change<0&&top==='dirt'?caveInDonor(s,x,y,claim,depth,edits):null;
 const net=change+(donor?1:0),amount=current+net,placed=a.mode==='stone'?'stone':'dirt';
 if(Math.abs(amount)>VOXEL_HAND_LIMIT)return 'This tile cannot be shaped farther by hand.';
 if(change===1&&!pay(p.pack,{[placed]:1}))return 'You need one '+placed+' in your pack.';
 if(change===-1){
  const shovel=gearEquippedItem(p,'shovel'),cost=shovel?.durability>0?Math.max(1,5-gearStats(shovel).yield):5;
  if(s.settlementGen>=3)p.stamina=Math.max(0,p.stamina-cost);
  gearWear(shovel);add(p.pack,top==='dirt'?field??'dirt':'stone',1);
 }
 writeVoxelSolid(s,x,y,amount,change===1?placed:null);wakeVoxelEdit(s,x,y);
 if(donor){
  const [u,v]=donor.tile.split(',').map(Number);
  writeVoxelSolid(s,u,v,(edits[donor.tile]??0)-1);wakeVoxelEdit(s,u,v);
  log(s,'A bank of dirt caved in, widening the hole.');
 }
 bumpMap(s);
 noteWorld(s,'terrain.shaped',{chunk,tile,x,y,delta:net/10,...(donor?{caveInFrom:donor.tile,caveInDelta:-.1}:{})});
 return worked();
}

function warKey(a,b){return [a,b].sort().join('|');}
const livingEvent=(d,check)=>Object.values(d.events).some(e=>!e.finished&&check(e.plan));
const knownTerritory=(d,id)=>typeof id==='string'&&own(d.towns,id)?d.towns[id]:null;
function closeCampaign(s,d,e,outcome){
 if(e.plan.kind==='build')releaseTownWorkSite(s,e);
 if(e.tavernStop)clearTavernStop(s,e);
 for(const id of e.plan.participants){const n=s.people[id]??s.foes[id];if(n?.event===e.plan.id)n.event=null;}
 const war=e.plan.conflict&&d.wars?.[e.plan.conflict];
 if(war?.state==='active'&&war.event===e.plan.id){
  war.state='truce';war.after=s.time+realmDayLength(s)*2;war.outcome=outcome;war.tension=0;
  noteWorld(s,'war.ended',{origin:e.plan.origin,target:e.plan.destination.town,event:e.plan.id,outcome});
  log(s,outcome+'. A truce followed.');
 }
 finishEvent(s,e,outcome);
}
function armedResidents(s,t,deployed=false){
 if(t.kind==='warcamp')return t.roster.map(id=>s.foes[id]).filter(n=>n?.hp>0&&!n.dead&&(deployed||!n.event&&!n.orcChallenge)&&!n.arriving&&!n.chieftain&&(n.militia||hostileVeteran(n)));
 return Object.values(s.people).filter(n=>n.flag===t.flag&&n.hp>0&&n.settled&&(deployed||!n.event&&!n.royalDuty&&!n.royalDeployment)&&!n.royalTitle&&!n.royalDeputy&&!n.party&&!n.messenger&&
  (n.unit&&n.weapon||n.watch?.issued));
}
function armyCensus(s,t){
 const people=armedResidents(s,t,true),prior=t.army?.size??0,line=n=>WEAPONS[n.weapon??n.watch?.issued]?.line??'melee';
 t.army={size:people.length,melee:people.filter(n=>line(n)==='melee').length,
  ranged:people.filter(n=>line(n)==='ranged').length,magic:people.filter(n=>line(n)==='magic').length};
 if(people.length>=3&&prior<3)noteWorld(s,'army.raised',{town:t.id,strength:people.length});
 return people;
}
function alliedTowns(s,d,a,b){
 if(!a?.flag||!b?.flag)return false;
 if(a.faction&&a.faction===b.faction)return true;
 const pact=orcPactAt(d,a.faction,b.faction);
 if(pact?.state==='feud')return false;
 if(pact?.until>s.time)return true;
 if(a.faction==='hero:2'&&!a.generated&&b.pact===true||b.faction==='hero:2'&&!b.generated&&a.pact===true)return true;
 const p=d.alliances?.[warKey(a.flag,b.flag)];if(!p||p.until<=s.time)return false;
 return d.towns[p.a]?.faction===p.originFaction&&d.towns[p.b]?.faction===p.targetFaction;
}
function campaignNeighbors(s,t,towns,max=1180){
 return towns.filter(n=>n.id!==t.id&&n.flag&&t.flag&&n.faction!==t.faction&&distance(t,n)<=max&&sameRealmLand(s,t,n)&&s.buildings[n.flag]?.hp>0)
  .sort((a,b)=>distance(t,a)-distance(t,b)||a.id.localeCompare(b.id));
}
function diplomacyMission(s,d,t,towns){
 if(!option(s,'diplomacy')||(t.nextTreaty??0)>s.time||livingEvent(d,p=>p.origin===t.id)||!s.people[t.leader]||!(s.people[t.leader].hp>0))return false;
 const store=buildingsOf(s,'store',t.flag)[0];if(!store||!has(store.stock,EVENT_PLANS.envoy.goods))return false;
 const envoys=Object.values(s.people).filter(n=>n.flag===t.flag&&n.hp>0&&n.settled&&!n.leader&&!n.party&&!n.event&&!n.unit&&!n.watch&&!n.messenger&&
    !Object.values(s.markets).some(o=>o.runner===n.id||own(o.errands,n.id)));
 if(!envoys.length)return false;
 const possible=campaignNeighbors(s,t,towns,220*realmSettlementSpacing(s.settlementGen)).find(n=>{
  const key=warKey(t.flag,n.flag),war=d.wars?.[key];
  if(alliedTowns(s,d,t,n)||war?.state==='active'||(war?.tension??0)>.62||!s.people[n.leader]||s.people[n.leader].hp<=0||
     livingEvent(d,p=>p.conflict===key))return false;
  if(t.frontier&&n.frontier)return Math.min(t.order,n.order)===0&&Math.max(t.order,n.order)===1;
  return hash(s.seed,Math.floor(t.x+n.x),Math.floor(t.y+n.y),991)<.45;
 });
 if(!possible)return false;
 const key=warKey(t.flag,possible.flag);
 const square=nearestRoad(s,s.buildings[possible.flag],7)??possible;
 const mission=planEvent(s,t,'envoy',[envoys[0]],{x:square.x,y:square.y,town:possible.id,conflict:key});
 if(mission){t.nextTreaty=s.time+rate(s,realmDayLength(s)*2,'diplomacy');noteWorld(s,'alliance.envoy_dispatched',{origin:t.id,target:possible.id,event:mission.plan.id});}
 return !!mission;
}
function surveyMission(s,d,t){
 if(!option(s,'expeditions')||(t.nextExpedition??(t.frontier?44:95))>s.time||livingEvent(d,p=>p.origin===t.id))return false;
 const depot=buildingsOf(s,'store',t.flag)[0];if(!depot||!has(depot.stock,EVENT_PLANS.survey.goods))return false;
 const workers=Object.values(s.people).filter(n=>n.flag===t.flag&&n.hp>0&&n.settled&&!n.leader&&!n.party&&!n.event&&!n.unit&&!n.watch&&!n.messenger&&
   !Object.values(s.markets).some(o=>o.runner===n.id||own(o.errands,n.id))).slice(0,2);
 if(workers.length<2)return false;
 const start=hash(s.seed,Math.floor(t.x),Math.floor(t.y)+Math.floor(s.time/80),987)*Math.PI*2;
 for(let i=0;i<12;i++){
  const x=Math.floor(t.x+Math.cos(start+i*Math.PI/6)*25)+.5,y=Math.floor(t.y+Math.sin(start+i*Math.PI/6)*25)+.5;
  if(blocked(s,x,y)||waterTile(surfaceAt(s,x,y))||Object.values(d.towns).some(n=>n.id!==t.id&&distance(n,{x,y})<10))continue;
  if(planEvent(s,t,'survey',workers,{x,y})){t.nextExpedition=s.time+rate(s,realmDayLength(s)+35,'expeditions');return true;}
 }
 t.nextExpedition=s.time+rate(s,35,'expeditions');return false;
}
function startFactionWar(s,d,origin,target){
 if(!usesDuels(s)||!origin||!target||alliedTowns(s,d,origin,target)||origin.id===target.id||!origin.flag||!target.flag||!origin.generated||
    !sameRealmLand(s,origin,target)||origin.faction===target.faction||distance(origin,target)>1180)return false;
 const wars=d.wars??={},key=warKey(origin.flag,target.flag),prior=wars[key];
 const answering=prior?.state==='active'&&prior.declaredByPlayer&&!prior.event&&!target.generated;
 if(prior?.state==='active'&&!answering||(prior?.after??0)>s.time||Object.values(wars).some(w=>w!==prior&&w.state==='active'&&
  [origin.id,target.id].some(id=>w.origin===id||w.target===id)))return false;
 if(livingEvent(d,p=>p.kind==='raid'&&[origin.id,target.id].includes(p.destination.town)))return false;
 if(s.royalRealms===1&&s.crowns?.[origin.faction]){
  if(!requestRoyalCampaign(s,origin,target,{cause:'war',war:key},royalWorldApi))return false;
  wars[key]={origin:origin.id,target:target.id,state:'active',tension:1,royal:true,event:royalCampaignActive(s,origin.faction)?.id,since:s.time};
  return true;
 }
 const soldiers=armedResidents(s,origin).sort((a,b)=>Number(!!b.unit)-Number(!!a.unit)||a.id.localeCompare(b.id));
 const depot=buildingsOf(s,'store',origin.flag)[0];
 if(soldiers.length<3||!depot||!has(depot.stock,EVENT_PLANS.war.goods))return false;
 const targetFlag=s.buildings[target.flag],approach=targetFlag&&nearestRoad(s,targetFlag,7)||target;
 const e=planEvent(s,origin,'war',soldiers.slice(0,Math.min(9,Math.max(3,soldiers.length-1))),{x:approach.x,y:approach.y,town:target.id,conflict:key});
 if(!e)return false;
 wars[key]={origin:origin.id,target:target.id,state:'active',tension:1,event:e.plan.id,since:s.time};
 if(Object.keys(wars).length>48){const drop=Object.entries(wars).find(([,w])=>w.state==='truce'&&w.after<s.time);if(drop)delete wars[drop[0]];}
 noteWorld(s,'war.declared',{origin:origin.id,target:target.id,event:e.plan.id,army:e.plan.participants.length});
 log(s,origin.name+' declared war on '+target.name+'. Its banner has mustered.');
 return true;
}
const territorialDefenders=(s,dst,origin)=>dst.kind==='warcamp'?campDefenders(s,dst,origin):
 Object.values(s.people).filter(n=>n.flag===dst.flag&&n.hp>0&&(n.unit||n.watch));
function territorialClash(s,d,e,army,dt){
 const dst=knownTerritory(d,e.plan.destination.town),war=d.wars?.[e.plan.conflict],origin=knownTerritory(d,e.plan.origin);
 if(!dst||!origin||war?.state!=='active'){e.outcome='the armies dispersed';return;}
 if(unableToClaim(s,origin,army)){e.outcome='the Goblin skirmishers withdrew without claiming a banner';return;}
 const guard=territorialDefenders(s,dst,origin);
 const banner=s.buildings[dst.flag];if(!banner){e.outcome='the rival banner was lost';return;}
 engage(s,army,guard.filter(a=>!a.bed&&!a.inside),banner,dt);
 const defendersHold=guard.some(n=>distance(n,banner)<27);
 // A realm can gain influence only if its army moved into the district and held the banner.
 if(!defendersHold&&army.some(n=>distance(n,banner)<3.0)){
  e.holding=(e.holding??0)+dt;
  if(e.holding>9){
   if(dst.kind==='warcamp'&&!campDefenders(s,dst,origin).length)takeCamp(s,d,dst,origin,null,army);
   else if(dst.generated&&origin.kind!=='warcamp'){
    if(s.royalRealms===1)royalAdoptTown(s,dst,origin.faction,royalWorldApi);else dst.faction=origin.faction;
    dst.relation=Math.max(-100,(dst.relation??0)-10);
   }
   else if(!dst.generated){e.outcome=origin.name+' held '+dst.name+'’s banner before withdrawing';return;}
   e.outcome=origin.name+' occupied '+dst.name;
   noteWorld(s,'town.occupied',{town:dst.id,by:origin.id,event:e.plan.id});
  }
 }else e.holding=0;
}
function townProject(s,t){
 const b=buildingsOf(s,null,t.flag),types=new Set(b.map(n=>n.type)),homes=b.filter(n=>HOUSING.includes(n.type));
 if(!types.has('gatherer'))return 'gatherer';
 if(!types.has('lumber'))return 'lumber';
 if(!types.has('market'))return 'market';
 if(!types.has('barracks')&&b.length>=8)return 'barracks';
 if(homes.length<b.length*.33)return b.length>=14?'house':'tent';
 if(!types.has('gatherer'))return 'gatherer';
 if(!types.has('mine')&&b.length>=8)return 'mine';
 if(!types.has('smith')&&b.length>=9)return 'smith';
 if(!types.has('range')&&b.length>=12)return 'range';
 if(!types.has('tower')&&b.length>=14)return 'tower';
 return 'house';
}
// Settlement work orders use the same visible construction bank as a player
// build, but a campaign owns their labor and payment from the real storehouse.
function townWorkSite(s,t,e,layout=null,need=null){
 const id='town-site:'+e.plan.id,sites=s.construction??={};
 if(sites[id])return sites[id];
 const old=e.site,x=e.plan.destination.x,y=e.plan.destination.y;
 const type=e.plan.project??old?.type??(t.stage==='founding'&&!buildingsOf(s,'market',t.flag).length?'market':'lumber');
 const job=sites[id]={id,autonomous:true,campaign:e.plan.id,flag:t.flag,type,x,y,radius:townBody(s,type),
  ...(layout??old??{}),materials:{},required:{...e.plan.cargo},labor:structureLabor(type),work:old?.worked??0,
  need:need??'Scheduled work',state:'Crew assembling at the storehouse'};
 // A pre-upgrade save could have laid out a site but never had a
 // visible construction bank. Its cargo is still in the event exactly once.
 e.site=null;
 noteWorld(s,'construction.staked',{site:id,town:t.id,structure:type,need:job.need,x,y});
 return job;
}
function releaseTownWorkSite(s,e){
 const id='town-site:'+e.plan.id,job=s.construction?.[id];
 if(!job)return;
 if(count(job.materials)&&!depositDrop(s,job,job.materials,job.flag)){
  job.state='Materials awaiting recovery';return;
 }
 delete s.construction[id];
}
function growthNeeds(s,t,buildings,people,depot){
 const type=k=>buildings.filter(b=>b.type===k).length,unhoused=people.filter(n=>!n.home||!s.buildings[n.home]?.hp).length;
 const beds=buildings.reduce((n,b)=>n+(BUILD[b.type]?.[3]??0),0),pop=people.length;
 const staples=Math.min(freeAt(s,depot,'food'),freeAt(s,depot,'water')),need=[];
 const add=(kind,why)=>need.push([kind,why]);
 if(!type('gatherer')||pop>=11&&staples<Math.ceil(pop*.55)&&type('gatherer')<Math.ceil(pop/10))
  add('gatherer','A reliable food and water supply');
 if(!type('lumber')&&pop>=4)add('lumber','A local supply of building timber');
 if(!type('mine')&&pop>=8&&freeAt(s,depot,'stone')<Math.max(12,pop))add('mine','A local supply of building stone');
 // Plans beyond subsistence wait if the town is struggling to feed itself.
 if(staples<Math.max(3,Math.ceil(pop*.22)))return need;
 if(!type('tent')&&!beds||unhoused>=2&&beds<pop+1)add(pop>=12?'house':'tent','Residents need housing');
 if(!type('market')&&pop>=6)add('market','Trade for missing goods');
 if(!type('builder')&&pop>=8)add('builder','Support larger civic works');
 if(!type('smith')&&pop>=9)add('smith','Tools and equipment for residents');
 if(!type('barracks')&&pop>=8&&buildings.length>=7)add('barracks','Train a standing guard');
 if(!type('range')&&pop>=14&&type('barracks'))add('range','Train ranged defenders');
 if(!type('university')&&pop>=22&&['town','city'].includes(t.kind)&&type('range'))add('university','Train specialist defenders');
 if(!type('tower')&&pop>=15&&type('range'))add('tower','Give ranged defenders a lookout');
 if(unhoused>=2||beds<pop)add(pop>=10?'house':'tent','Residents need housing');
 if(!type('tavern')&&pop>=15&&type('market'))add('tavern','Support visiting companies');
 if(!type('bank')&&pop>=18&&type('market'))add('bank','Support a growing market');
 if(s.dynasty===1&&s.localDialogue&&!type('school')&&Object.values(s.people).some(n=>n.flag===t.flag&&n.child&&alive(n)))
  add('school','Children need a classroom');
 if(pop>=10&&freeAt(s,depot,'grain')>=7&&!type('farmstead'))add('farmstead','Turn stored seed into a dependable harvest');
 return need;
}
function expandTown(s,d,t){
 if(livingEvent(d,p=>p.origin===t.id)||Object.keys(s.construction??{}).length>=28)return false;
 const buildings=buildingsOf(s,null,t.flag);
 if(buildings.length>=(t.kind==='city'?50:34))return false;
 const depot=buildings.find(b=>b.type==='store');if(!depot)return false;
 const people=Object.values(s.people).filter(n=>n.flag===t.flag&&n.settled&&alive(n)&&!n.party&&!n.messenger);
 const orders=Object.values(s.markets);
 const hands=people.filter(n=>!n.unit&&!n.event&&!n.watch&&!n.leader&&!n.captainFor&&!n.campDuty&&!n.rest&&!n.bed&&
  !n.advisor&&!n.civicVocation&&!n.civicStall&&!n.construction&&!n.watchRecruit&&n.task?.kind!=='road'&&
  !orders.some(o=>o.runner===n.id||own(o.errands,n.id)));
 if(hands.length<2)return false;
 hands.sort((a,b)=>Number(s.buildings[b.job]?.type==='builder')-Number(s.buildings[a.job]?.type==='builder')||
  Number(!!a.job)-Number(!!b.job)||distance(a,depot)-distance(b,depot)||a.id.localeCompare(b.id));
 const phase=hash(s.seed,Math.floor(t.x)+t.structures.length,Math.floor(t.y),633)*Math.PI*2;
 const next={x:t.x+Math.cos(phase)*(t.kind==='city'?28:16),y:t.y+Math.sin(phase)*(t.kind==='city'?28:16)};
 for(const [type,need] of growthNeeds(s,t,buildings,people,depot).slice(0,4)){
  const cargo=realmCost(s,BUILD[type][1],'constructionCost');
  if(!things(cargo).every(([k,n])=>freeAt(s,depot,k)>=n))continue;
  const site=findLot(s,t,type,next,true)??findLot(s,t,type,t,true);
  if(!site||Object.values(s.construction??{}).some(q=>distance(q,site)<q.radius+townBody(s,type)+.55))continue;
  const e=planEvent(s,t,'build',hands.slice(0,2),{...site,project:type,cargo,exactCargo:true});
  if(!e)return false;
  townWorkSite(s,t,e,site,need);
  return true;
 }
 return false;
}
function goblinLoc(s,d,center,min,max,accept=()=>true){
 const enough=(x,y)=>[[0,0],[5,0],[-5,0],[0,5],[0,-5],[4,4],[-4,-4]].every(([dx,dy])=>
  !waterTile(surfaceAt(s,Math.floor(x+dx),Math.floor(y+dy)))&&!wallBlocks(s,x+dx,y+dy,.52));
 for(let i=0;i<22;i++){
  const a=hash(s.seed,Math.floor(center.x)+i,Math.floor(center.y),636)*Math.PI*2;
  const r=min+(max-min)*hash(s.seed,Math.floor(center.y)+i,Math.floor(s.time/40),637);
  const x=Math.floor(center.x+Math.cos(a)*r)+.5,y=Math.floor(center.y+Math.sin(a)*r)+.5;
  if(Object.values(d.towns).some(t=>t.stage!=='cleared'&&distance({x,y},t)<(t.kind==='warcamp'?30:35))||
   sector(s,x,y)||buildingAt(s,x,y,6)||!enough(x,y))continue;
  const q=nearNode(s,{x,y},'water',23);
  if(!q||!sameRealmLand(s,q,{x,y})||!accept({x,y}))continue;
  return {x,y};
 }
 return null;
}
const hostileClans=['Mossfang','Broken Tusk','Red Briar'];
const clanKin={'Mossfang':'Goblin','Broken Tusk':'Orc','Red Briar':'Hobgoblin'};
const goblinBandJournal=(s,key,value)=>noteWorld(s,key,value);
export function enableGoblinBands(s){
 if(!s.localDialogue||s.settlementGen<3)return false;
 if(s.goblinBands===1)return false;
 s.goblinBands=1;return true;
}
export function enableHostileFrontier(s){
 if(s.hostileFrontier===1||!s.localDialogue||s.settlementGen<3)return false;
 s.hostileFrontier=1;return true;
}
const realmWildHostiles=s=>s.hostileFrontier===1&&usesDuels(s);
function knownBannerTown(s,flag){return Object.values(s.director?.towns??{}).find(t=>t.flag===flag);}
const smartCampLabel=t=>t.warKind??'Goblin';
const alive=n=>!!n&&n.hp>0&&!n.dead;
function outskirts(s,center,min,max,salt){
 for(let i=0;i<20;i++){
  const a=hash(s.seed,Math.floor(center.x)+i,Math.floor(center.y),676+salt)*Math.PI*2;
  const r=min+(max-min)*hash(s.seed,i,Math.floor(center.y),677+salt);
  const q={x:Math.floor(center.x+Math.cos(a)*r)+.5,y:Math.floor(center.y+Math.sin(a)*r)+.5};
  if(!waterTile(surfaceAt(s,q.x,q.y))&&!blocked(s,q.x,q.y)&&!buildingAt(s,q.x,q.y)&&sameRealmLand(s,q,center)&&(!sector(s,q.x,q.y)||sector(s,q.x,q.y)===center.flag))return q;
 }
 return null;
}
function newWanderer(s,t,order,loc,hostile){
 const id=next(s,hostile?'gob':'pioneer');
 if(hostile)enemy(s,id,loc.x,loc.y,1);
 const n=hostile?s.foes[id]:s.people[id]=actor(id,loc.x,loc.y,null);
 if(hostile){
  const kind=smartCampLabel(t),role=order===0?'trail-chief':order===1&&t.warKind?'scout':'forager';
  n.creature=kind+' '+role;
  if(kind==='Orc')Object.assign(n,{orcJob:order===0?'chieftain':order===1?'scout':'forager',chieftain:order===0,advisor:order===0});
  if(t.warKind){
   n.warKind=t.warKind;
   n.hp=n.maxHp=WAR_KIN[kind]?.hp??49;
   if(role==='scout'){n.tier=2;n.weapon='bow';}
   else n.weapon=kind==='Orc'?'greatclub':'axe';
   if(n.chieftain)equipOrcChieftain(n);
  }
 }
 else n.name=noms[s.serial%noms.length]+' the Pioneer';
 Object.assign(n,{flag:t.flag,camp:hostile?t.id:null,town:hostile?null:t.id,settled:!hostile,mode:'resident',leader:order===0,mealUntil:s.time+realmDayLength(s),campDuty:'founding'});
 t.roster.push(id);t.leader??=id;
 return n;
}
function startFounding(s,d,loc,hostile=true){
 const id=(hostile?'goblin:':'pioneer:')+cellKey(...chunkAt(loc.x,loc.y));
 if(d.towns[id]||sector(s,loc.x,loc.y))return null;
 const names=hostile?['Bramblebank','Miretooth','Cinderbark','Thornhide','Hollowfern','Blackreeds']:['Fern Crossing','Copper Hollow','Rook’s Rest','Willowwatch','Briarford','Wren’s Gate'];
 const roll=Math.floor(hash(s.seed,Math.floor(loc.x),Math.floor(loc.y),638)*names.length);
 const name=names[roll]+(hostile?' camp':'');
 // New independent Orc holds come from existing bands that recruited their
 // Goblin workforce, not from the generic background camp generator.
 let faction=hostile?hostileClans[roll%hostileClans.length]:name;
 if(faction==='Broken Tusk'&&realmWildHostiles(s))faction=roll<3?'Mossfang':'Red Briar';
 const t={...loc,id,kind:hostile?'warcamp':'camp',faction,name,flag:null,
  stage:'gathering',generated:true,roster:[],structures:[],streetPlan:2,count:0,basket:{},setupAt:s.time+5,started:s.time};
 if(hostile&&realmWildHostiles(s))t.warKind=clanKin[t.faction];
 if(t.warKind==='Orc'){t.faction='orc:'+id;t.orcSociety=1;}
 const start=t.warKind?outskirts(s,loc,17,25,39+roll):null;
 if(start){
  t.stage='scouting';
  // A homeland-less party first crosses two layovers, then builds its camp.
  const trailheads=[.26,.61].map((q,i)=>{
   const point={x:loc.x+(start.x-loc.x)*q,y:loc.y+(start.y-loc.y)*q};
   return outskirts(s,point,1,4,17+i)??point;
  }).filter(q=>!wetPlacementTile(s,q.x,q.y)&&!blocked(s,q.x,q.y));
  t.scoutStops=[...trailheads.reverse(),loc];t.scoutIndex=0;t.scoutDeadline=s.time+130;
 }
 const kind=t.warKind==='Orc'?'orc':t.warKind==='Hobgoblin'?'hobgoblin':'goblin',min=hostile?HOSTILE_GROUP_RANGES[kind][0]:3;
 const size=hostile?seededHostileSize(s.seed,Math.floor(loc.x),Math.floor(loc.y),kind,1638):4;
 const used=new Set();
 for(let i=0;i<size;i++){
  let spot=null;
  for(let j=0;j<6&&!spot;j++){
   const q=outskirts(s,start??loc,start?.x==null?7:.8,start?.x==null?13:4,16+i*7+j);
   if(q&&!used.has(cellKey(q.x,q.y)))spot=q;
  }
  if(spot){used.add(cellKey(spot.x,spot.y));newWanderer(s,t,i,spot,hostile);}
 }
 if(hostile&&t.roster.length<min){
  for(const id of t.roster)delete s.foes[id];
  return null;
 }
 if(t.roster.length<2){for(const k of t.roster){delete s.foes[k];delete s.people[k];}return null;}
 if(hostile&&unableToClaim(s,t)){
  const lead=s.foes[t.roster[0]],bid='roam:'+lead.id;
  (s.hostileBands??={})[bid]={id:bid,kind:'goblin',x:lead.x,y:lead.y,members:t.roster.slice(),moveAt:s.time,turn:0};
  for(const key of t.roster)Object.assign(s.foes[key],{bandId:bid,camp:null,flag:null,campDuty:null,settled:false,leader:false,warKind:'Goblin'});
  noteWorld(s,'goblin.band_formed',{band:bid,site:{x:lead.x,y:lead.y},members:t.roster.length});
  return null;
 }
 d.towns[id]=t;noteWorld(s,'faction.founders_departed',{town:id,x:t.x,y:t.y,hostile,members:t.roster.slice()});return t;
}
function settleGoblinCamp(s,d,loc,parent,arrivals){
 if(!parent||unableToClaim(s,parent,arrivals)||arrivals.length<2||sector(s,loc.x,loc.y))return null;
 const id='goblin:'+cellKey(...chunkAt(loc.x,loc.y));if(d.towns[id])return null;
 const t=d.towns[id]={...loc,id,name:parent.name.replace(/ camp.*$/,'')+' outpost',parent:parent.id,
  faction:parent.faction,warKind:parent.warKind,goblinWorkforce:parent.goblinWorkforce,kind:'warcamp',stage:'gathering',generated:true,flag:null,streetPlan:2,count:0,
  structures:[],roster:arrivals.map(n=>n.id),leader:arrivals[0].id,basket:{},started:s.time,setupAt:s.time+5};
 parent.roster=parent.roster.filter(id=>!t.roster.includes(id));
 for(const n of arrivals)Object.assign(n,{camp:id,flag:null,campDuty:'founding',militia:false,x0:n.x,y0:n.y});
 noteWorld(s,'faction.founders_arrived',{town:id,parent:parent.id,members:t.roster.slice()});return t;
}
function campDefenders(s,t,winner=null){
 const banner=s.buildings[t.flag]??t;
 return Object.values(s.foes).filter(n=>alive(n)&&!wildType(n)&&(!winner||!alliedTowns(s,stewardData(s),winner,s.director.towns[n.camp]))&&
   (t.flag&&sector(s,n.x,n.y)===t.flag||distance(banner,n)<6));
}
function takeCamp(s,d,t,winner,role=null,army=[]){
 const banner=s.buildings[t.flag];
 if(!banner?.hp||t.kind!=='warcamp'||!role&&unableToClaim(s,winner,army)||campDefenders(s,t,winner).length)return false;
 const prior=t.faction;
 for(const n of Object.values(s.people))if(n.campDuty&&n.flag===banner.id)n.campDuty=null;
 for(const e of Object.values(d.events))if(!e.finished&&e.plan.origin===t.id){
  leaveCampaignCargo(s,e,banner);
  closeCampaign(s,d,e,'the banner was taken');
 }
 for(const job of Object.values(s.roadJobs))if(job.flag===banner.id&&job.phase!=='complete'){
  const n=s.people[job.worker]??s.foes[job.worker];if(n?.task?.id===job.id)n.task=null;
  if(count(job.material??{}))depositDrop(s,banner,job.material,banner.id);
  job.material={};job.worker=null;job.phase='complete';
 }
 if(count(t.basket??{}))depositDrop(s,banner,t.basket,banner.id);
 for(const n of Object.values(s.foes))if(alive(n)&&n.camp===t.id){
  // Away parties survive. They become displaced fighters and walk back toward the lost district.
  Object.assign(n,{camp:null,flag:null,campDuty:null,militia:false,event:null,task:null,x0:t.x,y0:t.y});
  delete n.arriving;
 }
 t.basket={};t.project=null;t.roster=[];t.leader=null;t.capturedFrom=prior;t.stage='recovering';t.nextGrowth=s.time+45;
 t.faction=role?'hero:'+role:winner.faction;
 if(role){
  t.kind='settlement';t.generated=false;t.leader='p'+role;
  for(const b of Object.values(s.buildings))if(b.flag===t.flag){b.generated=false;b.owner=role;}
  banner.captured=true;banner.nextVisitor=s.time+20;
 }else if(winner.kind==='warcamp'){
  t.warKind=winner.warKind;if(t.warKind==='Orc')t.orcSociety=1;
  const n=army.find(n=>alive(n)&&n.camp===winner.id&&distance(n,banner)<3);
  if(n){winner.roster=winner.roster.filter(id=>id!==n.id);Object.assign(n,{camp:t.id,flag:t.flag,x0:n.x,y0:n.y});t.roster.push(n.id);t.leader=n.id;}
  t.nextRecruit=s.time+36;
 }else{
  t.kind='village';banner.nextVisitor=s.time+12;
 }
 bumpMap(s);noteWorld(s,'camp.captured',{town:t.id,prior,faction:t.faction,by:role?'p'+role:winner.id});
 log(s,t.name+' changed hands.');return true;
}
function prepareLot(s,t,n,b,dt,seconds,hands=1){
 const r=townBody(s,b.type),flag=b.type==='flag';
 if(flag?sector(s,b.x,b.y)||wetPlacementTile(s,b.x,b.y):!legalLot(s,b.x,b.y,r,true,t.flag))return -1;
 if((b.nextWork??0)>s.time)return 0;
 const get=(x,y)=>b.type==='flag'?nodeAt(s,x,y):resourceAt(s,x,y);
 const fp=foundationFootprint(s,b.x,b.y,r),reach=r*1.09+.85;
 if(wetBuildingFootprint(s,b.x,b.y,r))return -1;
 let first=null,closest=Infinity;
 for(let y=Math.floor(b.y-reach);y<=Math.floor(b.y+reach);y++)for(let x=Math.floor(b.x-reach);x<=Math.floor(b.x+reach);x++){
  const q={x:x+.5,y:y+.5};if(distance(q,b)>reach)continue;
  const claim=sector(s,q.x,q.y);if(claim&&claim!==t.flag)return -1;
  const kind=get(x,y);if(!own(clearMode,kind))continue;
  const dist=distance(n,q);
  if(dist<closest){first={q,x,y,kind};closest=dist;}
 }
 if(first){
  const {q,x,y,kind}=first;
  if(closest>1.38){walk(s,n,q,dt,2.7);return 0;}
  harvest(s,n,cellKey(x,y),clearMode[kind],true);b.nextWork=s.time+rate(s,1.1,'workSpeed');return 0;
 }
 if(!fp.flat){
  const tile=fp.tiles.reduce((a,b)=>a.height>b.height?a:b),q={x:tile.x+.5,y:tile.y+.5},k=cellKey(tile.x,tile.y);
  const delta=s.tileEarth?.[k]??0;
  if(delta<=-VOXEL_HAND_LIMIT||!(k in (s.tileEarth??{}))&&Object.keys(s.tileEarth??{}).length>=VOXEL_EDIT_MAX)return -1;
  if(distance(n,q)>1.35){walk(s,n,q,dt,2.7);return 0;}
  add(n.pack,voxelType(s,tile.x,tile.y)==='dirt'?'dirt':'stone',1);
  writeVoxelSolid(s,tile.x,tile.y,delta-1);wakeVoxel(s,tile.x,tile.y);bumpMap(s);
  if(!b.levelled){b.levelled=true;noteWorld(s,'faction.foundation_levelled',{town:t.id,x:tile.x,y:tile.y});}
  b.nextWork=s.time+rate(s,.8,'workSpeed');return 0;
 }
 if(distance(n,b)>1.1){walk(s,n,b,dt,2.7);return 0;}
 b.worked=Math.min(seconds,(b.worked??0)+dt*option(s,'workSpeed')*hands);
 return b.worked>=seconds?1:0;
}
function fieldGather(s,t,n,stock,item,dt,timber=false){
 if(!item&&!count(n.pack)){n.laborTarget=null;return;}
 if(!item||(n.pack[item]??0)>=2||count(n.pack)>=8){
  const depot=buildingsOf(s,'store',t.flag||'unfounded')[0],at=depot?atBuilding(depot):t;
  if(distance(n,at)<1.15||walk(s,n,at,dt,2.55)){
   for(const [k,v] of things(n.pack))shift(n.pack,stock,k,v);
   n.laborTarget=null;
  }
  return;
 }
 let task=n.laborTarget;
 if(!task||task.item!==item||task.expires<s.time){
  if((n.searchLaborAt??0)>s.time)return;
  const tag={food:'bush',water:'water',wood:'tree',fiber:'grass',stone:'stone'}[item];
  const access=t.flag??'unfounded';
  const q=tag&&(nearNode(s,t,tag,item==='water'?32:20,null,access,item)??
   (item==='fiber'?nearNode(s,t,'bush',20,null,access,item):null));
  n.searchLaborAt=s.time+3;
  if(!q){n.laborTarget=null;if(timber)(n.campResourceMissing??={})[item]=s.time+15;return;}
  n.laborTarget=task={...q,item,expires:s.time+29};
 }
 if(distance(n,task)>1.36){walk(s,n,task,dt,2.65);return;}
 if((n.campGatherAt??0)>s.time)return;
 n.campGatherAt=s.time+rate(s,1.5,'workSpeed');
 const error=harvest(s,n,cellKey(Math.floor(task.x),Math.floor(task.y)),item==='water'?'scoop':item==='wood'?'cut':item);
 if(error)n.laborTarget=null;
}
function campRoad(s,d,t){
 const done=Object.values(s.roadJobs).filter(r=>r.flag===t.flag&&r.peer);
 const peers=Object.values(d.towns).filter(n=>n!==t&&n.kind==='warcamp'&&n.flag&&n.stage!=='cleared'&&
   distance(t,n)<95&&alliedTowns(s,d,t,n)&&sameRealmLand(s,t,n)&&
   !done.some(r=>r.peer===n.id)&&!Object.values(s.roadJobs).some(r=>r.flag===n.flag&&r.peer===t.id));
 const other=nearest(peers,t);if(!other)return;
 const start=nearestRoad(s,t,9)??t,end=nearestRoad(s,other,9)??other;
 for(const bend of [0,6,-6,12,-12,22,-22]){
  const l=distance(start,end),mid={x:(start.x+end.x)/2+(start.y-end.y)*bend/l,y:(start.y+end.y)/2+(end.x-start.x)*bend/l};
  const route=[...trail(start,mid),...trail(mid,end).slice(1)];
  if(route.some(p=>!roadClear(s,p.x,p.y)||sector(s,p.x,p.y)&&![t.flag,other.flag].includes(sector(s,p.x,p.y))))continue;
  const tiles=route.filter(p=>!roadAt(s,p.x,p.y));if(!tiles.length)return;
  const id=next(s,'r');s.roadJobs[id]={id,flag:t.flag,peer:other.id,tiles,route,kind:'dirt',tier:'town',i:0,worker:null,phase:'waiting',material:{},due:null};
  noteWorld(s,'camp.road_ordered',{town:t.id,peer:other.id,tiles:tiles.length});return;
 }
}
// A living chief and actual travelling units are the only source of a new
// independent Orc hold. A save keeps its party, projects and previous rolls.
const orcPairKey=(left,right)=>[left??'',right??''].sort().join('|');
function orcChief(s,t){
 const n=t&&s.foes[t.leader];
 return alive(n)&&!n.arriving&&n.chieftain&&n.camp===t.id?n:null;
}
function travelingOrcs(s,band){
 return [...new Set(band.members??[])].map(id=>s.foes[id]).filter(n=>
  alive(n)&&n.bandId===band.id&&!n.camp&&!n.event&&smartHostileKin(n));
}
function mixedCampRole(n){
 if(equipOrcChieftain(n)){n.campDuty=null;return;}
 // Goblins are builders, haulers and gatherers; Orcs escort and defend.
 n.militia=smartHostileKin(n)==='Orc';
 n.orcJob=n.militia?n.bandJob==='scout'?'scout':'warrior':'laborer';
 n.campDuty=n.militia?null:'labor';
}
function orcFoundFromBand(s,d,camps){
 if((d.nextOrcFounding??0)>s.time)return false;
 d.nextOrcFounding=s.time+12;
 const candidates=Object.values(s.foes).filter(n=>alive(n)&&n.warKind==='Orc'&&n.chieftain&&n.bandId&&!n.camp&&!n.event&&!n.frontierNeed&&
  (n.nextOrcFounding??0)<=s.time&&!sector(s,n.x,n.y)&&!camps.some(t=>distance(n,t)<31));
 for(const chief of candidates.slice(0,6)){
  const band=s.hostileBands?.[chief.bandId];
  if(!band||band.settled||band.mergedInto||band.clash||band.founding)continue;
  if(s.goblinBands===1)delete band.harass;
  const members=travelingOrcs(s,band),local=realmLocalCoordinates(s,band.x??chief.x,band.y??chief.y);
  const needed=6+Math.floor(hash(local.seed,Math.floor(local.x),Math.floor(local.y),5231)*3);
  if(members.filter(n=>smartHostileKin(n)==='Goblin'&&distance(chief,n)<=14).length<needed)continue;
  chief.nextOrcFounding=s.time+39;
  const loc=goblinLoc(s,d,chief,8,26,q=>!(band.failedFounding?.until>s.time&&distance(band.failedFounding,q)<8));
  if(!loc||wetBuildingFootprint(s,loc.x,loc.y,townBody(s,'flag'))||!sameRealmLand(s,chief,loc)||sitesFor(s,...chunkAt(loc.x,loc.y),s.settlementGen))continue;
  const id='goblin:'+cellKey(...chunkAt(loc.x,loc.y));
  if(record(d.towns,id))continue;
  const t={...loc,id,kind:'warcamp',warKind:'Orc',orcSociety:1,goblinWorkforce:true,foundingBand:band.id,expeditionBand:chief.bandId,
   faction:'orc:'+id,name:'Stonewake '+['Ash','Mire','Iron','Pine'][Math.floor(hash(s.seed,loc.x,loc.y,1647)*4)]+' camp',
   flag:null,stage:'scouting',generated:true,roster:members.map(n=>n.id),structures:[],streetPlan:2,count:0,basket:{},leader:chief.id,started:s.time};
  d.towns[id]=t;band.founding={town:id,...loc,until:s.time+180};
  noteWorld(s,'orc.founders_departed',{town:id,faction:t.faction,leader:chief.id,goblins:needed,members:t.roster.slice(),x:t.x,y:t.y});
  return true;
 }
 return false;
}
function mixedCampArrival(s,d,t){
 const band=s.hostileBands?.[t.expeditionBand],trip=band?.founding;
 const members=band?travelingOrcs(s,band):[];
 const chief=members.find(n=>n.id===band?.leader&&n.chieftain)??members.find(n=>n.chieftain&&smartHostileKin(n)==='Orc');
 const builders=members.filter(n=>smartHostileKin(n)==='Goblin');
 if(!trip||trip.town!==t.id||band.settled||band.mergedInto||!chief||builders.length<2||
    trip.until<=s.time||sector(s,t.x,t.y)||wetBuildingFootprint(s,t.x,t.y,townBody(s,'flag'))||buildingAt(s,t.x,t.y,.8)){
  if(trip?.town===t.id)delete band.founding;
  // This is only a reservation: no structure, claim or deliveries exist yet.
  delete d.towns[t.id];noteWorld(s,'orc.founders_turned_back',{town:t.id});
  return false;
 }
 t.leader=chief.id;
 if(band.clash||chief.frontierNeed||attackInProgress(chief,s.time)||distance(chief,t)>1.8)return false;
 if(builders.filter(n=>distance(n,t)<=5.5&&!attackInProgress(n,s.time)&&!n.frontierNeed).length<Math.min(4,builders.length))return false;
 if(nearCombat(s,chief.x,chief.y,8).some(n=>distance(chief,n)<7&&!n.bed&&isEnemyOf(s,chief,n)&&inSameSpace(s,chief,n)))return false;
 t.roster=members.map(n=>n.id);t.stage='founding';t.met=true;t.foundAt=s.time;t.foundingBand=band.id;
 for(const n of members){
  Object.assign(n,{camp:t.id,flag:null,leader:n===chief,task:null,arriving:smartHostileKin(n)!=='Goblin'&&distance(n,t)>6.5,arrivalLimit:s.time+115});
  mixedCampRole(n);
  if(n.arriving)n.campDuty='arriving';
 }
 delete t.expeditionBand;delete band.founding;band.settled=t.id;
 noteWorld(s,'orc.founders_arrived',{town:t.id,leader:chief.id,members:t.roster.slice(),x:t.x,y:t.y});
 noteWorld(s,'faction.founders_met',{town:t.id,members:builders.map(n=>n.id)});
 return true;
}
function rallyOrc(s,t,n){
 n.orcJob??=n.bandJob??(n.chieftain?'chieftain':'forager');
 n.advisor=!!n.chieftain;
 Object.assign(n,{camp:t.id,flag:t.flag,arriving:true,arrivalLimit:s.time+110,campDuty:'arriving',militia:false,task:null});
 if(t.goblinWorkforce){mixedCampRole(n);n.campDuty='arriving';}
 t.roster=t.roster.filter(id=>id!==n.id);t.roster.push(n.id);
 noteWorld(s,'orc.recruit_agreed',{town:t.id,recruit:n.id,job:n.orcJob});
}
function orcRecruit(s,d,t,live,capacity,dt){
 const prior=t.recruiting;
 if(prior){
  const worker=s.foes[prior.worker],stray=s.foes[prior.stray];
  if(!alive(worker)||!alive(stray)||stray.camp||stray.event||s.time>prior.until){
   delete t.recruiting;
   return;
  }
  if(worker.frontierNeed||worker.orcChallenge||attackInProgress(worker,s.time))return;
  if(distance(worker,stray)>1.4){walk(s,worker,stray,dt,2.7);return;}
  prior.talk=(prior.talk??0)+dt;
  if(prior.talk<1.6)return;
  const day=Math.floor(s.time/realmDayLength(s));
  if(hash(s.seed,Math.floor(stray.x),Math.floor(stray.y),1658+day)<.78)rallyOrc(s,t,stray);
  else{
   stray.orcRecruitAt=s.time+75;noteWorld(s,'orc.recruit_declined',{town:t.id,recruit:stray.id});
  }
  delete t.recruiting;
  return;
 }
 if(live.length>=capacity||live.some(n=>n.arriving)||(t.nextOrcRecruit??0)>s.time||!buildingsOf(s,'store',t.flag).length||
   !buildingsOf(s,null,t.flag).some(b=>HOUSING.includes(b.type)))return;
 t.nextOrcRecruit=s.time+26*strategicPace(s);
 const free=Object.values(s.foes).filter(n=>{
  const band=s.hostileBands?.[n.bandId],kin=smartHostileKin(n);
  return alive(n)&&!n.camp&&!n.event&&!n.frontierNeed&&(kin==='Orc'||t.goblinWorkforce&&kin==='Goblin')&&
   !band?.clash&&!band?.founding&&!(t.goblinWorkforce&&band?.members.some(id=>alive(s.foes[id])&&s.foes[id].chieftain&&s.foes[id].bandId===n.bandId))&&
   (!n.chieftain||!orcChief(s,t))&&(n.orcRecruitAt??0)<=s.time&&distance(n,t)<=120&&sameRealmLand(s,t,n);
 });
 const stray=nearest(free,t);if(!stray)return;
 const depot=buildingsOf(s,'store',t.flag)[0];
 if((depot.stock.food??0)<2||(depot.stock.water??0)<2)return;
 const worker=live.find(n=>n.orcJob==='scout'&&!n.leader&&!n.frontierNeed&&!n.task&&!n.event&&!n.orcChallenge&&!n.arriving)??live.find(n=>!n.leader&&!n.frontierNeed&&!n.task&&!n.event&&!n.orcChallenge&&!n.militia&&!n.arriving);
 // The farther ring requires a physical recruiter; a nearby willing Orc
 // can see the lights and walk in themselves.
 if(distance(stray,t)<=46&&!stray.chieftain){rallyOrc(s,t,stray);return;}
 if(!worker)return;
 t.recruiting={worker:worker.id,stray:stray.id,until:s.time+85};
 noteWorld(s,'orc.recruiter_departed',{town:t.id,recruiter:worker.id,target:stray.id});
}
function orcBoundary(s,t,dt){
 const chief=orcChief(s,t);if(!chief||chief.event||chief.orcChallenge||chief.frontierNeed||attackInProgress(chief,s.time))return;
 let q=t.claiming;
 if(q&&(s.claims[q.key]||q.until<s.time)){delete t.claiming;return;}
 if(!q){
  if((t.claimAt??0)>s.time)return;
  if(!buildingsOf(s,'store',t.flag).length||t.structures.length<3)return;
  t.claimAt=s.time+72*strategicPace(s);
  const [cx,cy]=chunkAt(t.x,t.y);
  const opts=[];
  for(let j=cy-2;j<=cy+2;j++)for(let i=cx-2;i<=cx+2;i++){
   const key=cellKey(i,j),x=i*SIDE+SIDE/2+.5,y=j*SIDE+SIDE/2+.5;
   if(s.claims[key]||sitesFor(s,i,j,s.settlementGen)||!sameRealmLand(s,t,{x,y})||
      !mainDirs.some(([dx,dy])=>s.claims[cellKey(i+dx,j+dy)]===t.flag))continue;
   if(wetPlacementTile(s,x,y)||blocked(s,x,y))continue;
   opts.push({x,y,key,rank:distance(t,{x,y})+hash(s.seed,i,j,1649)*12,until:s.time+55});
  }
  opts.sort((a,b)=>a.rank-b.rank);
  if(!opts.length)return;
  t.claiming=q=opts[0];
 }
 if(distance(chief,q)>1.2){walk(s,chief,q,dt,2.65);return;}
 q.progress=(q.progress??0)+dt;
 if(q.progress<3.5)return;
 if(!s.claims[q.key]){
  s.claims[q.key]=t.flag;bumpMap(s);
  noteWorld(s,'orc.territory_claimed',{town:t.id,leader:chief.id,chunk:q.key});
 }
 delete t.claiming;
}
// Only these new structures are built by Goblin labor. Old and captured
// buildings stay intact; the limit applies to what the camp builds next.
const campTimber={
 flag:{wood:8},store:{wood:7},tent:{wood:4,fiber:3},gatherer:{wood:6},lumber:{wood:8},
 barracks:{wood:13},market:{wood:10}
};
const timberCamp=t=>t.kind==='warcamp'&&(t.goblinWorkforce||t.warKind==='Goblin'||t.faction==='Mossfang');
function nextTimberCampProject(s,t,all,hasType,live){
 if(!t.flag)return 'flag';
 for(const type of ['store','tent','gatherer','lumber','barracks','market'])if(!hasType(type))return type;
 if(!option(s,'townGrowth')||all.length>=16)return null;
 const tents=all.filter(b=>b.type==='tent').length;
 const residents=live.filter(n=>smartHostileKin(n)==='Goblin').length;
 return tents<Math.max(2,residents)?'tent':null;
}
function recoverCampSupplies(t,stock){
 const b=t.project;
 if(!b)return;
 if(b.haul){for(const [k,v] of things(b.haul.bag))shift(b.haul.bag,stock,k,v);delete b.haul;}
 for(const [k,v] of things(b.materials??{}))shift(b.materials,stock,k,v);
 t.project=null;
}
function retireTimberFounding(s,d,t,live){
 const bands=s.hostileBands??={};
 let band=bands[t.foundingBand]??Object.values(bands).find(b=>b.settled===t.id);
 const candidates=[...new Set([...live,...(band?.members??[]).map(id=>s.foes[id]).filter(alive)])];
 const members=candidates.filter(n=>!n.event&&(n.camp===t.id||band&&n.bandId===band.id&&!n.camp));
 if(!band&&members.length){
  const chief=members.find(n=>n.chieftain),lead=chief??members[0],id='refugees:'+t.id;
  band=bands[id]={id,x:lead.x,y:lead.y,kind:chief?'orc':'goblin',turn:0,leader:lead.id,members:[]};
 }
 const stock=t.basket??={};recoverCampSupplies(t,stock);
 // Take real salvaged cargo on the march; no deletion if nobody survives.
 const carrier=members.find(n=>smartHostileKin(n)==='Goblin')??members[0];
 if(carrier)for(const [k,v] of things(stock))shift(stock,carrier.pack??={},k,v);
 else if(count(stock)&&depositDrop(s,t,stock,null))t.basket={};
 if(band){
  delete band.settled;delete band.founding;delete band.clash;delete band.goal;
  band.failedFounding={x:t.x,y:t.y,until:s.time+210};band.moveAt=s.time;
  band.members=[...new Set([...(band.members??[]),...members.map(n=>n.id)])];
  for(const n of members)n.bandId=band.id;
 }
 for(const n of members){
  Object.assign(n,{camp:null,flag:null,campDuty:null,militia:false,task:null,home:null,job:null,arriving:false,
   laborTarget:null,nextOrcFounding:s.time+20,x0:n.x,y0:n.y});
  delete n.campClear;delete n.campResourceMissing;
 }
 t.stage='cleared';t.foundingRetired=true;
 // Leave the historical event, not a phantom reservation masking this chunk.
 if(!count(t.basket))delete d.towns[t.id];
 noteWorld(s,'orc.founders_turned_back',{town:t.id,members:members.map(n=>n.id)});
}
function campClearingTargets(s,t,lot,reach,raw=false){
 const out=[];
 for(let y=Math.floor(lot.y-reach);y<=Math.floor(lot.y+reach);y++)for(let x=Math.floor(lot.x-reach);x<=Math.floor(lot.x+reach);x++){
  const claim=sector(s,x,y);
  if(claim&&claim!==t.flag||roadAt(s,x,y))continue;
  const kind=raw?resourceAt(s,x,y):nodeAt(s,x,y);
  if(!own(clearMode,kind))continue;
  const node=resourceNodeAt(s,x,y,{raw:true});
  const q=Number.isFinite(node?.x+node?.y)?{x:node.x,y:node.y}:{x:x+.5,y:y+.5};
  if(distance(q,lot)>reach||buildingAt(s,q.x,q.y,.05))continue;
  out.push({...q,xTile:x,yTile:y,key:cellKey(x,y),kind});
 }
 return out;
}
function workCampClearing(s,hands,targets,dt){
 const tasked=new Set(),claimed=new Set();
 for(const n of hands){
  if(attackInProgress(n,s.time)||foeDrivenAt.get(n)===s.time||
     nearCombat(s,n.x,n.y,7).some(o=>!o.bed&&isEnemyOf(s,n,o)&&distance(n,o)<6.5))continue;
  if(!targets.length){delete n.campClear;continue;}
  const open=targets.filter(q=>!claimed.has(q.key));
  const pool=open.length?open:targets;
  const q=pool.find(q=>q.key===n.campClear)??nearest(pool,n);
  claimed.add(q.key);tasked.add(n);n.campClear=q.key;
  if(distance(n,q)<=1.58){
   if((n.campClearAt??0)<=s.time){
    // Another Goblin may have just finished the same node in this pass.
    if(resourceAt(s,q.xTile,q.yTile)===q.kind&&!harvest(s,n,q.key,clearMode[q.kind],true))
     eventPoint(s,'gather',n.x,n.y,q.x,q.y,n,'gather',false,q.kind==='stone'?'stone':'foliage');
    n.campClearAt=s.time+rate(s,1.1,'workSpeed');
   }
   continue;
  }
  const a=Math.atan2(n.y-q.y,n.x-q.x);
  const spots=[0,1,-1,2,-2,3,-3,4].map(i=>({x:q.x+Math.cos(a+i*Math.PI/4)*1.02,y:q.y+Math.sin(a+i*Math.PI/4)*1.02}));
  const at=spots.find(o=>!blocked(s,o.x,o.y)&&!wetPlacementTile(s,o.x,o.y)&&gradeAllows(s,o.x,o.y,q.x,q.y));
  if(at)walk(s,n,at,dt,2.7);
 }
 return tasked;
}
function timberCampRoles(s,live,all){
 const tents=all.filter(b=>b.type==='tent');
 const civilians=live.filter(n=>smartHostileKin(n)==='Goblin'&&!n.militia&&!n.arriving);
 const used=new Set();
 for(const n of civilians)if(tents.some(b=>b.id===n.home)&&!used.has(n.home))used.add(n.home);else n.home=null;
 for(const n of civilians)if(!n.home){
  const room=nearest(tents.filter(b=>!used.has(b.id)),n);
  if(room){n.home=room.id;used.add(room.id);}
 }
 const jobs=['gatherer','lumber','store','market'].map(type=>all.find(b=>b.type===type)).filter(Boolean);
 for(let i=0;i<civilians.length;i++)civilians[i].job=jobs.length?jobs[i%jobs.length].id:null;
}
const campWatchGeometry=new WeakMap();
function campWatchPoint(s,t,p){
 const owner=sector(s,p.x,p.y);
 return (!owner||owner===t.flag)&&sameRealmLand(s,t,p)&&!wetPlacementTile(s,p.x,p.y)&&
  !blocked(s,p.x,p.y)&&!buildingAt(s,p.x,p.y,.12);
}
function campWatchRoute(s,t,phase,buildings){
 const radius=phase==='camp'?Math.min(12,Math.max(6,...buildings.map(b=>distance(t,b)+b.radius+1.8))):6.2;
 const key=[phase,radius,s.mapRevision,s.geology?.revision,t.x,t.y,t.flag].join(':');
 const cached=campWatchGeometry.get(t);
 if(cached?.key===key)return cached.points;
 const start=hash(s.seed,Math.floor(t.x),Math.floor(t.y),2647)*Math.PI*2,points=[];
 for(let i=0;i<8;i++){
  const angle=start+i*Math.PI/4;
  for(const [dr,da] of [[0,0],[-.8,.12],[.7,-.14],[-1.6,0],[1.35,.20]]){
   const x=t.x+Math.cos(angle+da)*(radius+dr),y=t.y+Math.sin(angle+da)*(radius+dr);
   const dx=-Math.sin(angle+da)*.44,dy=Math.cos(angle+da)*.44;
   const point={x,y},left={x:x+dx,y:y+dy},right={x:x-dx,y:y-dy};
   if(campWatchPoint(s,t,point)&&campWatchPoint(s,t,left)&&campWatchPoint(s,t,right)){
    points.push({point,left,right});break;
   }
  }
 }
 campWatchGeometry.set(t,{key,points});
 return points;
}
function campWatchFree(s,n){
 return !n.frontierNeed&&!n.orcChallenge&&!n.battleRetreat&&!n.battleRally?.target&&!attackInProgress(n,s.time)&&
  !(n.guardUntil>s.time)&&foeDrivenAt.get(n)!==s.time;
}
function orcCampWatch(s,t,live,flag){
 const chief=orcChief(s,t);
 if(!chief||!t.goblinWorkforce||t.warKind!=='Orc')return;
 const watch=live.filter(n=>n!==chief&&n.camp===t.id&&!n.arriving&&!n.event&&smartHostileKin(n)==='Orc')
  .sort((a,b)=>a.id.localeCompare(b.id));
 const buildings=flag?.hp?buildingsOf(s,null,t.flag):[];
 const phase=buildings.some(b=>b.type==='store')&&buildings.some(b=>HOUSING.includes(b.type))?'camp':'founding';
 const patrols=watch.length<2?0:Math.max(1,Math.floor((watch.length-1)/3)),sentries=watch.slice(patrols*2);
 // A small band can still pair its two warriors: the chief keeps watch
 // until there are enough warriors to staff both assignments.
 if(!sentries.length&&!chief.event)sentries.push(chief);
 const signature=JSON.stringify([phase,sentries.map(n=>n.id),watch.slice(0,patrols*2).map(n=>n.id)]);
 if(t.campWatch?.signature!==signature){
  t.campWatch={phase,signature,posts:sentries.map(n=>n.id),pairs:Array.from({length:patrols},(_,i)=>({
   ids:[watch[i*2].id,watch[i*2+1].id],leg:i*3,until:s.time+30
  }))};
 }
 const points=campWatchRoute(s,t,phase,buildings);
 if(!points.length)return;
 for(const [i,n] of sentries.entries()){
  if(!campWatchFree(s,n)||n.id===t.recruiting?.worker||n===chief&&t.claiming)continue;
  const q=points[Math.floor(i*points.length/sentries.length)].point;
  if(distance(n,q)>.42)walk(s,n,q,.5,2.5);
  else aimToward(n,q.x-t.x,q.y-t.y);
 }
 for(const pair of t.campWatch.pairs){
  const units=pair.ids.map(id=>s.foes[id]);
  if(units.some(n=>!campWatchFree(s,n)||n.id===t.recruiting?.worker)){pair.until=s.time+30;continue;}
  let q=points[pair.leg%points.length];
  if(units.every((n,i)=>distance(n,i?q.right:q.left)<.72)||s.time>=pair.until){
   pair.leg=(pair.leg+1)%points.length;pair.until=s.time+30;
   q=points[pair.leg];
  }
  const gaps=units.map((n,i)=>distance(n,i?q.right:q.left));
  for(const [i,n] of units.entries())if(gaps[i]>.27){
   const pace=gaps[1-i]-gaps[i]>1.7?1.32:2.65;
   walk(s,n,i?q.right:q.left,.5,pace);
  }
 }
}
function livingFactionWork(s,d,dt){
 const towns=Object.values(d.towns).filter(t=>t.kind==='warcamp'||t.started!=null&&t.generated);
 for(const t of towns){
  if(t.expeditionBand&&!mixedCampArrival(s,d,t))continue;
  const hostile=t.kind==='warcamp',live=t.roster.map(id=>s.foes[id]??s.people[id]).filter(n=>alive(n)&&!n.child),flag=s.buildings[t.flag];
  const timber=timberCamp(t);
  if(hostile&&unableToClaim(s,t)&&!flag&&!t.foundingRetired){retireTimberFounding(s,d,t,live);continue;}
  if(timber&&!t.flag&&!t.foundingRetired&&(t.stage==='cleared'||!live.length||
     sector(s,t.x,t.y)||wetBuildingFootprint(s,t.x,t.y,townBody(s,'flag'))||
     s.time>(t.foundAt??t.started??s.time)+350||
     t.warKind==='Orc'&&!live.some(n=>n.chieftain)&&!orcChief(s,d.towns[t.parent]))){
   retireTimberFounding(s,d,t,live);continue;
  }
  if(!live.length&&hostile){
   if(t.stage!=='cleared'){
    t.stage='cleared';
    // Outlying unoccupied influence dissolves, but preserve the banner,
    // its core holdings, and all physical loot for the captor.
    if(flag?.hp&&t.warKind==='Orc'){
     const anchor=cellKey(...chunkAt(flag.x,flag.y));
     const built=new Set(buildingsOf(s,null,flag.id).map(b=>cellKey(...chunkAt(b.x,b.y))));
     for(const [key,owner] of Object.entries(s.claims))if(owner===flag.id&&key!==anchor&&!built.has(key)){delete s.claims[key];bumpMap(s);}
    }
    noteWorld(s,'goblin.camp_cleared',{town:t.id});
   }
   continue;
  }
  if(!live.length||t.stage==='cleared')continue;
  if(hostile&&realmWildHostiles(s))t.warKind??=clanKin[t.faction];
  if(t.warKind==='Orc'&&t.orcSociety!==1){
   t.orcSociety=1;
   const chief=s.foes[t.leader];
   if(!t.parent&&alive(chief)&&chief.leader){
    chief.chieftain=true;chief.advisor=true;chief.orcJob='chieftain';equipOrcChieftain(chief);
   }
   const parent=d.towns[t.parent];
   t.faction=parent&&(parent.warKind==='Orc'||parent.faction==='Broken Tusk')?(parent.faction?.startsWith('orc:')?parent.faction:'orc:'+parent.id):'orc:'+t.id;
   for(const n of live)n.orcJob??=n.tier===2?'scout':n.chieftain?'chieftain':'forager';
  }
  if(hostile&&flag&&t.started==null){t.started=s.time;t.basket??={};live.forEach((n,i)=>{n.militia??=i%2===1;if(!n.militia)n.campDuty='labor';});}
  if(t.warKind==='Orc'){
   // Succession requires another recognized chief; a forager does not
   // silently become a leader when the current chief is killed.
   const chief=orcChief(s,t)??live.find(n=>n.chieftain&&!n.arriving);
   t.leader=chief?.id??null;
   for(const n of live){n.leader=n.id===t.leader;if(n===chief)equipOrcChieftain(n);}
  }else if(!alive(s.foes[t.leader]??s.people[t.leader])){t.leader=live[0].id;live[0].leader=true;}
  // Arrivals walk in; neither founding nor reinforcement appears at the banner.
  for(const n of live)if(n.arriving){
   if(n.frontierNeed)continue;
   if(distance(n,t)<1.6||walk(s,n,t,dt,2.6)){
    delete n.arriving;n.x0=n.x;n.y0=n.y;
    if(t.goblinWorkforce&&t.warKind==='Orc')mixedCampRole(n);else n.campDuty='labor';
    noteWorld(s,'goblin.camp_recruited',{town:t.id,member:n.id});
   }else if(s.time>n.arrivalLimit){delete n.arriving;delete n.campDuty;n.camp=null;n.flag=null;t.roster=t.roster.filter(id=>id!==n.id);}
  }
  if(flag?.hp&&t.warKind==='Orc'){
   const capacity=Math.min(18,6+buildingsOf(s,null,t.flag).filter(b=>HOUSING.includes(b.type)).length*2);
   orcRecruit(s,d,t,live,capacity,dt);
   orcBoundary(s,t,dt);
  }
  orcCampWatch(s,t,live,flag);
  const hands=live.filter(n=>!n.event&&!n.orcChallenge&&!n.arriving&&!n.frontierNeed&&!n.watch&&!n.unit&&!n.militia&&
   (!t.goblinWorkforce||t.warKind!=='Orc'||smartHostileKin(n)==='Goblin')&&n.id!==t.recruiting?.worker&&!(n.id===t.leader&&t.claiming));
  if(!hands.length)continue;
  t.basket??={};
  const depot=flag&&buildingsOf(s,'store',t.flag)[0],stock=depot?.stock??t.basket;
  if(!flag){
   if(t.warKind==='Orc'&&!orcChief(s,t)&&!(timber&&orcChief(s,d.towns[t.parent]))){t.stage='cleared';for(const n of live){n.campDuty=null;n.camp=null;n.flag=null;}continue;}
   if(sector(s,t.x,t.y)||s.time>(t.started??s.time)+350){
    t.stage='cleared';for(const n of hands){n.campDuty=null;n.camp=null;n.flag=null;}continue;
   }
   if(t.scoutStops){
    const waypoint=t.scoutStops[t.scoutIndex];
    if(waypoint&&s.time<t.scoutDeadline){
     let arrived=0;
     for(const n of hands){
      if(attackInProgress(n,s.time)||nearCombat(s,n.x,n.y,7).some(o=>isEnemyOf(s,n,o)&&!o.bed&&inSameSpace(s,n,o)&&distance(n,o)<6))continue;
      if(distance(n,waypoint)<1.5||walk(s,n,waypoint,dt,2.65))arrived++;
     }
     if(arrived<Math.min(2,hands.length))continue;
     t.scoutIndex++;
     noteWorld(s,'warband.scouted',{town:t.id,x:waypoint.x,y:waypoint.y,members:arrived});
     if(t.scoutIndex<t.scoutStops.length)continue;
    }
    delete t.scoutStops;delete t.scoutIndex;delete t.scoutDeadline;
    t.stage='gathering';
   }
   if(!t.met){
    const radius=timber?3.3:1.55;
    // Save migration: a mixed party that already physically arrived need
    // not repeat the old shoulder-to-shoulder assembly waypoint.
    const assembling=!(t.goblinWorkforce&&orcChief(s,t)&&hands.some(n=>distance(n,t)<6.5));
    if(assembling){
     for(const n of hands)if(distance(n,t)>=radius)walk(s,n,t,dt,2.7);
     if(s.time<(t.setupAt??0)||hands.filter(n=>distance(n,t)<radius).length<2)continue;
    }
    t.met=true;t.stage='founding';noteWorld(s,'faction.founders_met',{town:t.id,members:hands.map(n=>n.id)});
   }
   if(timber){
    const targets=campClearingTargets(s,t,t,3.3,true);
    if(targets.length){
     if(t.goblinWorkforce&&targets.length<hands.length){
      const occupied=new Set(targets.map(q=>q.key));
      const outside=campClearingTargets(s,t,t,5.35,true).filter(q=>!occupied.has(q.key)&&q.kind!=='spring');
      workCampClearing(s,hands.slice(0,targets.length),targets,dt);
      workCampClearing(s,hands.slice(targets.length),outside.length?outside:targets,dt);
     }else workCampClearing(s,hands,targets,dt);
     continue;
    }
    // Clearing comes first, then workers bring its actual wood to the camp cache.
    // The first builder may have done much of the felling.
    const drops=hands.filter(n=>(n.pack.wood??0)>0&&(!attackInProgress(n,s.time)));
    if(drops.length&&(stock.wood??0)<(realmCost(s,campTimber.flag,'constructionCost').wood??0)&&!t.project?.haul){
     for(const n of drops)fieldGather(s,t,n,stock,null,dt);
     if(drops.length===hands.length)continue;
    }
   }
  }
  if(flag&&flag.hp<=0)continue;
  const all=flag?buildingsOf(s,null,t.flag):[];
  const hasType=k=>all.some(b=>k==='tent'?HOUSING.includes(b.type):b.type===k);
  let type=flag?(!depot?'store':!hasType('tent')?'tent':!hasType('gatherer')?'gatherer':!hasType('lumber')?'lumber':hostile&&!hasType('barracks')?'barracks':
    hostile&&!hasType('market')?'market':hostile&&all.length<13&&option(s,'townGrowth')?townProject(s,t):null):'flag';
  if(timber)type=nextTimberCampProject(s,t,all,hasType,live);
  if(timber&&flag){
   timberCampRoles(s,live,all);
   if(t.laneRetry!=null&&t.laneRetry<=s.time){
    if(nearestRoad(s,flag,11)||foundingLane(s,t,flag))delete t.laneRetry;
    else t.laneRetry=s.time+14;
   }
  }
  if(flag&&!hostile&&depot&&hasType('tent')&&hasType('gatherer')&&hasType('lumber')){
   for(const n of hands){if(n.campDuty){n.campDuty=null;n.home??=chooseHousing(s,n)?.id??null;}}
   t.nextGrowth??=s.time+25;if(t.kind==='camp'){t.initialCount=t.structures.length;t.kind='village';t.stage='growing';}continue;
  }
  if(flag&&!hostile&&!hasType('tent')&&depot)type='tent';
  if(flag&&depot&&hasType('tent')&&t.stage==='founding'){t.stage='growing';t.nextGrowth??=s.time+30;noteWorld(s,'town.developed',{town:t.id,stage:t.stage});}
  if(flag&&hostile&&all.length>=7&&t.stage==='growing'){
   t.stage='established';
   if(t.warKind==='Orc'){
    t.name=t.name.replace(/ camp$/,'')+' Hold';
    noteWorld(s,'orc.hold_established',{town:t.id,faction:t.faction,leader:t.leader});
   }
  }
  if(timber&&t.project&&(!t.project.timber||t.project.type!==type))recoverCampSupplies(t,stock);
  if(t.project&&t.project.type!==type){
   const stale=t.project;
   if(!s.retribution||pendingHaul(s,stale,stale)&&(!count(stale.materials??{})||depositDrop(s,stale,stale.materials,t.flag)))t.project=null;
  }
  const costs=type?realmCost(s,timber?campTimber[type]:BUILD[type][1],'constructionCost'):{};
  if(type&&(s.retribution||has(stock,costs))&&(!t.project&&(t.projectAt??0)<=s.time)){
   t.projectAt=s.time+10;
   const plot=flag?findLot(s,t,type,t,true):t;
   if(plot)t.project={id:'frontier:'+t.id,flag:t.flag,materials:{},x:plot.x,y:plot.y,facing:plot.facing,angle:plot.angle,type,started:s.time,...(timber?{timber:true}:{})};
  }
  const available=n=>!n.task&&(!(timber||t.goblinWorkforce)||!attackInProgress(n,s.time)&&foeDrivenAt.get(n)!==s.time);
  const builder=t.project&&(hands.find(n=>n.id===t.project.haul?.courier&&available(n))??hands.find(available));
  const plot=t.project,lotWork=timber&&flag&&t.goblinWorkforce&&plot?
   campClearingTargets(s,t,plot,townBody(s,type)*1.09+.85,true):[];
  const lotHands=lotWork.length?workCampClearing(s,hands.filter(n=>available(n)&&n.id!==plot.haul?.courier),lotWork,dt):null;
  if(builder&&t.project.type===type&&(s.retribution||has(stock,costs))){
   const b=t.project;b.materials??={};b.flag??=t.flag;
   if(s.retribution&&!siteReady(b,costs)&&!lotHands?.has(builder)){
    if(depot)deliverWork(s,builder,b,costs,b.materials,b,dt);
    else{
     // A founding party has only its rally-point supply cache until a storehouse exists.
     const cache=flag??t;
     if(b.haul)deliverWork(s,builder,b,costs,b.materials,b,dt);
     else if(distance(builder,cache)<=1||walk(s,builder,cache,dt,2.6)){
      const cargo={};
      for(const [k,q] of things(costs))shift(stock,cargo,k,Math.max(0,q-(b.materials[k]??0)));
      if(count(cargo))b.haul={courier:builder.id,bag:cargo};
     }
    }
   }
   const pending=s.retribution&&!siteReady(b,costs);
   const plotNodes=timber&&!lotWork.length&&!pending&&campClearingTargets(s,t,b,townBody(s,type)*1.09+.85,true);
   const tending=plotNodes?.length?workCampClearing(s,[builder],plotNodes,dt):null;
   const result=pending||lotWork.length||tending?.size?0:prepareLot(s,t,builder,b,dt,type==='flag'?3:8);
   if(result===1){
    const built=townHouse(s,t,type,b.x,b.y,type==='store'?t.basket:{},b.facing,b.angle);
    t.project=null;
    if(built){
     if(!s.retribution)pay(stock,costs);
     if(type==='store')t.basket={};
     if(type==='flag'){
      for(const n of live){n.flag=built.id;n.x0=n.x;n.y0=n.y;}
      t.nextRecruit=s.time+42;t.nextOutpost=s.time+95;t.raidAt=s.time+50;
      // Founding lanes are queued, not painted in as finished streets.
      if(!foundingLane(s,t,built)&&timber)t.laneRetry=s.time+8;
      noteWorld(s,hostile?'goblin.camp_founded':'town.founded',{town:t.id,x:t.x,y:t.y,parent:t.parent??null,members:live.length});
     }else noteWorld(s,'town.expanded',{town:t.id,building:built.id,structure:type,actorCount:1});
    }else if(s.retribution&&count(b.materials))depositDrop(s,b,b.materials,t.flag);
   }else if(result<0||s.time-b.started>145){
    if(timber)recoverCampSupplies(t,stock);
    else if(!s.retribution||pendingHaul(s,b,b)&&(!count(b.materials)||depositDrop(s,b,b.materials,t.flag)))t.project=null;
   }
  }
  const trim=timber&&flag&&!lotWork.length&&hands.length>=3&&hands.find(n=>n!==builder&&!n.task&&!count(n.pack)&&
   (n.job===depot?.id||!n.job));
  const trimming=trim&&campClearingTargets(s,t,t,4.7).filter(q=>!['spring','bush'].includes(q.kind));
  const yardHands=trimming?.length?workCampClearing(s,[trim],trimming,dt):null;
  for(const n of hands){
   n.campDuty='labor';if(n===builder||lotHands?.has(n)||yardHands?.has(n))continue;
   if(hostile&&nearCombat(s,n.x,n.y,7).some(o=>!o.bed&&isEnemyOf(s,n,o)&&distance(n,o)<6.5))continue;
   const job=n.task?.kind==='road'?s.roadJobs[n.task.id]:null;
   if(job&&job.phase!=='complete'){
    if(job.phase==='blocked'){job.phase='complete';job.worker=null;n.task=null;noteWorld(s,'camp.road_blocked',{town:t.id,peer:job.peer??null});}
    else{roadWork(s,n,job,dt);continue;}
   }
   if(n.task?.kind==='road')n.task=null;
   const open=flag&&Object.values(s.roadJobs).find(r=>r.flag===t.flag&&r.phase!=='complete'&&(!r.worker||!alive(s.foes[r.worker]??s.people[r.worker])));
   if(open&&n===hands[hands.length-1]){
    open.worker=n.id;n.task={kind:'road',id:open.id};roadWork(s,n,open,dt);continue;
   }
   if(flag&&t.warKind==='Orc'&&n.orcJob==='warrior'&&!count(n.pack)){
    const angle=hash(s.seed,Math.floor(t.x),Math.floor(t.y),3819+Math.floor(s.time/14))*Math.PI*2;
    const post={x:t.x+Math.cos(angle)*4.3,y:t.y+Math.sin(angle)*4.3};
    if(!blocked(s,post.x,post.y)&&!wetPlacementTile(s,post.x,post.y))walk(s,n,post,dt,2.5);
    continue;
   }
   const need={wood:flag?17:0,stone:flag&&!timber?11:0,food:flag?15:0,water:flag?15:0,fiber:flag?7:0};
   for(const [k,v] of things(costs))need[k]=Math.max(need[k]??0,timber?Math.max(0,v-(t.project?.materials?.[k]??0)-(t.project?.haul?.bag?.[k]??0)):v);
   let items=Object.keys(need).filter(k=>need[k]>(stock[k]??0));
   if(timber){
    // A barren source must not force the whole workforce to request the
    // same missing good. Let it stock the other shelter and pantry supplies.
    const job=s.buildings[n.job]?.type;
    const first=job==='lumber'?['wood']:job==='gatherer'?['food','water']:job==='market'?['fiber','food']:[];
    items=[...new Set([...first.filter(k=>items.includes(k)),...items])].filter(k=>!(n.campResourceMissing?.[k]>s.time));
   }
   const reserved=new Set(hands.filter(a=>a!==n).map(a=>a.laborTarget?.item));
   fieldGather(s,t,n,stock,timber&&count(n.pack)>=2?n.laborTarget?.item??null:items.find(k=>!reserved.has(k))??items[0],dt,timber);
   if(timber&&n.home&&isNight(s)&&!items.length&&!count(n.pack))walk(s,n,s.buildings[n.home],dt,2.45);
  }
  if(hostile&&depot&&hasType('tent')&&option(s,'raidFrequency')){
   const housing=all.filter(b=>HOUSING.includes(b.type)).length,limit=Math.min(12,5+housing);
   if(t.warKind!=='Orc'&&live.length<limit&&!live.some(n=>n.arriving)&&(t.nextRecruit??0)<s.time){
    const spot=outskirts(s,t,10,16,s.serial);
    if(spot&&pay(stock,{food:3,water:3})){
     const n=newWanderer(s,t,t.roster.length,spot,true);n.arriving=true;n.arrivalLimit=s.time+55;
     t.nextRecruit=s.time+rate(s,61*strategicPace(s),'raidFrequency');
    }
   }
   const military=live.filter(n=>n.militia).length;
   if(!t.goblinWorkforce&&hasType('barracks')&&live.length>=4&&military<Math.min(6,live.length-2)&&(t.trainAt??0)<s.time&&
     !hands[0].event&&!hands[0].task&&!hands[0].chieftain&&hands[0]!==builder&&pay(stock,{wood:2,stone:1,food:2,water:2})){
    const n=hands[0];n.militia=true;n.campDuty=null;
    n.tier=t.warKind&&military%4===2?3:military%3===1?2:1;
    n.creature=smartCampLabel(t)+(n.tier===3?' hexspeaker':n.tier===2?' bowkeeper':' raider');
    n.weapon=n.tier===3?'wand':n.tier===2?'bow':t.warKind==='Orc'?'greatclub':'axe';n.x0=n.x;n.y0=n.y;
    t.trainAt=s.time+39;noteWorld(s,'army.recruited',{town:t.id,member:n.id});
   }
   if((t.roadAt??0)<s.time){t.roadAt=s.time+65;campRoad(s,d,t);}
  }
 }
}
function foundingLane(s,t,flag){
 const wanted=[];
 for(const [dx,dy] of mainDirs){
  const start={x:Math.floor(flag.x)+dx*2+.5,y:Math.floor(flag.y)+dy*2+.5};
  const end={x:start.x+dx*6,y:start.y+dy*6};
  const route=trail(start,end);
  if(route.every(p=>roadClear(s,p.x,p.y)))wanted.push(route);
 }
 if(!wanted.length&&timberCamp(t))for(const [dx,dy] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
  const start={x:Math.floor(flag.x)+dx*2+.5,y:Math.floor(flag.y)+dy*2+.5};
  const end={x:start.x+dx*4,y:start.y+dy*4};
  const route=trail(start,end);
  if(route.every(p=>roadClear(s,p.x,p.y)))wanted.push(route);
 }
 const route=wanted[0];if(!route)return false;
 const id=next(s,'r');s.roadJobs[id]={id,flag:flag.id,tiles:route,route,i:0,kind:'dirt',tier:'town',worker:null,phase:'waiting',material:{},due:null};
 return true;
}
function heroAtWar(s,p,flag){
 const d=s.director;if(!d?.wars)return false;
 return Object.values(d.wars).some(w=>w.state==='active'&&[w.origin,w.target].some(id=>d.towns[id]?.flag===flag)&&
  [w.origin,w.target].some(id=>d.towns[id]?.faction==='hero:'+p.role));
}
function friendlyTrade(s,d,a,b){
 if(!a?.flag||!b?.flag||a===b||a.stage==='cleared'||b.stage==='cleared')return false;
 if(d.wars?.[warKey(a.flag,b.flag)]?.state==='active')return false;
 if(a.kind==='warcamp'||b.kind==='warcamp')return alliedTowns(s,d,a,b);
 return (a.relation??0)>-40&&(b.relation??0)>-40;
}
function tradeMission(s,d,t,towns){
 if(!option(s,'diplomacy')||(t.tradeAt??0)>s.time||livingEvent(d,p=>p.origin===t.id))return false;
 const store=buildingsOf(s,'store',t.flag)[0],market=buildingsOf(s,'market',t.flag)[0];
 if(!store||!market)return false;
 const agents=t.kind==='warcamp'?t.roster.map(id=>s.foes[id]):Object.values(s.people).filter(n=>n.flag===t.flag&&n.job===market.id);
 const agent=agents.find(n=>alive(n)&&!n.leader&&!n.party&&!n.event&&!n.unit&&!n.watch&&!n.militia&&!n.arriving&&!n.task&&!n.messenger&&
  !Object.values(s.markets).some(o=>o.runner===n.id||own(o.errands,n.id)));
 if(!agent)return false;
 t.tradeAt=s.time+rate(s,100*strategicPace(s),'diplomacy');
 const goods=['wood','stone','food','water','fiber','ore'];
 const peers=towns.filter(n=>friendlyTrade(s,d,t,n)&&distance(n,t)<=155*realmSettlementSpacing(s.settlementGen)&&sameRealmLand(s,t,n)).sort((a,b)=>distance(a,t)-distance(b,t));
 for(const peer of peers){
  const their=buildingsOf(s,'store',peer.flag)[0];if(!their)continue;
  const out=goods.find(k=>freeAt(s,store,k)>=8&&(store.stock[k]??0)>(their.stock[k]??0)+5);
  const take=goods.find(k=>k!==out&&freeAt(s,their,k)>=8&&(their.stock[k]??0)>(store.stock[k]??0)+5);
  if(!out||!take)continue;
  const dest=atBuilding(their),swap={give:out,take,out:3,in:3};
  if(planEvent(s,t,'trade',[agent],{...dest,town:peer.id,cargo:{[out]:3},exchange:swap})){
   // An agreed trade partner is eligible for a road; no tiles are written here.
   const links=t.tradeRoadPeers??={};
   const keys=Object.keys(links);if(keys.length>=12&&!Object.hasOwn(links,peer.id))delete links[keys[0]];
   links[peer.id]=s.time+realmDayLength(s)*8;
   return true;
  }
 }
 return false;
}
// Road diplomacy is separate from the live campaign tick: work is bounded,
 // and the existing construction loop clears and lays every tile physically.
export function scheduleSettlementConnector(s,d,a,b){
 if(!a||!b||a===b||!a.flag||!b.flag||!sameRealmLand(s,a,b)||d.wars?.[warKey(a.flag,b.flag)]?.state==='active')return false;
 const aFlag=s.buildings[a.flag],bFlag=s.buildings[b.flag];
 const charter=(a.tradeRoadPeers?.[b.id]??0)>s.time||(b.tradeRoadPeers?.[a.id]??0)>s.time;
 if(!aFlag?.hp||!bFlag?.hp||!a.faction&&!charter||!charter&&!alliedTowns(s,d,a,b))return false;
 // Let a settlement with its own workers take the project. Never replace
 // the player's building or paving orders, or auto-enlist its followers.
 if(!aFlag.generated&&bFlag.generated)return scheduleSettlementConnector(s,d,b,a);
 if(!aFlag.generated)return false;
 const order=Object.values(s.roadJobs),peer=(j,t,u)=>j.flag===t.flag&&j.peer===u.id;
 if(order.filter(j=>j.diplomaticRoad&&j.phase!=='complete').length>=3||
    order.some(j=>peer(j,a,b)||peer(j,b,a)||j.phase!=='complete'&&(j.flag===a.flag&&j.diplomaticRoad)))return false;
 const start=nearestRoad(s,aFlag,14),end=nearestRoad(s,bFlag,14);
 if(!start||!end)return false;
 const open=(x,y)=>{
  const claim=sector(s,x+.5,y+.5);
  if(claim&&claim!==a.flag&&claim!==b.flag)return false;
  return roadClear(s,x,y)||!!roadBridgeAt(s,x,y)?.deck;
 };
 const route=surveySettlementConnector(s,start,end,open);
 if(route.length<2)return false;
 // Existing roads, including bridges, are not repaved. A paper survey
 // alone never joins two paving networks or bypasses a coastline.
 const tiles=route.filter(t=>!roadAt(s,t.x,t.y));
 if(!tiles.length)return false;
 for(let i=1;i<route.length;i++){
  const p=route[i-1],q=route[i];
  if(!gradeAllows(s,p.x+.5,p.y+.5,q.x+.5,q.y+.5))return false;
 }
 const id=next(s,'r');s.roadJobs[id]={id,flag:a.flag,peer:b.id,tiles,route,kind:'dirt',tier:'town',i:0,worker:null,phase:'waiting',material:{},due:null,auto:true,diplomaticRoad:true};
 noteWorld(s,'settlement.road_ordered',{origin:a.id,target:b.id,tiles:tiles.length});
 return true;
}
function connectorPatrol(s,d,towns){
 if((d.connectorAt??0)>s.time||!towns.length)return;
 d.connectorAt=s.time+Math.max(32,realmDayLength(s)*.08);
 const i=(d.connectorCursor??0)%towns.length;d.connectorCursor=i+1;
 const t=towns[i];
 const peers=towns.filter(u=>u!==t&&distance(t,u)<=620&&sameRealmLand(s,t,u)&&
  (alliedTowns(s,d,t,u)||(t.tradeRoadPeers?.[u.id]??0)>s.time||(u.tradeRoadPeers?.[t.id]??0)>s.time));
 for(const u of peers.sort((a,b)=>distance(t,a)-distance(t,b)).slice(0,2))if(scheduleSettlementConnector(s,d,t,u))break;
}
function engage(s,army,targets,fallback,dt){
 const live=targets.filter(o=>alive(o)&&!o.bed&&!o.ghost&&!o.offline),f=battleFields.get(s);
 const pending=army.filter(n=>alive(n)&&!n.frontierNeed&&!f?.acted.has(n)&&foeDrivenAt.get(n)!==s.time);
 for(const n of pending){
  const {w}=battleKit(n),near=live.filter(o=>battleVisible(s,n,o,12));
  if(fallBackBattle(s,n,w,near,dt))f?.acted.add(n);
 }
 const orders=buildBattleLine(s,pending,live);
 for(const n of pending){
  if(f?.acted.has(n)||attackInProgress(n,s.time)||(n.guardUntil??0)>s.time)continue;
  const {w,k}=battleKit(n);
  if(n.event&&!n.creature&&n.mana!=null)n.mana=Math.min(100,n.mana+dt*2*option(s,'manaRegen'));
  if(n.creature&&smartHostileKin(n)&&orders.get(n.id))warnWarband(s,n,orders.get(n.id).target,true);
  if(executeBattleOrder(s,n,orders.get(n.id),dt)){f?.acted.add(n);continue;}
  if(w.line==='magic'&&aimNPC(s,n,null,w,k)){f?.acted.add(n);continue;}
  walk(s,n,fallback,dt,2.8);f?.acted.add(n);
 }
}
const roamingEvents=new Set(['raid','warband','colonize']);
const roadsideTargets=new Set(['trade','adventure','patrol','survey','relief','warband','colonize','raid']);
function resolveWarbandInterception(s,d,e,t,roster,dt){
 if(t.kind!=='warcamp'||!roamingEvents.has(e.plan.kind)||e.stage==='resolve'&&e.plan.kind==='raid')return false;
 if(!e.intercept){
  if((e.nextIntercept??0)>s.time)return false;
  e.nextIntercept=s.time+.75;
  const candidate=id=>s.people[id]??s.foes[id],lead=roster[0];
  const near=n=>alive(n)&&!n.inside&&!n.ghost&&!n.offline&&!n.bed&&roster.some(o=>!o.inside&&distance(o,n)<=8.5&&sameRealmLand(s,o,n)&&isEnemyOf(s,o,n));
  const victims=[];
  for(const target of Object.values(d.events)){
   if(target===e||target.finished||target.ambushedBy||target.intercept||!roadsideTargets.has(target.plan.kind)||
    !['outbound','return','resolve'].includes(target.stage))continue;
   const other=d.towns[target.plan.origin];if(other===t||alliedTowns(s,d,t,other))continue;
   const actor=target.plan.participants.map(candidate).find(near);
   if(actor)victims.push({actor,event:target.plan.id,flag:other?.flag});
  }
  for(const [market,o] of Object.entries(s.markets)){
   if(o.ambushedBy||!['outbound','returning'].includes(o.phase)||!count(o.cargo??{}))continue;
   const actor=s.people[o.runner];if(!near(actor))continue;
   if(alliedTowns(s,d,t,knownBannerTown(s,o.flag)))continue;
   victims.push({actor,market,flag:o.flag});
  }
  // Player-led adventurers are also fair game, even without a journaled mission.
  const followers=nearCombat(s,lead.x,lead.y,10).filter(n=>n.party&&!n.event&&near(n)&&isEnemyOf(s,lead,n));
  for(const actor of followers)victims.push({actor,party:actor.party});
  const selected=nearest(victims.map(x=>({...x,x:x.actor.x,y:x.actor.y})),lead);
  if(!selected)return false;
  const {actor,event,market,party,flag}=selected;
  const target=event?d.events[event]:market?s.markets[market]:null;
  if(target)target.ambushedBy=e.plan.id;
  e.intercept={event,market,party,flag,actor:actor.id,until:s.time+21};
  noteWorld(s,'warband.intercepted',{event:e.plan.id,town:t.id,target:event??market??actor.id,
   kind:event?d.events[event].plan.kind:market?'trade':'player party',x:actor.x,y:actor.y});
 }
 const encounter=e.intercept,victim=d.events[encounter.event],market=s.markets[encounter.market];
 const n=s.people[encounter.actor]??s.foes[encounter.actor];
 const targets=(victim?victim.plan.participants.map(id=>s.people[id]??s.foes[id]):
    encounter.party?nearCombat(s,roster[0].x,roster[0].y,12).filter(o=>o.role===encounter.party||o.party===encounter.party):[n])
    .filter(o=>alive(o)&&!o.ghost&&!o.bed&&!o.offline&&isEnemyOf(s,roster[0],o));
 if(targets.length&&s.time<encounter.until&&targets.some(n=>roster.some(o=>distance(n,o)<13))){
  engage(s,roster,targets,roster[0],dt);return true;
 }
 if(!targets.length){
  const cargo=victim?.cargo??market?.cargo;
  const carrier=roster.find(o=>n&&distance(o,n)<2.25);
  let taken=0;if(cargo&&carrier){
   for(const [k] of things(cargo)){
    const qty=shift(cargo,carrier.pack,k,6-taken);
    add(carrier.raidLoot??={},k,qty);taken+=qty;if(taken>=6)break;
   }
  }
  if(market&&n){
   if(count(market.cargo??{}))depositDrop(s,n,market.cargo,market.flag);
   for(const [k,c] of things(market.staged??{}))depositDrop(s,s.buildings[encounter.market]??n,{[k]:c},market.flag);
   market.cargo={};market.staged={};market.runner=null;market.reserves={};market.phase='cancelled';
  }
  noteWorld(s,'warband.ambush_resolved',{event:e.plan.id,target:encounter.event??encounter.market??encounter.actor,captured:taken});
 }
 if(victim?.ambushedBy===e.plan.id)delete victim.ambushedBy;
 if(market?.ambushedBy===e.plan.id){delete market.ambushedBy;if(market.runner){market.abort=true;market.phase='returning';}}
 delete e.intercept;e.nextIntercept=s.time+24;
 return false;
}
function eliteRegiment(s,t,ranks,size){
 const chief=orcChief(s,t);
 const ready=ranks.filter(n=>!n.frontierNeed&&!n.arriving&&!n.task&&!n.event);
 if(!chief)return ready.slice(0,size);
 // A field party must leave a pair to patrol, plus a third Orc for a
 // detached post when numbers permit; the chief covers a small camp.
 const home=t.campWatch?Math.min(ready.length,ready.length>=7?3:2):0;
 size=Math.min(size,ready.length-home);
 if(!size)return [];
 const veteran=ready.find(n=>hostileVeteran(n)&&n.eliteUnder===chief.id&&n.id!==chief.id);
 if(!veteran)return ready.slice(0,size);
 // The patrol owns its own list, not the chief's entire field army.
 const reserve=ready.length>3?1:0;
 const slots=Math.min(size,ready.length-reserve);
 return [veteran,...ready.filter(n=>n!==veteran).sort((a,b)=>
  Number(hostileVeteran(a))-Number(hostileVeteran(b))||distance(veteran,a)-distance(veteran,b)||a.id.localeCompare(b.id))].slice(0,slots);
}
function planCampRegiment(s,t,kind,workers,to){
 const chief=orcChief(s,t),lead=workers[0];
 const regiment=chief&&hostileVeteran(lead)&&lead.eliteUnder===chief.id?{chief:chief.id,leader:lead.id}:null;
 return planEvent(s,t,kind,workers,{...to,...(regiment?{regiment}:{})});
}
function eliteThreatSortie(s,d,t,army,depot){
 const chief=orcChief(s,t);
 if(!chief||(t.eliteSortieAt??0)>s.time||livingEvent(d,p=>p.origin===t.id)||!has(depot.stock,EVENT_PLANS.patrol.goods))return false;
 const group=eliteRegiment(s,t,army,4);
 if(!hostileVeteran(group[0])||group[0].eliteUnder!==chief.id||group.length<2)return false;
 t.eliteSortieAt=s.time+20;
 const scouts=[chief,...army.filter(n=>distance(t,n)<12).slice(0,5)];
 const threats=nearCombat(s,t.x,t.y,19).filter(n=>alive(n)&&!n.ghost&&!n.offline&&!n.bed&&
   distance(t,n)>4&&distance(t,n)<=19&&sameRealmLand(s,t,n)&&
   scouts.some(a=>distance(a,n)<=11&&isEnemyOf(s,a,n)&&seenWarEnemy(s,a,n)));
 const mark=nearest(threats,t);if(!mark)return false;
 const expedition=planCampRegiment(s,t,'patrol',group,{x:mark.x,y:mark.y,foe:mark.id});
 if(expedition)t.eliteSortieAt=s.time+95;
 return !!expedition;
}
function sendRoadWarband(s,d,t,army,depot){
 if((t.roadPatrolAt??0)>s.time||army.length<2||!has(depot.stock,EVENT_PLANS.warband.goods)||livingEvent(d,p=>p.origin===t.id))return false;
 t.roadPatrolAt=s.time+rate(s,85*strategicPace(s),'raidFrequency');
 const near=Object.values(d.towns).filter(other=>other!==t&&other.flag&&distance(t,other)<185&&sameRealmLand(s,t,other)&&!alliedTowns(s,d,t,other));
 const rival=nearest(near,t),idle=eliteRegiment(s,t,army,Math.min(4,army.length-1));
 if(idle.length<2)return false;
 let point=rival?{x:t.x+(rival.x-t.x)*.58,y:t.y+(rival.y-t.y)*.58}:outskirts(s,t,21,39,18+Math.floor(s.time/80));
 if(!point)return false;
 const road=nearestRoad(s,point,7);
 point=road??outskirts(s,point,.4,5,45);
 if(!point||wetPlacementTile(s,point.x,point.y))return false;
 const event=planCampRegiment(s,t,'warband',idle,point);
 if(event)noteWorld(s,'warband.departure_planned',{town:t.id,event:event.plan.id,members:idle.length,x:point.x,y:point.y});
 return !!event;
}
function tavernCompany(s,d,t,camps){
 if(!s.localDialogue||!option(s,'expeditions')||isNight(s)||(t.tavernCompanyAt??0)>s.time||livingEvent(d,p=>p.origin===t.id))return false;
 t.tavernCompanyAt=s.time+20;
 const store=buildingsOf(s,'store',t.flag)[0];
 if(!store||!has(store.stock,EVENT_PLANS.adventure.goods))return false;
 const hands=Object.values(s.people).filter(n=>n.flag===t.flag&&n.settled&&alive(n)&&!n.event&&!n.messenger&&!n.unit&&!n.watch&&!n.party&&!n.task&&!n.construction&&
  n.adventurer&&s.buildings[n.adventurer]?.hp>0&&!n.civic?.tavernCargo&&!n.civic?.bankCargo&&!n.civicStall);
 if(hands.length<2)return false;
 const camp=nearest(camps.filter(c=>c.flag&&c.stage!=='cleared'&&distance(c,t)<=115&&sameRealmLand(s,t,c)&&!alliedTowns(s,d,t,c)),t);
 const wild=!camp&&nearest(Object.values(s.foes).filter(n=>alive(n)&&!n.camp&&distance(n,t)<82&&sameRealmLand(s,n,t)),t);
 const target=camp||wild;
 return !!target&&!!planEvent(s,t,'adventure',hands.slice(0,4),{x:target.x,y:target.y,...(camp?{town:camp.id}:{foe:wild.id})});
}
function defenseMission(s,d,t,camps){
 if(!usesDuels(s)||(t.defenseAt??0)>s.time||livingEvent(d,p=>p.origin===t.id))return false;
 const military=armedResidents(s,t),store=buildingsOf(s,'store',t.flag)[0];
 if(!store||military.length<2)return false;
 t.defenseAt=s.time+32*strategicPace(s);
 const alliedRaid=Object.values(d.events).find(e=>{
  if(e.finished||!['raid','war'].includes(e.plan.kind))return false;
  const other=d.towns[e.plan.destination.town];return other&&other.id!==t.id&&alliedTowns(s,d,t,other)&&distance(t,other)<135;
 });
 const danger=alliedRaid&&alliedRaid.plan.participants.map(id=>s.foes[id]??s.people[id]).find(alive);
 const camp=option(s,'expeditions')&&nearest(camps.filter(c=>c.flag&&c.stage!=='cleared'&&distance(c,t)<=115&&sameRealmLand(s,t,c)),t);
 const kind=danger?'relief':camp&&military.length>=3?'adventure':null;
 if(!kind||!has(store.stock,EVENT_PLANS[kind].goods))return false;
 const target=danger??camp;
 const sort=military.slice().sort((a,b)=>distance(a,target)-distance(b,target));
 return !!planEvent(s,t,kind,sort.slice(0,Math.min(military.length,kind==='adventure'?4:3)),{x:target.x,y:target.y,
  ...(danger?{foe:target.id}:{town:camp.id})});
}
function startRaid(s,target,r,origin=null){
 const d=stewardData(s);
 if(!target?.flag||target.stage==='cleared'||livingEvent(d,p=>p.kind==='raid'&&p.destination.town===target.id)||
   Object.values(d.wars??{}).some(w=>w.state==='active'&&[w.origin,w.target].includes(target.id)))return false;
 const nearby=Object.values(d.towns).filter(c=>(!origin||origin===c)&&c!==target&&c.kind==='warcamp'&&c.flag&&c.stage!=='cleared'&&
   !alliedTowns(s,d,c,target)&&distance(c,target)<95&&sameRealmLand(s,c,target)).sort((a,b)=>distance(a,target)-distance(b,target));
 const camp=nearby.find(t=>(t.raidAt??0)<=s.time&&armedResidents(s,t).length>=3&&!livingEvent(d,p=>p.origin===t.id));
 if(!camp)return false;
 if(camp.warKind==='Orc'&&target.warKind==='Orc'&&(!orcChief(s,camp)||!orcChief(s,target)))return false;
 if(target.kind==='warcamp'&&(d.wars?.[warKey(camp.flag,target.flag)]?.after??0)>s.time)return false;
 const depot=buildingsOf(s,'store',camp.flag)[0];if(!depot||!has(depot.stock,EVENT_PLANS.raid.goods))return false;
 const size=seededHostileSize(s.seed,Math.floor(camp.x),Math.floor(camp.y),'raid',Math.floor(s.time/realmDayLength(s)));
 const party=eliteRegiment(s,camp,armedResidents(s,camp),size);
 if(party.length<3)return false;
 const flag=s.buildings[target.flag],approach=flag&&nearestRoad(s,flag,7)||target;
 const conflict=target.kind==='warcamp'?warKey(camp.flag,target.flag):null;
 const e=planCampRegiment(s,camp,'raid',party,{x:approach.x,y:approach.y,town:target.id,conflict});
 if(!e)return false;
 if(conflict)(d.wars??={})[conflict]={origin:camp.id,target:target.id,state:'active',event:e.plan.id,since:s.time};
 camp.raidAt=s.time+rate(s,DAY*.72*strategicPace(s),'raidFrequency');
 noteWorld(s,'goblin.raid_prepared',{town:target.id,camp:camp.id,event:e.plan.id,raiders:party.length});
 log(s,camp.name+' sent raiders toward '+target.name+'.');return true;
}
function orcColumnSkirmish(s,e,roster,dt){
 const lead=roster.find(n=>!n.frontierNeed);
 if(!lead)return false;
 if(!e.columnFight&&s.time<(e.columnFightAfter??0))return false;
 const targets=nearCombat(s,lead.x,lead.y,9).filter(n=>alive(n)&&!n.bed&&!n.offline&&!n.ghost&&distance(lead,n)<=8&&isEnemyOf(s,lead,n)&&inSameSpace(s,lead,n));
 if(!targets.length||e.columnFight?.until<s.time){
  if(e.columnFight){delete e.columnFight;e.columnFightAfter=s.time+14;}
  return false;
 }
 if(!e.columnFight){
  e.columnFight={until:s.time+18};noteWorld(s,'orc.column_skirmish',{coalition:e.plan.coalition,event:e.plan.id,x:lead.x,y:lead.y});
 }
 engage(s,roster,targets,lead,dt);e.at+=dt;return true;
}
// A campaign counts banners actually occupied by its own columns. A raid
// that merely arrived, looted a storehouse, or withdrew does not count.
const orcPactState=p=>p?.state??'campaign';
const orcPactAt=(d,a,b)=>d?.orcPacts?.[orcPairKey(a,b)];
const orcPactForEvent=(d,e)=>e.plan.coalition&&Object.values(d.orcPacts??{}).find(p=>p.id===e.plan.coalition);
function orcCampaignTargets(s,d,pact,excluded=[]){
 const homes=pact.leaders.map(id=>d.towns[id]);
 if(!homes.every(Boolean))return [];
 return Object.values(d.towns).filter(t=>t.generated!==false&&t.stage!=='cleared'&&s.buildings[t.flag]?.hp>0&&
  !pact.factions.includes(t.faction)&&!excluded.includes(t.id)&&homes.every(h=>distance(h,t)<=180&&sameRealmLand(s,h,t)&&!alliedTowns(s,d,h,t)))
  .sort((a,b)=>homes.reduce((n,h)=>n+distance(h,a)-distance(h,b),0)||a.id.localeCompare(b.id));
}
function stopOrcColumns(s,d,pact,reason,except=null){
 for(const e of Object.values(d.events)){
  if(e===except||e.finished||e.plan.coalition!==pact.id||['occupy','return','unload'].includes(e.stage))continue;
  e.outcome=reason;eventStage(e,'return',s.time);
 }
}
function orcReleaseChallenge(s,pact){
 for(const id of pact.challenge?.parties?.flat()??[]){
  const n=s.foes[id];if(n?.orcChallenge!==pact.id)continue;
  if(n.campDuty==='orcChallenge'){
   n.campDuty=n.orcBeforeChallenge??null;
   // Militia walk home under their normal guard orders after a challenge.
   const flag=s.buildings[n.flag];
   if(flag?.hp>0&&!n.campDuty){n.x0=flag.x;n.y0=flag.y;}
  }
  delete n.orcBeforeChallenge;delete n.orcChallenge;
 }
 delete pact.challenge;
}
function orcOpenFeud(s,d,pact,except=null){
 if(pact.state==='feud')return;
 stopOrcColumns(s,d,pact,'The coalition broke apart',except);
 pact.chiefs??=pact.leaders.map(id=>d.towns[id]?.leader??null);
 pact.state='feud';pact.until=0;pact.target=null;
 pact.feudSince=s.time;pact.nextChallenge=s.time;
 pact.nextTruceAt=s.time+realmDayLength(s);
 pact.attempt=0;
 noteWorld(s,'orc.coalition_broke',{coalition:pact.id,factions:pact.factions,chiefs:pact.chiefs,captures:pact.captures.slice()});
 log(s,'The Orc chiefs quarreled over the captured banners. Their warbands are turning on each other.');
}
function orcRecordCapture(s,d,e,t){
 const p=orcPactForEvent(d,e);
 if(!p||orcPactState(p)!=='campaign'||p.target!==t.id||!p.factions.includes(t.faction))return;
 p.captures??=[];
 if(p.captures.includes(t.id))return;
 p.captures.push(t.id);
 noteWorld(s,'orc.coalition_capture',{coalition:p.id,town:t.id,faction:t.faction,n:p.captures.length,goal:p.goal??1});
 const next=orcCampaignTargets(s,d,p,p.captures)[0];
 if(p.captures.length>=(p.goal??1)||!next){orcOpenFeud(s,d,p,e);return;}
 stopOrcColumns(s,d,p,'The alliance moved to its next objective',e);
 p.target=next.id;p.sent={};
 noteWorld(s,'orc.coalition_targeted',{coalition:p.id,target:next.id,n:p.captures.length+1});
}
function orcRallyPoint(s,a,b,attempt){
 const mid={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5},gap=distance(a,b);
 const dx=gap?(a.y-b.y)/gap:1,dy=gap?(b.x-a.x)/gap:0;
 const bends=[0,7,-7,14,-14,22,-22,30,-30];
 for(let i=0;i<bends.length;i++){
  const bend=bends[(i+attempt)%bends.length];
  const q={x:Math.floor(mid.x+dx*bend)+.5,y:Math.floor(mid.y+dy*bend)+.5};
  if(sameRealmLand(s,a,q)&&sameRealmLand(s,b,q)&&!blocked(s,q.x,q.y)&&!wetPlacementTile(s,q.x,q.y)&&
   !buildingAt(s,q.x,q.y,1)&&terrain(s,q.x,q.y)!=='peak')return q;
 }
 return null;
}
function orcResolveSuccession(s,d,key,pact,winner,dead){
 orcReleaseChallenge(s,pact);
 stopOrcColumns(s,d,pact,'The coalition was dissolved by succession');
 if(winner<0){
  noteWorld(s,'orc.feud_ended',{coalition:pact.id,outcome:'Both chiefs fell; no one inherited their banners'});
  delete d.orcPacts[key];return;
 }
 const taking=pact.factions[winner],taken=pact.factions[dead],chief=pact.chiefs[winner];
 const towns=Object.values(d.towns).filter(t=>t.faction===taken),ids=new Set(towns.map(t=>t.id));
 // Rebind ownership, never coordinates, rosters, building stocks or cargo.
 // Every existing company takes its allegiance from its own home camp.
 for(const t of towns){
  t.faction=taking;t.overchief=chief;
  if(t.leader===pact.chiefs[dead])t.leader=null;
 }
 for(const e of Object.values(d.events)){
  if(e.finished||['return','unload'].includes(e.stage))continue;
  const origin=d.towns[e.plan.origin],target=d.towns[e.plan.destination.town];
  if(!origin||!target||!ids.has(origin.id)&&!ids.has(target.id)||origin.faction!==target.faction||!['raid','war'].includes(e.plan.kind))continue;
  e.outcome='The successor took both banners';eventStage(e,'return',s.time);
 }
 for(const w of Object.values(d.wars??{})){
  if(d.towns[w.origin]?.faction!==taking||d.towns[w.target]?.faction!==taking)continue;
  w.state='truce';w.tension=0;w.outcome='The successor took both banners';
 }
 bumpMap(s);
 noteWorld(s,'orc.succession',{coalition:pact.id,chief,faction:taking,absorbed:taken,settlements:towns.map(t=>t.id),
  armies:towns.flatMap(t=>(t.roster??[]).filter(id=>s.foes[id]?.militia&&alive(s.foes[id])))});
 log(s,(s.foes[chief]?.creature??'The surviving Orc chief')+' inherited the rival settlements and armies.');
 delete d.orcPacts[key];
}
function orcTryRecoalition(s,d,pact){
 if(!option(s,'diplomacy')||s.time<(pact.nextTruceAt??Infinity))return false;
 pact.nextTruceAt=s.time+realmDayLength(s);
 const homes=pact.leaders.map(id=>d.towns[id]);
 if(!homes.every(Boolean))return false;
 const [a,b]=homes,era=Math.floor(s.time/realmDayLength(s));
 if(hash(s.seed,Math.floor(a.x)*251+Math.floor(b.y),Math.floor(b.x)*283+Math.floor(a.y),2671+era)>.008)return false;
 const goals=orcCampaignTargets(s,d,pact,pact.captures??[]);
 const old=pact.id;
 orcReleaseChallenge(s,pact);
 if(goals.length){
  pact.id='orc-pact-'+(++d.serial);pact.state='campaign';pact.captures=[];pact.goal=goals.length>1&&hash(s.seed,a.x,b.y,2673+era)<.45?2:1;
  pact.target=goals[0].id;pact.sent={};pact.until=s.time+realmDayLength(s)*2;
  noteWorld(s,'orc.coalition_renewed',{coalition:pact.id,prior:old,chiefs:pact.chiefs,target:pact.target,goal:pact.goal});
  log(s,'The rival Orc chiefs agreed to a rare new raid pact.');
 }else{
  pact.state='ceasefire';pact.until=s.time+realmDayLength(s)*.5;
  noteWorld(s,'orc.feud_ceasefire',{coalition:old,chiefs:pact.chiefs,until:pact.until});
  log(s,'The rival Orc chiefs called a temporary ceasefire.');
 }
 return true;
}
function advanceOrcRivalries(s,d,dt){
 for(const [key,pact] of Object.entries(d.orcPacts??{})){
  if(!['feud','ceasefire'].includes(pact.state))continue;
  const chiefs=(pact.chiefs??[]).map(id=>s.foes[id]),live=chiefs.map(alive);
  if(chiefs.length!==2||!live.every(Boolean)){
   orcResolveSuccession(s,d,key,pact,chiefs.length===2?live.indexOf(true):-1,live.indexOf(false));
   continue;
  }
  if(pact.state==='ceasefire'){
   if(pact.until<=s.time){
    pact.state='feud';pact.until=0;pact.nextChallenge=s.time;
    noteWorld(s,'orc.feud_resumed',{coalition:pact.id,chiefs:pact.chiefs});
   }
   continue;
  }
  if(orcTryRecoalition(s,d,pact))continue;
  if(pact.challenge&&pact.challenge.until<s.time){
   orcReleaseChallenge(s,pact);pact.nextChallenge=s.time+6;
  }
  if(!pact.challenge){
   if((pact.nextChallenge??0)>s.time||chiefs.some(n=>n.event||n.frontierNeed))continue;
   const attempt=pact.attempt??0;
   const rally=orcRallyPoint(s,chiefs[0],chiefs[1],attempt);
   pact.attempt=attempt+1;
   if(!rally){pact.nextChallenge=s.time+20;continue;}
   const parties=chiefs.map(chief=>{
    const home=d.towns[chief.camp];
    const guards=(home?armedResidents(s,home):[]).filter(n=>!n.frontierNeed).sort((a,b)=>distance(a,chief)-distance(b,chief)).slice(0,2);
    return [chief,...guards].map(n=>{
     n.orcBeforeChallenge=n.campDuty??null;n.campDuty='orcChallenge';n.orcChallenge=pact.id;
     return n.id;
    });
   });
   pact.challenge={rally,parties,until:s.time+Math.min(170,Math.max(48,distance(chiefs[0],chiefs[1])*.71+38)),attempt};
   noteWorld(s,'orc.challenge_mustered',{coalition:pact.id,rally,parties,attempt});
  }
  const {parties,rally}=pact.challenge;
  for(const ids of parties)for(const id of ids){
   const n=s.foes[id];
   if(!alive(n)||n.event||n.frontierNeed||attackInProgress(n,s.time)||n.guardUntil>s.time||
    nearCombat(s,n.x,n.y,7).some(o=>alive(o)&&!o.bed&&inSameSpace(s,n,o)&&distance(n,o)<6&&isEnemyOf(s,n,o)))continue;
   if(distance(n,rally)>.75)walk(s,n,rally,dt,2.7);
  }
 }
}
function orcCoalition(s,d,camps,towns){
 const held=camps.filter(t=>t.flag&&t.warKind==='Orc'&&s.buildings[t.flag]?.hp>0);
 const pacts=d.orcPacts??={};
 for(const [key,pact] of Object.entries(pacts)){
  if(orcPactState(pact)!=='campaign')continue;
  pact.state='campaign';pact.captures??=[];
  pact.chiefs??=pact.leaders.map(id=>d.towns[id]?.leader??null);
  pact.goal??=1;
  const chiefsAlive=pact.chiefs.every(id=>alive(s.foes[id]));
  if(pact.until<=s.time&&chiefsAlive&&pact.captures.length){orcOpenFeud(s,d,pact);continue;}
  if(pact.until<=s.time||!chiefsAlive){
   stopOrcColumns(s,d,pact,'The raid pact expired');
   noteWorld(s,'orc.coalition_ended',{coalition:pact.id,captures:pact.captures.slice()});
   delete pacts[key];continue;
  }
  let target=d.towns[pact.target];
  if(!target||target.stage==='cleared'||!s.buildings[target.flag]?.hp||pact.factions.includes(target.faction)){
   target=orcCampaignTargets(s,d,pact,pact.captures)[0];
   if(!target){
    if(pact.captures.length)orcOpenFeud(s,d,pact);
    continue;
   }
   stopOrcColumns(s,d,pact,'The alliance changed its objective');
   pact.target=target.id;pact.sent={};
  }
  // Every eligible hold sends its own provisioned column. Neither troops
  // nor their supply stock are shared through teleporting.
  const muster=held.filter(t=>pact.factions.includes(t.faction)&&!pact.sent[t.id]&&sameRealmLand(s,t,target)&&distance(t,target)<=225);
  for(const t of muster){
   if(livingEvent(d,p=>p.origin===t.id))continue;
   const ranks=armedResidents(s,t).filter(n=>!n.frontierNeed&&!n.arriving&&!n.chieftain);
   const depot=buildingsOf(s,'store',t.flag)[0];
   const column=eliteRegiment(s,t,ranks,8),count=column.length;
   const cargo={food:Math.ceil(count/2),water:Math.ceil(count/2)};
   if(count<3||!depot||!has(depot.stock,cargo))continue;
   const pole=s.buildings[target.flag],goal=nearestRoad(s,pole,7)??target;
   const e=planCampRegiment(s,t,'raid',column,{x:goal.x,y:goal.y,town:target.id,coalition:pact.id,exactCargo:true,cargo});
   if(!e)continue;
   pact.sent[t.id]=e.plan.id;t.raidAt=Math.max(t.raidAt??0,s.time+DAY*.65);
   noteWorld(s,'orc.coalition_mustered',{coalition:pact.id,town:t.id,target:target.id,raiders:count,event:e.plan.id});
   return true;
  }
 }
 if(!option(s,'diplomacy'))return false;
 const term=realmDayLength(s)*2;
 const period=Math.floor(s.time/term);
 if(d.lastOrcParley===period)return false;
 const leaders=held.filter(t=>orcChief(s,t)&&armedResidents(s,t).length>=3);
 if(leaders.length<2||!towns.length)return false;
 d.lastOrcParley=period;
 for(let i=0;i<leaders.length;i++)for(let j=i+1;j<leaders.length;j++){
  const a=leaders[i],b=leaders[j],key=orcPairKey(a.faction,b.faction);
  if(a.faction===b.faction||pacts[key]||distance(a,b)>120||!sameRealmLand(s,a,b)||alliedTowns(s,d,a,b)||
     Object.values(pacts).some(p=>(p.state==='feud'||p.until>s.time)&&(p.factions.includes(a.faction)||p.factions.includes(b.faction))))continue;
  const aCoord=Math.floor(a.x)*251+Math.floor(b.y),bCoord=Math.floor(b.x)*283+Math.floor(a.y);
  if(hash(s.seed,aCoord,bCoord,1752+period)>.012)continue;
  const pair={factions:[a.faction,b.faction],leaders:[a.id,b.id],chiefs:[a.leader,b.leader]};
  const targets=orcCampaignTargets(s,d,pair),target=targets[0];
  if(!target)continue;
  const goal=targets.length>1&&hash(s.seed,aCoord,bCoord,2672+period)<.5?2:1;
  const war=d.wars?.[warKey(a.flag,b.flag)];
  if(war?.state==='active'){
   const e=d.events[war.event];
   if(e&&!e.finished){
    if(!e.cargo.food&&!e.cargo.water&&e.stage==='assemble')closeCampaign(s,d,e,'The chiefs agreed on a common foe');
    else{e.outcome='The chiefs agreed on a common foe';eventStage(e,'return',s.time);}
   }
  }
  const id='orc-pact-'+(++d.serial);
  pacts[key]={id,...pair,state:'campaign',goal,captures:[],target:target.id,since:s.time,until:s.time+term,sent:{}};
  noteWorld(s,'orc.coalition_called',{coalition:id,factions:pair.factions,chiefs:pair.chiefs,target:target.id,goal});
  log(s,a.name+' and '+b.name+' formed a rare pact. Their raiders are gathering against '+target.name+'.');
  return true;
 }
 return false;
}
function evolutionTick(s,d,dt){
 const hero=s.players[2];
 if((d.nextCampLabor??0)<=s.time){const elapsed=Math.min(.65,s.time-(d.lastCampLabor??s.time-.5));campDecisionPass(s,d,elapsed);d.lastCampLabor=s.time;d.nextCampLabor=s.time+.5;}
 if((d.nextEvolution??0)>s.time)return;
 d.nextEvolution=s.time+6;
 const all=Object.values(d.towns),towns=all.filter(t=>t.flag&&t.stage!=='cleared'&&t.kind!=='warcamp'&&s.buildings[t.flag]?.hp>0);
 const near=towns.filter(t=>distance(t,hero)<175),far=towns.filter(t=>!near.includes(t));
 const j=(d.evolutionCursor??0)%(far.length||1);d.evolutionCursor=j+2;
 const working=near.concat(far.slice(j,j+2)).filter(t=>t.generated);
 const camps=all.filter(t=>t.kind==='warcamp'&&t.stage!=='cleared');
 connectorPatrol(s,d,towns.concat(camps));
 if(realmWildHostiles(s)&&option(s,'raidFrequency')&&camps.length<14)orcFoundFromBand(s,d,camps);
 const active=Object.values(d.events).filter(e=>!e.finished);
 // The chronicle advances independently of the DM; only a bounded number of physical parties can be active.
 if(active.length>=4)return;
 if(realmWildHostiles(s)&&option(s,'raidFrequency')&&orcCoalition(s,d,camps,towns))return;
 for(const t of working)armyCensus(s,t);
 if(s.frontier&&!isNight(s)&&(d.nextStrategy??0)<=s.time){
  d.nextStrategy=s.time+rate(s,18*strategicPace(s),Math.max(option(s,'diplomacy'),option(s,'expeditions'))===option(s,'diplomacy')?'diplomacy':'expeditions');
  const turn=(d.strategyTurn??0)%2;d.strategyTurn=turn+1;
  if(turn===0){for(const t of working)if(diplomacyMission(s,d,t,towns))return;}
  else for(const t of working)if(surveyMission(s,d,t))return;
 }

 for(const t of working){
  if(!option(s,'townGrowth')||(t.nextGrowth??s.time+150)>s.time||isNight(s))continue;
  t.nextGrowth=s.time+rate(s,(34+hash(s.seed,Math.floor(t.x),Math.floor(s.time),639)*48)*strategicPace(s),'townGrowth');
  if(expandTown(s,d,t))return;
 }
 for(const c of option(s,'raidFrequency')?camps:[]){
  if(!c.flag)continue;
  const depot=buildingsOf(s,'store',c.flag)[0];if(!depot)continue;
  const live=c.roster.map(id=>s.foes[id]).filter(alive);
  armyCensus(s,c);
  if(!unableToClaim(s,c)&&(c.nextOutpost??0)<s.time&&live.length>=5&&camps.length<10&&!livingEvent(d,p=>p.origin===c.id)){
   c.nextOutpost=s.time+rate(s,135*strategicPace(s),'raidFrequency');
   const q=goblinLoc(s,d,c,34,58),p=live.filter(n=>(s.goblinBands!==1||smartHostileKin(n)!=='Goblin')&&!n.event&&!n.arriving&&!n.militia&&!n.task&&!n.chieftain&&!n.frontierNeed&&n.id!==c.recruiting?.worker).slice(-2);
   if(q&&has(depot.stock,EVENT_PLANS.colonize.goods)&&planEvent(s,c,'colonize',p,q))return;
  }
  const coalition=Object.values(d.orcPacts??{}).find(p=>p.until>s.time&&p.factions.includes(c.faction));
  if(coalition)continue;
  const targets=[...towns,...camps].filter(t=>t!==c&&t.flag&&!alliedTowns(s,d,t,c)&&distance(t,c)<88).sort((a,b)=>distance(a,c)-distance(b,c));
  for(const target of targets.slice(0,3))if(startRaid(s,target,.76,c))return;
  if(realmWildHostiles(s)){
   const ranks=armedResidents(s,c);
   if(eliteThreatSortie(s,d,c,ranks,depot)||sendRoadWarband(s,d,c,ranks,depot))return;
  }
 }
 if(option(s,'raidFrequency')&&(d.nextCampSeed??115)<=s.time&&camps.length<9){
  d.nextCampSeed=s.time+rate(s,135*strategicPace(s),'raidFrequency');
  const anchor=towns[Math.floor(hash(s.seed,Math.floor(s.time),0,655)*towns.length)]??hero;
  const q=goblinLoc(s,d,anchor,26,64);if(q)startFounding(s,d,q);
 }
 if(option(s,'townGrowth')&&(d.nextPioneers??260)<=s.time&&all.filter(t=>t.id.startsWith('pioneer:')&&t.stage!=='cleared').length<5){
  d.nextPioneers=s.time+rate(s,195*strategicPace(s),'townGrowth');
  const anchor=towns[Math.floor(hash(s.seed,Math.floor(s.time),0,656)*towns.length)]??hero;
  const q=goblinLoc(s,d,anchor,36,75);if(q)startFounding(s,d,q,false);
 }
 for(const t of near.concat(far.slice(j,j+2)))if(tavernCompany(s,d,t,camps))return;
 for(const t of working)if(defenseMission(s,d,t,camps))return;
 if(option(s,'diplomacy')){
  const traders=[...working,...camps.filter(t=>t.flag)];
  const start=(d.tradeCursor??0)%(traders.length||1);d.tradeCursor=start+1;
  for(const t of traders.slice(start,start+3))if(tradeMission(s,d,t,[...towns,...camps]))return;
 }
 const wars=d.wars??={};
 for(const t of working){
  if(!option(s,'warTension')||t.army?.size<3||!['city','town','village'].includes(t.kind))continue;
  const retaliation=towns.find(n=>!n.generated&&n.flag&&d.wars?.[warKey(t.flag,n.flag)]?.declaredByPlayer&&d.wars[warKey(t.flag,n.flag)].state==='active'&&
   !d.wars[warKey(t.flag,n.flag)].event&&s.time-d.wars[warKey(t.flag,n.flag)].since>=24);
  if(retaliation&&startFactionWar(s,d,t,retaliation))return;
  const rival=campaignNeighbors(s,t,towns).find(n=>!alliedTowns(s,d,t,n)&&!livingEvent(d,p=>p.kind==='envoy'&&p.conflict===warKey(t.flag,n.flag)));if(!rival)continue;
  const key=warKey(t.flag,rival.flag),standing=wars[key];
  if(standing?.state==='active'||(standing?.after??0)>s.time)continue;
  const inc=hash(s.seed,Math.floor(t.x),Math.floor(rival.y),641)*.035+(t.frontier&&rival.frontier ? .036 : .017);
  const next=(standing?.tension??0)+inc/strategicPace(s)*option(s,'warTension');
  if(next>=1&&startFactionWar(s,d,t,rival))return;
  wars[key]={origin:t.id,target:rival.id,state:'tension',tension:Math.min(1,next),after:0};
 }
}
function orcFightForBanner(s,d,e,t,origin,flag,roster,dt){
 if(!t.generated||!flag?.hp){e.outcome='the coalition lacks a capturable banner';return;}
 const rivals=Object.values(s.people).filter(n=>alive(n)&&n.flag===t.flag&&(n.unit||n.watch)&&
  // Armies abroad do not magically defend home, but all local watch
  // stations count, not just people already inside melee range.
  distance(n,flag)<=75);
 const volunteers=Object.values(s.players).filter(n=>alive(n)&&!n.ghost&&!n.offline&&distance(n,flag)<4.5);
 const defenders=rivals.concat(volunteers);
 if(!campaignFightProgress(s,e.objectiveFight??={},roster,defenders.length?defenders:[flag])){
  e.outcome='the coalition could not reach the defended banner';return;
 }
 if(defenders.length){
  e.bannerHold=0;engage(s,roster,defenders,flag,dt);
  return;
 }
 if(!roster.some(n=>alive(n)&&!n.frontierNeed&&distance(n,flag)<2)){
  e.bannerHold=0;engage(s,roster,[],flag,dt);return;
 }
 e.bannerHold=(e.bannerHold??0)+dt;
 if(e.bannerHold<3)return;
 if(s.royalRealms===1)royalAdoptTown(s,t,origin.faction,royalWorldApi);else{t.faction=origin.faction;t.leader=roster[0].id;}e.occupied=true;e.outcome=origin.name+' captured '+t.name;
 noteWorld(s,'town.captured',{town:t.id,faction:t.faction,leader:t.leader,event:e.plan.id});
 bumpMap(s);log(s,e.outcome);orcRecordCapture(s,d,e,t);
}
function fightRaid(s,d,e,roster,dt){
 const t=d.towns[e.plan.destination.town],origin=d.towns[e.plan.origin];
 if(e.plan.coalition){
  const pact=orcPactForEvent(d,e);
  if(!pact||orcPactState(pact)!=='campaign'||pact.target!==t?.id){e.outcome='the coalition moved on';return;}
 }
 if(!t||!origin||alliedTowns(s,d,t,origin)){e.outcome='the target is already allied';return;}
 const flag=s.buildings[t.flag];
 if(unableToClaim(s,origin,roster)){
  const threats=territorialDefenders(s,t,origin).filter(n=>roster.some(a=>distance(a,n)<7));
  if(s.time-e.at>8||roster.some(n=>n.goblinFear)||threats.length>=roster.length){
   e.outcome='the Goblins harassed '+t.name+' and withdrew without claiming it';return;
  }
  if(threats.length)engage(s,roster,threats,t,dt);
  return;
 }
 if(t.kind==='warcamp'){
  const defenders=campDefenders(s,t,origin);
  if(e.plan.coalition&&(defenders.length||flag?.hp>0)&&!campaignFightProgress(s,e.objectiveFight??={},roster,defenders.length?defenders:[flag])){
   e.outcome='the coalition could not reach the rival banner';return;
  }
  if(defenders.length){engage(s,roster,defenders,t,dt);return;}
  if(!flag?.hp){e.outcome='the rival banner is gone';return;}
  if(!roster.some(n=>distance(n,flag)<2)){engage(s,roster,[],flag,dt);return;}
  if(takeCamp(s,d,t,origin,null,roster)){e.occupied=true;e.outcome=origin.name+' captured '+t.name;orcRecordCapture(s,d,e,t);}return;
 }
 if(e.plan.coalition){orcFightForBanner(s,d,e,t,origin,flag,roster,dt);return;}
 const defenders=Object.values(s.people).filter(n=>n.hp>0&&(n.unit||n.party||n.watch)&&n.flag===t.flag);
 const hero=s.players[2],depot=buildingsOf(s,'store',t.flag)[0];
 for(const n of roster){
  if(n.frontierNeed)continue;
  if(defenders.some(a=>distance(n,a)<5)||hero.hp>0&&!hero.inside&&distance(hero,n)<5)continue;
  if(depot&&(e.looted??0)<8&&!defenders.some(a=>distance(a,depot)<6)){
   const door=atBuilding(depot);
   if(distance(n,door)>1.4){walk(s,n,door,dt,2.9);continue;}
   if((n.workAt??0)<=s.time){
    n.workAt=s.time+3;
    for(const k of ['food','water','wood'])e.looted=(e.looted??0)+shift(depot.stock,e.cargo,k,Math.min(8-(e.looted??0),1));
   }
   continue;
  }
  const goal=nearest(buildingsOf(s,null,t.flag).filter(b=>b.type!=='flag'),n)??flag;if(!goal)continue;
  if(distance(n,goal)>goal.radius+.65){walk(s,n,atBuilding(goal),dt,2.9);continue;}
  if((n.workAt??0)>s.time)continue;n.workAt=s.time+2;
  if(goal.type==='tower')towerHit(s,goal,7);else goal.hp=Math.max(0,goal.hp-10);
 }
 const health=buildingsOf(s,null,t.flag).filter(b=>b.type!=='flag').reduce((n,b)=>n+b.hp,0);
 if(t.generated&&health<t.structures.length*45&&!defenders.length){
  const tribe=d.towns[e.plan.origin]?.faction??'Mossfang';
  if(s.royalRealms===1)royalAdoptTown(s,t,tribe,royalWorldApi);else{t.faction=tribe;t.leader=roster[0].id;}e.occupied=true;e.outcome=tribe+' captured '+t.name;
  noteWorld(s,'town.captured',{town:t.id,faction:t.faction,leader:t.leader,event:e.plan.id});
  log(s,e.outcome);
 }else if(s.time-e.at>=29&&(defenders.length||hero.hp>0&&distance(hero,t)<8))e.outcome='the defenders held '+t.name;
 else if(!t.generated&&s.time-e.at>=30)e.outcome=origin.name+' raided '+t.name+' and withdrew';
}

function stockNewHero(s,p){
 const {quarterstaff,...supply}=p.pack;
 p.pack={...realmCost(s,supply,'startingSupplies'),quarterstaff};
 p.hp=maxHealth(s,p);p.food=p.water=option(s,'heroNeeds');
}
// Only call on a freshly created world, after applying its options.
export function applyRealmCreationOptions(s){
 for(const p of Object.values(s.players))stockNewHero(s,p);
}
export function realmGuest(s,role,profile,appearance=null,profileSeed=s.seed){
 const p=createRealm(s.seed,s.settlementGen).players[2];
 if(!profile)stockNewHero(s,p);
 if(profile)for(const k of ['hp','mana','stamina','food','water','pack','quality','weapon','armor','stats','points','xp','title']){
  if(profile[k]!==undefined)p[k]=structuredClone(profile[k]);
 }
 if(profile){
  restoreModularGear(p,profile);
  const learned=new Set(Array.isArray(profile.specialPicks)?profile.specialPicks.slice(0,126):[]);
  for(const branch of Object.values(SPECIAL_TREES))for(const {id} of branch){
   if(learned.has(id))chooseSpecial(p,id);
  }
  for(let i=0;i<3;i++)if(typeof profile.specialSlots?.[i]==='string')assignSpecialSlot(p,profile.specialSlots[i],i);
  const spells=learnedRealmSpells(profile.learnedSpells);
  if(spells.length)p.learnedSpells=spells;
  if(spells.includes(profile.readySpell))p.readySpell=profile.readySpell;
 }
 p.id='p'+role;p.role=role;
 finishHeroAppearance(p,profile?humanAppearance(profile,profileSeed):appearance,s.seed);
 p.hp=Math.min(p.hp,maxHealth(s,p));p.food=Math.min(p.food,option(s,'heroNeeds'));p.water=Math.min(p.water,option(s,'heroNeeds'));delete p.fogAt;delete p.riverSight;delete p.rest;p.vision={};p.fogRevision=0;reveal(s,p);return p;
}

export function realmEditStock(s,role,a){
 const item=typeof a.item==='string'?a.item:'',amount=Number(a.amount);
 if(!COMMODITIES.includes(item)&&!Object.hasOwn(GEAR,item)||!Number.isInteger(amount)||!amount||Math.abs(amount)>999)
  return msg(false,'Choose a valid item and a change between -999 and 999.');
 const player=Number(a.targetRole),town=record(stewardData(s).towns,a.town);
 const depot=town&&buildingsOf(s,'store',town.flag)[0],playerTarget=Number.isInteger(player)&&player>=2?s.players[player]:null;
 const store=playerTarget?.pack??depot?.stock;
 if(!store)return msg(false,'Choose a player or a town with a storehouse.');
 if((store[item]??0)+amount<0||(store[item]??0)+amount>99999)return msg(false,'That change would exceed stock limits.');
 add(store,item,amount);
 if(playerTarget&&!store[item]){if(playerTarget.weapon===item&&!gearEquippedItem(playerTarget,'weapon'))playerTarget.weapon=null;if(playerTarget.armor===item&&!gearEquippedItem(playerTarget,'armor'))playerTarget.armor=null;}
 noteWorld(s,'developer.stock',{actor:'p'+role,target:playerTarget?.id??town.id,item,amount});
 return msg(true,'Stock updated.');
}

export function realmCustomEvent(s,p,kind,townId,rival){
 const d=enableDirector(s),t=record(d.towns,townId);
 if(kind==='earthquake'){
  if(s.geology){
   if((d.manualQuakeAt??0)>s.time)return msg(false,'Let the ground settle before starting another quake.');
   const out=openTectonicFault(s,d,t?.x??p.x,t?.y??p.y,t,true);
   if(out.ok)d.manualQuakeAt=s.time+25;
   return out;
  }
  const [cx,cy]=chunkAt(t?.x??p.x,t?.y??p.y),dest={x:cx*SIDE+SIDE/2,y:cy*SIDE+SIDE/2};
  const cell=cellKey(cx,cy);if((d.manualQuakeAt??0)>s.time)return msg(false,'Let the ground settle before starting another quake.');
  d.manualQuakeAt=s.time+25;
  const plan={id:'e'+(++d.serial),kind,origin:t?.id??null,destination:dest,script:['shift-ground','damage-foundations','record-impact']};
  noteWorld(s,'event.planned',{plan});
  const step=(s.earth[cell]??0)>=32?-1:1;
  s.earth[cell]=(s.earth[cell]??0)+step;wakeVoxelFault(s,cx,cy);
  eraseTracks(s,cx,cy);bumpMap(s);let structures=0;
  for(const b of buildingsOf(s))if(cellKey(...chunkAt(b.x,b.y))===cell){b.hp=Math.max(0,b.hp-18);structures++;}
  pushReport(s,'Dungeon Master','An earthquake shook '+(t?.name??'the local frontier')+'.','hazard');
  noteWorld(s,'event.resolved',{event:plan.id,kind,chunk:cell,structures,outcome:'The ground shifted.'});
  return {ok:true,message:'Earthquake recorded in the chronicle.',event:plan.id};
 }
 if(!t)return msg(false,'Choose a known settlement for this event.');
 if(kind==='war')return applyDirector(s,{action:'dmPlan',kind,town:t.id,rival});
 const land=[[0,3],[3,0],[-3,0],[0,-3],[0,0]].map(([x,y])=>({x:t.x+x,y:t.y+y}))
  .find(v=>!waterTile(surfaceAt(s,Math.floor(v.x),Math.floor(v.y))));
 if(!land)return msg(false,'No clear land at this settlement.');
 const out=applyDirector(s,{action:'dmPlan',kind,town:t.id,...land});
 return {...out,message:out.message??'Event planned. Its participants will act in the world.'};
}

export function enableSteadyWater(s,fast=false,deepRivers=false,compactWater=false,fineWater=false,tinyWater=false){
 const changed=initializeSteadyWater(s,fast);
 const version=compactWater||fineWater||tinyWater?2:deepRivers?1:0,deepChanged=(s.deepRiverVersion??0)<version;
 const packing=tinyWater?80:fineWater?40:0;
 const packingChanged=(s.waterPacking??0)<packing;
 if(deepChanged){s.deepRiverVersion=version;s.mapRevision=(s.mapRevision??0)+1;}
 if(packingChanged)s.waterPacking=packing;
 if(deepChanged||packingChanged)markWaterChanged(s);
 return changed||deepChanged||packingChanged;
}
