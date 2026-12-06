import {paintFootSplashes} from './foot-splash.mjs';
import {roadFinish,classicRoadStroke,classicRoadJoint} from './road-surfaces.mjs';
import {factionVisuals} from './factions.mjs';
import {impactSpace} from "./impact-audio.mjs";
import {paintWorldPrecipitation} from './precipitation.mjs';
import {fogShown,fogStamp} from './distance-fog.mjs';
import {hostileRankLabel,isWildPackAlpha,wildType,oozeMass,oozeTint} from './wildlife.mjs';
import {architectureStyle,architectureOutline,entranceSign} from './architecture.mjs';
import {attackAnimationClock,meleeVisualHeading,humanHeadShape,humanVisual,resourceVisualScale,treeFallPose,TREE_FALL_SECONDS,architectureFurnishings,drawYardProp,drawEntrancePlaque} from './assets3d.mjs';
import {drawMarchPennant,marchBanners} from './march.mjs';
import {DAY,realmCalendarTime,REALM_BIOMES,REALM_FLORA,realmBiomeAt,SIDE,chunkAt,terrain,hash,resourceNodeAt,roadAt,roadTier,roadGeometryAt,STREET_WIDTH,sitesFor,waterTile,cellKey,distance,surfaceAt,marineWaterAt,tideLevel,waterSurfaceLevel,waterAt,voxelType,realmClimate,realmNightShade,roadSurfaceHeight} from './world.mjs';
import {explored,constructionCarriers,roomBounds,doorPoint,inRoom,buildingAngle,houseSpec,houseLevel,matchingHouseFloor,yardPropAt,corpseOnGround,corpseOnActor,corpseCarryPose,bodyCartViews} from './sim.mjs';
import {tileElevation,smoothWaterColor as waterColor,smoothWaterOpacity as waterOpacity,waterBlend,waterBlendDuration,waterTravelDuration,waterSightSnapshot,waterMix,regionMapStamp,bridgeRenderCell} from './terrain3d.mjs';
const seasonGround=[
 {sand:'#b8aa83',grass:'#759258',forest:'#4a754c',hill:'#86815e',peak:'#92968a'},
 {sand:'#c4ae7c',grass:'#858a52',forest:'#52734a',hill:'#93835c',peak:'#a09b83'},
 {sand:'#ad9171',grass:'#998456',forest:'#785a43',hill:'#8b735c',peak:'#8c8b83'},
 {sand:'#989e96',grass:'#89968c',forest:'#647b75',hill:'#859299',peak:'#afb9bf'}
];
const smooth=(lo,hi,v)=>{const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t);};
const lerp=(a,b,w)=>a+(b-a)*w;
const colorVector=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const blendVector=(a,b,w)=>[lerp(a[0],b[0],w),lerp(a[1],b[1],w),lerp(a[2],b[2],w)];
const clampColor=c=>Math.min(1,Math.max(0,c));
const soilTints={seabed:colorVector('#4e615a'),shoal:colorVector('#9c966d'),mud:colorVector('#544d3b'),stone:colorVector('#777e7e'),rubble:colorVector('#92948a'),snow:colorVector('#e4eff0')};
const groundKinds=['sand','grass','forest','hill','peak'];
const groundField=(s,x,y,span,channel)=>{
 const u=x/span,v=y/span,a=Math.floor(u),b=Math.floor(v),m=smooth(0,1,u-a),n=smooth(0,1,v-b);
 return lerp(lerp(hash(s.seed,a,b,channel),hash(s.seed,a+1,b,channel),m),
  lerp(hash(s.seed,a,b+1,channel),hash(s.seed,a+1,b+1,channel),m),n);
};
// Color is sampled at mesh vertices, not assigned to entire tiles or stamped
// over the view. Every shared corner consumes the same neighboring materials,
// so the raster interpolates smoothly across tile/biome boundaries.
export function makeGroundShading(s,climate,snow=Math.round(climate.snowCover*12)/12,fade=Math.round(climate.blend*12)/12){
 const cells=new Map(),vertices=new Map();
 const p=Object.fromEntries(groundKinds.map(k=>[k,blendVector(colorVector(seasonGround[climate.index][k]),colorVector(seasonGround[climate.blendTo][k]),fade)]));
 const tile=(x,y)=>{
  const id=cellKey(x,y);let q=cells.get(id);
  if(!q){
   const kind=terrain(s,x,y),material=voxelType(s,x,y),d=s.tileEarth?.[id]??0;
   q={kind,material,depth:d,height:tileElevation(s,x,y),ecology:realmBiomeAt(s,x,y,kind)};cells.set(id,q);
  }
  return q;
 };
 return function vertex(x,y,light=true){
  const id=cellKey(x,y),key=id+(light?'+':'-');let color=vertices.get(key);
  if(color)return color;
  const mid=!Number.isInteger(x);
  const i=Math.floor(x-.5),j=Math.floor(y-.5),a=tile(i,j),b=tile(i+1,j),c=tile(i,j+1),d=tile(i+1,j+1);
  const t=mid?[a]:[a,b,c,d],avg=(key,value)=>t.reduce((n,q)=>n+Number(q[key]===value),0)/t.length;
  const h=mid?a.height:(a.height+b.height+c.height+d.height)*.25;
  let dx,dy;
  if(mid){
   dx=(tile(i+1,j).height-tile(i-1,j).height)*.5;dy=(tile(i,j+1).height-tile(i,j-1).height)*.5;
  }else{
   dx=(b.height+d.height-a.height-c.height)*.5;dy=(c.height+d.height-a.height-b.height)*.5;
  }
  const slope=Math.hypot(dx,dy),forest=avg('kind','forest'),river=avg('kind','river');
  const moisture=Math.max(0,Math.min(1,.21+.51*forest+.15*river+.26*(groundField(s,x,y,11,811)-.5)));
  const detail=groundField(s,x,y,3,812)-.5;
  const cut=t.reduce((n,q)=>n+Math.max(0,-q.depth),0)/t.length;
  const coast=(1-smooth(.10,.43,h))*smooth(-.30,-.01,h);
  const high=smooth(.95,2.16,h),alpine=smooth(1.59,2.78,h);
  const rock=Math.max(.78*avg('material','stone'),.68*alpine+.26*smooth(.18,1.15,slope));
  let rgb=blendVector(p.grass,p.forest,moisture);
 if(s.biomeEcology===1){
  const tint=[0,0,0];let weight=0;
  for(const q of t){
   const v=REALM_BIOMES[q.ecology]?.ground;
   if(v){weight++;for(let k=0;k<3;k++)tint[k]+=v[k];}
  }
  if(weight)rgb=blendVector(rgb,tint.map(v=>v/weight),.38*weight/t.length);
 }
  rgb=blendVector(rgb,p.hill,high*.84);
  rgb=blendVector(rgb,p.peak,alpine*.90);
  rgb=blendVector(rgb,p.sand,coast*.97);
  rgb=blendVector(rgb,soilTints.shoal,river*.19*smooth(.24,1.15,h));
  rgb=blendVector(rgb,soilTints.mud,Math.min(.40,cut*.033));
  rgb=blendVector(rgb,soilTints.stone,rock);
  rgb=blendVector(rgb,soilTints.rubble,avg('material','rubble')*.83);
  rgb=blendVector(rgb,soilTints.seabed,(1-smooth(-.47,.09,h))*.93);
  rgb=blendVector(rgb,soilTints.snow,snow*smooth(-.02,.58,h)*(.65+.24*alpine-.16*forest));
  const len=Math.hypot(dx*2,dy*2,1),facing=light?(.815+.78*dx+.86*dy)/len:.815;
  const grade=1+Math.max(-.29,Math.min(.14,(facing-.815)*.42))+detail*.055;
  color=rgb.map(v=>clampColor(v*grade));vertices.set(key,color);
  return color;
 };
}
const groundCss=(r,g,b)=>'rgb('+Math.round(r*255)+','+Math.round(g*255)+','+Math.round(b*255)+')';
const leafColors=[['#335941','#57905c','#577d4b','#eea29f'],['#33523b','#618551','#627a40','#e4a75f'],['#6f492d','#ab7546','#835831','#e5a358'],['#425b51','#648074','#647567','#a8ac92']];
function seasonColor(a,b,t){
 const u=parseInt(a.slice(1),16),v=parseInt(b.slice(1),16);
 return '#'+[16,8,0].map(k=>Math.round(((u>>k)&255)*(1-t)+((v>>k)&255)*t).toString(16).padStart(2,'0')).join('');
}
const roofs={well:'#83a4a2',gatherer:'#809860',flag:'#d6a25f',tent:'#d3b473',hovel:'#9f7653',house:'#a4754a',home:'#b96e4e',lumber:'#b18c5b',mine:'#6b7485',store:'#8c7e56',market:'#bd7854',bank:'#a49673',tavern:'#874931',school:'#42625d',smith:'#826971',barracks:'#a54e43',range:'#7f913e',university:'#7779a4',tower:'#9da6a3'};
const br={gatherer:'❋',flag:'⚑',tent:'⌂',builder:'⚒',hovel:'⌂',house:'⌂',home:'⌂',lumber:'Ⅱ',mine:'⛏',store:'▣',market:'✦',bank:'◎',tavern:'♨',school:'▤',smith:'⚒',barracks:'✶',range:'⌖',university:'✧',tower:'▥'};
const roads={dirt:'#ab936a',wood:'#97654e',stone:'#b1ad9c'};
function dot(ctx,x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function ellipse(ctx,x,y,w,h,col){ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();}
function stroke(ctx,x,y,x2,y2,col,w){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
function shape(ctx,points,col){ctx.fillStyle=col;ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();ctx.fill();}
function label(ctx,msg,x,y,font=12,col='#eee3c9',alignment='center'){
 ctx.textAlign=alignment;ctx.font='600 '+font+'px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#111d20e1';
 ctx.strokeText(msg,x,y);ctx.fillStyle=col;ctx.fillText(msg,x,y);
}
function classicHumanFace(ctx,look,ink,armor,x,y,r,facing){
 const [jaw,brow,length,cheek]=humanHeadShape(look),fx=r*ink.face;
 const h=y-r*.61,w=fx*.40*brow,height=r*.38*length;
 const sign=Math.cos(facing)<0?-1:1;
 const hair=ink.hair,long=['shoulder','locks'].includes(look.hair);
 const hat=armor==='armor',hood=armor==='robes';
 if(long&&!hat)ellipse(ctx,x,h+r*.27,w*1.26,height*1.34,hair);
 if(look.head==='square'||look.head==='heart'||look.head==='angular'){
  shape(ctx,[[x-w*.74,h-height],[x+w*.74,h-height],[x+w,h-height*.09],[x+w*jaw*.76,h+height*.80],[x-w*jaw*.76,h+height*.80],[x-w,h-height*.09]],ink.skin);
 }else ellipse(ctx,x,h,w,height,ink.skin);
 if(hat){
  ellipse(ctx,x,h-height*.58,w*1.16,height*.64,'#9cafb4');
  stroke(ctx,x-w,h-height*.10,x+w,h-height*.10,'#526674',Math.max(.65,r*.14));
 }else if(hood){
  ellipse(ctx,x,h-height*.65,w*1.20,height*.63,'#78639c');
  for(const d of [-1,1])stroke(ctx,x+d*w*.94,h-height*.9,x+d*w*.80,h+height*.76,'#655386',Math.max(.50,r*.12));
 }else if(look.hair!=='bald'){
  const k=look.hair==='cropped'?.38:look.hair==='curly'?.77:.55;
  ellipse(ctx,x,h-height*.63,w*1.03,height*k,hair);
  if(look.hair==='sidepart'||look.hair==='swept')ellipse(ctx,x+sign*w*.34,h-height*.80,w*.70,height*.29,hair);
  if(look.hair==='braid'||look.hair==='ponytail')stroke(ctx,x-sign*w*.67,h-height*.34,x-sign*w*.97,h+height*1.39,hair,Math.max(.65,r*(look.hair==='braid'?.16:.23)));
  if(look.hair==='bun')dot(ctx,x-sign*w*.82,h-height*.97,r*.18,hair);
  if(look.hair==='crest'||look.hair==='undercut')ellipse(ctx,x+sign*w*.14,h-height*1.09,w*(look.hair==='crest'?.37:.65),height*.55,hair);
  if(look.hair==='curly')for(let i=-1;i<=1;i++)dot(ctx,x+w*.63*i,h-height*(i===0?.96:.77),r*.13,hair);
  if(look.hair==='locks')for(const d of [-1,1])stroke(ctx,x+d*w*.86,h-height*.29,x+d*w*1.04,h+height*1.35,hair,Math.max(.65,r*.17));
 }
 if(r>=4){
  const px=x+Math.cos(facing)*w*.25,py=h+Math.sin(facing)*height*.17;
  dot(ctx,px-w*.25,py,Math.max(.44,r*.069),'#302923');dot(ctx,px+w*.25,py,Math.max(.44,r*.069),'#302923');
 }
}
export function drawClassicActor(ctx,o,x,y,z,color,combatTime,seed=0){
 if(o.child)z*=.66;
 const beast=wildType(o);
 if(beast){
  const a=Math.atan2(o.aimY??0,o.aimX??1),r=z*.29*(beast.shape==='ooze'?oozeMass(o):1);
  const tone=beast.shape==='ooze'?oozeTint(beast.color,o):beast.color;
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  const size=beast.shape==='stinger'||beast.shape==='shell'?1.23:1;
  const stride=Math.sin(o.gait??0)*(o.stride??0)*r*.19;
  const cue=o.presentation?o.presentation.cue:o.combatCue,clock=attackAnimationClock(cue,o.presentation?.time??combatTime);
  const leap=cue&&clock>=cue.impact&&clock<(cue.contactEnd??0)?r*.24:0;
  ellipse(ctx,0,0,r*1.35*size,r*.77,'#13212288');
  if(beast.shape==='spider'||beast.shape==='shell'){
   for(const side of [-1,1])for(let i=0;i<(beast.shape==='spider'?4:3);i++){
    const u=(i-1.4)*r*.43;
    stroke(ctx,u,side*r*.22,u+stride*(i%2?1:-1),side*r*.98,beast.color,Math.max(.7,r*.18));
   }
  }else if(beast.shape!=='ooze'){
   for(const side of [-1,1])for(const fore of [-.54,.22])dot(ctx,(fore*r)+side*stride,side*r*.50,r*.19,beast.accent);
  }
  ellipse(ctx,-r*.16,0,r*.89*size,r*.59*size,tone);
  dot(ctx,r*.67+leap,0,r*.38,beast.shape==='ooze'?tone:beast.accent);
  if(beast.shape==='stinger'||beast.shape==='raptor')stroke(ctx,-r*.65,0,-r*1.35,-r*.33,beast.accent,r*.18);
  ctx.restore();return;
 }
 const {look,visual:ink}=!o.creature&&!o.dead?humanVisual(o,seed):{};
 if(ink)z*=ink.height;
 const r=z*.29,d=o.face??1,weapon=o.weapon??o.watch?.issued??(o.creature&&Number.isFinite(combatTime)?(o.tier===1?'axe':o.tier===2?'bow':'wand'):null);
 const guarded=o.guardHeld||(o.guardUntil??0)>combatTime;
 const forward=Math.atan2(o.aimY??0,o.aimX??d);
 const cue=o.presentation?o.presentation.cue:o.combatCue;combatTime=attackAnimationClock(cue,o.presentation?.time??combatTime);
 const animated=cue&&combatTime>=cue.start-.03&&combatTime<cue.end;
 if((o.wardHP??0)>0){
  dot(ctx,x,y,z*.57,'#8574c72a');
  ctx.strokeStyle='#a997f6';ctx.lineWidth=Math.max(1,z*.045);ctx.beginPath();ctx.arc(x,y,z*.57,0,Math.PI*2);ctx.stroke();
 }
 ellipse(ctx,x,y+r*.48,r*1.15,r*.55,'#13212288');
 if(o.hp<=0){ellipse(ctx,x,y,r*1.2,r*.55,'#723b39');return;}
 if(o.rest?.settled){ellipse(ctx,x,y,r*1.15,r*.53,'#866f65');dot(ctx,x-d*r*.86,y,r*.30,ink?.skin??'#cda37b');return;}
 const stride=Math.sin(o.gait??0)*(o.stride??0)*r*.33,shoulder=ink?.shoulder??1,waist=ink?.waist??1;
 stroke(ctx,x-r*.38*waist,y+r*.28,x-r*.56*waist+stride,y+r*.74-stride*.65,'#1e2630',r*.29);
 stroke(ctx,x+r*.35*waist,y+r*.27,x+r*.52*waist-stride,y+r*.74+stride*.65,'#1e2630',r*.29);
 shape(ctx,[[x-r*.65*shoulder,y-r*.21],[x+r*.65*shoulder,y-r*.21],[x+r*.49*waist,y+r*.47],[x-r*.49*waist,y+r*.47]],o.armor==='armor'?'#98abb1':o.armor==='robes'?'#584b8e':ink&&o.armor==='leathers'?'#84573c':color);
 if((o.armor==='armor'||o.armor==='robes')&&o.factionColor)stroke(ctx,x-r*.27,y-r*.09,x+r*.28,y+r*.33,o.factionColor,Math.max(1,r*.24));
 if(ink){
  if(o.armor==='leathers')stroke(ctx,x-r*.32*shoulder,y-r*.14,x+r*.31*waist,y+r*.27,'#c49361',Math.max(.65,r*.14));
  if(o.armor==='armor')for(const side of [-1,1])ellipse(ctx,x+side*r*.59*shoulder,y-r*.09,r*.22,r*.19,'#bbc5c6');
  if(o.armor==='robes')shape(ctx,[[x-r*.44*waist,y+r*.16],[x+r*.44*waist,y+r*.16],[x+r*.53*waist,y+r*.65],[x-r*.53*waist,y+r*.65]],'#655187');
  classicHumanFace(ctx,look,ink,o.armor,x,y,r,forward);
 }else{
  dot(ctx,x,y-r*.62,r*.41,'#d4ae84');
  ellipse(ctx,x,y-r*.76,r*.39,r*.19,o.armor==='armor'?'#9cafb4':'#3c2824');
 }
 if(guarded){
  const ux=Math.cos(forward),uy=Math.sin(forward);
  const px=x+r*.8*ux,py=y+r*.8*uy;
  stroke(ctx,px-r*.72*uy,py+r*.72*ux,px+r*.72*uy,py-r*.72*ux,'#9ab4bf',r*.38);
  stroke(ctx,px-r*.70*uy,py+r*.70*ux,px+r*.70*uy,py-r*.70*ux,'#e9f4db',r*.11);
 }
 if(animated&&cue.kind==='melee'){
  const aim=meleeVisualHeading(o,cue),end=cue.contactEnd??cue.impact+.125;
  const stretch=(now,a,b)=>Math.max(0,Math.min(1,(now-a)/Math.max(.001,b-a)));
  const prepared=stretch(combatTime,cue.start,cue.impact),cut=stretch(combatTime,cue.impact,end),recovered=stretch(combatTime,end,cue.end);
  const phase=combatTime<cue.impact?-.32-.73*prepared:combatTime<=end?-1.05+2.10*cut:1.05-.70*recovered;
  const h=aim+phase, len=r*(weapon==='gauntlet'?1.5:2.7);
  const a=x+Math.cos(h)*r*.53,b=y+Math.sin(h)*r*.53;
  stroke(ctx,a,b,x+Math.cos(h)*len,y+Math.sin(h)*len,'#fae8b9',r*.19);
  if(combatTime>=cue.impact&&combatTime<=end){
   ctx.strokeStyle='#fff1c5b0';ctx.lineWidth=Math.max(1,z*.033);ctx.beginPath();
   ctx.arc(x,y,z*Math.min(cue.range??1.5,1.35),aim-1.05,Math.max(aim-1.04,h));ctx.stroke();
  }
  return;
 }
 if(animated&&cue.kind!=='melee'){
  const ax=x+Math.cos(forward)*r*1.45,ay=y+Math.sin(forward)*r*1.45;
  stroke(ctx,x,y,ax,ay,cue.kind==='ranged'?'#e6bd7f':'#c9b9ff',r*.18);
  if(cue.kind==='ranged')stroke(ctx,ax-Math.sin(forward)*r*.58,ay+Math.cos(forward)*r*.58,ax+Math.sin(forward)*r*.58,ay-Math.cos(forward)*r*.58,'#e6bd7f',r*.14);
  else dot(ctx,ax,ay,r*(.19+.20*Math.max(0,1-Math.abs(combatTime-cue.impact)*4)),cue.kind==='heal'?'#9ee9ae':cue.kind==='shield'?'#ba9bee':'#ff9d4f');
  return;
 }
 if(weapon){
  const sx=x+d*r*.72,sy=y+.05*r,r2=r*.8;
  if(weapon==='book'){ctx.fillStyle='#8c63c3';ctx.fillRect(sx-r*.28,sy-r*.8,r*.54,r*.63);}
  else if(weapon==='gauntlet'){dot(ctx,sx,sy,r*.25,'#c6c4b8');dot(ctx,x-d*r*.72,sy,r*.25,'#c6c4b8');}
  else if(weapon==='bow'||weapon==='crossbow'){
   ctx.strokeStyle='#e1b875';ctx.lineWidth=r*.14;ctx.beginPath();ctx.moveTo(sx,sy-r2);ctx.quadraticCurveTo(sx+d*r*.88,sy,sx,sy+r2);ctx.closePath();ctx.stroke();
   if(weapon==='crossbow')stroke(ctx,sx-d*r*.25,sy,sx+d*r*.60,sy,'#bbd5cf',r*.19);
  }else{
   const metal=weapon==='sword'||weapon==='axe';
   stroke(ctx,sx,sy+r*.68,sx+d*r*.31,sy-r2,metal?'#d7e1db':'#ba9668',r*(metal?.21:.13));
   if(weapon==='axe')ellipse(ctx,sx+d*r*.53,sy-r2,r*.35,r*.24,'#d9e1da');
   if(weapon==='wand'||weapon==='spellstaff')dot(ctx,sx+d*r*.31,sy-r2,r*.2,'#91f3dd');
  }
 }
}
function drawFallingTree(ctx,node,x,y,z,plants,snow,time,variation){
 const pose=treeFallPose(node,time,variation);
 if(!pose||!pose.opacity)return;
 z*=resourceVisualScale(node);
 const sp=Math.sin(pose.angle),cs=Math.cos(pose.angle),{x:dx,y:dy,opacity}=pose;
 const pivotY=y-z*.09;
 const sx=1-sp+Math.abs(dy)*sp,sy=sp*(dy>=0?-dx:dx);
 const pt=(u,h)=>[x+(dx*h*sp+u*sx)*z,pivotY+((dy*sp*.76-cs)*h+u*sy)*z];
 ctx.save();ctx.globalAlpha=opacity;
 const [a,b]=pt(0,0),[c,d]=pt(0,.53);
 stroke(ctx,a,b,c,d,'#71513a',z*.095);
 shape(ctx,[pt(-.36,.21),pt(0,1.12),pt(.36,.21)],plants[0]);
 shape(ctx,[pt(-.27,.42),pt(-.015,1.09),pt(.18,.39)],plants[1]);
 if(snow>.18)shape(ctx,[pt(-.15,.69),pt(0,1.08),pt(.13,.65)],'rgba(237,248,250,'+snow*.88+')');
 ctx.restore();
}
function nodeDraw(ctx,n,x,y,z,t,plants,snow,plant=null,hasFruit=true){
 if(n==='tree'){
  z*=plant?.scale??1;
  ellipse(ctx,x,y+z*.14,z*.29,z*.15,'#16251f88');
  stroke(ctx,x,y+z*.2,x,y-z*.18,plant?.bark??(plant?.shape==='narrow'?'#b3a68a':'#71513a'),z*.095);
  if(plant&&plant.shape!=='cone'){
   const narrow=plant.shape==='narrow',droop=plant.shape==='droop';
   ellipse(ctx,x,y-z*.30,z*(narrow?.18:.34),z*(narrow?.42:.28),plants[0]);
   ellipse(ctx,x-z*(narrow?.04:.11),y-z*.38,z*(narrow?.12:.23),z*(narrow?.31:.21),plants[1]);
   if(droop){ellipse(ctx,x-z*.26,y-z*.11,z*.14,z*.29,plants[0]);ellipse(ctx,x+z*.24,y-z*.10,z*.13,z*.31,plants[0]);}
   if(snow>.25)ellipse(ctx,x-z*.05,y-z*(narrow?.61:.48),z*(narrow?.10:.18),z*.08,'rgba(237,248,250,'+snow*.74+')');
   return;
  }
  shape(ctx,[[x-z*.36,y+z*.05],[x,y-z*.62],[x+z*.36,y+z*.05]],plants[0]);
  shape(ctx,[[x-z*.27,y-z*.10],[x-z*.015,y-z*.60],[x+z*.18,y-z*.16]],plants[1]);
  if(snow>.18)shape(ctx,[[x-z*.15,y-z*.31],[x,y-z*.59],[x+z*.13,y-z*.27]],'rgba(237,248,250,'+snow*.88+')');
 }else if(n==='grass'){
  const base=plants[0],tip=plants[1];
  for(const [dx,h] of [[-.23,.20],[-.13,.35],[.02,.44],[.16,.29],[.25,.18]]){
   const i=x+dx*z*.64;stroke(ctx,i,y+z*.08,i+dx*z*.33,y-z*h*.65,base,Math.max(1,z*.039));
   if(z>17)stroke(ctx,i+dx*z*.2,y-z*h*.30,i+dx*z*.33,y-z*h*.65,tip,Math.max(1,z*.022));
  }
 }else if(n==='bush'){
  for(const [dx,dy,r] of [[-.17,.04,.19],[.12,.07,.20],[0,-.09,.21]])dot(ctx,x+dx*z,y+dy*z,r*z,plants[2]);
  if(hasFruit)for(const [dx,dy] of [[-.12,.10],[.11,-.06],[.23,.07]])dot(ctx,x+dx*z,y+dy*z,.047*z,plant?.berry??plants[3]);
 }else if(n==='stone')shape(ctx,[[x-z*.27,y+z*.14],[x-z*.17,y-z*.12],[x+z*.10,y-z*.18],[x+z*.25,y+z*.10]],'#a1a39c');
 else if(n==='spring'){ellipse(ctx,x,y,z*.35,z*.23,'#224a58');ellipse(ctx,x,y-z*.015,z*.28,z*.18,'#73b1bf');}
 else if(n==='stump')ellipse(ctx,x,y,z*.19,z*.135,'#c99764');
 else if(n==='sapling'){stroke(ctx,x,y+z*.15,x,y-z*.19,'#745539',z*.06);dot(ctx,x,y-z*.17,z*.14,'#8abb63');}
}
function building(ctx,b,x,y,z){
 const r=z*b.radius;
 if(!b.hp){shape(ctx,[[x-r*.7,y],[x-r*.3,y-r*.38],[x+r*.65,y-r*.1],[x+r*.52,y+r*.3]],'#666461');return;}
 if(b.type==='flag'){
  stroke(ctx,x,y+r*.46,x,y-r*.75,'#e3c68d',Math.max(1,r*.12));shape(ctx,[[x,y-r*.74],[x+r*.8,y-r*.61],[x+r*.55,y-r*.36],[x,y-r*.38]],b.factionColor??'#eb9966');return;
 }
 ellipse(ctx,x,y+r*.42,r,r*.44,'#14221db7');
 if(b.type==='well'){
  ellipse(ctx,x,y+r*.17,r*.78,r*.59,'#736f68');
  ellipse(ctx,x,y-r*.03,r*.76,r*.54,'#bcb098');
  ellipse(ctx,x,y-r*.04,r*.53,r*.34,'#293c3c');
  ellipse(ctx,x,y+r*.01,r*.42,r*.23,'#649896');
  stroke(ctx,x-r*.57,y+r*.20,x-r*.57,y-r*.67,'#76533d',Math.max(1,r*.13));
  stroke(ctx,x+r*.57,y+r*.20,x+r*.57,y-r*.67,'#76533d',Math.max(1,r*.13));
  stroke(ctx,x-r*.63,y-r*.65,x+r*.63,y-r*.65,'#aa8253',Math.max(1,r*.17));
  stroke(ctx,x,y-r*.64,x,y+r*.12,'#c7af86',Math.max(.7,r*.06));return;
 }
 if(b.type==='tent'){
  shape(ctx,[[x-r*.82,y+r*.40],[x,y-r*.65],[x+r*.82,y+r*.42]],'#cbb381');
  shape(ctx,[[x-r*.28,y+r*.42],[x,y-r*.17],[x+r*.24,y+r*.42]],'#423937');return;
 }
 ctx.fillStyle='#3c3e3b';ctx.fillRect(x-r*.75,y-r*.14,r*1.5,r*.61);
 const hue=roofs[b.type]??'#aaa';
 shape(ctx,[[x-r*.9,y-r*.05],[x-r*.56,y-r*.58],[x+r*.56,y-r*.58],[x+r*.9,y-r*.05]],hue);
 stroke(ctx,x-r*.30,y-r*.51,x+r*.31,y-r*.51,'#f3dca77b',Math.max(1,r*.05));
 ctx.fillStyle='#e1bd70';ctx.fillRect(x+r*.39,y+r*.10,r*.14,r*.13);
 if(z>16)label(ctx,br[b.type]??'⌂',x,y+r*.19,Math.max(10,Math.min(r*.52,24)),'#ebddbc');
}
const mapAtlases=new WeakMap();
// One shared color surface in the Classic map. Raster samples are barycentric
// weights of the actual diamond vertices, not a blur of colored tile blocks.
// The hard mask preserves fog boundaries, even when a display scales pixels.
function classicGround(ctx,s,p,owner,cam,shade,x0,y0,x1,y1){
 if(!owner||cam.scale<3)return false;
 const n=Math.min(8,Math.max(2,Math.round(cam.scale/4))),w=(x1-x0+1)*n,h=(y1-y0+1)*n;
 if(w*h>900000)return false;
 const pixels=ctx.createImageData?.(w,h);if(!pixels?.data)return false;
 const weights=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=(i+.5)/n,v=(j+.5)/n;
  if(v<=u&&v<=1-u)weights.push([0,1-u-v,u-v,2*v]);
  else if(u>=v&&u>=1-v)weights.push([1,u-v,u+v-1,2*(1-u)]);
  else if(v>=u&&v>=1-u)weights.push([2,u+v-1,v-u,2*(1-v)]);
  else weights.push([3,v-u,1-u-v,2*u]);
 }
 const {data}=pixels,scale=cam.scale,ox=(x0-cam.x)*scale+cam.w/2,oy=(y0-cam.y)*scale+cam.h/2;
 ctx.save();ctx.beginPath();
 for(let y=y0;y<=y1;y++){
  let first=null;
  for(let x=x0;x<=x1+1;x++){
   if(x>x1||!explored(p,x,y)){
    if(first!==null){ctx.rect(ox+(first-x0)*scale,oy+(y-y0)*scale,(x-first)*scale,scale);first=null;}continue;
   }
   first??=x;
   const corners=[shade(x,y,false),shade(x+1,y,false),shade(x+1,y+1,false),shade(x,y+1,false)];
   const center=shade(x+.5,y+.5,false),start=4*((y-y0)*n*w+(x-x0)*n);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const [edge,a,b,c]=weights[j*n+i],u=corners[edge],v=corners[(edge+1)%4],k=start+4*(j*w+i);
    for(let d=0;d<3;d++)data[k+d]=(u[d]*a+v[d]*b+center[d]*c)*255;
    data[k+3]=255;
   }
  }
 }
 ctx.clip();
 const surface=owner.createElement('canvas');surface.width=w;surface.height=h;
 const layer=surface.getContext('2d');
 if(!layer?.putImageData){ctx.restore();return false;}
 layer.putImageData(pixels,0,0);
 ctx.imageSmoothingEnabled=true;ctx.drawImage(surface,ox,oy,w*scale/n,h*scale/n);ctx.restore();
 return true;
}
function mapArt(ctx,s,p,cam,c,owner,falls,bridges,heraldry,bounds){
 const width=cam.w,height=cam.h,z=cam.scale;
 const X=x=>(x-cam.x)*z+width/2,Y=y=>(y-cam.y)*z+height/2;
 const mist=cam.mist,roadNames=z>9,snow=Math.round(c.snowCover*14)/14,b=Math.round(c.blend*16)/16;
 const plants=leafColors[c.index].map((v,i)=>seasonColor(v,leafColors[c.blendTo][i],b));
 const shade=makeGroundShading(s,c,snow,b);
 const roadPalette=Object.fromEntries(Object.entries(roads).map(([k,v])=>[k,seasonColor(v,'#d7dfe1',snow*.39)]));
 ctx.fillStyle='#14242c';ctx.fillRect(0,0,width,height);
 const {x0,x1,y0,y1}=bounds,landRoads=[];
 const shaded=classicGround(ctx,s,p,owner,cam,shade,x0,y0,x1,y1);
 const lx=Math.floor(x0/SIDE),rx=Math.floor(x1/SIDE),ly=Math.floor(y0/SIDE),ry=Math.floor(y1/SIDE);
 for(let cy=ly;cy<=ry;cy++)for(let cx=lx;cx<=rx;cx++){
  const mask=p.vision[cellKey(cx,cy)],sx=cx*SIDE,sy=cy*SIDE;if(!mask)continue;
  const claim=s.claims[cellKey(cx,cy)],ink=claim?(heraldry.banner(claim)?.color??'#e6b350'):null;
  for(let yy=0;yy<SIDE;yy++){
   const row=mask[yy];if(!row)continue;
   for(let xx=0;xx<SIDE;xx++){
    if(!(row&(1<<xx)))continue;
    const x=sx+xx,y=sy+yy;
    if(x<x0||x>x1||y<y0||y>y1)continue;
    const tx=X(x),ty=Y(y),raw=terrain(s,x,y);
    // Ocean datum is baked into the static atlas, but the finite mobile
    // freshwater, momentum and foam each stay out of its cache key.
    const t=raw==='river'?'sand':s.directed?surfaceAt(s,x,y):raw;
    const marineDepth=t==='ocean'?Math.max(0,tideLevel(s)-tileElevation(s,x,y)):null;
    if(marineDepth!==null||!shaded){
     ctx.fillStyle=groundCss(...shade(x+.5,y+.5,false));
     // Water joins its neighboring tile by half a pixel; ground is sampled
     // continuously under the built surfaces rather than painted as squares.
     ctx.fillRect(tx,ty,z+(z>=1?.42:0),z+(z>=1?.42:0));
     if(marineDepth!==null&&marineDepth>0){ctx.globalAlpha=waterOpacity(marineDepth);ctx.fillStyle=waterColor(marineDepth);ctx.fillRect(tx,ty,z,z);ctx.globalAlpha=1;}
    }
    if(raw==='river'&&!s.waterFeeds&&!s.waters?.[cellKey(x,y)]){
     const bed=tileElevation(s,x,y),head=waterSurfaceLevel(s,x,y,bed,raw);
     if(head!==null){ctx.globalAlpha=waterOpacity(head-bed);ctx.fillStyle=waterColor(head-bed);ctx.fillRect(tx,ty,z,z);ctx.globalAlpha=1;}
    }
    if(!fogShown(mist,x+.5,y+.5,6,true))continue;
    if(z>5&&t==='peak')shape(ctx,[[tx+z*.18,ty+z*.83],[tx+z*.54,ty+z*.19],[tx+z*.81,ty+z*.84]],'#b2b4aa7f');
    if(claim){
     ctx.fillStyle=ink+'35';ctx.fillRect(tx,ty,z,z);
     if(z>6&&(!xx||!yy||xx===15||yy===15))stroke(ctx,tx,ty,tx+z,ty,ink+'87',.8);
    }
    const r=roadAt(s,x,y),tier=roadTier(s,x,y);
    const bridge=tier&&tier!=='foot'?bridgeRenderCell(s,x,y,(u,v)=>explored(p,u,v)):null;
    if(bridge)bridges.push({...bridge,hue:tier==='home'?(bridge.kind==='stone'?'#d6c6a4':'#c0a275'):roadPalette[bridge.kind]});
    else if(tier)landRoads.push({x,y,r,tier});
    if(z>=8){
     const node=resourceNodeAt(s,x,y),n=node?.kind;
     nodeDraw(ctx,n==='spring'&&s.directed&&!waterAt(s,x,y)?'stone':n,tx+z*.5,ty+z*.5,z*resourceVisualScale(node),t,plants,snow,REALM_FLORA[node?.species],!node?.species||node.food>0);
     if(n==='stump'&&Number.isFinite(node.fellAt)&&node.fellAt+TREE_FALL_SECONDS>=s.time-.5)falls.push({x:x+.5,y:y+.5,node});
    }
   }
  }
 }
 // Roads are a separate atlas layer so the next ground tile cannot paint
 // over the softer verge of a diagonal route or an off-center link.
 for(const {x,y,r,tier} of landRoads){
  const shape=roadGeometryAt(s,x,y),px=X(shape.x),py=Y(shape.y),w=STREET_WIDTH[tier],finish=roadFinish(r,tier,snow);
  const neighbors=[];
  for(const edge of shape.edges){
   const u=x+edge.dx,v=y+edge.dy;
   if(!explored(p,u,v))continue;
   const nt=roadTier(s,u,v);if(!nt)continue;
   neighbors.push([X(edge.x),Y(edge.y),Math.min(w,STREET_WIDTH[nt])]);
  }
  let mask=false;
  for(let j=y-1;j<=y+1&&!mask;j++)for(let i=x-1;i<=x+1;i++)if(!explored(p,i,j)){mask=true;break;}
  if(mask){
   ctx.save();ctx.beginPath();
   for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(explored(p,i,j))ctx.rect(X(i),Y(j),z,z);
   ctx.clip();
  }
  const draw=(a,b,u,v,k)=>classicRoadStroke(ctx,a,b,u,v,k,finish,z,false);
  const detail=(a,b,u,v,k)=>classicRoadStroke(ctx,a,b,u,v,k,finish,z,true);
  {
   if(neighbors.length===2&&Math.abs((neighbors[0][0]-px)*(neighbors[1][1]-py)-(neighbors[0][1]-py)*(neighbors[1][0]-px))<1e-5){
    const [[a,b,aw],[u,v,bw]]=neighbors,k=Math.min(aw,bw);
    draw(a,b,u,v,k);detail(a,b,u,v,k);
   }else{
    classicRoadJoint(ctx,px,py,neighbors.length?Math.min(...neighbors.map(r=>r[2])):w,finish,z);
    for(const [u,v,k] of neighbors){draw(px,py,u,v,k);detail(px,py,u,v,k);}
   }
  }
  if(mask)ctx.restore();
 }
}
const mapRegionStamps=new WeakMap(),CLASSIC_PATCH=4;
export const CLASSIC_TILE_BUDGET=64;
export function classicPaintPlan(vision,x0,y0,x1,y1,focusX,focusY,edge=SIDE){
 const jobs=[];
 // Start from the sparse explored chart; a strategic camera can encompass
 // an enormous rectangle that contains almost no surveyed tiles.
 for(const id in vision){
  const rows=vision[id],split=id.indexOf(',');
  if(!rows||split<1)continue;
  const cx=Number(id.slice(0,split)),cy=Number(id.slice(split+1)),left=cx*edge,top=cy*edge;
  if(left>x1||left+edge<=x0||top>y1||top+edge<=y0)continue;
  for(let dy=0;dy<edge;dy+=CLASSIC_PATCH)for(let dx=0;dx<edge;dx+=CLASSIC_PATCH){
   const a=left+dx,b=top+dy,c=Math.min(a+CLASSIC_PATCH,left+edge),d=Math.min(b+CLASSIC_PATCH,top+edge);
   if(a>x1||c<=x0||b>y1||d<=y0)continue;
   let any=false;
   const bits=((1<<(c-a))-1)<<dx;
   for(let j=dy;j<dy+d-b;j++)if(rows[j]&bits){any=true;break;}
   if(!any)continue;
   jobs.push({id:cellKey(a,b),chunk:id,cx,cy,a,b,c,d,rank:(a+(c-a)/2-focusX)**2+(b+(d-b)/2-focusY)**2});
  }
 }
 return jobs.sort((a,b)=>a.rank-b.rank||a.b-b.b||a.a-b.a);
}
export function classicPaintFrame(queue,paint,{low=false,now=()=>performance.now()}={}){
 const start=now(),budget=low?32:CLASSIC_TILE_BUDGET,deadline=low?2.2:3.4;
 let work=0,tiles=0;
 while(queue.length&&tiles<budget&&(work===0||now()-start<deadline)){
  const q=queue.shift(),count=(q.c-q.a)*(q.d-q.b);
  if(work&&tiles+count>budget){queue.unshift(q);break;}
  paint(q);work++;tiles+=count;
 }
 return {work,tiles,pending:queue.length};
}
function mergeClassicQueue(atlas,jobs){
 const previous=new Set(atlas.pending.map(q=>q.id));
 // Missing art first, then old queued refreshes. Ordinary fog/revision
 // changes can't keep restarting the nearest tile and starving the edge.
 atlas.pending=jobs.filter(q=>!atlas.parts.has(q.id)).concat(
  jobs.filter(q=>atlas.parts.has(q.id)&&previous.has(q.id)),
  jobs.filter(q=>atlas.parts.has(q.id)&&!previous.has(q.id)));
}
function drawClassicSites(ctx,s,p,cam,atlas,hudless){
 const z=cam.scale,X=x=>(x-cam.x)*z+cam.w/2,Y=y=>(y-cam.y)*z+cam.h/2;
 for(const site of atlas.sites.values()){
  if(!site||!explored(p,site.x,site.y))continue;
  const x=X(site.x),y=Y(site.y);
  if(x< -80||y< -40||x>cam.w+80||y>cam.h+40)continue;
  const n={camp:1,farm:2,village:4,town:6,city:9}[site.kind];
  if(z>9&&!s.director?.towns[site.id]){
   if(site.kind==='farm')for(let j=0;j<5;j++){
    const u=x-1.18*z+j*.47*z,v=y+.63*z;
    stroke(ctx,u,v,u,v+1.12*z,j%2?'#819250':'#bbb272',Math.max(1,z*.12));
   }
   for(let i=0;i<n;i++){
    const dx=(i%3-1)*1.04,dy=Math.floor(i/3)*.90-.5;
    building(ctx,{type:i%3===0?'house':'hovel',radius:.45,hp:100},x+dx*z,y+dy*z,z);
   }
  }
  if(!hudless){dot(ctx,x,y,Math.max(3,z*.12),'#ffca75');label(ctx,site.name,x,y-Math.max(z*.65,10),Math.max(10,Math.min(z*.49,16)));}
 }
}
function drawCachedMap(canvas,ctx,s,p,cam,c,heraldry){
 const old=mapAtlases.get(canvas),z=cam.scale,w=cam.w,h=cam.h,pad=Math.max(112,z*2.6),ratio=Math.min(1.5,canvas.width/Math.max(1,w));
 const scope=old&&old.world===s&&old.hero===p&&s.time+1e-6>=old.time&&(p.fogRevision??0)>=old.fog;
 const keep=scope&&old.scale===z&&old.w===w&&old.h===h&&old.ratio===ratio&&Math.abs(old.x-cam.x)*z<=pad*.75&&Math.abs(old.y-cam.y)*z<=pad*.75;
 const snap=v=>Math.round(v*z*ratio)/(z*ratio);
 const cx=keep?old.x:snap(cam.x),cy=keep?old.y:snap(cam.y),pw=w+pad*2,ph=h+pad*2,rx=pw/2/z,ry=ph/2/z;
 const x0=Math.floor(cx-rx)-1,x1=Math.ceil(cx+rx)+1,y0=Math.floor(cy-ry)-1,y1=Math.ceil(cy+ry)+1;
 let track=mapRegionStamps.get(canvas);if(!track){track={};mapRegionStamps.set(canvas,track);}
 const stamp=regionMapStamp(track,s,p,cx-rx,cy-ry,cx+rx,cy+ry);
 const theme=[heraldry.stamp,Math.floor(realmCalendarTime(s)/DAY*4),fogStamp(cam.mist),s.seed,s.settlementGen,
  s.waterFeeds?0:s.waterRevision??0,c.index,c.blendTo,Math.round(c.blend*16),Math.round(c.snowCover*14),s.directed?Math.round(tideLevel(s)*6):0].join('/');
 const version=theme+'/'+stamp;
 let atlas=old;
 if(!keep){
  const surface=canvas.ownerDocument.createElement('canvas');
  surface.width=Math.ceil(pw*ratio);surface.height=Math.ceil(ph*ratio);
  const layer=surface.getContext('2d',{alpha:false});layer.setTransform(ratio,0,0,ratio,0,0);
  layer.fillStyle='#14242c';layer.fillRect(0,0,pw,ph);
  const parts=new Map(),sites=new Map(),copied=new Set();
  if(scope){
   // Reproject the previous atlas while the new one is populated. It
   // carries only this same hero's explored art, never another save's.
   const scale=z/old.scale,dx=(old.x-cx)*z+pw/2-old.pw/2*scale,dy=(old.y-cy)*z+ph/2-old.ph/2*scale;
   layer.drawImage(old.surface,dx,dy,old.pw*scale,old.ph*scale);
   for(const [id,v] of old.parts){
    const q=v.q;
    if(q.a>=x0&&q.b>=y0&&q.c<=x1&&q.d<=y1&&q.a>=old.bounds[0]+1&&q.b>=old.bounds[1]+1&&q.c<=old.bounds[2]-1&&q.d<=old.bounds[3]-1){
     copied.add(id);if(scale===1&&old.ratio===ratio)parts.set(id,v);
    }
   }
   for(const [id,v] of old.sites)if(v&&v.x>=x0&&v.x<=x1&&v.y>=y0&&v.y<=y1)sites.set(id,v);
  }
  atlas={surface,layer,w,h,pw,ph,pad,x:cx,y:cy,scale:z,ratio,parts,sites,copied,pending:[],falls:[],bridges:[],world:s,hero:p,bounds:[x0,y0,x1,y1]};
  atlas.falling=new Map();atlas.crossings=new Map();
  for(const v of parts.values()){if(v.falls.length)atlas.falling.set(v.q.id,v.falls);if(v.bridges.length)atlas.crossings.set(v.q.id,v.bridges);}
  mapAtlases.set(canvas,atlas);
 }
 const atlasCam={...cam,x:cx,y:cy,w:pw,h:ph};
 if(atlas.version!==version){
  const jobs=classicPaintPlan(p.vision,x0,y0,x1,y1,cam.x,cam.y);
  mergeClassicQueue(atlas,jobs);
  atlas.mistMask=cam.mist?exploredPath(p,atlasCam):null;
  atlas.version=version;
 }
 atlas.time=s.time;atlas.fog=p.fogRevision??0;
 let altered=false;
 const stats=classicPaintFrame(atlas.pending,q=>{
  const layers=atlas.parts.get(q.id),region=layers?.region??{};
  const sig=regionMapStamp(region,s,p,q.a,q.b,q.c,q.d);
  if(layers&&layers.sig===sig&&layers.theme===theme)return;
  const px=x=>Math.round(((x-cx)*z+pw/2)*ratio)/ratio,py=y=>Math.round(((y-cy)*z+ph/2)*ratio)/ratio;
  const {layer}=atlas,falls=[],bridges=[];
  layer.save();layer.beginPath();
  layer.rect(px(q.a),py(q.b),px(q.c)-px(q.a),py(q.d)-py(q.b));layer.clip();
  // A one-tile halo supplies art that crosses the edge of its own tile.
  // Only the core rectangle is committed to this atlas.
  mapArt(layer,s,p,atlasCam,c,canvas.ownerDocument,falls,bridges,heraldry,{x0:q.a-1,y0:q.b-1,x1:q.c,y1:q.d});
  layer.restore();
  const core=o=>o.x>=q.a&&o.x<q.c&&o.y>=q.b&&o.y<q.d;
  const newFalls=falls.filter(core),newBridges=bridges.filter(core);
  atlas.parts.set(q.id,{q,region,sig,theme,falls:newFalls,bridges:newBridges});
  if(newFalls.length){atlas.falling.set(q.id,newFalls);altered=true;}else if(atlas.falling.delete(q.id))altered=true;
  if(newBridges.length){atlas.crossings.set(q.id,newBridges);altered=true;}else if(atlas.crossings.delete(q.id))altered=true;
  atlas.sites.set(q.chunk,sitesFor(s,q.cx,q.cy,s.settlementGen)??null);
 },{low:cam.mist?.mode==='low'});
 if(altered||!keep){
  atlas.falls=[...atlas.falling.values()].flat().filter(f=>f.node.fellAt+TREE_FALL_SECONDS>=s.time-.5);
  atlas.bridges=[...atlas.crossings.values()].flat();
 }
 if(canvas.dataset){
  canvas.dataset.classicTerrainTiles=String(stats.tiles);canvas.dataset.classicTerrainPending=String(stats.pending);
 }
 ctx.drawImage(atlas.surface,(atlas.x-cam.x)*z-atlas.pad,(atlas.y-cam.y)*z-atlas.pad,atlas.pw,atlas.ph);
 return atlas;
}
function exploredPath(p,cam){
 const path=new Path2D(),z=cam.scale;
 const left=Math.floor(cam.x-cam.w/2/z)-1,right=Math.ceil(cam.x+cam.w/2/z)+1;
 const top=Math.floor(cam.y-cam.h/2/z)-1,bottom=Math.ceil(cam.y+cam.h/2/z)+1;
 for(const id in p.vision){
  const [cx,cy]=id.split(',').map(Number),sx=cx*SIDE,sy=cy*SIDE;
  if(sx>right||sx+SIDE<=left||sy>bottom||sy+SIDE<=top)continue;
  const rows=p.vision[id];
  for(let j=Math.max(0,top-sy);j<=Math.min(SIDE-1,bottom-sy);j++){
   const row=rows[j];if(!row)continue;
   let first=null;
   for(let i=Math.max(0,left-sx);i<=Math.min(SIDE,right-sx+1);i++){
    if(i<SIDE&&sx+i<=right&&(row&(1<<i))){first??=i;continue;}
    if(first!==null){path.rect((sx+first-cam.x)*z+cam.w/2,(sy+j-cam.y)*z+cam.h/2,(i-first)*z,z);first=null;}
   }
  }
 }
 return path;
}
function drawClassicMist(ctx,cam,atlas,time){
 const f=cam.mist;if(!f||!atlas?.mistMask)return;
 const z=cam.scale,x=(f.x-cam.x)*z+cam.w/2,y=(f.y-cam.y)*z+cam.h/2;
 const ox=(atlas.x-cam.x)*z-atlas.pad,oy=(atlas.y-cam.y)*z-atlas.pad;
 const roll=.65*Math.sin(time*.34);
 const gradient=ctx.createRadialGradient(x,y,(f.inner+roll)*z,x,y,f.outer*z);
 gradient.addColorStop(0,'rgba(110,135,140,0)');
 gradient.addColorStop(.30,'rgba(110,135,140,.17)');
 gradient.addColorStop(.68,'rgba(110,135,140,.79)');
 gradient.addColorStop(1,'rgba(110,135,140,.96)');
 ctx.save();ctx.translate(ox,oy);ctx.clip(atlas.mistMask);ctx.translate(-ox,-oy);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,cam.w,cam.h);ctx.restore();
}
const waters2d=new WeakMap();
const EMPTY_2D_WATER={depth:0,visible:0,crest:0};
const equalWaterStyle=(a,b)=>a.depth===b.depth&&a.visible===b.visible&&a.crest===b.crest&&a.baked===b.baked;
function waterStyle(a,b,t){
 if(t===0||a===b)return a;if(t===1)return b;
 return {depth:waterMix(a.depth,b.depth,t),crest:waterMix(a.crest??0,b.crest??0,t),visible:waterMix(a.visible,b.visible,t),baked:b.baked??a.baked};
}
function drawMovingWater(canvas,ctx,s,p,cam,time,atlas){
 const z=cam.scale,w=cam.w,h=cam.h;
 const key=s.seed+'/'+p.id+'/'+p.role;
 const rx=Math.floor(cam.x/12)*12+6,ry=Math.floor(cam.y/12)*12+6,rw=Math.ceil(w/(2*z)/12)*12+12,rh=Math.ceil(h/(2*z)/12)*12+12;
 const version=[fogStamp(cam.mist),key,rx,ry,rw,rh,p.fogRevision??0,s.mapRevision??0,s.waterRevision??0,s.waterMotionRevision??0,Math.round(tideLevel(s)*48)].join('/');
 let previous=waters2d.get(canvas);
 if(previous?.key!==key)previous=null;
 if(previous?.version!==version){
  const first=new Set([...Object.keys(s.voxelWater??{}),...Object.keys(s.waterFeeds??s.waters??{}),...Object.keys(s.waterMotion??{})]);
  const ids=new Set([...first,...previous?.cells.keys()??[]]),cells=new Map();
  const spill=s.waterSpillRevision??0,source=[s.mapRevision??0,s.waterRevision??0,s.waterMotionRevision??0,Math.round(tideLevel(s)*48)].join('/');
  const cadence=source===previous?.source?previous.cadence:time;
  let blend=waterBlendDuration(time,previous?.cadence??null);
  const motionRev=s.waterMotionRevision??0,volumeRev=s.waterRevision??0;
  let waveAt=previous?.waveAt??null,volumeAt=previous?.volumeAt??null,waveCadence=previous?.waveCadence??0,volumeCadence=previous?.volumeCadence??0;
  if(s.waterFlowPace===2){
   const crest=previous?.motionRev!==motionRev;
   const observed=crest?waterTravelDuration(time,waveAt,waveCadence,.56):waterTravelDuration(time,volumeAt,volumeCadence,.24);
   blend=observed.duration;
   if(crest){waveAt=time;waveCadence=observed.cadence;}
   if(previous?.volumeRev!==volumeRev){volumeCadence=waterTravelDuration(time,volumeAt,volumeCadence,.24).cadence;volumeAt=time;}
  }
  const duration=previous&&previous.spill!==spill?Math.min(.095,blend):blend;
  const sight=waterSightSnapshot(p,rx-rw,ry-rh,rx+rw,ry+rh);
  for(const id of ids){
   const old=previous?.cells.get(id),[x,y]=old?.point??id.split(',').map(Number);
   if(!sight(x,y)||!fogShown(cam.mist,x+.5,y+.5,8,true))continue;
   const m=s.waterMotion?.[id],bed=tileElevation(s,x,y),base=waterSurfaceLevel(s,x,y,bed);
   const kind=base!==null?terrain(s,x,y):null;
   const baked=kind!==null&&(marineWaterAt(s,x,y,kind,bed)&&(s.directed||kind==='ocean')||
     kind==='river'&&!s.waterFeeds&&!s.waters?.[id]&&!s.voxelWater?.[id]);
   const to=base!==null&&first.has(id)?{depth:Math.max(0,base-bed+(m?.crest??0)),baked,crest:m?.crest??0,visible:1}:EMPTY_2D_WATER;
   if(old&&equalWaterStyle(old.to,to)){cells.set(id,old);continue;}
   const from=old?waterStyle(old.from,old.to,waterBlend(time,old.start,old.duration)):previous?.sight(x,y)?EMPTY_2D_WATER:to;
   if(!from.visible&&!to.visible)continue;
   cells.set(id,{point:[x,y],from,to,start:time,duration});
  }
  previous={key,version,cells,sight,spill,source,cadence,motionRev,volumeRev,waveAt,volumeAt,waveCadence,volumeCadence};
  waters2d.set(canvas,previous);
 }
 const xmin=cam.x-w/2/z-1,xmax=cam.x+w/2/z,ymin=cam.y-h/2/z-1,ymax=cam.y+h/2/z;
 let shadeBudget=220;
 const plotted=(x,y,channel,otherwise)=>{
  const row=previous.cells.get(cellKey(x,y));if(!row)return otherwise;
  const t=waterBlend(time,row.start,row.duration);
  return waterMix(row.from.visible,row.to.visible,t)>.01?waterMix(row.from[channel],row.to[channel],t):otherwise;
 };
 const tinted=d=>waterColor(d).replace('rgb(','rgba(').replace(')',','+waterOpacity(d)+')');
 for(const [id,{point:[x,y],from,to,start,duration}] of previous.cells){
  const phase=waterBlend(time,start,duration);
  if(phase===1&&!to.visible){previous.cells.delete(id);continue;}
  if(x<xmin||x>xmax||y<ymin||y>ymax||!fogShown(cam.mist,x+.5,y+.5,3)||!explored(p,x,y))continue;
  // Draw water only over a completed/cached patch. The solver and the
  // interpolation clock keep running while the artwork loads.
  const key=cellKey(Math.floor(x/CLASSIC_PATCH)*CLASSIC_PATCH,Math.floor(y/CLASSIC_PATCH)*CLASSIC_PATCH);
  if(!atlas.parts.has(key)&&!atlas.copied.has(key))continue;
  const tx=(x-cam.x)*z+w/2,ty=(y-cam.y)*z+h/2;
  const sample=waterStyle(from,to,phase);
  if(sample.visible<=0)continue;
  // The minimap gradually reveals wet volume over its existing soil color
  // instead of switching the full tile on/off when a voxel crosses a border.
  ctx.globalAlpha=waterOpacity(sample.depth);
  if(!sample.baked){
   const d=sample.depth;
   let shaded=false;
   if(z>=6&&shadeBudget>0&&ctx.createLinearGradient){
    const gx=(plotted(x+1,y,'depth',d)-plotted(x-1,y,'depth',d))*.5;
    const gy=(plotted(x,y+1,'depth',d)-plotted(x,y-1,'depth',d))*.5;
    const extent=(Math.abs(gx)+Math.abs(gy))*.5,norm=gx*gx+gy*gy;
    if(extent>.045){
     const cx=tx+z*.5,cy=ty+z*.5,ux=z*gx*extent/norm,uy=z*gy*extent/norm;
     const ink=ctx.createLinearGradient(cx-ux,cy-uy,cx+ux,cy+uy);
     ink.addColorStop(0,tinted(d-extent));ink.addColorStop(.5,tinted(d));ink.addColorStop(1,tinted(d+extent));
     ctx.globalAlpha=1;ctx.fillStyle=ink;ctx.fillRect(tx,ty,z,z);
     ctx.globalAlpha=waterOpacity(d);shadeBudget--;shaded=true;
    }
   }
   if(!shaded){ctx.fillStyle=waterColor(d);ctx.fillRect(tx,ty,z,z);}
  }
  else if(Math.abs(sample.crest)>.004){
   // Baked ocean still moves in Classic: blend a broad, very faint wave
   // tint into the existing water instead of painting a white stroke.
   const crest=sample.crest,alpha=v=>Math.min(.07,Math.abs(v)*.23)*waterOpacity(sample.depth);
   const rgb=crest>0?'183,222,227':'23,47,72';
   const shade=v=>'rgba('+rgb+','+alpha(Math.sign(v)===Math.sign(crest)?v:0)+')';
   ctx.globalAlpha=1;
   ctx.fillStyle=shade(crest);
   if(z>=6&&shadeBudget>0&&ctx.createLinearGradient){
    const gx=(plotted(x+1,y,'crest',crest)-plotted(x-1,y,'crest',crest))*.5;
    const gy=(plotted(x,y+1,'crest',crest)-plotted(x,y-1,'crest',crest))*.5;
    const norm=gx*gx+gy*gy,extent=(Math.abs(gx)+Math.abs(gy))*.5;
    if(extent>.005){
     const cx=tx+z*.5,cy=ty+z*.5,ux=z*gx*extent/norm,uy=z*gy*extent/norm;
     const ink=ctx.createLinearGradient(cx-ux,cy-uy,cx+ux,cy+uy);
     ink.addColorStop(0,shade(crest-extent));ink.addColorStop(.5,shade(crest));ink.addColorStop(1,shade(crest+extent));
     ctx.fillStyle=ink;shadeBudget--;
    }
   }
   ctx.fillRect(tx,ty,z,z);
  }
  ctx.globalAlpha=1;
 }
}
const hinges=new Map();
// Above the atlas zoom, roofing and interior cutaways use the same footprint.
export function houseView(b,eye,zoom){
 const near=zoom>=12&&(inRoom(b,eye.x,eye.y)||distance(eye,b)<=b.radius+1.15);
 return near?eye.inside===b.id?houseLevel(eye):0:null;
}
function houseRoof(ctx,b,x,y,z,snow,spec){
 ctx.save();ctx.translate(x,y);ctx.rotate(buildingAngle(b));
 const {w,h}=roomBounds(b),style=architectureStyle(b,spec),p=architectureOutline(b,.14),main=style.tiles;
 const upper=seasonColor(main,'#f1dbb4',.22+snow*.46),lower=seasonColor(main,'#2e251f',.25-snow*.12);
 const path=(poly,c)=>shape(ctx,poly.map(([u,v])=>[u*z,v*z]),c);
 const ridge=(spec?.variant??0)&2?h*.11:0;
 ellipse(ctx,0,h*.52*z,w*z*1.2,h*z*.86,'#171e23ba');
 path(p,lower);
 if(['crenel','pavilion','mill','kiln','buttress','turf'].includes(style.roof)){
  for(let i=0;i<p.length;i++){
   const a=p[i],d=p[(i+1)%p.length],m=[(a[0]+d[0])*.5,(a[1]+d[1])*.5];
   if(style.roof==='crenel'){
    if(i%2===0)stroke(ctx,a[0]*z,a[1]*z,d[0]*z,d[1]*z,upper,z*.12);
    dot(ctx,m[0]*z,m[1]*z,z*.075,upper);
   }else path([[0,ridge],a,d],i%3===1?upper:i%3===2?main:lower);
  }
 }else{
  const over=.14;
  path([[-w-over,-h-over],[w+over,-h-over],[w*.91,ridge],[-w*.91,ridge]],upper);
  path([[-w*.91,ridge],[w*.91,ridge],[w+over,h+over],[-w-over,h+over]],seasonColor(lower,'#dce9ec',snow*.53));
  stroke(ctx,-w*.91*z,ridge*z,w*.91*z,ridge*z,seasonColor(main,'#f5dca7',.33+snow*.30),Math.max(.65,z*.05));
  if(z>16&&style.roof!=='lean'&&style.roof!=='shed')for(let j=1;j<=3;j++)
   stroke(ctx,-w*z,h*z*j*.25,w*z,h*z*j*.25,'#1b171625',Math.max(1,z*.022));
 }
 if(z>=11&&(['forge','kiln'].includes(style.roof)||spec)){
  const chimney=((spec?.variant??0)&1?.47:-.47)*w*z;
  ctx.fillStyle='#65554e';ctx.fillRect(chimney,-h*.48*z,z*.23,z*.29);
  ctx.fillStyle='#bb987a';ctx.fillRect(chimney-z*.025,-h*.51*z,z*.28,z*.078);
 }
 if(z>=10&&style.roof==='schoolbell'){
  const x=w*.64*z,y=ridge*z;
  ctx.fillStyle='#282f2b';ctx.fillRect(x-z*.23,y-z*.21,z*.46,z*.42);
  ctx.fillStyle=upper;ctx.fillRect(x-z*.18,y-z*.16,z*.36,z*.32);
  stroke(ctx,x-z*.16,y,x+z*.16,y,'#bf9c52',Math.max(.9,z*.058));
 }
 if(z>=9&&style.roof==='hayloft')
  path([[-w*.92,h*.91],[w*.92,h*.91],[w*1.06,h*1.48],[-w*1.06,h*1.48]],lower);
 if(z>=9&&style.roof==='mill'){
  for(const j of [-1,1])stroke(ctx,(-w-.18)*z,0,(-w-.18+j*.26)*z,j*.54*z,'#e0c7a7',z*.085);
  for(const j of [-1,1])stroke(ctx,(-w-.18)*z,0,(-w-.18-j*.26)*z,j*.54*z,'#e5cca3',z*.085);
 }
 ctx.restore();
}
function floorPlan(ctx,b,x,y,z,tm,spec=null,story=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(buildingAngle(b));
 const {w,gap}=roomBounds(b),r=w*z,poly=architectureOutline(b);
 const door=b.door??{},groundFloor=story===0;
 shape(ctx,poly.map(([u,v])=>[u*z,v*z]),story===2?'#5d5544':story===1?'#7e624b':'#715941');
 for(const entry of architectureFurnishings(b,story,spec)){
  const {kind,x,y,w,d,ink,trim}=entry,a=x*z,c=y*z;
  if(['vat','millstone','jar','wheel','barrel','basket','sack','bowl','brazier','kiln','target'].includes(kind)){
   ellipse(ctx,a,c,w*z*.53,d*z*.53,ink);ellipse(ctx,a,c-z*.025,w*z*.36,d*z*.35,trim);
  }else{
   ctx.fillStyle=ink;ctx.fillRect(a-w*z*.5,c-d*z*.5,w*z,d*z);
   ctx.fillStyle=trim;ctx.fillRect(a-w*z*.42,c-d*z*.38,w*z*.84,Math.max(1,d*z*.24));
  }
 }
 if(spec){
   if(spec.screen){
    const v=spec.screen;stroke(ctx,v.u*z,v.v0*z,v.u*z,v.v1*z,'#382d28',Math.max(1.2,z*.13));
    stroke(ctx,v.u*z,v.v0*z,v.u*z,v.v1*z,'#a37e5d',Math.max(1,z*.045));
   }
   for(const stair of spec.ramps.filter(q=>q.lower===story||q.lower+1===story)){
    const {from,to,v,half}=stair,x0=Math.min(from,to)*z,x1=Math.max(from,to)*z,up=stair.lower===story;
    ctx.fillStyle=up?'#392a23':'#292831';ctx.fillRect(x0-.05*z,(v-half)*z,x1-x0+.10*z,2*half*z);
    for(let i=0;i<=9;i++){
     const u=(from+(to-from)*i/9)*z;
     stroke(ctx,u,(v-half)*z,u,(v+half)*z,up?'#c59d77':'#a2a5b6',Math.max(.8,z*.038));
    }
    const dir=Math.sign(to-from)*(up?1:-1),center=(from+to)*.5*z,mid=v*z;
    shape(ctx,[[center+.21*z*dir,mid],[center-.13*z*dir,mid-z*.13],[center-.13*z*dir,mid+z*.13]],up?'#f6d29a':'#cbd5ed');
    if(z>19)label(ctx,up?'UP':'DOWN',center,mid+2*half*z,Math.min(14,z*.45),up?'#f5dbad':'#d3e5ff');
   }
 }
 const wall=Math.max(2,z*.16),c='#41362c';
 const wing=Math.min(gap,Math.max(.10,poly[1][1]-.025)),dy=wing*z;
 for(let i=0;i<poly.length;i++){
  const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length];
  if(i===0&&groundFloor){
   if(y< -wing)stroke(ctx,x*z,y*z,u*z,-dy,c,wall);
   if(v>wing)stroke(ctx,x*z,dy,u*z,v*z,c,wall);
  }else stroke(ctx,x*z,y*z,u*z,v*z,c,wall);
 }
 if(groundFloor&&door.hp!==0){
  const prev=hinges.get(b.id)??{angle:door.open?1:0,t:tm};
  prev.angle+=(Number(!!door.open)-prev.angle)*Math.min(1,Math.max(0,(tm-prev.t)*14));prev.t=tm;hinges.set(b.id,prev);
  const q=prev.angle*Math.PI*.5,len=2*dy;
  stroke(ctx,r,dy,r+Math.sin(q)*len,dy-Math.cos(q)*len,door.locked?'#d47b5d':'#edba75',Math.max(2,z*.12));
 }else if(groundFloor)stroke(ctx,r,dy,r+z*.37,dy-z*.19,'#8d6550',Math.max(2,z*.09));
 ctx.restore();
}
export function drawSky(ctx,s,c,cam,time,sheltered,relief=false){
 const w=cam.w,h=cam.h,z=cam.scale;
 if(sheltered&&(cam.fp||z>9))return;
 const alpha=Math.min(.20,c.cloud*.115),fog=Math.min(.32,c.fog*.36),q=Math.floor(time*.69);
 if(alpha>0){ctx.fillStyle='rgba(35,48,73,'+alpha+')';ctx.fillRect(0,0,w,h);}
 if(fog>0){
  const g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'rgba(194,217,219,'+fog*.92+')');g.addColorStop(.62,'rgba(152,179,186,'+fog*.50+')');g.addColorStop(1,'rgba(194,217,219,'+fog+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 }
 if(!cam.fp&&z<8)return; // Leave the continental chart legible.
 if(c.lightning>.08&&hash(s.seed,c.slot,q,537)>.83){
  const age=time*.69-q;
  if(age<.075){ctx.fillStyle='rgba(220,231,255,'+Math.min(.10,c.lightning*.07)*(1-age/.075)+')';ctx.fillRect(0,0,w,h);}
 }
 if(c.kind==='heatwave'){
  ctx.fillStyle='rgba(211,157,77,.045)';ctx.fillRect(0,0,w,h);
 }
 paintWorldPrecipitation(ctx,s,c,cam,time,relief);
}
// Small subtitles are drawn in the same projection as the source unit, and
// do not expose callers through undiscovered terrain or closed interiors.
export function drawRallyCall(ctx,x,y,scale,age,kind){
 const size=Math.min(16,Math.max(11,scale*.49));
 ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,(1-age)*2.8));
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 ctx.font='700 '+size+'px system-ui,sans-serif';ctx.lineWidth=3;
 ctx.strokeStyle='#241811';
 ctx.fillStyle=kind==='orc'?'#ffc18b':'#ffdfa0';
 const line=kind==='orc'?'To arms!':kind==='muster'?'Muster at the banner!':kind==='watch'?'Watch, to me!':kind==='resident'?'Guards!':'Over here!';
 const rise=Math.min(14,scale*.36)*age;
 ctx.strokeText(line,x,y-rise);ctx.fillText(line,x,y-rise);ctx.restore();
}
export function drawClassicBridge(ctx,{x,y,kind,width,edges,hue},X,Y,z){
 const cx=X(x),cy=Y(y),color=hue??roads[kind];
 // Water is animated separately; redraw the flat crossing above it.
 dot(ctx,cx,cy,Math.max(.45,Math.min(width,...edges.map(e=>e.width))*z*.5),color);
 for(const e of edges){
  stroke(ctx,cx,cy,X(e.x),Y(e.y),color,Math.max(.7,e.width*z));
  classicRoadStroke(ctx,cx,cy,X(e.x),Y(e.y),e.width,roadFinish(kind,'town'),z,true);
 }
}
export function drawRealm(canvas,ctx,s,p,cam,selection,units,time,combatTime=s.time,hudless=false,footsteps=[]){
 if(hinges.size>Object.keys(s.buildings).length+50)hinges.clear();

 const width=cam.w,height=cam.h,z=cam.scale;
 const X=x=>(x-cam.x)*z+width/2,Y=y=>(y-cam.y)*z+height/2;
 const x0=Math.floor(cam.x-width/z/2)-1,x1=Math.ceil(cam.x+width/z/2)+1,y0=Math.floor(cam.y-height/z/2)-1,y1=Math.ceil(cam.y+height/z/2)+1;
 const c=realmClimate(s);
 const heraldry=factionVisuals(s),atlas=drawCachedMap(canvas,ctx,s,p,cam,c,heraldry);
 drawMovingWater(canvas,ctx,s,p,cam,time,atlas);
 if(footsteps.length){
  ctx.save();
  paintFootSplashes(s,footsteps,q=>q.x>=x0&&q.x<=x1&&q.y>=y0&&q.y<=y1&&fogShown(cam.mist,q.x,q.y,1)&&explored(p,q.x,q.y),
   cam.mist?.mode==='low',
   (a,b,alpha)=>{ctx.globalAlpha=alpha*.67;stroke(ctx,X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),'#d6f7f8',Math.max(.8,z*.037));},
   (a,lift,alpha,size)=>{ctx.globalAlpha=alpha;dot(ctx,X(a[0]),Y(a[1])-lift*z*.6,Math.max(.85,z*size),'#e7fbff');});
  ctx.restore();
 }
 for(const bridge of atlas?.bridges??[])if(bridge.x>x0&&bridge.x<x1&&bridge.y>y0&&bridge.y<y1&&fogShown(cam.mist,bridge.x,bridge.y,2))
  drawClassicBridge(ctx,bridge,X,Y,z);
 if(atlas?.falls.length){
  const plants=leafColors[c.index].map((a,i)=>seasonColor(a,leafColors[c.blendTo][i],c.blend));
  atlas.falls=atlas.falls.filter(({node,x,y})=>{
   if(combatTime>=node.fellAt+TREE_FALL_SECONDS)return false;
   if(fogShown(cam.mist,x,y,2))drawFallingTree(ctx,node,X(x),Y(y),z,plants,c.snowCover,combatTime,hash(s.seed,Math.floor(x),Math.floor(y),82));
   return true;
  });
 }
 drawClassicSites(ctx,s,p,cam,atlas,hudless);
 const darkness=realmNightShade(s,combatTime);
 if(darkness>0){ctx.fillStyle='rgba(16,27,61,'+(darkness*.27)+')';ctx.fillRect(0,0,width,height);}
 // Pending projects are shown as surveyed stakes, not usable roads.
 if(z>7){
  ctx.fillStyle='#ddab6a87';
  for(const job of Object.values(s.roadJobs))if(job.phase!=='complete'){
   for(const tile of job.tiles.slice(job.i))if(fogShown(cam.mist,tile.x,tile.y,2)&&explored(p,tile.x,tile.y)){
    if(job.project==='wall'){ctx.setLineDash([z*.18,z*.12]);stroke(ctx,X(tile.a.x),Y(tile.a.y),X(tile.b.x),Y(tile.b.y),'#f0c48ba6',Math.max(1,z*.10));ctx.setLineDash([]);}
    else if(s.retribution&&tile===job.tiles[job.i])dot(ctx,X(tile.x+.5),Y(tile.y+.5),Math.max(2,z*.16),'#ffe3a8');
    else ctx.fillRect(X(tile.x+.42),Y(tile.y+.42),z*.16,z*.16);
   }
  }
 }
 const visible=o=>o.x>x0&&o.x<x1&&o.y>y0&&o.y<y1&&fogShown(cam.mist,o.x,o.y,2)&&explored(p,o.x,o.y);
 for(const job of Object.values(s.construction??{}))if(visible(job)){
  const x=X(job.x),y=Y(job.y),r=job.radius*z*.75;
  ctx.strokeStyle='#e2b880';ctx.lineWidth=Math.max(1,z*.055);ctx.setLineDash([z*.14,z*.15]);ctx.strokeRect(x-r,y-r,2*r,2*r);ctx.setLineDash([]);
  for(const a of [-1,1])for(const b of [-1,1])dot(ctx,x+a*r,y+b*r,Math.max(2,z*.105),'#e2b880');
 }
 const eye={...p,...units.get(p.id)},stories=new Map();
 const visibleActor=o=>{
  if(o.houseHeight==null&&!o.inside)return true;
  const b=s.buildings[o.inside];
  if(!b)return !houseLevel(o);
  if(s.directed&&houseSpec(s,b))return stories.get(b.id)===houseLevel(o)&&matchingHouseFloor(eye,o);
  return z>13&&(inRoom(b,eye.x,eye.y)||b.door?.open&&distance(eye,b)<7);
 };
 if(z<9){
  // Cloud layer above the atlas. It never reveals unexplored terrain.
  for(let i=0;i<8;i++){
   const x=(width*(i/8)+time*2.5)%(width+160)-80,y=height*(.1+hash(s.seed,i,1,47)*.75);
   const rad=Math.max(20,80-z*4);
   for(let j=0;j<3;j++){
    const dx=x+(j-1)*width*.046,dy=y+(j-1)*rad*.13;
    const g=ctx.createRadialGradient(dx,dy,1,dx,dy,rad);
    g.addColorStop(0,'#d0e1dd25');g.addColorStop(.57,'#b4c8c51b');g.addColorStop(1,'#b4c8c500');
    ctx.fillStyle=g;ctx.fillRect(dx-rad,dy-rad,rad*2,rad*2);
   }
  }
 }
 for(const m of Object.values(s.walls??{}))if(visible(m)){
  const x=X(m.a.x),y=Y(m.a.y),u=X(m.b.x),v=Y(m.b.y),width=Math.max(2,z*(m.kind==='stone'?.35:.26));
  stroke(ctx,x+z*.08,y+z*.10,u+z*.08,v+z*.10,'#151b188c',width+z*.14);
  stroke(ctx,x,y,u,v,m.kind==='stone'?'#555756':'#553a27',width+z*.10);
  stroke(ctx,x,y,u,v,m.kind==='stone'?'#a7a99c':'#af8151',width);
  if(z>9)for(const q of [0,.5,1])dot(ctx,x+(u-x)*q,y+(v-y)*q,width*.58,m.kind==='stone'?'#bdbaaa':'#795033');
 }
 if(z>=8)for(const b of Object.values(s.buildings))if(b.hp>0&&!b.buried&&b.yardClutter&&b.yardClutter.kind!=='handcart'){
  const p=yardPropAt(b);if(visible(p)&&distance(eye,p)<105&&!roadAt(s,Math.floor(p.x),Math.floor(p.y)))drawYardProp(ctx,p,X(p.x),Y(p.y),z);
 }
 if(z>=8)for(const cart of bodyCartViews(s,units))if(visible(cart)&&distance(eye,cart)<105){
  drawYardProp(ctx,cart,X(cart.x),Y(cart.y),z);
  if(cart.bodyIds?.length){
   const angle=cart.angle??0;
   for(const [i,id] of cart.bodyIds.entries()){
    const body=s.drops[id];if(!body?.corpse)continue;
    const d=(i-(cart.bodyIds.length-1)/2)*.18,x=cart.x-Math.sin(angle)*d,y=cart.y+Math.cos(angle)*d;
    ellipse(ctx,X(x),Y(y),Math.max(2,z*.27),Math.max(1,z*.11),body.corpse.color??'#665c4b');
   }
  }
 }
 const entranceLabels=[];
 for(const b of Object.values(s.buildings).filter(b=>!b.buried&&visible(b)).sort((a,b)=>a.y-b.y)){
  const x=X(b.x),y=Y(b.y),a=units.get(p.id)??p;
  const open=b.door?.open||b.door?.hp===0;
  const show=z>13&&(open&&distance(a,b)<7||inRoom(b,a.x,a.y));
  if(z>=7&&b.access?.length){
   const [i,j]=b.access[0].split(',').map(Number),d=doorPoint(b),material=b.type==='market'?'#d7c7a6':'#c2a473';
   stroke(ctx,X(d.x),Y(d.y),X(i+.5),Y(j+.5),'#756044',Math.max(1,z*.36));
   stroke(ctx,X(d.x),Y(d.y),X(i+.5),Y(j+.5),material,Math.max(1,z*.26));
  }
  const spec=s.directed&&b.hp>0?houseSpec(s,b):null;
  if(z>=16&&distance(a,b)<20){const sign=entranceSign(b);if(sign)entranceLabels.push(sign);}
  if(spec){
   const story=houseView(b,eye,z);stories.set(b.id,story);
   if(story===null){if(b.type==='tent')building(ctx,b,x,y,z);else houseRoof(ctx,b,x,y,z,c.snowCover,spec);}
   else floorPlan(ctx,b,x,y,z,time,spec,story);
  }else if(z<7)dot(ctx,x,y,Math.max(2,z*.36),(b.type==='flag'?heraldry.banner(b.id)?.color:null)??roofs[b.type]??architectureStyle(b).tiles);
  else if(s.directed&&b.type!=='flag'&&b.type!=='well'&&b.hp>0){
   if(show)floorPlan(ctx,b,x,y,z,time);else houseRoof(ctx,b,x,y,z,c.snowCover,null);
  }else building(ctx,b.type==='flag'?{...b,factionColor:heraldry.banner(b.id)?.color}:b,x,y,z);
 }
 for(const sign of entranceLabels)drawEntrancePlaque(ctx,sign,X(sign.x),Y(sign.y),z,-z*.20);
 if(z>=7){
  ctx.save();
  for(const b of Object.values(s.buildings))if(b.hp>0)for(const [i,a] of (b.marketZone?.points??[]).entries()){
   if(!visible(a))continue;
   const next=b.marketZone.points[(i+1)%b.marketZone.points.length];
   if(visible(next))stroke(ctx,X(a.x),Y(a.y),X(next.x),Y(next.y),'#e9b46b65',1);
   drawMarchPennant(ctx,X(a.x),Y(a.y),z*.65);
  }
  for(const n of Object.values(s.people))if(n.hp>0&&n.civicStall?.phase==='open'&&!n.civicStall.counter&&visible(n.civicStall)){
   const a=n.civicStall;building(ctx,{type:'tent',radius:.65,hp:1},X(a.x),Y(a.y),z);
   dot(ctx,X(a.x)+z*.37,Y(a.y)+z*.19,Math.max(2,z*.14),'#dba86b');
  }
  ctx.restore();
 }
 for(const o of Object.values(s.foes))
  if(o.dead&&Number.isFinite(o.absorbedAt)&&s.time-o.absorbedAt<3&&visible(o)&&visibleActor(o))
   ellipse(ctx,X(o.x),Y(o.y),Math.max(2,z*.34),Math.max(1,z*.19),'#596848');
 for(const d of Object.values(s.drops))if(corpseOnGround(d)&&visible(d)&&visibleActor(d)){
  if(d.corpse){
   const c=d.corpse,col=c.color??'#806b59';
   ctx.save();ctx.translate(X(d.x),Y(d.y));ctx.rotate(c.angle??0);
   ellipse(ctx,0,0,Math.max(2,z*.52),Math.max(1,z*.26),'#303224');
   ellipse(ctx,0,0,Math.max(2,z*.41),Math.max(1,z*.195),col);
   if(c.shape!=='ooze'){
    const limbs=c.shape==='spider'?4:2;
    for(const sign of [-1,1])for(let j=0;j<limbs;j++)stroke(ctx,(j-(limbs-1)/2)*z*.18,sign*z*.12,(j-(limbs-1)/2)*z*.22,sign*z*.28,'#4e4838',Math.max(1,z*.054));
    ellipse(ctx,z*.38,0,Math.max(1,z*.155),Math.max(1,z*.108),c.shape==='person'?'#8c895c':col);
   }
   ctx.restore();continue;
  }
  ellipse(ctx,X(d.x),Y(d.y),Math.max(2,z*.18),Math.max(1,z*.10),d.reserved?'#bca37c':'#e6c38c');
 }
 for(const g of Object.values(s.ballistae))if(visible(g)){
  const x=X(g.x),y=Y(g.y);stroke(ctx,x-z*.26,y,x+z*.26,y,'#402c25',Math.max(2,z*.12));stroke(ctx,x,y-z*.33,x,y+z*.27,'#c39052',Math.max(2,z*.10));
 }
 const carriers=constructionCarriers(s);
 const ents=[...Object.values(s.people),...Object.values(s.foes).filter(n=>!n.dead),...Object.values(s.players)].filter(o=>fogShown(cam.mist,o.x,o.y,4)).map(o=>({...o,...units.get(o.id)}))
 .filter(o=>visible(o)&&(o.id===p.id||visibleActor(o))).sort((a,b)=>a.y-b.y);
 for(const o of ents){
  if(o.bridgeUnder&&roadSurfaceHeight(s,o.x,o.y)!==null)continue;
  const x=X(o.x),y=Y(o.y), color=o.creature?'#ad554c':o===p||o.role===p.role?'#f2c47d':o.role||o.party?'#7ed3bd':o.unit||o.watch?'#8caccd':'#bc9c86';
  if(o.ghost)ctx.globalAlpha=.42;
  const uniform=heraldry.actor(o)?.color??color;if(z>=10)drawClassicActor(ctx,uniform!==color?{...o,factionColor:uniform}:o,x,y,z,uniform,combatTime,s.seed);else dot(ctx,x,y,Math.max(o.role?3:2,z*.26),uniform);
  const held=corpseOnActor(s,o);
  if(held&&z>=8){
   const d=corpseCarryPose(held,o);
   ellipse(ctx,X(d.x),Y(d.y)-z*.22,Math.max(2,z*.40),Math.max(1,z*.13),d.corpse.color??'#665c4b');
  }
  if(z>=10&&o.hp>0&&carriers.has(o.id)){ctx.fillStyle='#c59b61';ctx.fillRect(x-z*.12,y-z*.02,z*.24,z*.15);}
  if(o.ghost)ctx.globalAlpha=1;
  if(o.hp>0&&z>=8&&isWildPackAlpha(s,o))for(let i=0;i<4;i++){
   const spin=time*2+i*Math.PI/2;
   dot(ctx,x+Math.cos(spin)*z*.46,y-z*(.40+(1+Math.sin(spin*1.5))*.16),Math.max(1,z*.053),i%2?'#edc47e':'#fff0ad');
  }
  if(!hudless&&o.advisor&&o.hp>0&&!o.bed&&z>=7)label(ctx,'◆',x,y-z*.84,Math.max(11,Math.min(z*.56,18)),'#83e8e6');
  if(!hudless&&(o.role||o.creature)&&z>19)label(ctx,o.role===p.role?(o.ghost?'YOU · GHOST':'YOU'):o.role?(o.name??'Wayfarer')+(o.ghost?' · GHOST':''):hostileRankLabel(o),x,y-z*.48,Math.max(10,Math.min(z*.40,14)),color);
  if(o.task?.kind==='caravan'&&z>6){
   ctx.fillStyle='#895733';ctx.fillRect(x+z*.25,y+z*.1,z*.56,z*.33);dot(ctx,x+z*.38,y+z*.43,z*.14,'#4d3a30');dot(ctx,x+z*.75,y+z*.43,z*.14,'#4d3a30');
  }
 }
 drawSky(ctx,s,c,cam,time,!!eye.inside);
 if(!eye.inside)for(const a of marchBanners(s,units))if(visible(a))drawMarchPennant(ctx,X(a.x),Y(a.y),z);
 if(!hudless&&selection?.x!=null&&visible(selection)){
  const x=X(selection.x),y=Y(selection.y);
  ctx.strokeStyle='#ffda94';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,Math.max(7,z*.63),0,Math.PI*2);ctx.stroke();
 }
 const drawMissile=(x,y,vx,vy,magic,spit)=>{
  if(!visible({x,y}))return;
  const px=X(x),py=Y(y),shade=magic?'#ff9959':'#f5db9d';
  if(spit){
   const c=spit==='blue'?'#76ceff':'#ff9d48';
   stroke(ctx,px,py,px-z*vx*.34,py-z*vy*.34,c,Math.max(1.5,z*.078));
   dot(ctx,px,py,Math.max(2,z*.12),c);dot(ctx,px-z*.035,py-z*.035,Math.max(1,z*.052),'#fff3ca');return;
  }
  stroke(ctx,px,py,px-z*vx*(magic?.72:.48),py-z*vy*(magic?.72:.48),shade,Math.max(1.4,z*(magic?.077:.044)));
  if(magic){dot(ctx,px,py,Math.max(2,z*.14),'#f17845ab');dot(ctx,px,py,Math.max(1.5,z*.08),'#ffdc9b');}
 };
 for(const shot of s.shots??[]){
  if(!visibleActor(shot))continue;
  if(shot.free){
   if(combatTime<shot.born)continue;
   const age=combatTime-shot.born,travel=age*shot.speed;
   const max=Math.hypot(shot.x-shot.x0,shot.y-shot.y0)+Math.min(shot.left,shot.speed*.2),d=Math.min(travel,max);
   drawMissile(shot.x0+shot.vx*d,shot.y0+shot.vy*d,shot.vx,shot.vy,shot.w.line==='magic',shot.w.spit);
  }else if(visible(shot))dot(ctx,X(shot.x),Y(shot.y),Math.max(1.5,z*.085),shot.w.line==='magic'?'#a3fdf2':'#f5d88e');
 }
 for(const f of s.fx){
  if(!visibleActor(f))continue;
  if(f.k==='trace'){
   if(combatTime>=f.born&&combatTime<=f.t+.065){
    const n=Math.max(.01,Math.hypot(f.tx-f.x,f.ty-f.y)),t=Math.max(0,Math.min(1,(combatTime-f.born)/Math.max(.13,f.t-f.born)));
    drawMissile(f.x+(f.tx-f.x)*t,f.y+(f.ty-f.y)*t,(f.tx-f.x)/n,(f.ty-f.y)/n,f.line==='magic',f.spit);
   }
   continue;
  }
  if(f.k==='rally'||f.k==='townAlarm'||f.k==='watchMuster'||f.k==='townBell'){
   const age=(combatTime-f.t)/.68;
   if(!hudless&&z>=7&&age>=0&&age<1&&impactSpace(f,eye)&&visible(f))drawRallyCall(ctx,X(f.x),Y(f.y)-z*1.09,z,age,f.contact);
   continue;
  }
  if(!visible({x:f.tx,y:f.ty})||combatTime<f.t||combatTime>f.t+.48)continue;
  if(['heal','ward','strike','block','break','burst','whiff','gather','melee','ranged','magic'].includes(f.k)){
   const life=Math.max(0,Math.min(1,(combatTime-f.t)*2.5)),hue={heal:'#9fecba',ward:'#a597fc',strike:'#e9d0a2',block:'#d2eaf0',break:'#dfafb2',burst:'#ff9057',whiff:'#d5d2c1',gather:'#bed29d',melee:'#e9d0a2',ranged:'#efdb9b',magic:'#9deae6'}[f.k];
   ctx.globalAlpha=Math.max(.02,1-life);ctx.strokeStyle=hue;ctx.lineWidth=Math.max(1,z*.06);
   ctx.beginPath();ctx.arc(X(f.tx),Y(f.ty),Math.max(2,z*(.2+life*(f.k==='burst'?1.0:.48))),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  }else stroke(ctx,X(f.x),Y(f.y),X(f.tx),Y(f.ty),f.k==='magic'?'#83f9df':f.k==='ranged'?'#f1d088':'#f6a493',Math.max(1,z*.05));
 }
 drawClassicMist(ctx,cam,atlas,time);
}
