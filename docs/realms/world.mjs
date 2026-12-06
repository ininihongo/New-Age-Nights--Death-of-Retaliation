import {COMMODITIES} from './rules.mjs';
import {createRoadAlignment} from './road-alignment.mjs';
import {weatherFrontForSlot} from './weather.mjs';
export const SIDE=16, DAY=180, CURRENT_REALM_GEN=6;
// Local definitions are also rendered by the controller. All updates are
// validated atomically by the simulation, never trusted from a guest.
const sandboxRule=(label,group,min,max,step,initial,description)=>Object.freeze({label,group,min,max,step,default:initial,description});
const scale=(label,group,description,min=0,max=4)=>sandboxRule(label,group,min,max,.1,1,description);
export const REALM_OPTIONS=Object.freeze({
 dayLengthMinutes:sandboxRule('Day length (minutes)','Time and environment',3,60,1,15,'Real minutes per in-game day. Changing this does not jump the time of day.'),
 seasonLengthDays:sandboxRule('Season length (days)','Time and environment',1,30,1,4,'In-game days per season. Changes keep your current season and its progress.'),
 weatherIntensity:scale('Weather intensity','Time and environment','Strength of rain, wind and snowfall. 0 switches off storms and precipitation without removing seasons.',0,2),
 seasonalGrowth:scale('Seasonal plant effects','Time and environment','How strongly seasons change berry harvests and plant regrowth. 0 keeps the same growth all year.',0,2),
 hazards:scale('Natural hazards','Time and environment','Frequency of natural earthquakes and subsidence. 0 disables new natural incidents.'),
 tideStrength:scale('Tide strength','Time and environment','Controls how far sea level rises and falls.'),
 voxelDynamics:sandboxRule('Material flow','Time and environment',0,1,1,1,'Let water flow and quake-stressed ground settle or fracture. 0 pauses material flow without undoing edits.'),
 rainfall:scale('Precipitation and recharge','Time and environment','How much ocean-fed rain and snow is deposited during wet weather.',0,3),
 fogRadius:sandboxRule('Base sight distance (tiles)','Travel and exploration',4,64,1,22,'Number of tiles a normal hero reveals while walking. Already surveyed map stays visible.'),
 playerSpeed:scale('Hero movement','Travel and exploration','Walking rate for keyboard controls and routes.',.3,3),
 npcSpeed:scale('NPC movement','Travel and exploration','Walking rate for residents, foes, workers and caravans.',.3,3),
 heroHealth:sandboxRule('Maximum hero health','Survival',25,400,5,100,'Upper bound on hero healing. Increasing this does not grant free healing.'),
 heroNeeds:sandboxRule('Food and water capacity','Survival',25,400,5,100,'Maximum food and water meters for heroes.'),
 hunger:scale('Hunger drain','Survival','How quickly heroes become hungry. 0 turns off hunger drain.'),
 thirst:scale('Thirst drain','Survival','How quickly heroes become thirsty. 0 turns off thirst drain.'),
 starvationDamage:scale('Deprivation damage','Survival','Health lost when a required food or water supply runs out.'),
 foodRestore:scale('Food restoration','Survival','How much of the food meter one ration fills.'),
 waterRestore:scale('Water restoration','Survival','How much of the thirst meter one drink fills.'),
 staminaRegen:scale('Stamina recovery','Survival','Stamina regenerated each second when not guarding.'),
 manaRegen:scale('Mana recovery','Survival','Mana regenerated each second.'),
 harvestYield:scale('Gathered and mined resources','Resources and building','Multiplies mineshaft output and legacy gathering. Individual field resources always yield one unit.',.1),
 resourceRegrow:scale('Resource regrowth rate','Resources and building','Faster values shorten the wait for nodes and planted trees.',.1),
 constructionCost:scale('Building material costs','Resources and building','Multiplies materials for foundations and upgrades. 0 makes those material costs free.'),
 foundationTilt:sandboxRule('Allowed foundation height difference','Resources and building',0,.6,.01,.15,'Highest minus lowest tile across building foundations, including newly sited town plots.'),
 workSpeed:scale('Worker task speed','Resources and building','Rate at which workers gather, mine, place roads and build campaign plots. Does not change walking.',.1),
 commissionSpeed:scale('Blacksmith commission speed','Resources and building','Rate at which supported blacksmith commissions are completed.',.1),
 gearCost:scale('Forge and ammo material costs','Resources and building','Multiplies materials for new forge commissions, self-forging and ammunition recipes.'),
 buyPrice:scale('Market buy price','Trade and rewards','Price you and your caravans pay. Paid goods cost at least one gold.',.1),
 sellPrice:scale('Market sell price','Trade and rewards','Price you and your caravans receive. Paid goods cost at least one gold.',.1),
 marketRestock:scale('Market replenishment','Trade and rewards','Stock replenished after each day when the trading post is used.'),
 lootYield:scale('Hostile loot','Trade and rewards','Loot from defeated hostiles. 0 turns off those drops.'),
 experience:scale('Experience gain','Trade and rewards','XP from combat, quests and other accomplishments.'),
 startingSupplies:scale('Starting supplies','Trade and rewards','Starter material counts for new heroes. Imported heroes and existing packs are unchanged.'),
 meleeDamage:scale('Melee damage','Combat','Damage caused by melee strikes.'),
 rangedDamage:scale('Ranged damage','Combat','Damage caused by physical projectiles.'),
 magicDamage:scale('Magic damage','Combat','Damage from hostile or friendly combat magic.'),
 attackRecovery:scale('Attack recovery length','Combat','Longer values extend the wait between attacks without slowing hit animations.',.5,3),
 healingPower:scale('Healing and ward power','Combat','Strength of healing spells, healing skills, and magic wards.'),
 ammoUse:sandboxRule('Ammo per shot','Combat',0,5,1,1,'Ammo spent by ammunition-using heroes and supply-dependent NPCs.'),
 ammoYield:sandboxRule('Ammo per craft','Combat',1,32,1,8,'Arrows or bolts produced by each crafting action.'),
 spellCost:scale('Mana cost','Combat','Mana spent when casting or attacking with magic.'),
 population:scale('New settlement population','Settlements and factions','Initial crowd size of newly populated NPC towns. Existing residents stay. At least one leader always spawns.',.1,2),
 visitorRate:scale('Visitor frequency','Settlements and factions','How often a player-founded town can attract new residents. 0 stops new arrivals.'),
 townGrowth:scale('Town growth rate','Settlements and factions','How often NPC towns look for an expansion project. 0 prevents new projects.'),
 worldEvents:scale('Campaign event frequency','Settlements and factions','Frequency of generic NPC fairs, surveys, and regional incidents.'),
 expeditions:scale('Scout expedition frequency','Settlements and factions','How often towns can schedule new scouting trips.'),
 diplomacy:scale('Treaty mission frequency','Settlements and factions','How often an eligible town may send a new treaty mission.'),
 warTension:scale('War tension growth','Settlements and factions','Rate that rival factions build tension toward war. 0 stops new autonomous declarations.'),
 raidFrequency:scale('Goblin and raid activity','Settlements and factions','Rate of natural raider activity, camp growth, and raid attempts. 0 prevents new autonomous raids.'),
});
export function realmOption(s,key){
 const v=s?.options?.[key];if(Number.isFinite(v))return v;
 if(key==='dayLengthMinutes'&&s?.calendar?.version!==1)return 3;
 return REALM_OPTIONS[key]?.default;
}
export function realmCost(s,cost,key){
 const scale=realmOption(s,key);if(!Number.isFinite(scale)||scale===1)return cost;
 return Object.fromEntries(Object.entries(cost).map(([k,n])=>[k,Math.round(n*scale)]).filter(([,n])=>n>0));
}
// The calendar advances independently from control-sensitive simulation seconds.
export const realmClockPace=s=>Number.isFinite(s.calendar?.anchor)&&s.calendar.version===1?(s.calendar.pace??5):1;
export const realmCalendarTime=s=>Number.isFinite(s.calendar?.anchor)&&s.calendar.version===1?
 (s.calendar.calendarAt??s.calendar.anchor)+(s.time-s.calendar.anchor)/realmClockPace(s):s.time;
export function realmNightShade(s,time=s.time){
 const pace=realmClockPace(s),q=((realmCalendarTime(s)+(time-s.time)/pace)%DAY+DAY)%DAY;
 const smooth=x=>{
  const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);
 };
 return Math.max(smooth((q-131)/21),1-smooth(q/21));
}
export const realmDayLength=s=>DAY*realmClockPace(s);
export function retimeRealmCalendar(s,pace){
 const old=realmClockPace(s),at=s.time,d=s.director,legacy=s.calendar?.version!==1,ratio=pace/old;
 if(!Number.isFinite(at)||!Number.isFinite(pace)||pace<1)return false;
 if(!legacy&&old===pace)return false;
 s.calendar={version:1,anchor:at,calendarAt:realmCalendarTime(s),pace};
 const future=(obj,key,scale=ratio)=>{
  if(Number.isFinite(obj?.[key])&&obj[key]>at)obj[key]=at+(obj[key]-at)*scale;
 };
 for(const n of Object.values(s.people??{}))future(n,'mealUntil');
 for(const q of Object.values(s.known??{}))if(Number.isFinite(q.last))q.last=at+(q.last-at)*ratio;
 if(d){
  future(d,'geoAt');
  if(legacy){
   for(const key of ['nextEvent','nextLetter','nextStrategy','nextCampSeed'])future(d,key,2);
  }
  for(const w of Object.values(d.wars??{}))future(w,'after');
  for(const a of Object.values(d.alliances??{}))future(a,'until');
  for(const t of Object.values(d.towns??{})){
   for(const key of ['giftAgain','nextTreaty','nextExpedition'])future(t,key);
   if(legacy)for(const key of ['nextGrowth','raidAt','nextRecruit','nextOutpost'])future(t,key,2);
  }
 }
 return true;
}
export function setRealmOptions(s,input){
 const fail=message=>({ok:false,message});
 if(!s||!Number.isFinite(s.time)||input!==null&&(typeof input!=='object'||!input||Array.isArray(input)))return fail('Choose a valid options form.');
 const options=input===null?{}:{...s.options};
 for(const [key,value] of Object.entries(input??{})){
  const def=Object.hasOwn(REALM_OPTIONS,key)?REALM_OPTIONS[key]:null;
  if(!def||!Number.isFinite(value)||value<def.min-1e-9||value>def.max+1e-9)return fail('Out-of-range or unknown setting: '+key+'.');
  const steps=(value-def.min)/def.step;
  if(Math.abs(steps-Math.round(steps))>1e-7)return fail('Choose a valid step for '+def.label+'.');
  const normalized=Number((def.min+Math.round(steps)*def.step).toFixed(6));
  if(normalized===def.default)delete options[key];else options[key]=normalized;
 }
 const previousSeasonDays=realmOption(s,'seasonLengthDays'),newSeasonDays=options.seasonLengthDays??REALM_OPTIONS.seasonLengthDays.default;
 if(previousSeasonDays!==newSeasonDays){
  const day=realmCalendarTime(s)/DAY;
  s.seasonAnchor={day,phase:climatePhase(s,day)};
 }
 if(input===null||Object.hasOwn(input,'dayLengthMinutes'))retimeRealmCalendar(s,(options.dayLengthMinutes??15)/3);
 s.options=options;
 for(const p of Object.values(s.players??{})){
  p.hp=Math.min(p.hp,realmOption(s,'heroHealth'));
  const max=realmOption(s,'heroNeeds');p.food=Math.min(p.food,max);p.water=Math.min(p.water,max);
 }
 return {ok:true,message:input===null?'Game options reset.':'Game options saved.'};
}

export const cellKey=(x,y)=>x+','+y, chunkAt=(x,y)=>[Math.floor(x/SIDE),Math.floor(y/SIDE)];
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function hash(seed,x,y,k=0){
 let h=(seed^Math.imul(x,0x9e3779b1)^Math.imul(y,0x85ebca77)^Math.imul(k,0xc2b2ae3d))>>>0;
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
export const ASHEN_SEASONS=Object.freeze(['Spring','Summer','Fall','Winter']);
const skyTypes={
 clear:['Clear',0,0,0,.07,0,0,1],overcast:['Overcast',.54,0,0,.10,0,0,0],breeze:['Windy',.22,0,0,.48,0,0,0],
 fog:['Fog',.30,0,0,.08,.54,0,-2],drizzle:['Drizzle',.54,.22,0,.13,.12,0,-1],rain:['Rain',.67,.62,0,.28,.15,0,-3],
 heavy:['Heavy rain',.83,.95,0,.44,.22,0,-4],thunder:['Thunderstorm',.95,1.18,0,.72,.20,.8,-4],
 hail:['Hail',.80,.40,.23,.57,.17,.14,-3],heatwave:['Heat wave',.10,0,0,.08,.02,0,8],
 sleet:['Sleet',.68,.34,.38,.42,.17,0,-1],snow:['Snow',.62,0,.63,.22,.17,0,-2],
 blizzard:['Blizzard',.91,0,1.25,.89,.65,0,-6],frost:['Frost',.12,0,0,.06,.09,0,-5],
 icefog:['Freezing fog',.47,0,0,.07,.68,0,-6],
};
const cycleMod=(n,r)=>(n%r+r)%r;
const climateClamp=x=>Math.max(0,Math.min(1,x));
const climateMix=(a,b,x)=>a+(b-a)*x;
const climateEase=x=>{const v=climateClamp(x);return v*v*(3-2*v);};
function climatePhase(s,day){
 const anchor=s.seasonAnchor;
 return (anchor?.phase??0)+(day-(anchor?.day??0))/realmOption(s,'seasonLengthDays');
}
const climateSlot=day=>Math.max(0,Math.floor(day*4));
const climateHistory=new WeakMap();
const frozenShare=t=>1-climateEase(t/3);
const skyWater=k=>skyTypes[k][2]+skyTypes[k][3];
function seasonalThermal(phase){
 const season=Math.floor(phase),i=cycleMod(season,4),progress=phase-season;
 const mix=climateEase((progress-.78)/.44)-climateEase((.22-progress)/.44),next=cycleMod(i+Math.sign(mix),4);
 return {season,i,progress,mix,next,thermal:climateMix([11,23,12,-6][i],[11,23,12,-6][next],Math.abs(mix))};
}
const dailyThermal=day=>Math.cos((day-.57)*Math.PI*2)*4;
// Precipitation is a forecast, not a guarantee of the phase on the ground.
function groundSnowAtBoundary(slot,frontAt,phaseOfDay,intensity){
 let cover=0;
 for(let n=Math.max(0,slot-24);n<slot;n++){
  const day=(n+.5)/4,k=frontAt(n).kind;
  const t=seasonalThermal(phaseOfDay(day)).thermal+dailyThermal(day)+skyTypes[k][7]*intensity;
  const snowfall=k==='hail'?0:skyWater(k)*intensity*frozenShare(t);
  cover=climateClamp(cover+snowfall*.16-Math.max(0,t)*.014);
 }
 return cover;
}
function effectiveSky(raw,rain,snow,hail,t){
 if(hail>.025)return 'hail';
 if(snow>.025){
  if(rain>.025)return 'sleet';
  return raw==='blizzard'?'blizzard':'snow';
 }
 if(rain>.025){
  if(raw==='thunder'||raw==='drizzle'||raw==='heavy')return raw;
  return raw==='blizzard'?'heavy':'rain';
 }
 if(raw==='icefog')return t>0?'fog':'icefog';
 if(raw==='frost')return t>0?'clear':'frost';
 return skyWater(raw)>0?'overcast':raw;
}
export function realmClimate(s){
 const day=Math.max(0,(realmCalendarTime(s)||0)/DAY),phase=climatePhase(s,day);
 const {season,i,progress,mix,next,thermal}=seasonalThermal(phase);
 const slot=climateSlot(day),age=day*4-slot,transition=climateEase(age/.20),intensity=realmOption(s,'weatherIntensity');
 const key=[s.seed,slot,intensity,realmOption(s,'seasonLengthDays'),s.seasonAnchor?.day,s.seasonAnchor?.phase].join('/');
 let v=climateHistory.get(s);
 if(v?.key!==key){
  const phaseOfDay=d=>climatePhase(s,d),frontAt=n=>weatherFrontForSlot(s,n,phaseOfDay);
  v={key,current:frontAt(slot),prior:frontAt(Math.max(0,slot-1)),
   snowBefore:intensity?groundSnowAtBoundary(slot,frontAt,phaseOfDay,intensity):0,
   snowAfter:intensity?groundSnowAtBoundary(slot+1,frontAt,phaseOfDay,intensity):0};
  climateHistory.set(s,v);
 }
 const {current,prior}=v,raw=transition<.5?prior:current,a=prior.kind,b=current.kind;
 const get=j=>climateMix(skyTypes[a][j],skyTypes[b][j],transition)*intensity;
 const air=thermal+get(7)+dailyThermal(day),temperature=Math.round(air);
 const available=climateMix(skyWater(a),skyWater(b),transition)*intensity;
 const hail=climateMix(a==='hail'?skyTypes.hail[3]:0,b==='hail'?skyTypes.hail[3]:0,transition)*intensity;
 const snow=(available-hail)*frozenShare(air),rain=available-hail-snow;
 const kind=intensity===0?'clear':effectiveSky(raw.kind,rain,snow,hail,air);
 const severity=kind==='blizzard'||kind==='hail'||kind==='thunder'||kind==='heatwave'?'severe':kind==='heavy'?'strong':'ordinary';
 const front=intensity===0?null:{...raw,kind,name:skyTypes[kind][0],severity,wet:rain+snow+hail>.025};
 const snowCover=climateMix(v.snowBefore,v.snowAfter,age);
 return {season:ASHEN_SEASONS[i],index:i,blendTo:next,blend:Math.abs(mix),year:Math.floor(season/4)+1,day:Math.floor(progress*realmOption(s,'seasonLengthDays'))+1,
  length:realmOption(s,'seasonLengthDays'),progress,slot,kind,front,weather:skyTypes[kind][0],temperature,
  cloud:get(1),rain,snow,hail,wind:get(4),fog:get(5),lightning:get(6),snowCover};
}
export function realmPlantWeather(s){
 if(s.calendar?.version!==1)return {food:1,regrow:1};
 const c=realmClimate(s),intensity=realmOption(s,'seasonalGrowth');
 const mult=values=>1+(climateMix(values[c.index],values[c.blendTo],c.blend)-1)*intensity;
 return {food:Math.max(.20,mult([1,1.32,1.24,.5])),regrow:Math.max(.25,mult([1.25,1.12,.88,.53]))};
}
const blend=(a,b,t)=>a+(b-a)*t;
function noise(seed,x,y,span,k){
 const u=x/span,v=y/span,a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b;
 const f=s*s*(3-2*s),g=t*t*(3-2*t);
 return blend(blend(hash(seed,a,b,k),hash(seed,a+1,b,k),f),blend(hash(seed,a,b+1,k),hash(seed,a+1,b+1,k),f),g);
}
// Independent position-seeded gradient noise for geography generation 4.
// Quintic blending matches both derivatives where gradient cells meet. World
// coordinates, including negative tiles and annexed charts, do not repeat
// every 256 lattice points and never depend on render or chunk load order.
const gradientDiagonal=Math.SQRT1_2;
function gradientDot(seed,i,j,salt,x,y){
 switch(Math.floor(hash(seed,i,j,salt)*8)){
 case 0:return x;
 case 1:return -x;
 case 2:return y;
 case 3:return -y;
 case 4:return (x+y)*gradientDiagonal;
 case 5:return (x-y)*gradientDiagonal;
 case 6:return (y-x)*gradientDiagonal;
 default:return -(x+y)*gradientDiagonal;
 }
}
const gradientFade=t=>t*t*t*(t*(t*6-15)+10);
export function perlinField(seed,x,y,span,salt){
 // Rotate the lattice and give each channel a fractional phase so
 // different field scales don't line up with one another or the tile grid.
 const u=(.8944271909999159*x+.4472135954999579*y)/span+(salt*.413%1);
 const v=(.8944271909999159*y-.4472135954999579*x)/span+(salt*.271%1);
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
 const fx=gradientFade(a),fy=gradientFade(b);
 const west=blend(gradientDot(seed,i,j,salt,a,b),gradientDot(seed,i+1,j,salt,a-1,b),fx);
 const east=blend(gradientDot(seed,i,j+1,salt,a,b-1),gradientDot(seed,i+1,j+1,salt,a-1,b-1),fx);
 return .5+.68*blend(west,east,fy);
}
const mapNoise=(seed,x,y,span,salt,gen)=>gen>=4?perlinField(seed,x,y,span,salt):noise(seed,x,y,span,salt);
// Generation 5 stretches the geographic fields, not the playable tile grid.
// The fine octaves remain local, preserving town lots, shores and foothills.
const continentOrigins=new Map();
function continentalMass(seed,x,y){
 return .65*perlinField(seed,x,y,12160,81)+.25*perlinField(seed,x,y,4560,82)+.10*perlinField(seed,x,y,1520,83);
}
function continentOrigin(seed){
 const found=continentOrigins.get(seed);if(found)return found;
 let best=[0,0],bestScore=Infinity;
 for(let i=0;i<20;i++){
  const x=i?Math.round((hash(seed,i,5,861)-.5)*48000):0;
  const y=i?Math.round((hash(seed,i,5,862)-.5)*48000):0;
  const h=continentalMass(seed,x,y);
  const shoulders=Math.min(continentalMass(seed,x-540,y),continentalMass(seed,x+540,y),
   continentalMass(seed,x,y-540),continentalMass(seed,x,y+540));
  const score=Math.abs(h-.55)+4*Math.max(.49-shoulders,0);
  if(score<bestScore){best=[x,y];bestScore=score;}
  if(h>=.53&&h<=.60&&shoulders>=.51)break;
 }
 if(continentOrigins.size>=128)continentOrigins.delete(continentOrigins.keys().next().value);
 continentOrigins.set(seed,best);return best;
}
function worldWetness(seed,x,y,gen){
 if(gen<5)return mapNoise(seed,x,y,35,4,gen);
 return .69*perlinField(seed,x,y,1190,4)+.26*perlinField(seed,x,y,480,44)+.05*perlinField(seed,x,y,65,45);
}
function worldStream(seed,x,y,gen){
 if(gen<5)return mapNoise(seed,x,y,55,5,gen);
 const low=perlinField(seed,x,y,245,5);
 return low+.21*(perlinField(seed,x,y,39,51)-.5);
}
function continentalHeight(seed,x,y,gen){
 if(gen<4)return noise(seed,x,y,128,1)*.53+noise(seed,x,y,43,2)*.32+noise(seed,x,y,10,3)*.15;
 if(gen>=5){
  const [ox,oy]=continentOrigin(seed);
  const macro=continentalMass(seed,x+ox,y+oy)-.5;
  const detail=.060*(perlinField(seed,x,y,215,84)-.5)+.028*(perlinField(seed,x,y,49,86)-.5)+.012*(perlinField(seed,x,y,12,85)-.5);
  return .484+1.61*macro+detail;
 }
 // Ocean basins and continents have long wavelengths. Finer octaves give
 // them coastlines, rolling highlands and local relief without checkerboarding.
 const h=perlinField(seed,x,y,1216,81)*.62+perlinField(seed,x,y,453,82)*.22+perlinField(seed,x,y,152,83)*.10;
 return 1.43*(h+perlinField(seed,x,y,47,84)*.047+perlinField(seed,x,y,12,85)*.013-.5)+.484;
}

// A stitched atlas uses world-coordinate rectangles, indexed by the small number of
// annexes, without copying generated terrain into the persistent save.
const ATLAS_COAST=12;
function atlasHere(s,x,y){
 const areas=s?.atlas;if(!areas?.length)return null;
 for(const a of areas){
  if(x>=(a.west??a.l)&&x<(a.east??a.r)&&y>=(a.north??a.t)&&y<(a.south??a.b))return a;
 }
 return null;
}
export function sameRealmLand(s,a,b){
 return !s.atlas?.length||atlasHere(s,a.x,a.y)===atlasHere(s,b.x,b.y);
}
function atlasDepth(a,x,y){return Math.min(x-a.l,a.r-1-x,y-a.t,a.b-1-y);}
function atlasCell(a,x,y){
 return {x:x-a.dx,y:y-a.dy,seed:a.seed};
}
export function realmLocalCoordinates(s,x,y){
 const a=atlasHere(s,x,y);
 return a?atlasCell(a,x,y):{seed:s.seed,x,y};
}
function atlasSite(a,q){
 if(!q)return null;
 const x=q.x+a.dx,y=q.y+a.dy;if(atlasDepth(a,x,y)<ATLAS_COAST+4)return null;
 const [cx,cy]=chunkAt(x,y);
 return {...q,id:cellKey(cx,cy),cx,cy,x,y};
}
// A small, lazy working set keyed by seed, generator, layer and chunk.
// Cached samples are immutable: terraforming and plate offsets stay outside.
const proceduralChunks=new Map();
let lastProceduralKey,lastProceduralChunk;
function proceduralSample(seed,x,y,gen,layer,calculate){
 const cx=Math.floor(x/SIDE),cy=Math.floor(y/SIDE);
 const key=seed+'/'+gen+'/'+layer+'/'+cx+'/'+cy;
 let chunk=key===lastProceduralKey?lastProceduralChunk:proceduralChunks.get(key);
 if(key!==lastProceduralKey){
  if(!chunk)chunk=new Array(SIDE*SIDE);
  else proceduralChunks.delete(key);
  proceduralChunks.set(key,chunk);
  if(proceduralChunks.size>192)proceduralChunks.delete(proceduralChunks.keys().next().value);
  lastProceduralKey=key;lastProceduralChunk=chunk;
 }
 const i=(Math.floor(y)-cy*SIDE)*SIDE+Math.floor(x)-cx*SIDE;
 return chunk[i]??(chunk[i]=calculate());
}
export function naturalRealmTerrain(s,x,y){
 const a=atlasHere(s,x,y);
 if(a){
  const w=atlasDepth(a,x,y);
  if(w<ATLAS_COAST/2)return 'ocean';
  const q=atlasCell(a,x,y),kind=terrain(q.seed,q.x,q.y,a.gen??1);
  if(w<ATLAS_COAST)return kind==='ocean'?'ocean':'sand';
  return mountainBiome(s,x,y,kind);
 }
 return mountainBiome(s,x,y,terrain(s.seed,x,y,s.settlementGen??1));
}
export function terrain(seed,x,y,gen=1){
 if(typeof seed==='object')return surveyedRiverTerrain(seed,x,y,naturalRealmTerrain(seed,x,y));
 if(Number.isInteger(x)&&Number.isInteger(y))
  return proceduralSample(seed,x,y,gen,'terrain',()=>proceduralTerrain(seed,x,y,gen));
 return proceduralTerrain(seed,x,y,gen);
}
// The outer river shelf exists only after a successful terrain survey.
function surveyedRiverTerrain(s,x,y,kind){
 if((s.waterPacking===40||s.waterPacking===80)&&s.riverBeds&&(kind==='grass'||kind==='forest'||kind==='hill')&&
    s.riverBeds[cellKey(Math.floor(x),Math.floor(y))])return 'river';
 return kind;
}
export function riverShoulderWidth(s,x,y,kind){
 if(kind!=='grass'&&kind!=='forest'&&kind!=='hill')return null;
 const a=atlasHere(s,x,y),u=x-(a?.dx??0),v=y-(a?.dy??0);
 if(a&&atlasDepth(a,x,y)<ATLAS_COAST+1)return null;
 const seed=a?.seed??s.seed,gen=(a?a.gen:s.settlementGen)??1;
 const gap=Math.abs(worldStream(seed,u,v,gen)-.49);
 if(gap>=.027||worldWetness(seed,u,v,gen)<.42)return null;
 // Only widen a natural river, one bank tile out, never grow an isolated
 // puddle or let newly surveyed tiles trigger more widening over time.
 let river=false;
 for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
  if(terrain(seed,u+dx,v+dy,gen)==='river'){river=true;break;}
 }
 return river?Math.min(1,Math.max(0,(gap-.016)/.011)):null;
}
function proceduralTerrain(seed,x,y,gen){
 const d=Math.hypot(x,y), anchor=Math.max(0,Math.min(1,(70-d)/38));
 const height=continentalHeight(seed,x,y,gen);
 const h=height*(1-anchor)+(.52+.09*mapNoise(seed,x,y,18,22,gen))*anchor;
 const wet=worldWetness(seed,x,y,gen),streams=worldStream(seed,x,y,gen);
 if(h<.38)return 'ocean';
 if(h<.414)return 'sand';
 if(d>7&&h<.70&&Math.abs(streams-.49)<.016&&wet>.44)return 'river';
 if(h>.78)return 'peak';
 if(h>.68)return 'hill';
 return wet>(gen>=5?.52:.55)?'forest':'grass';
}
function mountainBiome(s,x,y,kind){
 if(kind==='ocean'||kind==='sand'||kind==='river'||kind==='peak')return kind;
 const g=geologyAt(s,x,y);
 if(!g)return kind;
 const a=atlasHere(s,x,y),wx=Math.floor(x)+.5,wy=Math.floor(y)+.5,u=wx-(a?.dx??0),v=wy-(a?.dy??0);
 if(Math.hypot(u,v)<68&&!g.faults?.length)return kind;
 const h=geologyBed(g,a?.seed??s.seed,u,v,wx,wy,(a?a.gen:s.settlementGen)??1);
 if(h>3.18)return 'peak';
 return h>2.05?'hill':kind;
}
// A read-only ecological layer: existing maps and resource coordinates do not move.
export const REALM_BIOMES={
 meadow:{name:'Open meadow',ground:[.66,.58,.32],trees:['oak','aspen'],shrub:'serviceberry'},
 woodland:{name:'Mixed woodland',ground:[.36,.43,.27],trees:['oak','birch'],shrub:'blackberry'},
 riparian:{name:'Riverbank woodland',ground:[.27,.44,.33],trees:['alder','willow'],shrub:'salmonberry'},
 montane:{name:'Montane forest',ground:[.37,.45,.42],trees:['spruce','aspen'],shrub:'huckleberry'},
 alpine:{name:'Alpine rock',ground:[.49,.51,.49],trees:['spruce','aspen'],shrub:'huckleberry'},
 coast:{name:'Coastal strand',ground:[.73,.64,.45],trees:['willow','alder'],shrub:'salmonberry'},
 water:{name:'Open water',ground:null,trees:[],shrub:null}
};
export const REALM_FLORA={
 oak:{name:'Oak',shape:'round',scale:1.10},birch:{name:'Birch',shape:'narrow',scale:1.03},aspen:{name:'Aspen',shape:'narrow',scale:.87,bark:'#d0c7ab'},
 alder:{name:'Alder',shape:'round',scale:.86,bark:'#696659'},willow:{name:'Willow',shape:'droop',scale:1.04},spruce:{name:'Spruce',shape:'cone',scale:1.11},
 blackberry:{name:'Blackberry bramble',fruit:'blackberry',berry:'#3d294a',form:'bramble'},
 salmonberry:{name:'Salmonberry shrub',fruit:'salmonberry',berry:'#f1a451',form:'canes'},
 huckleberry:{name:'Huckleberry shrub',fruit:'huckleberry',berry:'#525b9b',form:'low'},
 serviceberry:{name:'Serviceberry shrub',fruit:'serviceberry',berry:'#703d66',form:'upright'}
};
function ecologicalBed(seed,x,y,gen,kind){
 if(kind==='ocean'||kind==='river')return kind==='ocean'?'water':'riparian';
 if(kind==='sand')return 'coast';
 if(kind==='peak')return 'alpine';
 const wet=worldWetness(seed,x,y,gen);
 const chill=.67*perlinField(seed,x,y,620,832)+.33*perlinField(seed,x,y,190,834);
 if(kind==='hill'||(kind==='forest'&&chill>.512))return 'montane';
 if(wet>.48&&Math.abs(worldStream(seed,x,y,gen)-.49)<.040)return 'riparian';
 return kind==='forest'||wet>.53?'woodland':'meadow';
}
export function realmBiomeAt(s,x,y,kind=null){
 if(s.biomeEcology!==1)return null;
 const a=atlasHere(s,x,y),q=a?atlasCell(a,x,y):{seed:s.seed,x,y},gen=(a?.gen??s.settlementGen)??1;
 return ecologicalBed(q.seed,q.x,q.y,gen,kind??terrain(s,x,y));
}
function floraFor(s,x,y,kind,saved){
 if(s.biomeEcology!==1||!['bush','tree','sapling','stump'].includes(kind))return null;
 const existing=saved?.species;
 if(typeof existing==='string'&&Object.hasOwn(REALM_FLORA,existing))return existing;
 const region=realmBiomeAt(s,x,y),q=REALM_BIOMES[region];
 if(kind==='bush')return q.shrub;
 if(!q.trees.length)return null;
 const loc=realmLocalCoordinates(s,x,y);
 return q.trees[Number(hash(loc.seed,loc.x,loc.y,831)>(region==='montane'?.77:.63))];
}
export const waterTile=k=>k==='ocean'||k==='river';
const noun=['Cross','Hollow','Bridge','Stead','Reach','Ford','Watch','Haven'];
const adj=['Ash','Willow','Briar','Fox','Iron','Moon','Thorn','Alder'];
const REGIONAL_CHUNKS=14, regionalCache=new Map(), regionalRoadCache=new Map(), regionalStrokeCache=new Map();
// New realms use a wider settlement chart, without changing terrain scale
// or moving any settlement already identified by an older generator.
export const realmSettlementSpacing=g=>g>=6?3:1;
const continentalSpan=g=>96*realmSettlementSpacing(g);
const regionFor=(v,g)=>g>=3?Math.floor((v+continentalSpan(g)/2)/continentalSpan(g)):Math.floor(v/REGIONAL_CHUNKS);
function continentSites(seed,rx,ry,gen){
 const key=gen+'/'+seed+'/'+cellKey(rx,ry);if(regionalCache.has(key))return regionalCache.get(key);
 const out=[],spacing=realmSettlementSpacing(gen),span=continentalSpan(gen),m=span/2;
 const pick=(salt,index=0)=>hash(seed,rx+Math.imul(index+1,7417),ry,salt);
 const valid=(cx,cy)=>{
  if(Math.abs(cx-rx*span)>m-5*spacing||Math.abs(cy-ry*span)>m-5*spacing)return null;
  const x=cx*SIDE+8.5,y=cy*SIDE+8.5;
  if(Math.hypot(x,y)<62*spacing||out.some(q=>distance(q,{x,y})<72*spacing))return null;
  const dry=[[0,0],[5,0],[-5,0],[0,5],[0,-5]].filter(([a,b])=>['grass','forest','sand','hill'].includes(terrain(seed,x+a,y+b,gen))).length;
  if(dry<4||waterTile(terrain(seed,x,y,gen)))return null;
  return {cx,cy,x,y};
 };
 const add=(markX,markY,role,order,hub=null)=>{
  for(let i=0;i<85;i++){
   const r=i?spacing*Math.min(44,Math.sqrt(i)*4.8):0,a=i*2.399963+pick(409,order)*Math.PI*2;
   const q=valid(markX+Math.round(Math.cos(a)*r),markY+Math.round(Math.sin(a)*r));
   if(!q)continue;
   // Do not seed a dependent settlement across a wide sea from its hub.
   // Keep the exact road search lazy; the inexpensive marine screen only
   // fires while creating regions, not when a renderer asks for a tile.
   if(hub&&spacing>1&&!regionalLandScreen((x,y)=>terrain(seed,x,y,gen),hub,q))continue;
   const {cx,cy}=q;
   const roll=gen>=4?Math.min(.999,Math.max(0,.52+(perlinField(seed,q.x,q.y,380,392)-.5)*2.1+(hash(seed,cx,cy,392)-.5)*.26)):hash(seed,cx,cy,392);
   const stage=role==='hub'?(roll>.54?'flourishing':roll>.22?'established':'growing'):
    roll<.27?'founding':roll<.58?'growing':roll<.85?'established':'flourishing';
   const kind=role==='hub'?(stage==='flourishing'?'city':'town'):
    stage==='founding'?'camp':stage==='growing'&&roll<.46?'farm':'village';
   out.push({...q,id:cellKey(cx,cy),rx,ry,role,name:adj[Math.floor(hash(seed,cx,cy,390)*8)]+noun[Math.floor(hash(seed,cx,cy,391)*8)].toLowerCase(),kind,stage});
   return q;
  }
 };
 const ox=rx*span,oy=ry*span;
 // A rumoured local stopping point keeps the starting frontier playable.
 if(!rx&&!ry){
  const a=pick(415)*Math.PI*2,r=spacing*(5+Math.floor(pick(416)*6));
  add(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r),'satellite',0);
 }
 const core=add(ox+spacing*Math.floor((pick(394)-.5)*69),oy+spacing*Math.floor((pick(395)-.5)*69),'hub',1);
 if(core)for(let i=2;i<4;i++){
  if(i===3&&pick(417,i)<.23)continue;
  const a=pick(418,i)*Math.PI*2,r=spacing*(5+Math.floor(Math.pow(pick(419,i),.84)*52));
  add(core.cx+Math.round(Math.cos(a)*r),core.cy+Math.round(Math.sin(a)*r),'satellite',i,core);
 }
 if(regionalCache.size>=1024)regionalCache.delete(regionalCache.keys().next().value);
 regionalCache.set(key,out);return out;
}
function regionSites(seed,rx,ry,gen=2){
 if(gen>=3)return continentSites(seed,rx,ry,gen);
 const key=seed+'/'+cellKey(rx,ry);if(regionalCache.has(key))return regionalCache.get(key);
 const out=[],ox=rx*REGIONAL_CHUNKS,oy=ry*REGIONAL_CHUNKS;
 const salt=(r,k)=>hash(seed,rx+Math.imul(r,7417),ry,k);
 function add(markX,markY,role,order){
  const candidates=[{x:markX,y:markY}];
  for(let d=1;d<=4;d++)for(const [x,y] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]])candidates.push({x:markX+x,y:markY+y});
  for(const c of candidates){
   const cx=c.x,cy=c.y,id=cellKey(cx,cy);
   const margin=role==='hub'?4:2;
   if(cx<ox+margin||cy<oy+margin||cx>=ox+REGIONAL_CHUNKS-margin||cy>=oy+REGIONAL_CHUNKS-margin)continue;
   if(out.some(q=>Math.hypot(cx-q.cx,cy-q.cy)<4.5))continue;
   const x=cx*SIDE+7.5+Math.floor(hash(seed,cx,cy,388)*3),y=cy*SIDE+7.5+Math.floor(hash(seed,cx,cy,389)*3);
   if(Math.hypot(x,y)<64)continue;
   const dry=[[0,0],[4,0],[-4,0],[0,4],[0,-4]].filter(([u,v])=>{const t=terrain(seed,x+u,y+v);return !waterTile(t)&&t!=='peak';}).length;
   if(dry<4||waterTile(terrain(seed,x,y)))continue;
   const roll=hash(seed,cx,cy,392),stage=role==='hub'?(roll>.57?'flourishing':roll>.23?'established':'growing'):
    roll<.31?'founding':roll<.60?'growing':roll<.87?'established':'flourishing';
   const kind=role==='hub'?(stage==='flourishing'?'city':'town'):
    stage==='founding'?'camp':stage==='growing'&&roll<.48?'farm':'village';
   out.push({id,cx,cy,rx,ry,role,name:adj[Math.floor(hash(seed,cx,cy,390)*8)]+noun[Math.floor(hash(seed,cx,cy,391)*8)].toLowerCase(),kind,stage,x,y});return;
  }
 }
 add(ox+5+Math.floor(salt(0,394)*4),oy+5+Math.floor(salt(0,395)*4),'hub',0);
 if(salt(1,396)>.32)add(ox+2+Math.floor(salt(1,397)*2),oy+2+Math.floor(salt(1,398)*2),'satellite',1);
 if(salt(2,396)>.46)add(ox+10+Math.floor(salt(2,397)*2),oy+10+Math.floor(salt(2,398)*2),'satellite',2);
 if(rx===0&&ry===0&&!out.some(q=>q.role==='satellite'))add(ox+4,oy+2,'satellite',3);
 if(regionalCache.size>=1024)regionalCache.delete(regionalCache.keys().next().value);
 regionalCache.set(key,out);return out;
}
export function sitesFor(seed,cx,cy,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,cx*SIDE,cy*SIDE);
  if(a)return atlasSite(a,sitesFor(a.seed,cx-a.dx/SIDE,cy-a.dy/SIDE,a.gen));
  const frontier=seed.frontier?.sites?.[cellKey(cx,cy)];if(frontier)return frontier;
  gen=seed.settlementGen;seed=seed.seed;
 }
 if(gen>=2)return regionSites(seed,regionFor(cx,gen),regionFor(cy,gen),gen).find(q=>q.cx===cx&&q.cy===cy)??null;
 if(cx===1&&cy===0)return {id:'1,0',kind:'village',name:'Willowcross',x:22.5,y:3.5};
 if(cx===0&&cy===1)return {id:'0,1',kind:'farm',name:'Alderstead',x:3.5,y:22.5};
 if(cx===0&&cy===0||hash(seed,cx,cy,9)>.12)return null;
 const x=cx*SIDE+5+Math.floor(hash(seed,cx,cy,10)*6),y=cy*SIDE+5+Math.floor(hash(seed,cx,cy,11)*6);
 if(!['grass','forest','sand'].includes(terrain(seed,x,y)))return null;
 const r=hash(seed,cx,cy,12),kind=r<.12?'city':r<.30?'town':r<.69?'village':'farm';
 return {id:cellKey(cx,cy),name:adj[Math.floor(hash(seed,cx,cy,13)*8)]+noun[Math.floor(hash(seed,cx,cy,14)*8)].toLowerCase(),kind,x:x+.5,y:y+.5};
}
// Patch fields are continuous in world coordinates, not tied to simulation
// chunks. Their independent scales give groves, thickets and outcrops
// different shapes, with a little tile-level variation at their edges.
const resourcePatchCache=new Map();
function resourcePatch(seed,x,y,t,r,gen,rich){
 let node=null;
 const woods=t==='forest'||t==='grass';
 if((t==='hill'||t==='forest')&&r>.997)node='spring';
 else if((t==='hill'||t==='sand'||t==='grass'||t==='peak')&&
  mapNoise(seed,x,y,4,456,gen)+(r-.5)*(gen>=4?.04:.08)>(gen>=4?
   (t==='hill'||t==='peak'?.68:.74):(t==='hill'||t==='peak'?.76:.83)))node='stone';
 else if(woods){
  // The broad woodland field groups stands into forests; the smaller
  // field breaks up the canopy into distinct groves and clearings.
  const canopy=mapNoise(seed,x,y,20,452,gen);
  const stand=mapNoise(seed,x,y,3.6,453,gen)+(r-.5)*(gen>=4?.04:.10);
  if(stand>(gen>=4?(t==='forest'?.665:.725):(t==='forest'?.74:.85))-.26*(canopy-.5))node='tree';
  else if(t==='forest'||canopy>.49){
   // Independent small pockets give groves understory without creating
   // large continuous shrub fields. Favor forest and tree-cluster edges.
   const understory=mapNoise(seed,x,y,2.25,454,gen)+(r-.5)*(gen>=4?.02:.05);
   if(understory>(gen>=4?(t==='forest'?.65:.682):(t==='forest'?.72:.80))-.12*(stand-.5))node='bush';
  }
  // Fill more of the edges of existing forest groves, not grassland,
  // roads, or tiles already carrying an understory plant.
  if(!node&&rich&&t==='forest'&&stand>(gen>=4?.620:.695)-.26*(canopy-.5))node='tree';
 }
 return node;
}
export function baseNode(seed,x,y,gen=1,rich=false){
 if(typeof seed==='object'){
  rich=seed.resourceRich===1;
  const a=atlasHere(seed,x,y);
  if(a)return atlasDepth(a,x,y)<ATLAS_COAST?null:baseNode(a.seed,x-a.dx,y-a.dy,a.gen,rich);
  gen=seed.settlementGen;seed=seed.seed;
 }
 if(!(gen>=3))return resourceBaseNode(seed,x,y,gen,rich);
 // The distribution is immutable. A bounded cache avoids rerunning regional
 // site lookup and terrain noise for the same tiles on each worker query.
 const key=seed+'/'+gen+'/'+Number(rich)+'/'+cellKey(x,y),found=resourcePatchCache.get(key);
 if(found!==undefined)return found;
 const node=resourceBaseNode(seed,x,y,gen,rich);
 if(resourcePatchCache.size>=24576)resourcePatchCache.clear();
 resourcePatchCache.set(key,node);return node;
}
function resourceBaseNode(seed,x,y,gen,rich){
 const t=terrain(seed,x,y,gen),[cx,cy]=chunkAt(x,y),q=sitesFor(seed,cx,cy,gen),r=hash(seed,x,y,15);
 if(q&&distance(q,{x:x+.5,y:y+.5})<4)return null;
 if(x>=-2&&x<=2&&y>=-2&&y<=2)return null;
 const origin=x>=-6&&x<=7&&y>=-6&&y<=7, key=cellKey(x,y);
 if(origin){
  if(['3,1','4,-1','-4,1','-5,2','-3,-3','3,-4'].includes(key))return 'tree';
  if(['-3,1','4,2','-3,4','3,3','-2,-5'].includes(key))return 'bush';
  if(key==='2,4'||key==='2,5')return 'spring';
  if(['4,3','4,4','3,4','-5,-3'].includes(key))return 'stone';
  if(Math.abs(x)<=4&&Math.abs(y)<=4)return null;
 }
 if(gen>=3)return resourcePatch(seed,x,y,t,r,gen,rich);
 if(t==='forest'&&r<.26||t==='grass'&&r<.071)return 'tree';
 if((t==='forest'||t==='grass')&&r>.89)return 'bush';
 if((t==='hill'||t==='sand'||t==='grass')&&r>.83&&r<.865)return 'stone';
 if((t==='hill'||t==='forest')&&r>.997)return 'spring';
 return null;
}
function resourceNaturalPoint(s,x,y){
 const source=plateSource(s,x,y);
 return !source?[x,y]:Number.isFinite(source[0])?source:null;
}
const resourceRenewable=kind=>kind==='tree'||kind==='bush';
const richerNodeCapacity=(old,here)=>Math.ceil(old*(2.1+hash(here.seed,here.x,here.y,563)*1.5));
const richerStartingStock=(cap,here)=>Math.max(1,Math.min(cap-1,Math.ceil(cap*(.52+hash(here.seed,here.x,here.y,564)*.45))));
function migrateResourceRecord(s,k,n){
 if(!['tree','bush','sapling','stump','stone'].includes(n.kind))return n;
 const [x,y]=k.split(',').map(Number);
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y))return n;
 const stock=resourceNodeAt(s,x,y,{raw:true}),here=realmLocalCoordinates(s,x,y);
 if(!stock)return n;
 // Keep effective stock and the existing ripening deadline. Stumps and
 // saplings retain their own maturity clocks rather than receiving stock.
 const out={...n,cap:richerNodeCapacity(stock.cap,here)};
 if(stock.kind==='stump'||stock.kind==='sapling')return out;
 if(n.kind==='stump'){out.kind='tree';delete out.regrows;delete out.fellAt;delete out.fallX;delete out.fallY;}
 out.amount=stock.amount;
 if(resourceRenewable(stock.kind)){
  out.growAt=stock.growAt;out.growEvery=stock.growEvery;
  if(stock.kind==='bush')out.fiberReserve=stock.fiberReserve;
 }
 return out;
}
export function enableBountifulResources(s){
 if(s.settlementGen<3||s.resourceRich===1)return false;
 for(const [k,n] of Object.entries(s.nodes??{}))s.nodes[k]=migrateResourceRecord(s,k,n);
 s.resourceRichSince=s.time;s.resourceRich=1;s.mapRevision=(s.mapRevision??0)+1;return true;
}
const resourceMature=(s,n)=>n?.kind==='stump'&&n.regrows===true&&Number.isFinite(n.ready)&&n.ready<=s.time;
const bushStock=(stock,reserve=null)=>{
 const fiberReserve=reserve??Math.max(1,Math.floor(stock.amount*.4));
 const fiber=Math.min(stock.amount,fiberReserve);
 return {...stock,fiberReserve,fiber,food:stock.amount-fiber};
};
// Grass occupies naturally empty ground, without replacing forage, trees
// or ore. Uncut clumps are generated from the realm seed, not stored.
function meadowGrassAt(s,x,y,point){
 if(!(s.settlementGen>=3)||!point||Math.abs(x)<=2&&Math.abs(y)<=2)return false;
 const here=realmLocalCoordinates(s,...point),r=hash(here.seed,here.x,here.y,6152);
 if(r>=.16)return false;
 const t=terrain(s,x,y);
 return t==='grass'||(t==='forest'||t==='hill')&&r<.055;
}
export const GRASS_FLOOD_TIME=DAY/6;
const meadowPosition=(s,x,y,saved,point)=>({x:x+.5,y:y+.5});
function grassWetAt(s,x,y){
 const key=cellKey(x,y);
 return (s.voxelWater?.[key]??0)>0||(s.waterFeeds?.[key]??0)>0||waterTile(terrain(s,x,y));
}
function grassRoadAt(s,x,y){return !!(roadAt(s,x,y)||s.footpaths?.[cellKey(x,y)]||s.roadTypes?.[cellKey(x,y)]);}
function grassClearGround(s,x,y,pos){return !grassWetAt(s,x,y)&&!grassRoadAt(s,x,y)&&!resourceSetback(s,x,y,pos);}
function grassFoundAt(s,x,y,point,saved){
 if(saved)return saved.kind==='grass';
 return meadowGrassAt(s,x,y,point)&&!baseNode(s,...point);
}
export function syncGrassWater(s,x,y){
 if(!(s.settlementGen>=3))return;
 const key=cellKey(x,y),existing=s.grassFlood?.[key];
 if(Number.isFinite(existing)){
  if(!grassWetAt(s,x,y)){delete s.grassFlood[key];s.mapRevision=(s.mapRevision??0)+1;}
  return;
 }
 const saved=s.nodes?.[key],point=saved?[x,y]:resourceNaturalPoint(s,x,y);
 if(!grassFoundAt(s,x,y,point,saved)||!grassWetAt(s,x,y)||grassRoadAt(s,x,y)||
    resourceSetback(s,x,y,meadowPosition(s,x,y,saved,point)))return;
 (s.grassFlood??={})[key]=realmCalendarTime(s);
 s.mapRevision=(s.mapRevision??0)+1;
}
function grassStockAt(s,saved,cap){
 const now=realmCalendarTime(s),growth=saved?.growthEnd,start=saved?.growthStart??growth;
 if(!Number.isFinite(growth)||now>=growth)return cap;
 const age=Math.max(0,Math.min(1,(now-start)/(growth-start+1e-8))),prior=saved?.amount??cap;
 return Math.min(cap,prior+Math.floor((cap-prior)*age));
}
export function updateMeadowGrass(s){
 if(!(s.settlementGen>=3)||(s.grassCheckAt??0)>s.time)return;
 s.grassCheckAt=s.time+.85;
 // Convert only clumps that were fully depleted when this save resumed.
 // Partially harvested or already recovered clumps keep their stock.
 if(s.grassClearVersion!==1){
  s.grassClearVersion=1;
  let cleared=false;
  for(const [key,n] of Object.entries(s.nodes??{})){
   if(n.kind!=='grass'||n.amount!==0||grassStockAt(s,n,n.cap??2)>0)continue;
   s.nodes[key]={kind:'clear',ready:0};
   if(s.grassFlood)delete s.grassFlood[key];
   cleared=true;
  }
  if(cleared)s.mapRevision=(s.mapRevision??0)+1;
 }
 // Reconcile sparse standing water after loading old saves, annexing
 // and shifting terrain. Active flow records dry/wet transitions directly.
 if((s.grassSurveyAt??0)<=s.time){
  s.grassSurveyAt=s.time+10;
  for(const bank of [s.voxelWater,s.waterFeeds])for(const key in bank){
   if(!(bank[key]>0)||Number.isFinite(s.grassFlood?.[key]))continue;
   const [x,y]=key.split(',').map(Number);syncGrassWater(s,x,y);
  }
 }
 const now=realmCalendarTime(s);let changed=false;
 for(const key in s.grassFlood){
  const [x,y]=key.split(',').map(Number),saved=s.nodes?.[key];
  if(!grassWetAt(s,x,y)||grassRoadAt(s,x,y)||saved&&saved.kind!=='grass'){
   delete s.grassFlood[key];changed=true;continue;
  }
  if(now-s.grassFlood[key]+1e-8<GRASS_FLOOD_TIME)continue;
  // A long flood kills the roots, including already-clipped grass.
  (s.nodes??={})[key]={kind:'clear',ready:0};
  delete s.grassFlood[key];changed=true;
 }
 if(changed)s.mapRevision=(s.mapRevision??0)+1;
}
export function resourceAt(s,x,y){
 const changed=s.nodes?.[cellKey(x,y)];
 if(changed)return resourceMature(s,changed)?'tree':changed.kind;
 const source=plateSource(s,x,y);
 const point=source?(Number.isFinite(source[0])?source:null):[x,y];
 return point?(baseNode(s,...point)??(meadowGrassAt(s,x,y,point)?'grass':null)):null;
}
// Effective stock is evaluated from its saved clock; fog, render watches and
// travel do not advance it, and unharvested terrain takes no save space.
const resourceClimateCache=new WeakMap();
export function resourceGrowthInterval(s,kind){
 let q=resourceClimateCache.get(s);
 if(!q||q.time!==s.time||q.options!==s.options||q.anchor!==s.seasonAnchor){
  q={time:s.time,options:s.options,anchor:s.seasonAnchor,
   speed:realmOption(s,'resourceRegrow')*realmPlantWeather(s).regrow};
  resourceClimateCache.set(s,q);
 }
 return (kind==='tree'?48:32)/Math.max(.025,q.speed);
}
export function resourceNodeAt(s,x,y,{raw=false}={}){
 const saved=s.nodes?.[cellKey(x,y)];
 const point=saved?[x,y]:resourceNaturalPoint(s,x,y);
 if(!point)return null;
 const kind=saved?(resourceMature(s,saved)?'tree':saved.kind):(baseNode(s,...point)??(meadowGrassAt(s,x,y,point)?'grass':null));
 if(!kind||kind==='clear')return null;
 const position=meadowPosition(s,x,y,saved,point);
 if(kind==='grass'){
  if(!grassClearGround(s,x,y,position))return null;
  const here=realmLocalCoordinates(s,...point);
  const cap=saved?.cap??(2+Math.floor(hash(here.seed,here.x,here.y,6153)*3));
  const amount=grassStockAt(s,saved,cap);
  return {...position,kind,cap,amount,form:.54+.46*amount/cap};
 }

 if(!raw&&(resourceSetback(s,x,y)||kind==='tree'&&roadAt(s,x,y)))return null;
 const here=realmLocalCoordinates(s,...point),variety=hash(here.seed,here.x,here.y,459);
 const species=floraFor(s,...point,kind,saved),plant=species?{species}:{};
 const stamped=Number.isSafeInteger(saved?.cap)&&saved.cap>0;
 const legacyCap=stamped?saved.cap:kind==='tree'?4+Math.floor(variety*5):
  kind==='bush'?3+Math.floor(variety*4):kind==='stone'?2+Math.floor(variety*9):0;
 const rich=s.resourceRich===1,cap=rich&&!stamped&&legacyCap>0?richerNodeCapacity(legacyCap,here):legacyCap;
 if(kind==='spring'&&rich)return {...saved,kind,cap:waterCapacity(s,x,y),amount:waterAt(s,x,y),ready:0};
 if(!resourceRenewable(kind)){
  const seedAmount=rich&&!saved&&kind==='stone'?richerStartingStock(cap,here):cap;
  const amount=Math.min(cap,Math.max(0,saved?.amount??(kind==='stone'&&!(saved?.ready>s.time)?seedAmount:0)));
  return {...saved,...plant,kind,cap,amount,ready:saved?.ready??0};
 }
 const grewFromStump=resourceMature(s,saved);
 const growEvery=grewFromStump?resourceGrowthInterval(s,kind):
  Number.isFinite(saved?.growEvery)&&saved.growEvery>0?saved.growEvery:resourceGrowthInterval(s,kind);
 const initial=grewFromStump?1:saved?.amount??(saved?cap:rich?richerStartingStock(cap,here):Math.ceil(cap*(.42+variety*.44)));
 const seedTime=rich&&!saved?(atlasHere(s,x,y)?.resourceRichSince??s.resourceRichSince??0):0;
 let amount=Math.max(0,Math.min(cap,initial)),growAt=grewFromStump?saved.ready+growEvery:
  Number.isFinite(saved?.growAt)?saved.growAt:seedTime+growEvery;
 const reserve=kind==='bush'&&Number.isSafeInteger(saved?.fiberReserve)&&saved.fiberReserve>0?
  Math.min(cap,saved.fiberReserve):null;
 const stock=(ready=0)=>kind==='bush'?bushStock({...plant,kind,cap,amount,ready,growAt,growEvery},reserve):
  {...plant,kind,cap,amount,ready,growAt,growEvery};
 if(saved?.ready>s.time&&!grewFromStump){amount=0;return stock(saved.ready);}
 // Once stripped of fruit, the stems remain available but cannot regrow fruit.
 // Reserve is fixed on the first pick, so the stage survives reload and annexes.
 if(reserve!==null&&amount<=reserve)return stock();
 if(amount<cap&&s.time>=growAt){
  const growth=Math.min(cap-amount,1+Math.floor((s.time-growAt)/growEvery));
  amount+=growth;growAt+=growth*growEvery;
 }
 // Don't bank elapsed time while already full. The next harvest starts a
 // new interval, whereas taking from a partially filled node retains it.
 if(amount>=cap)growAt=s.time+growEvery;
 return stock();
}
export const RESOURCE_VERGE=[[0,0],[1,0],[0,1],[-1,0],[0,-1]];
// A simulation slice reuses a geometric index instead of scanning the entire
// world for each collision probe. Rendering/network snapshots remain plain data.
const buildingLookups=new WeakMap(),LOT_GRID=8;
export function beginBuildingQueries(s){buildingLookups.set(s,{bins:null});}
export function endBuildingQueries(s){buildingLookups.delete(s);}
export function resetBuildingQueries(s){const q=buildingLookups.get(s);if(q)q.bins=null;}
function indexLots(s,q){
 const bins=new Map();let order=0;
 for(const b of Object.values(s.buildings??{})){
  const span=b.radius*1.1+1,maxX=Math.floor((b.x+span)/LOT_GRID),maxY=Math.floor((b.y+span)/LOT_GRID),row={b,order:order++};
  for(let y=Math.floor((b.y-span)/LOT_GRID);y<=maxY;y++)for(let x=Math.floor((b.x-span)/LOT_GRID);x<=maxX;x++){
   const key=cellKey(x,y);let bucket=bins.get(key);
   if(!bucket)bins.set(key,bucket=[]);bucket.push(row);
  }
 }
 q.bins=bins;
}
const LOT_EMPTY=[];
export function nearbyBuildings(s,x,y,pad=0){
 const q=buildingLookups.get(s);if(!q)return Object.values(s.buildings??{});
 if(!q.bins)indexLots(s,q);
 const l=Math.floor((x-pad)/LOT_GRID),r=Math.floor((x+pad)/LOT_GRID),t=Math.floor((y-pad)/LOT_GRID),b=Math.floor((y+pad)/LOT_GRID);
 if(l===r&&t===b){
  const bucket=q.bins.get(cellKey(l,t));
  if(!bucket)return LOT_EMPTY;
  return bucket.lots??=bucket.map(row=>row.b);
 }
 const seen=new Set(),all=[];
 for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)for(const row of q.bins.get(cellKey(i,j))??LOT_EMPTY){
  if(!seen.has(row)){seen.add(row);all.push(row);}
 }
 return all.sort((a,b)=>a.order-b.order).map(row=>row.b);
}
export function resourceSetback(s,x,y){
 if(!s.directed||s.settlementGen<3)return false;
 for(const [dx,dy] of RESOURCE_VERGE)if(roadAt(s,x+dx,y+dy))return true;
 for(const b of nearbyBuildings(s,x+.5,y+.5)){
  if(b.hp<=0)continue;
  const r=b.radius*(Number.isFinite(b.angle)?1.09:1)+.85;
  if((b.x-x-.5)**2+(b.y-y-.5)**2<r*r)return true;
 }
 return false;
}
export function nodeAt(s,x,y){
 const kind=resourceAt(s,x,y);
 if(!kind||kind==='clear')return kind;
 if(kind==='grass')return grassClearGround(s,x,y,meadowPosition(s,x,y))?'grass':null;
 if(resourceSetback(s,x,y))return null;
 return kind==='tree'&&roadAt(s,x,y)?null:kind;
}
export function nearSites(seed,x,y,r=5,gen=1){
 if(typeof seed==='object'){
  const host=seed,[cx,cy]=chunkAt(x,y);
  const native=nearSites(host.seed,x,y,r,host.settlementGen),front=host.frontier?.sites??{};
  const out=native.filter(q=>!Object.hasOwn(front,q.id)&&!atlasHere(host,q.x,q.y));
  for(const q of Object.values(front))if(Math.abs(q.cx-cx)<=r&&Math.abs(q.cy-cy)<=r&&!atlasHere(host,q.x,q.y))out.push(q);
  for(const a of host.atlas??[]){
   if((cx+1+r)*SIDE<=a.l||(cx-r)*SIDE>=a.r||(cy+1+r)*SIDE<=a.t||(cy-r)*SIDE>=a.b)continue;
   for(const q of nearSites(a.seed,x-a.dx,y-a.dy,r,a.gen)){
    const converted=atlasSite(a,q);if(converted)out.push(converted);
   }
  }
  return out.sort((a,b)=>distance(a,{x,y})-distance(b,{x,y})||a.id.localeCompare(b.id));
 }
 const [cx,cy]=chunkAt(x,y),out=[];
 if(gen>=2){
  for(let j=regionFor(cy-r,gen);j<=regionFor(cy+r,gen);j++)
   for(let i=regionFor(cx-r,gen);i<=regionFor(cx+r,gen);i++)
    for(const q of regionSites(seed,i,j,gen))if(Math.abs(q.cx-cx)<=r&&Math.abs(q.cy-cy)<=r)out.push(q);
 }else for(let j=cy-r;j<=cy+r;j++)for(let i=cx-r;i<=cx+r;i++){const q=sitesFor(seed,i,j);if(q)out.push(q);}
 return out.sort((a,b)=>distance(a,{x,y})-distance(b,{x,y})||a.id.localeCompare(b.id));
}
export function costTile(seed,x,y){
 const t=terrain(seed,x,y);
 return {grass:1,forest:1.1,sand:1.12,hill:1.28,peak:1.85,river:1.65,ocean:2.7}[t];
}
const roadsCache=new Map(),segmentCache=new Map(),edgeCandidates=new Map(),roadTierCache=new WeakMap(),roadLinkCache=new WeakMap();
const isHub=p=>p.kind==='town'||p.kind==='city';
function connectedSettlements(seed,q){
 const id=seed+'/'+q.id;if(edgeCandidates.has(id))return edgeCandidates.get(id);
 const region=nearSites(seed,q.x,q.y,isHub(q)?4:2).filter(z=>z.id!==q.id);
 const peers=region.slice(0,2);
 if(isHub(q))for(const p of region.filter(isHub).slice(0,2))if(!peers.some(a=>a.id===p.id))peers.push(p);
 if(edgeCandidates.size>=1500)edgeCandidates.delete(edgeCandidates.keys().next().value);
 edgeCandidates.set(id,peers);return peers;
}
export function trail(a,b){
 let x=Math.floor(a.x),y=Math.floor(a.y),ex=Math.floor(b.x),ey=Math.floor(b.y);
 const dx=Math.abs(ex-x),dy=Math.abs(ey-y),sx=Math.sign(ex-x),sy=Math.sign(ey-y);
 let err=dx-dy;const path=[];
 for(let i=0;i<=dx+dy;i++){
  path.push({x,y});if(x===ex&&y===ey)break;
  const e=err*2;if(e> -dy){err-=dy;x+=sx;}if(e<dx){err+=dx;y+=sy;}
 }
 return path;
}
// Sample a continuous spline, then rasterize every short segment so tile and fog topology stay continuous.
export function curvingTrail(points){
 const out=[];
 for(let i=0;i+1<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const count=Math.max(4,Math.ceil(distance(b,c)*2.3));let prior=b;
  for(let j=1;j<=count;j++){
   const t=j/count,t2=t*t,t3=t2*t;
   const axis=(u,v,w,z)=>.5*((2*v)+(-u+w)*t+(2*u-5*v+4*w-z)*t2+(-u+3*v-3*w+z)*t3);
   const p={x:axis(a.x,b.x,c.x,d.x),y:axis(a.y,b.y,c.y,d.y)};
   for(const cell of trail(prior,p))if(out.at(-1)?.x!==cell.x||out.at(-1)?.y!==cell.y)out.push(cell);
   prior=p;
  }
 }
 return out.filter((cell,i)=>i===0||i+1>=out.length||out[i-1].x!==out[i+1].x||out[i-1].y!==out[i+1].y);
}
function regionalLandScreen(surface,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(!d)return true;
 for(const bow of [0,1,-1,2,-2]){
  let water=0,pass=true;
  const count=Math.ceil(d/18),swing=Math.min(245,d*.23)*bow*.6;
  for(let i=0;i<=count;i++){
   const t=i/count,shift=Math.sin(Math.PI*t)*swing;
   const k=surface(Math.floor(a.x+dx*t-dy/d*shift),Math.floor(a.y+dy*t+dx/d*shift));
   water=k==='ocean'?water+1:0;
   if(k==='peak'||water>1){pass=false;break;}
  }
  if(pass)return true;
 }
 return false;
}
// A corridor is tested tile-by-tile after cheap sparse screening. The
// fallback searches a bounded coarse grid and only accepts an adjacent,
// continuous traced road with no peaks or long open-sea bridges.
function surveyWideRoad(surface,start,end,limit=520,sea=8){
 const n=Math.hypot(end.x-start.x,end.y-start.y);
 if(n<.65||n>8500)return [];
 const a={x:Math.floor(start.x),y:Math.floor(start.y)},b={x:Math.floor(end.x),y:Math.floor(end.y)};
 const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1,take=(f,bow)=>({x:a.x+x*f-y/d*bow,y:a.y+y*f+x/d*bow});
 const check=points=>{
  let wet=0,crossing=0;
  for(const t of points){
   const k=surface(t.x,t.y);
   wet=k==='ocean'?wet+1:0;crossing=waterTile(k)?crossing+1:0;
   if(k==='peak'||wet>sea||crossing>24)return false;
  }
  return true;
 };
 const bends=[0,Math.min(42,d*.05),Math.min(110,d*.16),Math.min(210,d*.24)];
 for(const offset of bends.flatMap(q=>q?[q,-q]:[0])){
  const mid1=take(.3,offset),mid2=take(.68,offset*.75);
  // For long corridors, test far-apart samples before rasterizing thousands
  // of cells. The full polyline is still validated at one-tile precision.
  if(n>180&&(!regionalLandScreen(surface,a,mid1)||!regionalLandScreen(surface,mid1,mid2)||!regionalLandScreen(surface,mid2,b)))continue;
  const path=offset?[...trail(a,mid1),...trail(mid1,mid2).slice(1),...trail(mid2,b).slice(1)]:trail(a,b);
  if(check(path))return path;
 }
 const stride=24,pad=320,minX=Math.min(a.x,b.x)-pad,maxX=Math.max(a.x,b.x)+pad,minY=Math.min(a.y,b.y)-pad,maxY=Math.max(a.y,b.y)+pad;
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),cost=new Map([[cellKey(a.x,a.y),0]]),queue=[{...a,g:0,f:dist(a,b),prev:null}];
 const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
 const water=int=>surface(int.x,int.y)==='ocean';
 for(let i=0;i<limit&&queue.length;i++){
  // Insertion order breaks ties consistently; the frontier stays bounded.
  let best=0;for(let j=1;j<queue.length;j++)if(queue[j].f<queue[best].f)best=j;
  const q=queue.splice(best,1)[0];if(q.g!==cost.get(cellKey(q.x,q.y)))continue;
  if(dist(q,b)<stride*1.75&&check(trail(q,b))){
   const legs=[b];for(let at=q;at;at=at.prev)legs.push(at);legs.reverse();
   const path=legs.flatMap((v,j)=>j?trail(legs[j-1],v).slice(1):[a]);
   // Ensure a bridge's longest section cannot accidentally straddle two legs.
   if(check(path))return path;
  }
  for(const [dx,dy] of directions){
   const p={x:q.x+dx*stride,y:q.y+dy*stride};
   if(p.x<minX||p.x>maxX||p.y<minY||p.y>maxY||water(p))continue;
   const k=cellKey(p.x,p.y),g=q.g+dist(q,p);
   if(g>=(cost.get(k)??Infinity)||!check(trail(q,p)))continue;
   cost.set(k,g);queue.push({...p,g,f:g+1.16*dist(p,b),prev:q});
  }
 }
 return [];
}
// Real diplomacy roads are surveyed against the current map. Construction
// must lay new dry tiles; the survey can use a bridge that's already built.
export function surveySettlementConnector(s,a,b,open){
 if(distance(a,b)>620||!sameRealmLand(s,a,b))return [];
 const path=surveyWideRoad((x,y)=>open(x,y)?'grass':'peak',a,b,180,0);
 return path.length<=780?path:[];
}
function regionalLine(seed,a,b,gen=2){
 const key=gen+'/'+seed+'/'+[a.id,b.id].sort().join(';');
 if(regionalStrokeCache.has(key))return regionalStrokeCache.get(key);
 const [first,last]=[a,b].sort((i,j)=>i.id.localeCompare(j.id));
 const dx=last.x-first.x,dy=last.y-first.y,n=Math.hypot(dx,dy),side=(gen>=4?perlinField(seed,(first.x+last.x)/2,(first.y+last.y)/2,180,411):hash(seed,a.cx,b.cy,411))>.5?1:-1;
 const way=(f,h)=>({x:first.x+dx*f-dy/n*h,y:first.y+dy*f+dx/n*h});
 let out=gen>=6?surveyWideRoad((x,y)=>terrain(seed,x,y,gen),first,last):[];
 const bow=gen>=3?Math.min(n*.045,36):8;
 for(const w of gen>=6?[]:[side*bow,-side*bow,0,19,-19,34,-34,47,-47,...(gen>=3?[64,-64,82,-82]:[])]){
  const mid1=way(.27,w),mid2=way(.66,w*.65);
  const line=gen>=3?curvingTrail([first,mid1,mid2,last]):[...trail(first,mid1),...trail(mid1,mid2).slice(1),...trail(mid2,last).slice(1)];
  let wet=0,longest=0;
  for(const p of line){wet=terrain(seed,p.x,p.y,gen)==='ocean'?wet+1:0;longest=Math.max(longest,wet);if(longest>(gen>=3?8:0))break;}
  if(longest<=(gen>=3?8:0)){out=line;break;}
 }
 if(regionalStrokeCache.size>=330)regionalStrokeCache.delete(regionalStrokeCache.keys().next().value);
 const chunks=new Map();
 for(let i=0;i<out.length;i++){
  const u=out[i],k=cellKey(...chunkAt(u.x,u.y));
  if(!chunks.has(k))chunks.set(k,[]);
  chunks.get(k).push({u,before:out[i-1],after:out[i+1]});
 }
 regionalStrokeCache.set(key,chunks);return chunks;
}
function regionalRoads(seed,cx,cy,gen=2){
 const id=gen+'/'+seed+'/'+cellKey(cx,cy);if(regionalRoadCache.has(id))return regionalRoadCache.get(id);
 const points=new Map(),tiers=new Map(),links=new Map(),rx=regionFor(cx,gen),ry=regionFor(cy,gen);
 const padding=gen>=6?20:gen>=3?6:3;
 const seen=new Set();
 const add=(a,b,isHighway)=>{
  if(!a||!b||a.id===b.id||cx<Math.min(a.cx,b.cx)-padding||cx>Math.max(a.cx,b.cx)+padding||
      cy<Math.min(a.cy,b.cy)-padding||cy>Math.max(a.cy,b.cy)+padding)return;
  const trace=[a.id,b.id].sort().join('/');if(seen.has(trace))return;seen.add(trace);
  const line=regionalLine(seed,a,b,gen).get(cellKey(cx,cy))??[];
  for(const {u,before,after} of line){
   const id=cellKey(u.x,u.y);noteLinkBits(links,id,u,before,after);if(tiers.get(id)==='major')continue;
   tiers.set(id,isHighway?'major':'town');points.set(id,waterTile(terrain(seed,u.x,u.y,gen))?(isHighway&&gen>=3&&terrain(seed,u.x,u.y,gen)==='river'?'stone':'wood'):isHighway?'stone':'dirt');
  }
 };
 for(let y=ry-2;y<=ry+2;y++)for(let x=rx-2;x<=rx+2;x++){
  const here=regionSites(seed,x,y,gen),hub=here.find(q=>q.role==='hub');
  if(hub){
   for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    const peer=regionSites(seed,x+dx,y+dy,gen).find(q=>q.role==='hub');
    if(peer&&Math.hypot(peer.cx-hub.cx,peer.cy-hub.cy)<=(gen>=3?145*realmSettlementSpacing(gen):24))add(hub,peer,true);
   }
  }
  for(const q of here.filter(a=>a!==hub)){
   if(hub)add(q,hub,false);
   else{
    const peer=nearSites(seed,q.x,q.y,gen>=3?135*realmSettlementSpacing(gen):19,gen).find(a=>a.id!==q.id&&a.role==='hub');
    if(peer)add(q,peer,false);
   }
  }
 }
 if(regionalRoadCache.size>=550)regionalRoadCache.delete(regionalRoadCache.keys().next().value);
 regionalRoadCache.set(id,points);roadTierCache.set(points,tiers);roadLinkCache.set(points,links);return points;
}
const annexRoads=new WeakMap();
export function existingRoads(seed,cx,cy,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,cx*SIDE,cy*SIDE);
  if(a){
   const memo=annexRoads.get(a)??new Map();annexRoads.set(a,memo);
   const key=cellKey(cx,cy);if(memo.has(key))return memo.get(key);
   const original=existingRoads(a.seed,cx-a.dx/SIDE,cy-a.dy/SIDE,a.gen),points=new Map(),tiers=new Map(),links=new Map();
   for(const [id,kind] of original){
    const [ix,iy]=id.split(',').map(Number),x=ix+a.dx,y=iy+a.dy;
    if(atlasDepth(a,x,y)<ATLAS_COAST)continue;
    const k=cellKey(x,y);points.set(k,kind);tiers.set(k,roadTierCache.get(original)?.get(id));
    const bits=roadLinkCache.get(original)?.get(id)??0;
    links.set(k,bits&roadSteps.reduce((mask,[u,v],i)=>mask|(atlasDepth(a,x+u,y+v)>=ATLAS_COAST?1<<i:0),0));
   }
   if(memo.size>=120)memo.delete(memo.keys().next().value);
   memo.set(key,points);roadTierCache.set(points,tiers);roadLinkCache.set(points,links);
   return points;
  }
  gen=seed.settlementGen;seed=seed.seed;
 }
 if(gen>=2)return regionalRoads(seed,cx,cy,gen);
 const id=seed+'/'+cellKey(cx,cy);if(roadsCache.has(id))return roadsCache.get(id);
 const pts=new Map(),tiers=new Map(),links=new Map(),seen=new Set();
 for(let j=cy-5;j<=cy+5;j++)for(let i=cx-5;i<=cx+5;i++){
  const q=sitesFor(seed,i,j);if(!q)continue;
  for(const p of connectedSettlements(seed,q)){
   const k=[q.id,p.id].sort().join(';');if(seen.has(k))continue;seen.add(k);
   const edge=seed+'/'+k;
   let line=segmentCache.get(edge);
   if(!line){
    const getLine=()=>[q,p].sort((a,b)=>a.id.localeCompare(b.id));
    const [begin,end]=getLine(),direct=trail(begin,end),dry=l=>l.every(z=>terrain(seed,z.x,z.y)!=='ocean');
    const dx=end.x-begin.x,dy=end.y-begin.y,d=Math.max(1,Math.hypot(dx,dy));
    const major=isHub(begin)&&isHub(end);
    const bend=(hash(seed,Math.floor(begin.x),Math.floor(end.y),312)>.5?1:-1)*Math.min(major?5:3,d*.16);
    const leg=(f,n)=>({x:begin.x+dx*f-dy/d*n,y:begin.y+dy*f+dx/d*n});
    const poly=(a,b)=>[...trail(begin,a),...trail(a,b).slice(1),...trail(b,end).slice(1)];
    const curved=poly(leg(.32,bend),leg(.72,bend*.68));
    line=dry(curved)?curved:dry(direct)?direct:[];
    if(!line.length){
     for(const n of [5,-5,10,-10,16,-16]){
      const option=poly(leg(.30,n),leg(.68,n));
      if(dry(option)){line=option;break;}
     }
    }
    if(segmentCache.size>2200)segmentCache.delete(segmentCache.keys().next().value);
    segmentCache.set(edge,line);
   }
   const level=isHub(q)&&isHub(p)?'major':'town';
   for(let i=0;i<line.length;i++){
    const z=line[i];if(Math.floor(z.x/SIDE)!==cx||Math.floor(z.y/SIDE)!==cy)continue;
    const id=cellKey(z.x,z.y);noteLinkBits(links,id,z,line[i-1],line[i+1]);if(tiers.get(id)==='major')continue;
    tiers.set(id,level);pts.set(id,terrain(seed,z.x,z.y)==='river'?'wood':level==='major'?'stone':'dirt');
   }
  }
 }
 if(roadsCache.size>512)roadsCache.delete(roadsCache.keys().next().value);
 roadsCache.set(id,pts);roadTierCache.set(pts,tiers);roadLinkCache.set(pts,links);return pts;
}
function nativeRoad(s,x,y){
 const source=plateSource(s,x,y);
 if(source){[x,y]=source;if(!Number.isFinite(x))return null;}
 const roads=existingRoads(s,...chunkAt(x,y));
 return roads.size?{roads,key:cellKey(x,y),x,y}:null;
}
export function roadAt(s,x,y){
 const k=cellKey(x,y),built=s.roads[k];if(built)return built;
 const row=nativeRoad(s,x,y);return row?.roads.get(row.key)??null;
}
export const STREET_WIDTH=Object.freeze({major:.82,town:.53,home:.28,foot:.12});
export function roadTier(s,x,y){
 const k=cellKey(x,y),own=s.roadTypes?.[k];if(own)return own;
 if(s.roads[k])return 'town';
 const row=nativeRoad(s,x,y);
 return (row&&roadTierCache.get(row.roads)?.get(row.key))??(s.footpaths?.[k]?'foot':null);
}
const roadTopology=new WeakMap();
const roadSteps=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
const linkBit=(dx,dy)=>{const i=roadSteps.findIndex(p=>p[0]===dx&&p[1]===dy);return i<0?0:1<<i;};
function noteLinkBits(links,id,a,b,c){
 let bits=links.get(id)??0;for(const q of [b,c])if(q)bits|=linkBit(q.x-a.x,q.y-a.y);links.set(id,bits);
}
export function addRoadLink(s,a,b){
 if(!a||!b)return;
 const bit=linkBit(b.x-a.x,b.y-a.y);if(!bit)return;
 const map=s.roadLinks??={},x=cellKey(a.x,a.y),y=cellKey(b.x,b.y);
 const beforeX=map[x]??0,beforeY=map[y]??0;
 map[x]=beforeX|bit;map[y]=beforeY|linkBit(a.x-b.x,a.y-b.y);
 if(map[x]!==beforeX||map[y]!==beforeY)roadTopology.set(s,(roadTopology.get(s)??0)+1);
}
export function roadLinked(s,x,y,u,v){
 const a=cellKey(x,y),b=cellKey(u,v),dx=u-x,dy=v-y,bit=linkBit(dx,dy),opp=linkBit(-dx,-dy);
 if(!bit)return false;
 if(s.footpaths?.[a]||s.footpaths?.[b])return !dx||!dy;
 if((s.roadLinks?.[a]??0)&bit||(s.roadLinks?.[b]??0)&opp)return true;
 // Support player-laid dirt from older saves without accidentally connecting parallel, planned streets.
 if(s.roads[a]&&!s.roadTypes?.[a]||s.roads[b]&&!s.roadTypes?.[b])return true;
 const row=nativeRoad(s,x,y);
 if(!row)return false;
 const target=plateSource(s,u,v)??[u,v];
 return !!((roadLinkCache.get(row.roads)?.get(row.key)??0)&linkBit(target[0]-row.x,target[1]-row.y));
}
const planRoadAlignment=createRoadAlignment({
 version:s=>[s.settlementGen,s.seed,s.geology?.revision??0,s.atlas?.length??0,roadTopology.get(s)??0,!s.directed?s.mapRevision:0].join('/'),
 neighbours:(s,x,y)=>{
  if(!roadTier(s,x,y)||roadTier(s,x,y)==='foot')return [];
  const result=[];
  for(const [dx,dy] of roadSteps){
   const u=x+dx,v=y+dy,t=roadTier(s,u,v);
   if(t&&t!=='foot'&&roadLinked(s,x,y,u,v))result.push({x:u,y:v});
  }
  return result;
 }
});
export function roadGeometryAt(s,x,y){
 const tier=roadTier(s,x,y);
 if(tier==='foot')return {x:x+.5,y:y+.5,edges:roadSteps.filter(([dx,dy])=>roadTier(s,x+dx,y+dy)&&roadLinked(s,x,y,x+dx,y+dy))
  .map(([dx,dy])=>({dx,dy,x:x+.5+dx*.5,y:y+.5+dy*.5}))};
 return planRoadAlignment.at(s,x,y);
}
export function roadPace(s,x,y){
 const material=roadAt(s,x,y),tier=roadTier(s,x,y);
 if(!tier)return 0;
 const base={stone:1.28,wood:1.17,dirt:1.08}[material]??1.04;
 return base+({major:.22,town:.08,home:.01,foot:0}[tier]??0);
}
// A crossing is one level walking surface, even where an old save has
// different pier heights. Only the dry landing tiles carry an incline.
const bridgeTilesCache=new WeakMap(),BRIDGE_SPAN_LIMIT=512;
function bridgeCenter(s,m,x,y){
 const id=cellKey(x,y);
 if(m.raw.has(id))return m.raw.get(id);
 const kind=roadAt(s,x,y);
 if(!kind){m.raw.set(id,null);return null;}
 const bed=groundHeight(s,x+.5,y+.5),t=terrain(s,x,y),clearance=s.roadBridges?.[id];
 const built=Number.isFinite(clearance)&&clearance>0;
 const deck=(kind==='wood'||kind==='stone')&&(built||waterTile(t));
 const q={x,y,kind,deck,bed,built,clearance,t};
 m.raw.set(id,q);return q;
}
function bridgeNeighbours(s,m,q){
 const list=[];
 for(const [dx,dy] of roadSteps){
  const a=bridgeCenter(s,m,q.x+dx,q.y+dy);
  if(a&&roadLinked(s,q.x,q.y,a.x,a.y))list.push({dx,dy,spot:a});
 }
 return list;
}
function levelBridgeSpan(s,m,start){
 const key=cellKey(start.x,start.y);
 if(m.levels.has(key))return m.levels.get(key);
 const seen=new Set([key]),queue=[start];
 let floor=-Infinity,bank=Infinity;
 for(let i=0;i<queue.length;i++){
  const q=queue[i];
  // Commissioning recorded the water clearance in the save. Use that
  // fixed figure, not live water height, so waves cannot move the deck.
  const sea=tidalCell(s,q.x,q.y,q.t);
  const z=q.bed+(q.built?Math.max(.19,q.clearance-.04):.30);
  floor=Math.max(floor,z,sea?realmOption(s,'tideStrength')*.10+.12:-Infinity);
  for(const {spot:a} of bridgeNeighbours(s,m,q)){
   if(!a.deck){bank=Math.min(bank,a.bed);continue;}
   const k=cellKey(a.x,a.y);
   if(!seen.has(k)&&queue.length<BRIDGE_SPAN_LIMIT){seen.add(k);queue.push(a);}
  }
 }
 const z=Math.max(floor,Number.isFinite(bank)?bank+.035:-Infinity);
 // Normal routes are much shorter than this budget. For a huge imported
 // water-road lattice use the local deck fallback without caching a partial level.
 if(queue.length>=BRIDGE_SPAN_LIMIT){
  const q=start,sea=tidalCell(s,q.x,q.y,q.t);
  const local=Math.max(q.bed+.29,sea?realmOption(s,'tideStrength')*.10+.12:-Infinity);
  m.levels.set(key,local);return local;
 }
 for(const k of seen)m.levels.set(k,z);
 return z;
}
export const bridgeLaneWidth=tier=>Math.max(.82,STREET_WIDTH[tier]??.53);
export function roadBridgeAt(s,x,y){
 x=Math.floor(x);y=Math.floor(y);
 let memo=bridgeTilesCache.get(s);
 if(!memo||memo.rev!==s.mapRevision||memo.geo!==s.geology?.revision||memo.bridges!==s.roadBridges||memo.roads!==s.roads){
  memo={rev:s.mapRevision,geo:s.geology?.revision,bridges:s.roadBridges,roads:s.roads,rows:new Map(),raw:new Map(),levels:new Map(),near:new Map()};bridgeTilesCache.set(s,memo);
 }
 if(memo.rows.size>=8192){memo.rows.clear();memo.raw.clear();memo.levels.clear();memo.near.clear();}
 const id=cellKey(x,y);
 if(memo.rows.has(id))return memo.rows.get(id);
 const done=q=>{memo.rows.set(id,q);return q;};
 const a=bridgeCenter(s,memo,x,y);
 if(!a)return done(null);
 const neighbours=bridgeNeighbours(s,memo,a),incoming=neighbours.find(q=>q.spot.deck);
 if(!a.deck&&!incoming)return done(null);
 const shape=roadGeometryAt(s,x,y);
 const height=a.deck?levelBridgeSpan(s,memo,a):gradeGround(s,gradeSampler(s),shape.x,shape.y)+.026;
 const edges=neighbours.map(({dx,dy,spot:q})=>{
  const xy=shape.edges.find(o=>o.dx===dx&&o.dy===dy)??{x:(shape.x+x+.5+dx)*.5,y:(shape.y+y+.5+dy)*.5};
  return {dx,dy,x:xy.x,y:xy.y,deck:a.deck||q.deck,
   height:a.deck?(q.deck?(height+levelBridgeSpan(s,memo,q))*.5:height):
    q.deck?levelBridgeSpan(s,memo,q):gradeGround(s,gradeSampler(s),xy.x,xy.y)+.026};
 });
 return done({x:shape.x,y:shape.y,kind:a.deck?a.kind:incoming.spot.kind,height,deck:a.deck,width:bridgeLaneWidth(roadTier(s,x,y)),edges});
}
function bridgeSurfaceIn(q,x,y){
 if(!q)return null;
 const dx=x-q.x,dy=y-q.y,width=q.width*.5;
 let best=null;
 for(const e of q.edges){
  const ex=e.x-q.x,ey=e.y-q.y,l=ex*ex+ey*ey;if(l<1e-10)continue;
  const phase=(dx*ex+dy*ey)/l;
  const t=Math.max(0,Math.min(1,phase)),gap=(dx-t*ex)**2+(dy-t*ey)**2;
  const w=e.deck?width:width*.71;
  if(gap>(w+.025)**2)continue;
  if(!best||gap<best.gap)best={gap,height:q.height+t*(e.height-q.height),e,t};
 }
 if(best)return best;
 return q.deck&&dx*dx+dy*dy<=width*width?{gap:dx*dx+dy*dy,height:q.height,e:null,t:0}:null;
}
function roadBridgeSurface(s,x,y){
 const i=Math.floor(x),j=Math.floor(y),q=roadBridgeAt(s,i,j);
 let best=bridgeSurfaceIn(q,x,y),land=q;
 // A straight diagonal deck can cross a neighboring tile instead of its
 // own tile center. Use the same half-spans as the mesh and cache candidates.
 if(best===null){
  const memo=bridgeTilesCache.get(s),id=cellKey(i,j);
  let near=memo?.near.get(id);
  if(!near){
   near=roadSteps.map(([dx,dy])=>roadBridgeAt(s,i+dx,j+dy)).filter(Boolean);
   if(memo?.near.size>3200)memo.near.clear();
   memo?.near.set(id,near);
  }
  for(const candidate of near){
   const pick=bridgeSurfaceIn(candidate,x,y);
   if(pick&&(!best||pick.gap<best.gap)){best=pick;land=candidate;}
  }
 }
 if(!best)return null;
 if(land.deck||best.e?.deck)return {height:best.height,deck:land.deck};
 // Match the terrain exactly at the outer end of the dry approach so
 // entering it from an ordinary road does not become a blocked step.
 const z=gradeGround(s,gradeSampler(s),x,y);
 return {height:gradeLerp(best.height,z,best.t),deck:false};
}
export const roadSurfaceHeight=(s,x,y)=>roadBridgeSurface(s,x,y)?.height??null;
export const WALL_STEP=2;
export const wallKey=(a,b)=>a.x===b.x?'v:'+a.x+','+Math.min(a.y,b.y):'h:'+Math.min(a.x,b.x)+','+a.y;
export function wallRun(a,b){
 const snap=v=>Math.round(v/WALL_STEP)*WALL_STEP;
 const x=snap(a.x),y=snap(a.y),tx=snap(b.x),ty=snap(b.y),hx=Math.abs(tx-x)>=Math.abs(ty-y);
 let cur={x,y};const out=[];
 const d=hx?tx-x:ty-y;
 for(let i=Math.abs(d)/WALL_STEP;i>0;i--){
  const n={x:cur.x+(hx?WALL_STEP*Math.sign(d):0),y:cur.y+(!hx?WALL_STEP*Math.sign(d):0)};
  out.push({id:wallKey(cur,n),a:cur,b:n,x:(cur.x+n.x)/2,y:(cur.y+n.y)/2});cur=n;
 }
 return out;
}
const offsetWallMaps=new WeakMap();
function wallOffsets(s){
 if(!s.movedWalls)return null;
 let cache=offsetWallMaps.get(s);
 if(cache?.revision===s.mapRevision)return cache.grid;
 const grid=new Map();
 for(const w of Object.values(s.walls??{}))if(w.shifted){
  for(let x=Math.floor((Math.min(w.a.x,w.b.x)-1)/4);x<=Math.floor((Math.max(w.a.x,w.b.x)+1)/4);x++)
   for(let y=Math.floor((Math.min(w.a.y,w.b.y)-1)/4);y<=Math.floor((Math.max(w.a.y,w.b.y)+1)/4);y++){
    const k=cellKey(x,y);let row=grid.get(k);if(!row)grid.set(k,row=[]);row.push(w);
   }
 }
 offsetWallMaps.set(s,{revision:s.mapRevision,grid});return grid;
}
export function wallContactAt(s,x,y,tolerance=.20){
 if(!s.walls)return null;
 // A displaced segment keeps its ID but uses its real endpoints for cover.
 const index=wallOffsets(s);
 for(const w of index?.get(cellKey(Math.floor(x/4),Math.floor(y/4)))??[]){
  const dx=w.b.x-w.a.x,dy=w.b.y-w.a.y;
  const t=Math.max(0,Math.min(1,((x-w.a.x)*dx+(y-w.a.y)*dy)/Math.max(.0001,dx*dx+dy*dy)));
  if(Math.hypot(x-w.a.x-dx*t,y-w.a.y-dy*t)<=tolerance)return w;
 }
 const staticWall=id=>{const w=s.walls[id];return w&&!w.shifted?w:null;};
 let gx=Math.round(x/WALL_STEP)*WALL_STEP,gy=Math.round(y/WALL_STEP)*WALL_STEP;
 if(Math.abs(y-gy)<=tolerance){
  const u=Math.floor(x/WALL_STEP)*WALL_STEP;
  const wall=(staticWall('h:'+u+','+gy)||x-u<tolerance&&staticWall('h:'+(u-WALL_STEP)+','+gy)||u+WALL_STEP-x<tolerance&&staticWall('h:'+(u+WALL_STEP)+','+gy));if(wall)return wall;
 }
 if(Math.abs(x-gx)<=tolerance){
  const v=Math.floor(y/WALL_STEP)*WALL_STEP;
  const wall=(staticWall('v:'+gx+','+v)||y-v<tolerance&&staticWall('v:'+gx+','+(v-WALL_STEP))||v+WALL_STEP-y<tolerance&&staticWall('v:'+gx+','+(v+WALL_STEP)));if(wall)return wall;
 }
 return null;
}
export function wallBlocks(s,x,y,tolerance=.20){return !!wallContactAt(s,x,y,tolerance);}

const terrainFade=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function elevation(seed,x,y,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,x,y);
  if(a){
   const depth=atlasDepth(a,x,y);
   if(depth<ATLAS_COAST/2)return -5;
   const h=elevation(a.seed,x-a.dx,y-a.dy,a.gen??1);
   return depth>=ATLAS_COAST?h:blend(-5,h,terrainFade((depth-ATLAS_COAST/2)/(ATLAS_COAST/2)));
  }
  gen=seed.settlementGen??1;seed=seed.seed;
 }
 if(x-Math.floor(x)===.5&&y-Math.floor(y)===.5)
  return proceduralSample(seed,x,y,gen,'bed',()=>proceduralElevation(seed,x,y,gen));
 return proceduralElevation(seed,x,y,gen);
}
function proceduralElevation(seed,x,y,gen){
 const d=Math.hypot(x,y),anchor=Math.max(0,Math.min(1,(70-d)/38));
 const h=blend(continentalHeight(seed,x,y,gen),.52+.09*mapNoise(seed,x,y,18,22,gen),anchor);
 const raw=(h-.38)*6,depth=Math.abs(raw);
 // Compress the natural grade around sea level, not the player's earthwork.
 // The monotonic profile keeps the coastline datum and blends into uplands.
 const shelf=raw-Math.sign(raw)*.15*depth/(depth+.24)*(1-terrainFade((depth-.23)/.51));
 if(d<=9||h<=.414||h>=.72)return shelf;
 const stream=Math.abs(worldStream(seed,x,y,gen)-.49);
 if(stream>=.045)return shelf;
 // Widen the shoulder past the nominal stream tile. The bed is shaped
 // continuously by the same stream field; a dry channel remains dry.
 const damp=terrainFade((worldWetness(seed,x,y,gen)-.40)/.055);
 const channel=terrainFade(1-stream/.045)*terrainFade((d-9)/12)*terrainFade((h-.414)/.035)*terrainFade((.72-h)/.05)*damp;
 return shelf-.15*channel;
}
// The stream's reference top follows the longitudinal centreline, not
// the cross-section of the trench. Project nearby cells onto that line
// before picking the surface, so depth does not raise the water level.
export function riverCrossSection(s,x,y,kind=terrain(s,x,y)){
 if(kind!=='river'&&kind!=='sand')return null;
 const a=atlasHere(s,x+.5,y+.5),seed=a?.seed??s.seed,gen=(a?a.gen:s.settlementGen)??1;
 const u=x+.5-(a?.dx??0),v=y+.5-(a?.dy??0);
 const centre=worldStream(seed,u-.5,v-.5,gen)-.49;
 const gx=(worldStream(seed,u+.5,v-.5,gen)-worldStream(seed,u-1.5,v-.5,gen))*.5;
 const gy=(worldStream(seed,u-.5,v+.5,gen)-worldStream(seed,u-.5,v-1.5,gen))*.5;
 const norm=gx*gx+gy*gy;
 const shift=norm>1e-9?Math.max(-11,Math.min(11,centre/Math.sqrt(norm)))/Math.sqrt(norm):0;
 const cx=u-shift*gx,cy=v-shift*gy;
 const g=geologyAt(s,x+.5,y+.5);
 const profile=(u,v)=>g?geologyBed(g,seed,u,v,u+(a?.dx??0),v+(a?.dy??0),gen):proceduralElevation(seed,u,v,gen);
 // Blend along the bank-to-centre section but never let the reference
 // rise above the nearby untouched bank. The last short tidal shoulder
 // approaches sea datum without inheriting a deep inland trench.
 const natural=profile(u,v),compact=s.deepRiverVersion===2;
 const datum=kind==='sand'?Math.max(0,Math.min(natural*.36,.07)):Math.min(profile(cx,cy)+.025,natural+.035);
 // The smaller channel also sits slightly below its dry bank. Fade the
 // shift to zero as the river meets the unchanged tidal datum.
 const target=datum-(compact&&kind==='river'?.06*terrainFade((datum-.045)/.105):0);
 const width=Math.abs(centre)/.016;
 let channelCentre=kind==='river'&&width<=.22;
 if(kind==='river'&&!channelCentre){
  // A grid sample can straddle the line without landing exactly on it,
  // especially in a narrow diagonal reach. Deepen the closest sampled
  // river cell across the width, except isolated headwater specks.
  const [nx,ny]=Math.abs(gx)>=Math.abs(gy)?[1,0]:[0,1];
  const closer=([-1,1]).some(sign=>{
   const dx=nx*sign,dy=ny*sign;
   if(terrain(s,x+dx,y+dy)!=='river')return false;
   const gap=Math.abs(worldStream(seed,u-.5+dx,v-.5+dy,gen)-.49);
   return gap<Math.abs(centre)-1e-8||sign<0&&Math.abs(gap-Math.abs(centre))<=1e-8;
  });
  const along=([-1,1]).some(sign=>[-1,0,1].some(side=>
   terrain(s,x+ny*sign+nx*side,y+nx*sign+ny*side)==='river'));
  channelCentre=!closer&&along;
 }
 const deep=kind==='river'?(channelCentre?1:1-terrainFade((width-(compact?.15:.22))/(compact?.85:.78))):0;
 const units=3+Math.round(29*deep);
 const legacyDepth=compact&&kind==='river'?(channelCentre?1:1-terrainFade((width-.22)/.78)):deep;
 return {surface:target,units,legacyUnits:3+Math.round(29*legacyDepth),centre:channelCentre};
}
export const tideLevel=time=>.10*(typeof time==='number'?1:realmOption(time,'tideStrength'))*Math.sin((typeof time==='number'?time:realmCalendarTime(time))*Math.PI/110);
export function groundHeight(s,x,y){
 const tile=cellKey(Math.floor(x),Math.floor(y));
 const geo=geologyAt(s,x,y);
 const a=geo?atlasHere(s,x,y):null;
 const bed=geo?geologyBed(geo,a?.seed??s.seed,Math.floor(x)+.5-(a?.dx??0),Math.floor(y)+.5-(a?.dy??0),Math.floor(x)+.5,Math.floor(y)+.5,(a?a.gen:s.settlementGen)??1):elevation(s,x,y);
 // Legacy chunk adjustments are never rewritten; shovel layers, footpaths,
 // and sediment keep their exact independent units on the shaped bed.
 const grading=s.terrainGrade?.[tile]??0;
 const naturalSea=s.waterVolumeVersion===1&&bed<-.20&&naturalRealmTerrain(s,Math.floor(x),Math.floor(y))==='ocean';
 // Keep the complete intertidal profile unchanged. Farther down, the
 // unchanged tide lies over a seafloor that is one fifth deeper.
 const doubled=s.waterBodyVolume===2;
 const seaDepth=naturalSea&&!s.tileEarth?.[tile]&&!s.voxelStrata?.[tile]&&!s.earth?.[cellKey(...chunkAt(x,y))]&&
   !s.roadBridges?.[tile]&&!s.roads?.[tile]&&!s.roadLines?.[tile]?
   bed*.2*terrainFade((-bed-.20)/.12):0;
 const extraSea=doubled&&seaDepth?(bed+seaDepth)*terrainFade((-bed-.20)/.12):0;
 return bed+seaDepth+extraSea+grading+((s.earth?.[cellKey(...chunkAt(x,y))]??0)+(s.tileEarth?.[tile]??0)-(s.riverBeds?.[tile]??0))/10+((s.sedimentBed?.[tile]??0)-(s.footpaths?.[tile]??0))/100;
}
// Corners are shared by the four adjacent diamond tiles. Water uses
// the same sill as the visible mesh rather than flowing through a ridge.
export function groundCornerHeight(s,x,y){
 return (groundHeight(s,x-.5,y-.5)+groundHeight(s,x+.5,y-.5)+groundHeight(s,x-.5,y+.5)+groundHeight(s,x+.5,y+.5))*.25;
}
// Use the same planar faces as stitched relief. Grade is symmetric so a
// canyon face is not a shortcut downhill. Bridges supply their own deck.
const gradeMemos=new WeakMap(),GRADE_LIMIT=.52;
function gradeSampler(s){
 let m=gradeMemos.get(s);
 const rev=s.mapRevision??0;
 if(!m||m.rev!==rev||m.geology!==s.geology||m.geologyRevision!==s.geology?.revision||m.atlas!==s.atlas){
  m={rev,geology:s.geology,geologyRevision:s.geology?.revision,atlas:s.atlas,centers:new Map(),corners:new Map()};
  gradeMemos.set(s,m);
 }
 if(m.centers.size>8192){m.centers.clear();m.corners.clear();}
 return m;
}
function gradeCenter(s,m,x,y){
 const k=cellKey(x,y);let z=m.centers.get(k);
 if(z===undefined){z=groundHeight(s,x+.5,y+.5);m.centers.set(k,z);}
 return z;
}
function gradeCorner(s,m,x,y){
 const k=cellKey(x,y);let z=m.corners.get(k);
 if(z===undefined){
  z=(gradeCenter(s,m,x-1,y-1)+gradeCenter(s,m,x,y-1)+gradeCenter(s,m,x-1,y)+gradeCenter(s,m,x,y))/4;
  m.corners.set(k,z);
 }
 return z;
}
const gradeLerp=(a,b,f)=>a+(b-a)*f;
function gradeGround(s,m,x,y){
 const a=Math.floor(x),b=Math.floor(y),u=x-a-.5,v=y-b-.5;
 const center=gradeCenter(s,m,a,b);
 if(Math.abs(u)+Math.abs(v)<1e-8)return center;
 if(Math.abs(u)>=Math.abs(v)){
  const edge=a+Number(u>0);
  return gradeLerp(center,gradeLerp(gradeCorner(s,m,edge,b),gradeCorner(s,m,edge,b+1),.5+v/(2*Math.abs(u))),2*Math.abs(u));
 }
 const edge=b+Number(v>0);
 return gradeLerp(center,gradeLerp(gradeCorner(s,m,a,edge),gradeCorner(s,m,a+1,edge),.5+u/(2*Math.abs(v))),2*Math.abs(v));
}
export function gradeAllows(s,x,y,u,v){
 if(!s.retribution)return true;
 const dx=u-x,dy=v-y,l=Math.hypot(dx,dy);if(l<1e-7)return true;
 if(l>2.5)return false;
 const memo=gradeSampler(s),n=Math.ceil(l/.13);
 let prior=roadBridgeSurface(s,x,y),h=prior?.height??gradeGround(s,memo,x,y);
 for(let i=1;i<=n;i++){
  const a=x+dx*i/n,b=y+dy*i/n,bridge=roadBridgeSurface(s,a,b),z=bridge?.height??gradeGround(s,memo,a,b);
  if((bridge===null||prior===null)&&Math.abs(z-h)>GRADE_LIMIT*l/n+1e-6){
   const aa=x+dx*(i-1)/n,bb=y+dy*(i-1)/n;
   const on=bridge??prior;
   // Approaching a road deck on an ordinary bank uses the bank's real
   // grade. Do not grant a slope exemption to entering from open water.
   if(!on||on.deck||Math.abs(gradeGround(s,memo,a,b)-gradeGround(s,memo,aa,bb))>GRADE_LIMIT*l/n+1e-6)return false;
  }
  prior=bridge;h=z;
 }
 return true;
}
// Foot traffic has a separate passage below a raised deck. Approaching
// from a road landing still uses the ordinary deck, and actors already
// on it cannot step off a high edge by switching to the ground layer.
export function npcBridgeStep(s,x,y,u,v,under=false){
 if(!s.retribution)return 0;
 if(!under&&gradeAllows(s,x,y,u,v))return 0;
 const start=roadBridgeSurface(s,x,y);
 if(under&&!start&&gradeAllows(s,x,y,u,v))return 0;
 const len=Math.hypot(u-x,v-y);
 if(len>2.5)return -1;
 const memo=gradeSampler(s);
 if(!under&&start)return -1;
 const n=Math.max(1,Math.ceil(len/.13)),clearance=1.05/(s.geology?.version===1?3.55:2);
 let h=gradeGround(s,memo,x,y),hadCover=!!start,last=null;
 for(let i=1;i<=n;i++){
  const a=x+(u-x)*i/n,b=y+(v-y)*i/n,z=gradeGround(s,memo,a,b);
  if(Math.abs(z-h)>GRADE_LIMIT*len/n+1e-6)return -1;
  last=roadBridgeSurface(s,a,b);
  if(last){
   if(last.height-z<clearance)return -1;
   hadCover=true;
  }
  h=z;
 }
 return hadCover?(last?1:0):-1;
}
export const FOUNDATION_GRADE=.15;
export function foundationFootprint(s,x,y,r){
 let low=Infinity,high=-Infinity;
 const tiles=[],reach=r+.3;
 for(let j=Math.floor(y-reach);j<=Math.floor(y+reach);j++)for(let i=Math.floor(x-reach);i<=Math.floor(x+reach);i++){
  if(Math.hypot(i+.5-x,j+.5-y)>reach)continue;
  const height=groundHeight(s,i+.5,j+.5);
  tiles.push({x:i,y:j,height});low=Math.min(low,height);high=Math.max(high,height);
 }
 const range=tiles.length?high-low:Infinity;
 const tolerance=realmOption(s,'foundationTilt');
 return {tiles,range,tolerance,flat:range<=tolerance+1e-9};
}
// Only the generated sea and its immediate shore are tide-fed. A low
// inland excavation is not connected to the ocean just because of its height.
export function tidalCell(s,x,y,kind=terrain(s,x,y)){
 return kind==='ocean'||kind==='sand'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>terrain(s,x+u,y+v)==='ocean');
}
export function marineWaterAt(s,x,y,kind=terrain(s,x,y),bed){
 if(kind!=='ocean'&&kind!=='sand')return false;
 const tide=tideLevel(s);if((bed??groundHeight(s,x+.5,y+.5))>=tide)return false;
 if(kind==='ocean')return true; // mapped open sea
 // The tide can only enter a beach over a real open edge. A dike or
 // raised sill does not create new salt water behind it.
 for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
  const u=x+dx,v=y+dy;
  if(terrain(s,u,v)!=='ocean'||groundHeight(s,u+.5,v+.5)>=tide||
     wallBlocks(s,(x+u)/2+.5,(y+v)/2+.5))continue;
  const a=x+(dx>0?1:0),b=y+(dy>0?1:0);
  if(Math.min(groundCornerHeight(s,a,b),groundCornerHeight(s,a+Math.abs(dy),b+Math.abs(dx)))<tide)return true;
 }
 return false;
}
export function waterCapacity(s,x,y){
 const multiple=s.waterBodyVolume===2?2:1;
 const t=terrain(s,x,y),bed=t==='ocean'||t==='sand'?groundHeight(s,x+.5,y+.5):undefined;
 if(marineWaterAt(s,x,y,t,bed))return t==='ocean'?Math.ceil((tideLevel(s)-bed)*65):7*multiple;
 if(resourceAt(s,x,y)==='spring'&&!resourceSetback(s,x,y))
  return s.resourceRich===1&&s.waterFeeds?richerNodeCapacity(21,realmLocalCoordinates(s,...(resourceNaturalPoint(s,x,y)??[x,y]))):21;
 // Surveyed estuary water is finite river water on a coastal sand bed.
 if(t==='sand'&&s.waterFeeds?.[cellKey(x,y)]>0)return (s.riverBeds?.[cellKey(x,y)]?(s.waterVolumeVersion===1?4:3):2)*multiple;
 return t==='river'?(s.waterVolumeVersion===1?42:35)*multiple:0;
}
// A mapped channel is protected even before its river water is surveyed.
// Freshwater pools and low coastal shore also exclude ordinary placement.
export function wetPlacementTile(s,x,y){
 x=Math.floor(x);y=Math.floor(y);
 const t=terrain(s,x,y);
 if(waterTile(t)||looseWaterAt(s,x,y)>0||(s.waterFeeds?.[cellKey(x,y)]??0)>0)return true;
 return t==='sand'&&tidalCell(s,x,y,t)&&groundHeight(s,x+.5,y+.5)<.10*realmOption(s,'tideStrength');
}
// Surveyed channels and the intertidal band remain protected. For
// inland surface water, use depth rather than the existence of one packet.
// Thin runoff is all but invisible, and must not invalidate a dry-looking lot.
export function foundationWaterAt(s,x,y){
 x=Math.floor(x);y=Math.floor(y);
 const kind=terrain(s,x,y);
 if(kind==='ocean')return 'mapped ocean';
 if(kind==='river')return 'a mapped river channel';
 if(kind==='sand'&&tidalCell(s,x,y,kind)&&groundHeight(s,x+.5,y+.5)<.10*realmOption(s,'tideStrength'))return 'tidal shore';
 const key=cellKey(x,y),loose=looseWaterAt(s,x,y);
 if(loose*waterUnitHeight(s)<.05-1e-9&&!(s.waterFeeds?.[key]>0))return null;
 const bed=groundHeight(s,x+.5,y+.5);
 const depth=(waterSurfaceLevel(s,x,y,bed,kind,false)??bed)-bed;
 return depth>=.05-1e-9?'standing water ('+depth.toFixed(2)+' deep)':null;
}
export function wetPlacementFootprint(s,x,y,r){
 for(let v=Math.floor(y-r);v<=Math.floor(y+r);v++)for(let u=Math.floor(x-r);u<=Math.floor(x+r);u++){
  const a=x-Math.max(u,Math.min(u+1,x)),b=y-Math.max(v,Math.min(v+1,y));
  if(a*a+b*b<r*r+1e-9&&wetPlacementTile(s,u,v))return true;
 }
 return false;
}
export function surfaceAt(s,x,y){
 const t=terrain(s,x,y);
 if(t==='river')return !s.waterFeeds||waterAt(s,x,y)>0?'river':'sand';
 if(marineWaterAt(s,x,y,t))return 'ocean';
 return t==='ocean'?'sand':t;
}
// The large reference reserve bounds withdrawal without tying the small-scale
// voxel simulation to a global sea-level calculation.
export const OCEAN_REFERENCE_UNITS=20_000_000;
export function oceanWaterAvailable(s){
 const state=s.waterCycle;
 if(!state)return Number.isSafeInteger(s.oceanStock)?Math.max(0,s.oceanStock):0;
 return Math.max(0,(s.waterVolumeVersion===1?24_000_000:OCEAN_REFERENCE_UNITS)*(s.waterBodyVolume===2?2:1)-(state.taken-state.returned));
}
export function drawOceanWater(s,n){
 if(!Number.isSafeInteger(n)||n<1||n>oceanWaterAvailable(s))return false;
 s.waterCycle.taken+=n;return true;
}
export function nativeWaterAt(s,x,y){
 const tile=cellKey(x,y);
 if(s.waterFeeds){
  if(marineWaterAt(s,x,y))return Math.min(waterCapacity(s,x,y),oceanWaterAvailable(s));
  const remaining=s.waterFeeds[tile]??0;
  return remaining>0?Math.min(remaining,waterCapacity(s,x,y)):0;
 }
 const capacity=waterCapacity(s,x,y);
 return Math.min(capacity,Math.max(0,capacity-(s.waters?.[tile]?.used??0)));
}
export function consumeNativeWater(s,x,y,n){
 if(!Number.isInteger(n)||n<1||nativeWaterAt(s,x,y)<n)return false;
 const tile=cellKey(x,y),marine=marineWaterAt(s,x,y);
 if(s.waterCycle&&marine){if(!drawOceanWater(s,n))return false;}
 else if(s.waterFeeds&&!marine)s.waterFeeds[tile]-=n;
 else ((s.waters??={})[tile]??={used:0}).used+=n;
 markWaterChanged(s);return true;
}
export function returnOceanWater(s,n){
 if(!s.waterCycle||!Number.isSafeInteger(n)||n<1)return false;
 s.waterCycle.returned+=n;return true;
}
export const VOXEL_HEIGHT=.1; // Solid earthwork, not a liquid quantity.
export const MOBILE_WATER_LIMIT=100;
export const mobileColumnLimit=s=>s.waterBodyVolume===2?2*MOBILE_WATER_LIMIT:MOBILE_WATER_LIMIT;
// Stock and harvest quantities do not change when a packet gets shorter.
// New realms and migrated saves fit 80 packets in a height unit.
export const waterUnitHeight=s=>s.waterPacking===80?.0125:s.waterPacking===40?.025:s.deepRiverVersion===2?.05:VOXEL_HEIGHT;
export const mobileWaterDepth=(s,x,y)=>(s.voxelWater?.[cellKey(Math.floor(x),Math.floor(y))]??0)*waterUnitHeight(s);
export const looseWaterAt=(s,x,y)=>(s.voxelWater?.[cellKey(Math.floor(x),Math.floor(y))]??0);
// Render and route from the same finite fresh-water surface. Sea level
// remains a tidal plane and is not raised by a bucket entering the coast.
export function waterSurfaceLevel(s,x,y,bed=groundHeight(s,x+.5,y+.5),kind=terrain(s,x,y),marine=marineWaterAt(s,x,y,kind,bed)){
 if(marine)return tideLevel(s);
 const mobile=mobileWaterDepth(s,x,y);
 const stored=s.waterFeeds?.[cellKey(x,y)]??0;
 const native=s.waterFeeds?(stored>0?Math.min(stored,waterCapacity(s,x,y)):0):nativeWaterAt(s,x,y);
 const unit=waterUnitHeight(s),rise=native*unit;
 const depth=mobile+(s.riverBeds?.[cellKey(x,y)]?rise:Math.min((kind==='river'?2.4:1.9)*unit,rise));
 return depth>0?bed+depth:null;
}
export function markWaterChanged(s){s.waterRevision=(s.waterRevision??0)+1;}
export function waterAt(s,x,y){return nativeWaterAt(s,x,y)+looseWaterAt(s,x,y);}
// Display the same discrete stock that the gather action debits. Surface
// height can vary with the bed, current and tides independently of that stock.
export function waterHarvestInfo(s,x,y){
 x=Math.floor(x);y=Math.floor(y);
 const draws=Math.max(0,Math.floor(waterAt(s,x,y))),kind=terrain(s,x,y);
 const type=marineWaterAt(s,x,y,kind)?'sea':kind==='river'?'river':nodeAt(s,x,y)==='spring'?'spring':'pool';
 return {type,draws,amount:draws/10,drawSize:VOXEL_HEIGHT};
}
export function voxelType(s,x,y,level=s.tileEarth?.[cellKey(x,y)]??0){
 const edited=s.voxelStrata?.[cellKey(x,y)]?.[level];
 if(edited)return edited;
 const kind=terrain(s,x,y);
 if(kind==='peak'||kind==='hill'&&level<=-3||level<=-13)return 'stone';
 return 'dirt';
}
const plateCells=new Map();
function plateCandidates(seed,cx,cy,gen){
 const key=gen+'/'+seed+':'+cellKey(cx,cy);
 let found=plateCells.get(key);if(found)return found;
 const list=[],span=12;
 for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++){
  if(gen>=4){
   const x=(i+.5+(perlinField(seed,i,j,2.4,208)-.5)*.91)*span;
   const y=(j+.5+(perlinField(seed,i,j,2.5,209)-.5)*.91)*span;
   const angle=perlinField(seed,i,j,2.9,210)*4*Math.PI;
   const speed=.70+perlinField(seed,i,j,3.6,211)*.56;
   list.push({id:cellKey(i,j),x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed});
  }else{
   const x=(i+.2+hash(seed,i,j,208)*.6)*span,y=(j+.2+hash(seed,i,j,209)*.6)*span,angle=hash(seed,i,j,210)*Math.PI*2;
   list.push({id:cellKey(i,j),x,y,vx:Math.cos(angle),vy:Math.sin(angle)});
  }
 }
 if(plateCells.size>=160)plateCells.delete(plateCells.keys().next().value);
 plateCells.set(key,list);return list;
}
export function plateField(seed,x,y,gen=1){
 if(typeof seed==='object'){
  const a=atlasHere(seed,x*SIDE,y*SIDE);
  if(a){
   if(atlasDepth(a,x*SIDE,y*SIDE)<ATLAS_COAST)return {plate:a.id+':sea',border:12,stress:0};
   const q=plateField(a.seed,x-a.dx/SIDE,y-a.dy/SIDE,a.gen??1);
   return {...q,plate:a.id+':'+q.plate,neighbor:a.id+':'+q.neighbor};
  }
  gen=seed.settlementGen??1;seed=seed.seed;
 }
 // Warp the plate boundary continuously; the rigid plate keeps one drift
 // vector everywhere inside its boundary rather than tearing at tiles.
 const ux=gen>=4?x+3.35*(perlinField(seed,x,y,7.2,214)-.5):x;
 const uy=gen>=4?y+3.35*(perlinField(seed,x,y,7.4,215)-.5):y;
 let first=null,second=null,a=Infinity,b=Infinity;
 for(const p of plateCandidates(seed,Math.floor(ux/12),Math.floor(uy/12),gen)){
  const d=(p.x-ux)**2+(p.y-uy)**2;
  if(d<a){second=first;b=a;first=p;a=d;}else if(d<b){second=p;b=d;}
 }
 const len=Math.max(.01,Math.hypot(second.x-first.x,second.y-first.y));
 const nx=(second.x-first.x)/len,ny=(second.y-first.y)/len;
 const vx=first.vx-second.vx,vy=first.vy-second.vy;
 const stress=vx*nx+vy*ny;
 return {plate:first.id,neighbor:second.id,border:Math.sqrt(b)-Math.sqrt(a),stress,nx,ny,
  vx:first.vx,vy:first.vy,peerVX:second.vx,peerVY:second.vy,slip:vx*(-ny)+vy*nx};
}

// Tectonics sit below buildings, earthworks and soil strata. The atlas remains
// on stable map coordinates while procedural bed features are advected by the
// plates' horizontal displacement and their seams rise or sink.
export const GEOLOGY_FAULT_LIMIT=18;
export const geologyBase=()=>({version:1,drift:0,faults:[],revision:0});
export function geologyAt(s,x,y,create=false){
 const a=atlasHere(s,x,y);
 if(!a)return s.geology?.version===1?s.geology:null;
 if(atlasDepth(a,x,y)<ATLAS_COAST)return null;
 if(create&&s.geology?.version===1)a.geology??=geologyBase();
 return a.geology?.version===1?a.geology:null;
}
const geoHeightMaps=new WeakMap();
function geoFaultIndex(g,bucket){
 const grid=new Map();
 for(const f of g.faults??[]){
  for(let j=Math.floor((f.y-f.radius)/SIDE);j<=Math.floor((f.y+f.radius)/SIDE);j++)
   for(let i=Math.floor((f.x-f.radius)/SIDE);i<=Math.floor((f.x+f.radius)/SIDE);i++){
    const id=cellKey(i,j),prior=grid.get(id);
    if(prior)prior.push(f);else grid.set(id,[f]);
   }
 }
 bucket.grid=grid;bucket.beds=new Map();bucket.sources=new Map();
}
function geoBucket(g){
 let b=geoHeightMaps.get(g);
 if(b?.revision!==g.revision){
  b={revision:g.revision};geoFaultIndex(g,b);geoHeightMaps.set(g,b);
 }else if(b.beds.size>24_000)b.beds.clear();
 return b;
}
function geoAffectedFaults(bucket,x,y){
 return bucket.grid.get(cellKey(...chunkAt(x,y)))??[];
}
// Fault coordinates are stored relative to the epicentre, so annexing a
// region preserves every fork. Only nearby samples evaluate these cuts.
function faultCanyon(f,across,along){
 let cut=0;
 for(const [a,b,c,d,width,depth] of f.channels??[]){
  if(across<Math.min(a,c)-width||across>Math.max(a,c)+width||along<Math.min(b,d)-width||along>Math.max(b,d)+width)continue;
  const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((across-a)*u+(along-b)*v)/(u*u+v*v)));
  const gap=Math.hypot(across-a-t*u,along-b-t*v);
  if(gap<width)cut=Math.max(cut,depth*(1-terrainFade(gap/width)));
 }
 return cut;
}
function plateOffset(g,seed,x,y,worldX,worldY,bucket,bed,inland,gen){
 let dx=0,dy=0,dh=0;

 // Existing terrain metadata and settlements are stable, but plate ranges
 // are real relief in the terrain height function, not decorative models.
 if(g.drift>0&&inland<1&&bed>.29){
  // Starter provinces retain their gentle terrain profile, but are still
  // coupled to the plates: long-running saves see the bed and lots creep too.
  const p=plateField(seed,x/SIDE,y/SIDE,gen),slow=g.drift*(1-inland)*.095;
  const dominance=terrainFade(p.border/.82);
  dx+=slow*blend((p.vx+p.peerVX)*.5,p.vx,dominance);
  dy+=slow*blend((p.vy+p.peerVY)*.5,p.vy,dominance);
  dh+=Math.min(slow,.7)*(1-terrainFade(p.border/1.5))*p.stress*.09;
 }
 if(inland&&bed>.29){
  const p=plateField(seed,x/SIDE,y/SIDE,gen);
  const age=Math.min(64,Math.max(0,g.drift??0))*inland,reliefAge=Math.min(age,8);
  const dominance=terrainFade(p.border/.82),vx=blend((p.vx+p.peerVX)/2,p.vx,dominance),vy=blend((p.vy+p.peerVY)/2,p.vy,dominance);
  dx+=age*vx;dy+=age*vy;
  const coast=terrainFade((bed-.29)/.74),edge=1-terrainFade(p.border/(2.85+.19*reliefAge)),core=1-terrainFade(p.border/(.95+.09*reliefAge));
  const compression=terrainFade((p.stress-.12)/1.34),tension=terrainFade((-p.stress-.20)/1.44);
  if(compression>0&&edge>0){
   const rough=mapNoise(seed,x-dx,y-dy,11,234,gen)*.58+mapNoise(seed,x-dx,y-dy,4,235,gen)*.42;
   const jagged=1-Math.abs(rough*2-1);
   dh+=coast*inland*compression*(2.25*edge+(2.0+5.7*jagged*jagged)*core);
  }
  dh+=coast*inland*edge*(reliefAge*p.stress*.17-tension*.42);
 }
 for(const f of geoAffectedFaults(bucket,worldX,worldY)){
  const u=worldX-f.x,v=worldY-f.y,r2=(u*u+v*v)/(f.radius*f.radius);
  if(r2>=1)continue;
  const strength=f.pose*(1-r2)**2;
  const perpendicular=u*f.nx+v*f.ny;
  const side=Math.tanh(perpendicular*.58);
  // Two sides slip opposite ways; a smooth seam envelope avoids opening
  // artificial square holes where chunks happen to meet.
  const travel=strength*(f.polarity<0?2.5:1.55);
  dx+=travel*side*(-f.polarity*f.nx-f.shear*f.ny);
  dy+=travel*side*(-f.polarity*f.ny+f.shear*f.nx);
  const rough=.80+mapNoise(seed,x,y,5,237,gen)*.38;
  const ridge=(1-terrainFade(Math.abs(perpendicular)/(5.55+1.14*f.pose)))*rough;
  dh+=strength*f.polarity*(.15+1.16*ridge);
  if(f.channels?.length)dh-=f.pose*faultCanyon(f,perpendicular,-u*f.ny+v*f.nx);
 }
 return [dx,dy,dh];
}
function plateLocation(s,g,x,y){
 const a=atlasHere(s,x,y),lx=x-(a?.dx??0),ly=y-(a?.dy??0),seed=a?.seed??s.seed,gen=(a?a.gen:s.settlementGen)??1;
 const inland=terrainFade((Math.hypot(lx,ly)-68)/62);
 if(!inland&&!g.drift&&!g.faults?.length)return [0,0,0];
 return plateOffset(g,seed,lx,ly,x,y,geoBucket(g),inland||g.drift?elevation(seed,lx,ly,gen):0,inland,gen);
}
export function plateDisplacement(s,g,x,y){
 if(geologyAt(s,x,y)!==g)return [0,0];
 return plateLocation(s,g,x,y);
}
// Natural vegetation and stone originate on the same source terrain as the
// advected bed. A stretched tile must not clone the resource at its source.
function plateSource(s,x,y){
 if(!s.geology||!s.atlas?.length&&!s.geology.faults?.length&&(s.geology.drift??0)<.55&&x*x+y*y<66**2)return null;
 const g=geologyAt(s,x+.5,y+.5);if(!g)return null;
 const bucket=geoBucket(g),key=cellKey(x,y);
 if(bucket.sources.has(key))return bucket.sources.get(key);
 const [u,v]=plateLocation(s,g,x+.5,y+.5),i=Math.floor(x+.5-u),j=Math.floor(y+.5-v);
 let source=null;
 if(i!==x||j!==y||Math.abs(u)+Math.abs(v)>.08){
  const [dx,dy]=geologyAt(s,i+.5,j+.5)===g?plateLocation(s,g,i+.5,j+.5):[0,0];
  source=Math.floor(i+.5+dx)===x&&Math.floor(j+.5+dy)===y?[i,j]:[NaN,NaN];
 }
 if(bucket.sources.size>=24_000)bucket.sources.clear();
 bucket.sources.set(key,source);return source;
}
function geologyBed(g,seed,x,y,worldX,worldY,gen){
 const inland=terrainFade((Math.hypot(x,y)-68)/62);
 if(!inland&&!g.drift&&!g.faults?.length)return elevation(seed,x,y,gen);
 const bucket=geoBucket(g),key=cellKey(worldX,worldY),cached=bucket.beds.get(key);
 if(cached!==undefined)return cached;
 const bed=elevation(seed,x,y,gen);
 const [dx,dy,dh]=plateOffset(g,seed,x,y,worldX,worldY,bucket,bed,inland,gen);
 const z=(dx||dy?elevation(seed,x-dx,y-dy,gen):bed)+dh;
 bucket.beds.set(key,z);return z;
}

// Saved realms begin as an unbounded procedural seed. What can be transferred is
// an explicit finite atlas: charted country and every physical record in its save.
const ATLAS_LIMIT=8, ATLAS_SPAN=3072, ATLAS_ENTRIES=20_000;
const atlasFailure=message=>({ok:false,message});
const atlasCoords=/^(-?\d+),(-?\d+)$/;
const atlasWall=/^([hv]):(-?\d+),(-?\d+)$/;
const atlasTileMaps=['nodes','roads','roadTypes','roadLinks','roadBridges','footpaths','plateTileOffsets','waters','tileEarth','terrainGrade','riverBeds','voxelWater','voxelStrata','waterFeeds','snowWater','sedimentBed','sedimentLoad'];
const atlasChunkMaps=['claims','earth','riverChart'];
const atlasObjectMaps=['buildings','drops','people','foes','known','formations','ballistae','roadJobs','bodyCarts'];
const mapRows=(s,k)=>Object.entries(s[k]??{});
function chartWorld(s){
 const bounds={l:Infinity,r:-Infinity,t:Infinity,b:-Infinity};let count=0;
 const include=(x,y,r=0)=>{
  if(!Number.isFinite(x+y)||Math.abs(x)>800_000||Math.abs(y)>800_000)throw Error('A saved map coordinate is outside the atlas range.');
  bounds.l=Math.min(bounds.l,x-r);bounds.r=Math.max(bounds.r,x+r);
  bounds.t=Math.min(bounds.t,y-r);bounds.b=Math.max(bounds.b,y+r);
 };
 const point=(o,r=0)=>{if(o&&Number.isFinite(o.x)&&Number.isFinite(o.y))include(o.x,o.y,r);};
 const grid=(id,m)=>{
  const q=atlasCoords.exec(id);if(!q)throw Error('A saved terrain key cannot be imported.');
  include(Number(q[1])*m,Number(q[2])*m,m);
 };
 const consume=n=>{count+=n;if(count>ATLAS_ENTRIES)throw Error('This save has too many charted or physical records for one transfer.');};
 for(const a of s.atlas??[]){include(a.west??a.l,a.north??a.t);include(a.east??a.r,a.south??a.b);}
 for(const f of s.geology?.faults??[])include(f.x,f.y,f.radius);
 for(const p of Object.values(s.players??{})){
  if(!p)continue;
  point(p,2);point(p.goal);
  for(const q of Object.values(p.quests??{}))if(q.state==='active')point(q.target);
  const keys=Object.keys(p.vision??{});consume(keys.length);
  for(const key of keys)grid(key,SIDE);
 }
 for(const field of atlasTileMaps.concat(atlasChunkMaps)){
  const rows=Object.keys(s[field]??{});consume(rows.length);
  for(const key of rows)grid(key,atlasChunkMaps.includes(field)?SIDE:1);
 }
 for(const field of [...atlasObjectMaps,'walls']){
  const rows=mapRows(s,field);consume(rows.length);
  for(const [,v] of rows){
   point(v,Number.isFinite(v.radius)?v.radius:0);point(v.a);point(v.b);
   if(field==='buildings')for(const q of [...(v.marketZone?.points??[]),...(v.marketZone?.slots??[])])point(q);
   if(field==='people')point(v.civicStall);
   if(field==='foes'){if(Number.isFinite(v.absorbedAt))v.absorbedAt+=timeDelta;point({x:v.x0,y:v.y0});point(v.campDuty?.target);point(v.den);point(v.wanderGoal);}
   if(field==='formations'){point(v.base);for(const o of Object.values(v.anchored??{}))point(o);}
   if(field==='roadJobs'){
    for(const o of [...(v.route??[]),...(v.tiles??[])]){point(o);point(o.a);point(o.b);}
   }
  }
 }
 for(const [,v] of mapRows(s,'construction')){consume(1);point(v,Number.isFinite(v.radius)?v.radius:0);}
 for(const t of Object.values(s.director?.towns??{})){point(t);for(const q of t.scoutStops??[])point(q);}
 for(const e of Object.values(s.director?.events??{}))if(!e.finished)point(e.plan?.destination);
 for(const m of Object.values(s.markets??{}))if(!['done','cancelled'].includes(m.phase)&&atlasCoords.test(m.target))grid(m.target,SIDE);
 return bounds;
}
export function annexWorld(host,source){
 if(!host?.players?.[2]||!source?.players?.[2]||host===source||!Number.isInteger(source.seed))return atlasFailure('Choose a different saved realm.');
 if((host.atlas?.length??0)>=ATLAS_LIMIT)return atlasFailure('This campaign already has the maximum of eight annexes.');
 if(source.atlas?.length)return atlasFailure('Import the original realms separately; an atlas with existing annexes cannot be nested.');
 if(host.atlas?.some(a=>a.seed===source.seed))return atlasFailure('This realm seed already has an annex in the campaign.');
 if(Object.values(source.markets??{}).some(o=>!['done','cancelled'].includes(o.phase))||
    Object.values(source.director?.events??{}).some(o=>!o.finished)||Object.values(source.director?.wars??{}).some(o=>o.state==='active')||
    Object.values(source.director?.messengers??{}).some(o=>!['done','lost'].includes(o.phase))||source.director?.wave||
    source.geology?.faults?.some(f=>f.event))
   return atlasFailure('Finish active expeditions, market orders, messenger journeys, quakes or waves in the source realm before transferring.');
 // Never copy another participant's fog map, account, private journals, or inventory.
 // Residents who were in a party stay at home in the new realm; the source is untouched.
 const chart={...source,players:{2:source.players[2]}};
 let original,current;
 try{original=chartWorld(chart);current=chartWorld(host);}catch(e){return atlasFailure(e.message);}
 const pad=SIDE*2,seam=SIDE*3,id='annex-'+((host.atlas?.length??0)+1);
 const left=Math.floor((original.l-pad)/SIDE)*SIDE,right=Math.ceil((original.r+pad)/SIDE)*SIDE;
 const top=Math.floor((original.t-pad)/SIDE)*SIDE,bottom=Math.ceil((original.b+pad)/SIDE)*SIDE;
 if(right-left>ATLAS_SPAN||bottom-top>ATLAS_SPAN)return atlasFailure('The source is too wide for a single charted annex (3,072 tiles per side, including the coast).');
 const l=Math.ceil((current.r+seam+SIDE)/SIDE)*SIDE;
 const dx=l-left,dy=0,r=right+dx,t=top+dy,b=bottom+dy;
 if(r+seam>800_000||Math.max(Math.abs(t-seam),Math.abs(b+seam))>800_000)return atlasFailure('There is not enough safe atlas space east of the current campaign.');
 const area={id,l,r,t,b,west:l-seam,east:r+seam,north:t-seam,south:b+seam,dx,dy,seed:source.seed,gen:source.settlementGen??1,...(host.resourceRich===1?{resourceRichSince:host.time-Math.max(0,source.time-(source.resourceRichSince??source.time))}:{})};

 if(source.geology?.version===1){
  const g=source.geology,drift=g.drift;
  if(!Number.isFinite(drift)||drift<0||drift>64||!Array.isArray(g.faults)||g.faults.length>GEOLOGY_FAULT_LIMIT||
     g.faults.some(f=>![f.x,f.y,f.nx,f.ny,f.shear,f.pose,f.radius].every(Number.isFinite)||
       Math.abs(f.nx)>1||Math.abs(f.ny)>1||Math.abs(f.shear)>.85||f.pose<0||f.pose>3||f.radius<8||f.radius>26||![-1,1].includes(f.polarity)))
   return atlasFailure('The saved plate motion is invalid.');
  area.geology={...geologyBase(),drift,faults:g.faults.map(f=>({x:f.x+dx,y:f.y+dy,nx:f.nx,ny:f.ny,shear:f.shear,pose:f.pose,radius:f.radius,polarity:f.polarity,...(Array.isArray(f.channels)&&f.channels.length<=16&&f.channels.every(r=>Array.isArray(r)&&r.length===6&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<=48)&&r[4]>0&&r[5]>0&&Math.hypot(r[2]-r[0],r[3]-r[1])>.05)?{channels:f.channels.map(r=>[...r])}:{})}))};
 }else if(host.geology?.version===1)area.geology=geologyBase();

 const staged=Object.fromEntries([...atlasTileMaps,...atlasChunkMaps,...atlasObjectMaps,'walls'].map(k=>[k,{}]));
 const towns={},names=Object.create(null);
 const at=(o)=>{if(o&&Number.isFinite(o.x)&&Number.isFinite(o.y)){o.x+=dx;o.y+=dy;}return o;};
 const coord=(k,m=1)=>{
  const z=atlasCoords.exec(k);
  if(!z)throw Error('A saved map key cannot be shifted.');
  return cellKey(Number(z[1])+dx/m,Number(z[2])+dy/m);
 };
 const wallId=k=>{
  const z=atlasWall.exec(k);
  if(!z)throw Error('A saved wall key cannot be shifted.');
  return z[1]+':'+cellKey(Number(z[2])+dx,Number(z[3])+dy);
 };
 const name=(k)=>typeof k==='string'&&Object.hasOwn(names,k)?names[k]:null;
 const idList=xs=>(xs??[]).map(name).filter(Boolean);
 const timeDelta=host.time-source.time;
 const clock=(o,ks)=>{for(const k of ks)if(Number.isFinite(o[k])&&o[k]>0)o[k]=Math.max(0,o[k]+timeDelta);};
 const move=(v,key)=>{if(v[key])at(v[key]);};
 const idFields=(obj,fields)=>{for(const k of fields)if(Object.hasOwn(obj,k))obj[k]=name(obj[k]);};
 const stow=(field,key,value)=>{if(Object.hasOwn(host[field]??{},key)||Object.hasOwn(staged[field],key))throw Error('The new annex would overlap existing records. No changes were made.');staged[field][key]=value;};
 try{
  for(const field of atlasObjectMaps)for(const [k] of mapRows(source,field)){
   if(field==='known'){names[k]=coord(k,SIDE);continue;}
   if(field==='foes'&&k[0]==='w'&&atlasCoords.test(k.slice(1))){names[k]='w'+coord(k.slice(1),SIDE);continue;}
   names[k]=id+':'+k;
  }
  for(const [k] of mapRows(source.director??{},'towns'))names[k]=atlasCoords.test(k)?coord(k,SIDE):(name(k)??id+':'+k);
  for(const field of atlasTileMaps.concat(atlasChunkMaps))for(const [k,raw] of mapRows(source,field)){
   const value=field==='claims'?name(raw):structuredClone(field==='nodes'&&host.resourceRich===1&&source.resourceRich!==1?migrateResourceRecord(source,k,raw):raw);
   if(field==='riverChart'&&value!==1&&value!==2&&value!==3&&value!==4&&value!==5&&value!==6&&value!==7)throw Error('A saved river survey is invalid.');
   if(field==='roadBridges'&&(!Number.isFinite(value)||value<=0||value>64))throw Error('A saved bridge height is invalid.');
   if(field==='claims'&&!value)throw Error('A claim points to a missing settlement flag. Repair the source save before transferring.');
   if(field==='nodes'){
    if(value.kind==='grass')for(const key of ['growthStart','growthEnd'])if(Number.isFinite(value[key]))value[key]+=host.time-source.time;
    if(value.regrows===true&&Number.isFinite(value.ready))value.ready+=timeDelta;
    else clock(value,['ready']);
    // A full historical offset, including times at or below zero, keeps
    // partial growth and active falls at the same age in the host realm.
    for(const key of ['growAt','fellAt'])if(Number.isFinite(value[key]))value[key]+=timeDelta;
   }
   if(field==='terrainGrade'&&(!Number.isFinite(value)||Math.abs(value)>1))throw Error('A saved terrain grade is invalid.');
   if(field==='riverBeds'&&(!Number.isInteger(value*8)||value<.125||value>100))throw Error('A saved riverbed is invalid.');
   if(['waterFeeds','snowWater'].includes(field)&&(!Number.isInteger(value)||value<0||value>(field==='snowWater'?22:(source.waterVolumeVersion===1?42:35)*(source.waterBodyVolume===2?2:1))))
    throw Error('A saved water or snow amount is invalid.');
   if(field==='sedimentBed'&&(!Number.isInteger(value)||Math.abs(value)>36))
    throw Error('A saved sediment bed height is invalid.');
   if(field==='sedimentLoad'){
    if(!value||!Number.isInteger(value.units)||value.units<1||value.units>9||!Number.isFinite(value.at))
     throw Error('A saved suspended sediment amount is invalid.');
    // Preserve remaining settling time when moving across campaign clocks.
    value.at+=timeDelta;
   }
   stow(field,coord(k,atlasChunkMaps.includes(field)?SIDE:1),value);
  }
  for(const [k,raw] of mapRows(source,'walls')){
   const w=at(structuredClone(raw));move(w,'a');move(w,'b');w.id=wallId(k);idFields(w,['flag']);stow('walls',w.id,w);
  }
  for(const field of atlasObjectMaps)for(const [k,raw] of mapRows(source,field)){
   const v=at(structuredClone(raw));v.id=name(k);
   if(!v.id)throw Error('A saved object cannot be assigned an annex ID.');
   idFields(v,['flag']);
   if(field==='known'){[v.cx,v.cy]=chunkAt(v.x,v.y);clock(v,['last']);}
   if(field==='buildings'){
    if(v.access)v.access=v.access.map(k=>coord(k));
    idFields(v,['advisor']);
    for(const p of [...(v.marketZone?.points??[]),...(v.marketZone?.slots??[])])at(p);
    if(v.door)clock(v.door,['closeAt']);
    clock(v,['nextVisitor','closesAt']);delete v.nextRoyalFavor;
    delete v.tavernGuests; // Annexes do not import active campaign trips.
    // Existing paid orders finish into local cargo, never into a host player's pack.
    for(const q of v.queue??[])q.role=null;
   }
   if(field==='roadJobs'){
    idFields(v,['worker','source']);clock(v,['due']);
    if(v.haul){idFields(v.haul,['courier']);if(!v.haul.courier){for(const [item,n] of Object.entries(v.haul.bag??{}))(v.material??={})[item]=(v.material[item]??0)+n;delete v.haul;}}

    for(const row of new Set([...(v.route??[]),...(v.tiles??[])])){
     at(row);move(row,'a');move(row,'b');if(row.id)row.id=wallId(row.id);
    }
   }
   if(field==='drops'){
    v.reserved=null;idFields(v,['inside','bodyBench','cartId','carriedByPerson']);
    if(raw.carriedByRole){
     const p=source.players?.[raw.carriedByRole];
     if(Number.isFinite(p?.x)&&Number.isFinite(p?.y)){v.x=p.x+dx;v.y=p.y+dy;v.inside=name(p.inside);v.houseHeight=p.houseHeight;}
     delete v.carriedByRole;
    }
    if(v.corpse&&Number.isFinite(v.corpse.fadesAt))v.corpse={...v.corpse,fadesAt:v.corpse.fadesAt+(realmCalendarTime(host)-realmCalendarTime(source))};
   }
   if(field==='bodyCarts'){
    const p=source.players?.[raw.driverRole];
    if(Number.isFinite(p?.bodyCartX)&&Number.isFinite(p?.bodyCartY)){v.x=p.bodyCartX+dx;v.y=p.bodyCartY+dy;}
    if(!Array.isArray(v.bodyIds)||v.bodyIds.length>3)throw Error('A handcart cargo list is invalid.');
    if(v.cargo!=null&&(!v.cargo||Array.isArray(v.cargo)||typeof v.cargo!=='object'||
        Object.entries(v.cargo).some(([item,n])=>!COMMODITIES.includes(item)||!Number.isSafeInteger(n)||n<1)||
        Object.entries(v.cargo).reduce((sum,[item,n])=>sum+(item==='gold'?0:n),0)>300))
     throw Error('A handcart item manifest is invalid.');
    v.bodyIds=idList(v.bodyIds.filter(key=>Object.hasOwn(source.drops??{},key)&&source.drops[key].cartId===k));
    delete v.driverRole;
   }
   if(field==='ballistae')v.role=2;
   if(field==='formations'){
    v.role=2;v.order='hold';v.members=idList(v.members);
    move(v,'base');v.anchored=Object.fromEntries(Object.entries(v.anchored??{}).flatMap(([key,pt])=>name(key)?[[name(key),at(pt)]]:[]));
   }
   if(field==='people'||field==='foes'){
    if(field==='foes'){idFields(v,['corpseId']);clock(v,['absorbedAt']);}
    idFields(v,['home','job','town','inside','formerCivicJob','adventurer','bodyCarry']);
    if(v.advisor){delete v.advisor.target;delete v.advisor.audience;v.advisor.next=host.time;v.advisor.briefedDay=null;}
    delete v.counsel;delete v.royalFavor;delete v.talking;
    delete v.royalDuty;delete v.royalCrown;delete v.royalTitle;delete v.royalDeployment;delete v.royalRegiment;
    idFields(v,['royalAdvisor','royalDeputy']);
    if(v.civicRank){const days=Math.floor(realmCalendarTime(host)/DAY)-Math.floor(realmCalendarTime(source)/DAY);
     for(const field of ['sinceDay','lastLifeDay','gainDay'])if(Number.isSafeInteger(v.civicRank[field]))v.civicRank[field]+=days;
    }
    if(v.civicStall){at(v.civicStall);idFields(v.civicStall,['source']);clock(v.civicStall,['next','ready']);}
    if(v.civic){idFields(v.civic,['bankBank','tavernSource','tavernInterest']);clock(v.civic,['buyAt','payRetry','tavernCheckAt','tavernTryAt']);if(v.civic.tavernCargo)idFields(v.civic.tavernCargo,['tavern']);}
    if(v.unit?.camp)v.unit.camp=name(v.unit.camp);
    if(v.unit?.hall)v.unit.hall=name(v.unit.hall);
    if(v.camp)v.camp=name(v.camp);
    if(v.packSite&&atlasCoords.test(v.packSite))v.packSite=coord(v.packSite,SIDE);
    move(v,'den');move(v,'wanderGoal');clock(v,['wanderAt','wanderLimit']);
    if(v.campDuty){move(v.campDuty,'target');clock(v.campDuty,['after']);}
    if(Number.isFinite(v.x0)&&Number.isFinite(v.y0)){v.x0+=dx;v.y0+=dy;}
    clock(v,['mealUntil','workAt','socialAt','nextHit','lastVisit','nextRefresh','guardUntil','wardUntil']);
    if(v.buffs)clock(v.buffs,Object.keys(v.buffs));
    delete v.nav;delete v.tread;delete v.goblinResolve;delete v.combat;delete v.combatCue;delete v.construction;delete v.watchRecruit;
    const roadTask=v.task?.kind==='road'?name(v.task.road??v.task.id):null;
    if(roadTask){if(v.task.road)v.task.road=roadTask;else v.task.id=roadTask;}
    else v.task=null;
    if(v.event&&source.director?.events?.[v.event]?.tavernStop)v.bed=false;
    v.event=null;v.messenger=null;v.party=null;v.goal=null;v.dest=null;v.customJob=null;
   }
   stow(field,v.id,v);
  }
  // Personal construction orders do not acquire a new owner on annex.
 // Their paid materials stay recoverable at the original site in the chart.
 for(const [k,raw] of mapRows(source,'construction')){
  const v=at(structuredClone(raw)),pack={};
  const courier=source.people?.[raw.haul?.courier]??source.foes?.[raw.haul?.courier];
  if(courier&&Object.keys(raw.haul?.bag??{}).length){
   const k2=id+':loaded:'+k,q=at({x:courier.x,y:courier.y});
   stow('drops',k2,{id:k2,...q,pack:{...raw.haul.bag},flag:name(raw.flag),reserved:null});
  }
  for(const item of ['wood','stone','fiber','dirt','ore','crystal'])if(Number.isInteger(v.materials?.[item])&&v.materials[item]>0)pack[item]=v.materials[item];
  if(Object.keys(pack).length){
   if(!Number.isFinite(v.x+v.y))throw Error('A construction site is missing its position.');
   const key=id+':reserved:'+k;stow('drops',key,{id:key,x:v.x,y:v.y,pack,flag:name(v.flag),reserved:null});
  }
 }
 for(const [k,raw] of mapRows(source.director??{},'towns')){
   const v=at(structuredClone(raw));v.id=name(k);if(Object.hasOwn(host.director?.towns??{},v.id))throw Error('This town would overlap an existing town.');
   if(atlasCoords.test(k))[v.cx,v.cy]=chunkAt(v.x,v.y);
   idFields(v,['flag','leader','captain','origin','target','parent','regent','advisor']);delete v.security;
   if(v.occupation){delete v.occupation.delegate;clock(v.occupation,['since','next','selectAt']);}v.structures=idList(v.structures);v.roster=idList(v.roster);
   if(Array.isArray(v.scoutStops))for(const point of v.scoutStops)at(point);
   if(v.project){
    move(v,'project');idFields(v.project,['flag','source']);
    if(v.project.haul)idFields(v.project.haul,['courier']);
    clock(v.project,['started','nextWork','sourceAt']);
   }
   clock(v,['nextGrowth','nextGuard','raidAt','nextRecruit','nextOutpost','warAt','scoutDeadline','roadPatrolAt','tavernCompanyAt']);
   // Separate campaigns cannot carry an existing diplomatic promise or hostile command into each other.
   v.relation=0;
   towns[v.id]=v;
  }
 }catch(e){return atlasFailure(e.message);}
 // Commit once all collision and reference validation is complete.
 for(const [field,contents] of Object.entries(staged)){
  if(['waterFeeds','snowWater','sedimentBed','sedimentLoad','riverChart','riverBeds','terrainGrade'].includes(field)&&!host[field]&&!Object.keys(contents).length)continue;
  host[field]={...host[field],...contents};
 }
 if(host.waterCycle)host.waterCycle.imported=(host.waterCycle.imported??0)+['waterFeeds','snowWater','voxelWater']
  .reduce((total,field)=>total+Object.values(staged[field]).reduce((n,v)=>n+(Number.isFinite(v)?v:0),0),0);
 if(Object.keys(towns).length){host.director??={reports:[],serial:0,events:{},journal:[],towns:{}};host.director.towns={...host.director.towns,...towns};}
 if(Object.values(staged.walls).some(w=>w.shifted))host.movedWalls=true;
 (host.atlas??=[]).push(area);
 host.mapRevision=(host.mapRevision??0)+1;
 const p=source.players[2];
 const arrival={x:p.x+dx,y:p.y+dy,inside:name(p.inside)};
 return {ok:true,id,offset:{x:dx,y:dy},arrival,bounds:{minX:l,minY:t,maxX:r,maxY:b},towns:Object.keys(towns).length,seaWidth:seam};
}
