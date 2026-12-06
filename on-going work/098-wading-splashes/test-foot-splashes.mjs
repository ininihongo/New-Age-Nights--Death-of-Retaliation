import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=k=>import(pathToFileURL(resolve(process.argv[2],k+'.mjs')));
const {createRealm}=await load('sim');
const {cellKey,groundHeight,roadSurfaceHeight,addRoadLink}=await load('world');
const {splashSurface,createFootSplashes,paintFootSplashes}=await load('foot-splash');

const s=createRealm(123,3);s.voxelWater={};s.waterPacking=80;
const edits={};
for(let x=-5;x<=9;x++)for(let y=-5;y<=5;y++){
 const k=cellKey(x,y),h=groundHeight(s,x+.5,y+.5);
 edits[k]=-10*h;s.nodes[k]={kind:'clear'};
 if(y>=0&&y<=2)s.voxelWater[k]=19;
}
s.tileEarth=edits;s.mapRevision++;
for(let y=-3;y<=5;y++){
 const x=4,k=cellKey(x,y);s.roads[k]=y>=0&&y<=2?'wood':'dirt';s.roadTypes[k]='town';
 if(y>=0&&y<=2)(s.roadBridges??={})[k]=.50;
 if(y>-3)addRoadLink(s,{x,y:y-1},{x,y});
}
const surface=splashSurface(s);
assert(surface(.5,.6)?.depth>.2);assert.equal(surface(.5,-1),null);
assert.notEqual(roadSurfaceHeight(s,4.5,1),null);
const a={id:'hero',hp:100,x:0,y:-1},b={id:'guest',hp:100,x:.6,y:.5};
const visual=new Map(),fx=createFootSplashes();
const actors={2:a,3:b};
let time=0;
const f=(x,y,q={})=>{
 time+=.04;visual.set(a.id,{x,y,...q});
 return fx.frame(s,actors,visual,time,a);
};
for(let i=0;i<10;i++)assert.equal(f(i*.04,-1).length,0,'dry walking stays dry');
assert.equal(f(.36,-.56).length,0);
let start;const all=new Map();
for(let i=0;i<42;i++){
 const wet=f(.36,-.52+i*.037);
 if(!start&&wet.length){start=wet[0];assert(start.y>=0&&start.y<.22);}
 for(const splash of wet)all.set(splash.serial,splash);
}
assert(start,'entering visibly shallow water emits a splash');
const track=[...all.values()];
assert(track.length>=3&&track[0].y<track.at(-1).y&&track[0].x!==track[1].x,'alternate feet have separately anchored world positions');
const later=track.map(q=>({...q,age:.34}));
let ring=[],drops=[];
paintFootSplashes(s,later,()=>true,false,(a,b,alpha)=>ring.push([a,b,alpha]),(p,l,alpha)=>drops.push([p,l,alpha]));
assert(ring.length&&drops.length,'wet steps paint an expanding ring and spray');
assert(ring.flatMap(([a,b])=>[a,b]).every(p=>surface(p[0],p[1],.009)),'rings do not cross onto dry edges');
ring=[];drops=[];
paintFootSplashes(s,later,()=>false,false,()=>ring.push(1),()=>drops.push(1));
assert(!ring.length&&!drops.length,'hide all splashes outside visible terrain');
for(let i=0;i<14;i++)f(.36,.997);
assert.equal(f(.36,.997).length,0,'standing still does not emit and clears the previous ripple');
assert.equal(f(1.5,1.5).length,0,'snap and world reset do not leave a spray trail');
a.clearanceMove=1;
assert.equal(f(1.59,1.57).length,0,'explicit server relocation does not spray');
fx.clear();
for(let i=0;i<15;i++)assert.equal(f(4.5,.65+i*.045).length,0,'elevated bridges never generate wet footsteps');
a.bridgeUnder=true;let under=0;
for(let i=0;i<15;i++)under=Math.max(under,f(4.5,1.33+i*.039).length);
assert(under,'moving in stream below bridge produces spray');
fx.clear();a.bridgeUnder=false;
for(let i=0;i<12;i++)assert.equal(f(1,.55+i*.045,{inside:'hall'}).length,0,'no indoor water effects');
fx.clear();
let peer=false;
for(let i=0;i<15;i++){
 visual.set(b.id,{x:2.3,y:.50+i*.033});
 if(f(-1,-1).some(o=>Math.abs(o.x-2.3)<.2))peer=true;
}
assert(peer,'ordinary remote player interpolation drives the effect without gameplay packets');
const saved=JSON.stringify(s);
for(let i=0;i<25;i++)f(1,1);
assert.equal(JSON.stringify(s),saved,'all particles are cosmetic and never alter water or saves');
console.log('PASS dry/idle vs moving water, anchored steps, shore-clipped rings and droplets, camera-independent fade, bridges, relocation and remote seats.');
