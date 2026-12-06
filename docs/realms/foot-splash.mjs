import {roadSurfaceHeight} from './world.mjs';
import {joinedWaterCorner,reliefHeight,reliefVertical,waterDiamond,waterRenderHead} from './terrain3d.mjs';

const LIMIT=32,LIFE=.48,STEP=.30,MIN_DEPTH=.018;
const mix=(a,b,t)=>a+(b-a)*t;
const wave=(a,b,t)=>{const k=(Math.sin(a*91.7+b*17.1+t*57.3)*18317.619)%1;return k<0?k+1:k;};
export function splashSurface(s){
 // Sample the renderer's five-point water tiles, not the terrain type.
 // A triangle at the high side of a damp bank can still be dry.
 const heads=new Map(),corners=new Map(),tiles=new Map(),vertical=reliefVertical(s);
 const memo=(map,x,y,read)=>{
  const key=x+','+y;
  if(!map.has(key))map.set(key,read(x,y));
  return map.get(key);
 };
 const surface=(x,y)=>memo(heads,x,y,(a,b)=>waterRenderHead(s,a,b));
 const corner=(x,y)=>memo(corners,x,y,(a,b)=>joinedWaterCorner(s,a,b,surface));
 return (x,y,minimum=MIN_DEPTH)=>{
  const i=Math.floor(x),j=Math.floor(y);
  const t=memo(tiles,i,j,(a,b)=>waterDiamond(s,a,b,surface,corner));if(!t)return null;
  const dx=x-i-.5,dy=y-j-.5;
  let h=t[4][2];
  if(Math.abs(dx)>=Math.abs(dy)&&Math.abs(dx)>1e-9)
   h=mix(h,mix(t[dx>0?1:0][2],t[dx>0?2:3][2],.5+dy/(2*Math.abs(dx))),2*Math.abs(dx));
  else if(Math.abs(dy)>1e-9)
   h=mix(h,mix(t[dy>0?3:0][2],t[dy>0?2:1][2],.5+dx/(2*Math.abs(dy))),2*Math.abs(dy));
  const depth=(h-reliefHeight(s,x,y))/vertical;
  return depth>=minimum?{h,depth}:null;
 };
}

export function createFootSplashes(){
 const tracks=new Map();let bursts=[],serial=0;
 return {
  clear(){tracks.clear();bursts=[];serial=0;},
  frame(s,actors,poses,now,view,allow=()=>true){
   bursts=bursts.filter(q=>now-q.time<LIFE);
   if(!view){tracks.clear();bursts=[];return bursts;}
   const sample=splashSurface(s),seen=new Set();
   for(const a of Object.values(actors)){
    const p=poses.get(a.id)??a;
    if(seen.size>=LIMIT||!(a.hp>0)||a.dead||a.ghost||a.offline||a.bed||a.rest||p.inside||
       !allow(a,p)||Math.hypot(p.x-view.x,p.y-view.y)>24)continue;
    const old=tracks.get(a.id);
    const dx=p.x-(old?.x??p.x),dy=p.y-(old?.y??p.y),d=Math.hypot(dx,dy);
    seen.add(a.id);
    if(!old||old.clearance!==a.clearanceMove||now-old.at>.25||d>.64){
     tracks.set(a.id,{x:p.x,y:p.y,at:now,clearance:a.clearanceMove,wet:false,moved:now,probe:0,travel:0,side:1});continue;
    }
    old.x=p.x;old.y=p.y;old.at=now;
    if(d<.0013){if(now-old.moved>.13){old.wet=false;old.travel=old.probe=0;}continue;}
    old.moved=now;old.probe+=d;old.travel+=d;
    if(old.probe<(old.wet?.075:.047))continue;
    old.probe=0;
    const ux=dx/d,uy=dy/d,w=p.x-uy*.106*old.side,v=p.y+ux*.106*old.side;
    const pWet=sample(p.x,p.y),sideWet=sample(w,v);
    // Don't borrow water from beneath an elevated deck. Actors who are
    // actually below a bridge still use the stream's surface.
    if((!pWet&&!sideWet)||!a.bridgeUnder&&roadSurfaceHeight(s,p.x,p.y)!==null){
     old.wet=false;old.travel=0;continue;
    }
    if(!old.wet||old.travel>=STEP){
     const water=sideWet??pWet;
     bursts.push({x:sideWet?w:p.x,y:sideWet?v:p.y,h:water.h,time:now,
      serial:++serial,ux,uy,strength:Math.min(1,.42+water.depth*.48+d*7)});
     if(bursts.length>LIMIT)bursts.shift();
     old.travel=0;old.side*=-1;
    }
    old.wet=true;
   }
   for(const id of tracks.keys())if(!seen.has(id))tracks.delete(id);
   return bursts.map(q=>({...q,age:(now-q.time)/LIFE}));
  }
 };
}

// Shared world-space rings and ballistic spray for Classic and Relief.
// Check the expanding rim against the actual surface so a half-submerged
// step can't paint a ripple out onto the bank.
export function paintFootSplashes(s,steps,visible,low,ring,drop){
 if(!steps.length)return;
 const sample=splashSurface(s),segments=low?8:12;
 for(const q of steps){
  if(q.age<0||q.age>=1||!visible(q))continue;
  const fade=(1-q.age)**1.35,radius=.065+q.age*(.27+q.strength*.19);
  const dots=[];
  for(let i=0;i<segments;i++){
   const angle=i/segments*Math.PI*2,x=q.x+Math.cos(angle)*radius,y=q.y+Math.sin(angle)*radius;
   const z=sample(x,y,.009)?.h;dots.push(z==null?null:[x,y,z+.022]);
  }
  for(let i=0;i<segments;i++){
   const a=dots[i],b=dots[(i+1)%segments];
   if(a&&b)ring(a,b,fade*q.strength);
  }
  const flight=q.age/.78;
  if(flight>=1)continue;
  for(let i=0;i<(low?3:6);i++){
   const a=q.serial*.29+i*2.39996+wave(q.serial,i,2)*.62,drift=(.12+wave(q.serial,i,1)*.26)*flight;
   const x=q.x+(Math.cos(a)*drift+q.ux*flight*.11)*q.strength,y=q.y+(Math.sin(a)*drift+q.uy*flight*.11)*q.strength;
   const lift=(.14+wave(q.serial,i,0)*.25)*Math.sin(Math.PI*flight)*q.strength;
   const h=q.h+.036+lift;
   if(h>reliefHeight(s,x,y)+.016)drop([x,y,h],lift,fade*q.strength,.023+.02*wave(q.serial,i,8));
  }
 }
}
