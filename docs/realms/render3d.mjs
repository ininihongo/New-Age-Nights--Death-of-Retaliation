import {paintFootSplashes} from './foot-splash.mjs';
import {hostileRankLabel,isWildPackAlpha} from './wildlife.mjs';
import {createTerrainRoadPainter,roadFinish} from './road-surfaces.mjs';
import {factionVisuals} from './factions.mjs';
import {impactSpace} from "./impact-audio.mjs";
import {fogShown,fogStamp,fogRectangle,tintFog} from './distance-fog.mjs';
import {entranceSign} from './architecture.mjs';
import {drawMarchPennant,marchBanners} from './march.mjs';
import {DAY,realmCalendarTime,REALM_FLORA,SIDE,cellKey,resourceNodeAt,terrain,tidalCell,waterTile,voxelType,roadAt,roadTier,roadGeometryAt,STREET_WIDTH,realmClimate,realmNightShade,tideLevel,hash,distance} from './world.mjs';
import {explored,houseSpec,houseLevel,matchingHouseFloor,constructionCarriers,yardPropAt,corpseOnGround,corpseOnActor,corpseCarryPose,bodyCartViews} from './sim.mjs';
import {houseView,drawSky,drawRallyCall,makeGroundShading} from './render.mjs';
import {resourceVisualScale,addFallingTreeModel,TREE_FALL_SECONDS,addLandscapeModel,addActorModel,actorVisualHeight,addBuildingModel,addWorldProp,addYardProp,drawEntrancePlaque} from './assets3d.mjs';
import {ROOM_HEIGHT,reliefVertical,tileElevation,reliefHeight,reliefProject,reliefCenter,stitchedRelief,joinedWaterCorner,reliefDiamond,waterDiamond,waterRenderHead,waterBlend,waterBlendDuration,waterTravelDuration,waterCrestOffset,waterMix,waterFacets,smoothWaterRGB,smoothWaterOpacity,SMOOTH_WATER_SHALLOW,SMOOTH_WATER_DEEP,SMOOTH_WATER_ABSORB,SMOOTH_WATER_OPACITY,SMOOTH_WATER_EXTINCTION,SMOOTH_WATER_OPAQUE_AT,SMOOTH_WATER_EDGE_START,SMOOTH_WATER_EDGE_END,RELIEF_BATCH,reliefBudget,createReliefSchedule,bridgeRenderCell,bridgeSurfaceFaces,reliefTravelHeight,perspectiveBasis,perspectiveSpace,VIEW_NEAR,VIEW_FAR} from './terrain3d.mjs';

const rgbCache=new Map();
function rgb(hex){
 let c=rgbCache.get(hex);
 if(!c){
  const i=Number.parseInt(hex.slice(1,7),16);c=[(i>>16&255)/255,(i>>8&255)/255,(i&255)/255];
  if(rgbCache.size>1024)rgbCache.clear();rgbCache.set(hex,c);
 }
 return c;
}
const roadColors={stone:'#b4aa93',wood:'#9f7956',dirt:'#b19b67'};
export class RealmMesh {
 constructor(){this.values=[];this.layers=[];this.opacity=[];this.waterDepth=new Map();this.layer=2;}
 append(m){
  const n=this.layers.length;
  for(const [i,v] of m.waterDepth??[])this.waterDepth.set(n+i,v);
  for(const x of m.values)this.values.push(x);
  for(let i=0;i<m.layers.length;i++){this.layers.push(m.layers[i]);this.opacity.push(m.opacity[i]??1);}
 }
 tri(a,b,c,color,opacity=1){
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,len=Math.hypot(nx,ny,nz)||1;
  const direction=(nx*-.39+ny*-.43+nz*.815)/len;
  const l=this.layer===0?.54+Math.max(0,direction)*.57+Math.max(0,-direction)*.028:
  .71+Math.max(0,direction)*.34+Math.max(0,-direction)*.045;
  const col=rgb(color),r=col[0]*l,g=col[1]*l,bv=col[2]*l;
  this.layers.push(this.layer);this.opacity.push(opacity);
  for(const p of [a,b,c])this.values.push(p[0],p[1],p[2],r,g,bv);
 }
 waterTri(a,b,c){
  const samples=[a[3],b[3],c[3]],depth=(a[3]+b[3]+c[3])/3;
  this.waterDepth.set(this.layers.length,samples);
  this.layers.push(this.layer);this.opacity.push(smoothWaterOpacity(depth));
  for(const p of [a,b,c])this.values.push(p[0],p[1],p[2],...smoothWaterRGB(p[3]).map(v=>v/255));
 }
 groundTri(a,b,c,ac,bc,cc){
  this.layers.push(this.layer);this.opacity.push(1);
  this.values.push(a[0],a[1],a[2],ac[0],ac[1],ac[2],b[0],b[1],b[2],bc[0],bc[1],bc[2],c[0],c[1],c[2],cc[0],cc[1],cc[2]);
 }
 quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color);}
 box(x,y,h,w,d,z,color,yaw=0){
  if(!(w>0&&d>0&&z>0))return;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const v=(a,b,h)=>[x+a*c-b*s,y+a*s+b*c,h];
  const points=[v(-w/2,-d/2,h),v(w/2,-d/2,h),v(w/2,d/2,h),v(-w/2,d/2,h)];
  const top=points.map(p=>[p[0],p[1],h+z]);
  this.quad(...top,color);
  for(let i=0;i<4;i++)this.quad(points[i],points[(i+1)%4],top[(i+1)%4],top[i],color);
 }
}
// At map zoom the face is only a few CSS pixels across. Keep close actors
// detailed regardless of zoom, while distant faces follow projected scale.
// The local actor and creation studio always use the full game model.
export function actorMeshDetail(cam,actor,localId,ground=0,basis=null){
 if(actor.id===localId||actor.creature||actor.dead)return true;
 const dx=actor.x-cam.x,dy=actor.y-cam.y;
 if(dx*dx+dy*dy<=16)return true;
 if(!cam.fp)return cam.scale>=24;
 const lens=basis??perspectiveBasis(cam);
 const depth=perspectiveSpace(cam,actor.x,actor.y,ground+.80,lens).z;
 return depth>=VIEW_NEAR&&cam.h*.5*lens.lens>=depth*24;
}
// Character creation uses exactly the live world's humanoid mesh. Draw a
// small study from the front with a CPU painter, not a second avatar art set.
export function drawHeroPreview(canvas,appearance,angle=.32){
 const ctx=canvas?.getContext?.('2d');
 if(!ctx||canvas.width<8||canvas.height<8)return false;
 const w=canvas.width,h=canvas.height,scale=Math.min(w*.77,h*.72),x=w*.50,y=h*.88;
 const spin=Number.isFinite(angle)?angle:.32,mesh=new RealmMesh();
 addActorModel(mesh,{x:0,y:0,hp:100,id:'character-preview',role:2,appearance,aimX:Math.cos(spin),aimY:Math.sin(spin)},0,0,0,0);
 const bg=ctx.createLinearGradient(0,0,0,h);
 bg.addColorStop(0,'#26352f');bg.addColorStop(1,'#101815');
 ctx.clearRect(0,0,w,h);ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.beginPath();ctx.ellipse(x,y,scale*.22,scale*.043,0,0,Math.PI*2);ctx.fillStyle='#060c0a82';ctx.fill();
 const project=(a,b,z)=>[x+b*scale,y-(z*.98-a*.19)*scale];
 const faces=[];
 for(let i=0;i<mesh.values.length;i+=18){
  const v=mesh.values,k=[i,i+6,i+12],pts=k.map(j=>project(v[j],v[j+1],v[j+2]));
  const [r,g,b]=[v[i+3],v[i+4],v[i+5]].map(q=>Math.max(0,Math.min(255,Math.round(q*275))));
  const z=k.reduce((sum,j)=>sum+v[j]*.98+v[j+2]*.19,0);
  faces.push({pts,z,color:'rgb('+r+','+g+','+b+')'});
 }
 faces.sort((a,b)=>a.z-b.z);
 for(const {pts,color} of faces){
  ctx.beginPath();ctx.moveTo(...pts[0]);ctx.lineTo(...pts[1]);ctx.lineTo(...pts[2]);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
 }
 return true;
}
function makeGPU(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:true});
 if(!gl)return null;
 const mistGLSL=`
 varying mediump vec2 mistOffset;
 uniform highp vec4 worldMist;
 uniform mediump float fogRoll;
 vec3 distanceMist(vec3 color){
  if(worldMist.w<=0.)return color;
  float ripple=.7*sin(dot(mistOffset,vec2(.16,.09))+fogRoll);
  return mix(color,vec3(.43,.53,.55),smoothstep(worldMist.z+ripple,worldMist.w,length(mistOffset))*.96);
 }`;
 const lensGLSL=`
 uniform highp vec4 worldMist;
 varying mediump vec2 mistOffset;
 uniform vec2 perspective;
 uniform vec4 look;
 varying mediump float horizon;
 vec4 projectRealm(vec3 v){
  if(perspective.y>0.){
   float along=dot(v.xy,look.xy),side=dot(v.xy,vec2(-look.y,look.x));
   float up=v.z*look.z-along*look.w,depth=along*look.z+v.z*look.w;
   horizon=depth;
   return vec4(side*perspective.x,up*perspective.y,depth*${((VIEW_FAR+VIEW_NEAR)/(VIEW_FAR-VIEW_NEAR)).toFixed(8)}-${(2*VIEW_FAR*VIEW_NEAR/(VIEW_FAR-VIEW_NEAR)).toFixed(8)},depth);
  }
  horizon=0.;
  float x=.70710678*(v.x-v.y),h=.70710678*(v.x+v.y);
  return vec4(x*unit.x,(v.z*.69397406-h*.72)*unit.y,-(h*.69397406+v.z*.72)/224.,1.);
 }`;
 const vertex=`attribute vec3 pos; attribute vec3 color; uniform vec3 eye; uniform vec2 unit; uniform vec3 ambient; varying mediump vec3 shade;
 ${lensGLSL}
 void main(){gl_Position=projectRealm(pos-eye);shade=color*ambient;mistOffset=pos.xy-worldMist.xy;}`;
 const fragment=`precision mediump float; varying mediump vec3 shade; varying mediump float horizon; uniform mediump vec3 fogSky;
 ${mistGLSL}
 void main(){gl_FragColor=vec4(distanceMist(mix(shade,fogSky,smoothstep(16.,35.,horizon)*.91)),1.);}`;
 function compile(type,code){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  return shader;
 }
 const program=gl.createProgram();
 gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const p=gl.getAttribLocation(program,'pos'),c=gl.getAttribLocation(program,'color'),eye=gl.getUniformLocation(program,'eye'),unit=gl.getUniformLocation(program,'unit'),ambient=gl.getUniformLocation(program,'ambient');
 // Physical wave packets still interpolate on a connected mesh. The
 // surface uses depth and a subtle soft color cloud, never directional
 // strokes, hard specular lines or per-tile highlights.
 const fluidVertex=`attribute vec4 surface; attribute float bed; attribute vec4 waterOffset;
 uniform vec3 eye; uniform vec2 unit; uniform mediump vec3 ambient; uniform float phase;
 varying mediump float depth; varying mediump vec2 waterPos;
 ${lensGLSL}
 void main(){
  float z=mix(surface.z,surface.w,phase);
  vec2 flowShift=mix(waterOffset.xy,waterOffset.zw,phase),xy=surface.xy+flowShift;
  vec3 v=vec3(xy,z+.012)-eye;
  gl_Position=projectRealm(v);mistOffset=xy-worldMist.xy;
  depth=z-bed;
  // Keep interpolation precise on faraway continents. The material
  // repeats every 64 tiles so rebasing the eye doesn't move the color.
  waterPos=xy-floor(eye.xy/64.)*64.;
 }`;
 const fluidFragment=`precision mediump float;
 varying mediump float depth; varying mediump vec2 waterPos;
 uniform mediump vec3 ambient; uniform mediump vec3 fogSky; uniform mediump float waterVertical; varying mediump float horizon;
 ${mistGLSL}
 float bloomSeed(vec2 cell){
  return fract(sin(dot(mod(cell,8.),vec2(14.31,27.17)))*313.47);
 }
 float softBloom(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(bloomSeed(i),bloomSeed(i+vec2(1.,0.)),f.x),
    mix(bloomSeed(i+vec2(0.,1.)),bloomSeed(i+vec2(1.,1.)),f.x),f.y);
 }
 void main(){
  if(depth<=0.)discard;
  float column=max(0.,depth/waterVertical);
  float seal=smoothstep(2.2,${SMOOTH_WATER_OPAQUE_AT.toFixed(1)},column);
  float transmission=exp(-${SMOOTH_WATER_ABSORB}*max(0.,column-.06))*(1.-seal);
  vec3 color=mix(vec3(${SMOOTH_WATER_DEEP.map(v=>(v/255).toFixed(6)).join(',')}),vec3(${SMOOTH_WATER_SHALLOW.map(v=>(v/255).toFixed(6)).join(',')}),transmission)*ambient;
  float edge=smoothstep(${SMOOTH_WATER_EDGE_START},${SMOOTH_WATER_EDGE_END},column);
  float fill=mix(${SMOOTH_WATER_OPACITY.toFixed(1)}*(1.-exp(-${SMOOTH_WATER_EXTINCTION}*column)),1.,seal)*edge;
  color*=1.+.024*(1.-seal)*(softBloom(waterPos/8.)-.5);
  color=mix(color,fogSky,smoothstep(16.,35.,horizon)*.91);
  gl_FragColor=vec4(distanceMist(color),fill);
 }`;
 const fluid=gl.createProgram();
 gl.attachShader(fluid,compile(gl.VERTEX_SHADER,fluidVertex));
 gl.attachShader(fluid,compile(gl.FRAGMENT_SHADER,fluidFragment));gl.linkProgram(fluid);
 if(!gl.getProgramParameter(fluid,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(fluid));
 const attrs=['surface','bed','waterOffset'].map(name=>gl.getAttribLocation(fluid,name));
 const [fe,fu,fa,fp,fd]=['eye','unit','ambient','phase','waterVertical'].map(name=>gl.getUniformLocation(fluid,name));
 const lenses=[program,fluid].map(p=>['perspective','look','fogSky','worldMist','fogRoll'].map(k=>gl.getUniformLocation(p,k)));
 const setLens=(i,b,cam,sky,time)=>{
  const [perspective,look,fog,mist,roll]=lenses[i],f=cam.mist;
  gl.uniform4f(mist,f?.x??0,f?.y??0,f?.inner??0,f?.outer??0);gl.uniform1f(roll,(time*.38)%6.2831853);
  gl.uniform3f(fog,...sky);
  gl.uniform2f(perspective,b?b.lens*cam.h/cam.w:0,b?.lens??0);
  if(b)gl.uniform4f(look,b.c,b.s,b.cp,b.sp);
 };
 const terrain=gl.createBuffer(),groundBuffers=new Map(),waters=new Map(),fluidBatches=new Map(),objects=gl.createBuffer();let count=0,activeGround=[];
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(program);
 function upload(buffer,mesh,usage){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,mesh.values instanceof Float32Array?mesh.values:new Float32Array(mesh.values),usage);
  return mesh.values.length/6;
 }
 function draw(buffer,n){
  if(!n)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(c);gl.vertexAttribPointer(c,3,gl.FLOAT,false,24,12);
  gl.drawArrays(gl.TRIANGLES,0,n);
 }
 return {kind:'webgl',setTerrain(m,mist,patches){
   count=upload(terrain,m,gl.STATIC_DRAW);
   activeGround=[];
   for(const [id,mesh] of patches){
    let q=groundBuffers.get(id);
    if(q?.mesh!==mesh){
     const buffer=q?.buffer??gl.createBuffer();
     q={mesh,buffer,count:upload(buffer,mesh,gl.STATIC_DRAW)};
    }
    groundBuffers.delete(id);groundBuffers.set(id,q);activeGround.push(q);
   }
   for(const [id,v] of groundBuffers)if(!patches.resident.has(id)){
    gl.deleteBuffer(v.buffer);groundBuffers.delete(id);
   }
   const bound=Math.max(112,patches.size);
   while(groundBuffers.size>bound){
    const id=groundBuffers.keys().next().value;
    gl.deleteBuffer(groundBuffers.get(id).buffer);groundBuffers.delete(id);
   }
  },
  setWater(id,m){
   const prior=waters.get(id);
   if(!m?.values.length){if(prior){gl.deleteBuffer(prior.buffer);waters.delete(id);}return;}
   const buffer=prior?.buffer??gl.createBuffer();
   waters.set(id,{buffer,count:upload(buffer,m,gl.DYNAMIC_DRAW)});
  },
  setFluid(id,values,start,duration,endsDry){
   const prior=fluidBatches.get(id);
   if(!values?.length){if(prior){gl.deleteBuffer(prior.buffer);fluidBatches.delete(id);}return;}
   const buffer=prior?.buffer??gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.DYNAMIC_DRAW);
   fluidBatches.set(id,{buffer,count:values.length/9,start,duration,endsDry});
  },
  render(cam,scene,c,night,ctx,time,vertical=2){
   if(gl.isContextLost())return false;
   gl.viewport(0,0,canvas.width,canvas.height);
   const basis=cam.fp?perspectiveBasis(cam):null;
   const sky=[.38-night*.30,.55-night*.43,.66-night*.48];
   if(basis)gl.clearColor(...sky,1);
   else gl.clearColor(.072,.114,.145,1);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   const lum=1-Math.min(.16,c.cloud*.12),rgb=[lum*(1-.37*night),lum*(1-.28*night),lum*(1-.13*night)];
   gl.useProgram(program);setLens(0,basis,cam,sky,time);
   gl.uniform3f(eye,cam.x,cam.y,cam.h3??0);gl.uniform2f(unit,2*cam.scale/cam.w,2*cam.scale/cam.h);gl.uniform3f(ambient,...rgb);
   for(const q of activeGround)draw(q.buffer,q.count);draw(terrain,count);for(const w of waters.values())draw(w.buffer,w.count);
   draw(objects,upload(objects,scene,gl.STREAM_DRAW));
   if(!fluidBatches.size)return true;
   gl.useProgram(fluid);setLens(1,basis,cam,sky,time);gl.uniform1f(fd,vertical);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   gl.uniform3f(fe,cam.x,cam.y,cam.h3??0);gl.uniform2f(fu,2*cam.scale/cam.w,2*cam.scale/cam.h);gl.uniform3f(fa,...rgb);
   for(const [id,w] of fluidBatches){
    const phase=waterBlend(time,w.start,w.duration);
    if(phase===1&&w.endsDry){gl.deleteBuffer(w.buffer);fluidBatches.delete(id);continue;}
    gl.uniform1f(fp,phase);gl.bindBuffer(gl.ARRAY_BUFFER,w.buffer);
    const sizes=[4,1,4],stride=36;let offset=0;
    for(let i=0;i<attrs.length;i++){
     gl.enableVertexAttribArray(attrs[i]);gl.vertexAttribPointer(attrs[i],sizes[i],gl.FLOAT,false,stride,offset);offset+=sizes[i]*4;
    }
    gl.drawArrays(gl.TRIANGLES,0,w.count);
   }
   for(const j of attrs)gl.disableVertexAttribArray(j);
   gl.depthMask(true);gl.disable(gl.BLEND);
   return true;
  }};
}
// Some embedded browsers restrict WebGL. Keep the same 3D geometry and
// orthographic projection with an ordered Canvas software surface instead.
function projectPolygons(mesh,mist=null){
 const m=mesh.values,items=[],S=Math.SQRT1_2,T=.72,R=Math.sqrt(1-T*T);
 for(let k=0;k<m.length;k+=18){
  let depth=0;const pane=[];
  for(let i=k;i<k+18;i+=6){
   const p=(m[i]+m[i+1])*S;
   pane.push((m[i]-m[i+1])*S,p*T-m[i+2]*R);
   depth+=p*R+m[i+2]*T;
  }
  const layer=mesh.layers[k/18]??2;
  const tint=mist?[0,6,12].map(o=>tintFog(mist,m[k+o],m[k+o+1],m[k+o+3],m[k+o+4],m[k+o+5])):null;
  const n=(offset,j)=>Math.round(Math.max(0,Math.min(1,tint?tint[offset/6][j-3]:m[k+offset+j]))*255);
  const colors=layer===0?[0,6,12].map(offset=>[n(offset,3),n(offset,4),n(offset,5)]):null;
  const component=(i)=>colors?Math.round((colors[0][i]+colors[1][i]+colors[2][i])/3):n(0,i+3);
  const spread=colors?Math.max(...[0,1,2].map(i=>Math.max(colors[0][i],colors[1][i],colors[2][i])-Math.min(colors[0][i],colors[1][i],colors[2][i]))):0;
  const bounds=[Math.min(pane[0],pane[2],pane[4]),Math.max(pane[0],pane[2],pane[4]),Math.min(pane[1],pane[3],pane[5]),Math.max(pane[1],pane[3],pane[5])];
  items.push({pane,bounds,layer,waterDepth:mesh.waterDepth?.get(k/18),opacity:mesh.opacity[k/18]??1,depth:depth/3,r:component(0),g:component(1),b:component(2),shade:spread>=9?colors:null});
 }
 return items.sort(reliefDepthOrder);
}
const reliefDepthOrder=(a,b)=>a.depth-b.depth||a.layer-b.layer;
// Canvas has no mesh-gradient API. Each primary ramp is the barycentric
// weight of its vertex, calculated from the opposite edge. Summing those
// weights paints the same color interpolation as WebGL, including cliffs.
function canvasGroundShade(ctx,points,colors,red,green,blue){
 const [a,b,c]=points;
 if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))<.8)return false;
 const ramps=[];
 for(let i=0;i<3;i++){
  const P=points[i],Q=points[(i+1)%3],R=points[(i+2)%3];
  const dx=R[0]-Q[0],dy=R[1]-Q[1],d2=dx*dx+dy*dy;
  if(d2<.25)return false;
  const t=((P[0]-Q[0])*dx+(P[1]-Q[1])*dy)/d2;
  const gradient=ctx.createLinearGradient(Q[0]+dx*t,Q[1]+dy*t,P[0],P[1]);
  if(!gradient?.addColorStop)return false;
  const [r,g,b]=colors[i];
  gradient.addColorStop(0,'#000');gradient.addColorStop(1,'rgb('+Math.round(r*red)+','+Math.round(g*green)+','+Math.round(b*blue)+')');
  ramps.push(gradient);
 }
 ctx.fillStyle='#000';ctx.fill();ctx.globalCompositeOperation='lighter';
 for(const ramp of ramps){ctx.fillStyle=ramp;ctx.fill();}
 ctx.globalCompositeOperation='source-over';
 return true;
}
const SOFTWARE_BINS=48,SOFTWARE_PAD=108;
function faceBounds(f,scale,dx,dy){
 return [f.bounds[0]*scale+dx,f.bounds[1]*scale+dx,f.bounds[2]*scale+dy,f.bounds[3]*scale+dy];
}
function canvasWaterShade(ctx,pts,depth,light,mist=null,x=0,y=0){
 const [a,b,c]=pts,[p,q,r]=depth;
 const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx;
 const low=Math.min(p,q,r),high=Math.max(p,q,r);
 const rgba=d=>{
  const color=smoothWaterRGB(d).map((v,i)=>v*light[i]/255);
  return 'rgba('+tintFog(mist,x,y,...color).map(v=>Math.round(v*255)).join(',')+','+smoothWaterOpacity(d)+')';
 };
 ctx.globalAlpha=1;
 if(high-low<.035||Math.abs(det)<.8){ctx.fillStyle=rgba((p+q+r)/3);ctx.fill();return;}
 const dx=((q-p)*by-(r-p)*ay)/det,dy=(ax*(r-p)-bx*(q-p))/det;
 const norm=dx*dx+dy*dy,start=(low-p)/norm,end=(high-p)/norm;
 const gradient=ctx.createLinearGradient(a[0]+dx*start,a[1]+dy*start,a[0]+dx*end,a[1]+dy*end);
 for(const t of [0,.33,.66,1])gradient.addColorStop(t,rgba(low+(high-low)*t));
 ctx.fillStyle=gradient;ctx.fill();
}
function drawSoftFaces(ctx,faces,view,limit,keep=()=>true){
 let last=-1,gradients=0,waterGradients=0;
 const {scale,dx,dy,w:hx,h:hy,red,green,blue}=view;
 const widen=1+.35/Math.max(4,scale);
 for(const f of faces){
  const box=faceBounds(f,scale,dx,dy);
  if(box[0]>hx||box[1]<0||box[2]>hy||box[3]<0||!keep(f,box))continue;
  const v=f.pane,a=v[0]*scale+dx,b=v[1]*scale+dy,u=v[2]*scale+dx,w=v[3]*scale+dy,e=v[4]*scale+dx,t=v[5]*scale+dy;
  const r=f.r*red|0,g=f.g*green|0,bv=f.b*blue|0,col=r<<16|g<<8|bv;
  if(col!==last){ctx.fillStyle='rgb('+r+','+g+','+bv+')';last=col;}
  ctx.globalAlpha=f.opacity;
  ctx.beginPath();
  if(f.layer===0){
   const x=(a+u+e)/3,y=(b+w+t)/3;
   ctx.moveTo(x+(a-x)*widen,y+(b-y)*widen);ctx.lineTo(x+(u-x)*widen,y+(w-y)*widen);ctx.lineTo(x+(e-x)*widen,y+(t-y)*widen);
  }else{ctx.moveTo(a,b);ctx.lineTo(u,w);ctx.lineTo(e,t);}
  ctx.closePath();
  if(f.waterDepth&&scale>=10&&waterGradients<240){
   canvasWaterShade(ctx,[[a,b],[u,w],[e,t]],f.waterDepth,[red,green,blue]);waterGradients++;last=-1;
  }else if(f.shade&&scale>=12&&gradients<limit&&canvasGroundShade(ctx,[[a,b],[u,w],[e,t]],f.shade,red,green,blue)){
   gradients++;last=-1;
  }else ctx.fill();
 }
 ctx.globalAlpha=1;
}
function* mergeFaces(a,b){
 let i=0,j=0;
 while(i<a.length||j<b.length)yield a[i]&&(!b[j]||reliefDepthOrder(a[i],b[j])<=0)?a[i++]:b[j++];
}
function softwareVisibility(view,live){
 const width=Math.ceil(view.w/SOFTWARE_BINS),height=Math.ceil(view.h/SOFTWARE_BINS);
 const depth=new Float64Array(width*height);depth.fill(Infinity);
 const scan=(box,visit)=>{
  if(box[0]>view.w||box[1]<0||box[2]>view.h||box[3]<0)return false;
  const x0=Math.max(0,Math.floor((box[0]-.6)/SOFTWARE_BINS)),x1=Math.min(width-1,Math.floor((box[1]+.6)/SOFTWARE_BINS));
  const y0=Math.max(0,Math.floor((box[2]-.6)/SOFTWARE_BINS)),y1=Math.min(height-1,Math.floor((box[3]+.6)/SOFTWARE_BINS));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(visit(y*width+x))return true;
  return false;
 };
 for(const f of live)scan(faceBounds(f,view.scale,view.dx,view.dy),i=>{depth[i]=Math.min(depth[i],f.depth);return false;});
 return {clip(ctx){
  ctx.beginPath();
  for(let y=0;y<height;y++){
   let start=-1;
   for(let x=0;x<=width;x++){
    const touched=x<width&&depth[y*width+x]<Infinity;
    if(touched&&start<0)start=x;
    else if(!touched&&start>=0){ctx.rect(start*SOFTWARE_BINS,y*SOFTWARE_BINS,(x-start)*SOFTWARE_BINS,SOFTWARE_BINS);start=-1;}
   }
  }
  ctx.clip();
 },occludes:(f,box)=>scan(box,i=>f.depth>=depth[i])};
}
function paintPerspectiveSoftware(ctx,cam,meshes,night,climate){
 const b=perspectiveBasis(cam),w=cam.w,h=cam.h,f=h*.5*b.lens,faces=[];
 const light=1-Math.min(.17,climate.cloud*.12);
 const clip=(a,v)=>{
  const t=(VIEW_NEAR-a.z)/(v.z-a.z);
  return {x:waterMix(a.x,v.x,t),y:waterMix(a.y,v.y,t),z:VIEW_NEAR,d:waterMix(a.d??0,v.d??0,t)};
 };
 const lightRGB=[.37,.28,.13].map(v=>light*(1-night*v));
 for(const mesh of meshes){
  const values=mesh.values,opacities=mesh.opacity;
  for(let i=0;i<values.length;i+=18){
   const p=[],depth=mesh.waterDepth?.get(i/18);
   for(let j=i;j<i+18;j+=6){
    const point=perspectiveSpace(cam,values[j],values[j+1],values[j+2],b);
    if(depth)point.d=depth[(j-i)/6];
    p.push(point);
   }
   if(p.every(v=>v.z<VIEW_NEAR)||p.every(v=>v.z>VIEW_FAR))continue;
   const points=[];
   for(let j=0;j<3;j++){
    const a=p[j],d=p[(j+1)%3],inA=a.z>=VIEW_NEAR,inB=d.z>=VIEW_NEAR;
    if(inA)points.push(a);
    if(inA!==inB)points.push(clip(a,d));
   }
   const q=points.map(v=>[w*.5+v.x*f/v.z,h*.5-v.y*f/v.z]);
   if(q.every(v=>v[0]<0)||q.every(v=>v[0]>w)||q.every(v=>v[1]<0)||q.every(v=>v[1]>h))continue;
   const shade=[3,4,5].map((k,n)=>(values[i+k]+values[i+k+6]+values[i+k+12])/3*lightRGB[n]);
   const x=(values[i]+values[i+6]+values[i+12])/3,y=(values[i+1]+values[i+7]+values[i+13])/3;
   const rgb=tintFog(cam.mist,x,y,...shade).map(c=>Math.round(Math.max(0,Math.min(1,c))*255));
   faces.push({q,z:points.reduce((n,v)=>n+v.z,0)/points.length,rgb,alpha:opacities[i/18]??1,
    depth:depth?points.slice(0,3).map(p=>p.d):null,x,y});
  }
 }
 ctx.fillStyle='rgb('+[.38-.30*night,.55-.43*night,.66-.48*night].map(v=>Math.round(v*255)).join(',')+')';
 ctx.fillRect(0,0,w,h);faces.sort((a,b)=>b.z-a.z);
 let gradients=240;
 for(const {q,rgb,alpha,depth,x,y} of faces){
  ctx.beginPath();ctx.moveTo(...q[0]);for(const v of q.slice(1))ctx.lineTo(...v);ctx.closePath();
  if(depth&&gradients>0){canvasWaterShade(ctx,q,depth,lightRGB,cam.mist,x,y);gradients--;}
  else{ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.globalAlpha=alpha;ctx.fill();}
 }
 ctx.globalAlpha=1;
}
function makeSoftware(owner){
 let still=[],rawStill=null,staticMist=null,wet=[],wetDirty=false,ground=null,layer=null,layerCtx=null,lastScale=null;
 const waters=new Map(),rawWet=new Map(),projected=new WeakMap();
 let patches=[];
 return {kind:'canvas',setTerrain(m,mist,groundPatches){
  rawStill=m;patches=[...groundPatches.values()];staticMist=mist;
  const stamp=fogStamp(mist),all=projectPolygons(m,mist);
  for(const mesh of patches){
   let item=projected.get(mesh);
   if(!item||item.stamp!==stamp){item={stamp,faces:projectPolygons(mesh,mist)};projected.set(mesh,item);}
   for(const f of item.faces)all.push(f);
  }
  still=all.sort(reliefDepthOrder);for(const f of still)f.still=true;ground=null;
 },setWater(id,m){
  if(m?.values.length){waters.set(id,projectPolygons(m,staticMist));rawWet.set(id,m);}
  else{waters.delete(id);rawWet.delete(id);}
  wetDirty=true;
 },render(cam,scene,c,night,ctx){
  if(cam.fp){paintPerspectiveSoftware(ctx,cam,[...patches,rawStill,...rawWet.values(),scene].filter(Boolean),night,c);return true;}
  if(wetDirty){wet=[...waters.values()].flat().sort(reliefDepthOrder);wetDirty=false;}
  const scale=cam.scale,S=Math.SQRT1_2,R=Math.sqrt(1-.72*.72),w=cam.w,h=cam.h;
  const dx=w*.5-(cam.x-cam.y)*S*scale,dy=h*.5-((cam.x+cam.y)*S*.72-(cam.h3??0)*R)*scale;
  // Quantizing light for cached terrain avoids rerasterizing an entire sky
  // transition. Active items use the same light so occlusion has no seams.
  const dim=1-Math.round(Math.min(.16,c.cloud*.12)*40)/40,red=dim,green=dim,blue=dim;
  const view={dx,dy,scale,w,h,red,green,blue};
  const stamp=[scale,w,h,dim].join('/');
  if(layer===null){
   try{layer=owner?.createElement('canvas');layerCtx=layer?.getContext('2d',{alpha:false});}catch{}
   if(!layerCtx)layer=false;
  }
  if(layerCtx&&(lastScale===null||lastScale===scale)&&w*h<4600000&&
     (!ground||ground.stamp!==stamp||Math.abs(dx-ground.dx)>SOFTWARE_PAD-3||Math.abs(dy-ground.dy)>SOFTWARE_PAD-3)){
   const ox=Math.round(dx),oy=Math.round(dy),pad=SOFTWARE_PAD;
   const sw=Math.ceil(w+pad*2),sh=Math.ceil(h+pad*2);
   if(layer.width!==sw)layer.width=sw;
   if(layer.height!==sh)layer.height=sh;
   layerCtx.fillStyle='#14232d';layerCtx.fillRect(0,0,sw,sh);
   drawSoftFaces(layerCtx,still,{...view,dx:ox+pad,dy:oy+pad,w:sw,h:sh},72);
   ground={stamp,dx:ox,dy:oy};
  }
  lastScale=scale;
  const cached=ground?.stamp===stamp&&Math.abs(dx-ground.dx)<SOFTWARE_PAD-2&&Math.abs(dy-ground.dy)<SOFTWARE_PAD-2;
  const live=projectPolygons(scene,cam.mist),moving=[...mergeFaces(wet,live)];
  if(cached){
   ctx.drawImage(layer,dx-ground.dx-SOFTWARE_PAD,dy-ground.dy-SOFTWARE_PAD);
   if(!moving.length)return true;
   const dirty=softwareVisibility(view,moving);
   ctx.save();dirty.clip(ctx);
    // Draw all moving faces and only the nearer static faces capable of
   // covering them. Scissor exact screen bins so repainting one face can't
   // overwrite an untouched part of the cached terrain.
   drawSoftFaces(ctx,mergeFaces(still,moving),view,20,(f,box)=>!f.still||dirty.occludes(f,box));
   ctx.restore();
  }else{
   ctx.fillStyle='#14232d';ctx.fillRect(0,0,w,h);
   drawSoftFaces(ctx,mergeFaces(still,moving),view,20);
  }
  return true;
 }};
}
function paintLand(s,p,cam,climate,region,cells,roadPainter){
 const model=new RealmMesh(),native=[],falls=[];
 for(const {x,y} of cells){
  const t=terrain(s,x,y),v=hash(s.seed,x,y,82),material=voxelType(s,x,y);
  const tidal=tidalCell(s,x,y,t);
  if(t==='river'||tidal)native.push({x,y,t,tidal});
  model.layer=1;
  const tier=roadTier(s,x,y);
  const bridge=tier&&tier!=='foot'?bridgeRenderCell(s,x,y,(u,v)=>explored(p,u,v)):null;
  if(bridge){
   // The crossing is the same road finish with no sides, rails or supports.
   for(const [a,b,c] of bridgeSurfaceFaces(bridge))model.tri(a,b,c,roadColors[bridge.kind]);
  }
  else if(tier){
   const finish=roadFinish(roadAt(s,x,y),tier,Math.round(climate.snowCover*10)/10),shape=roadGeometryAt(s,x,y);
   for(const edge of shape.edges){
    const u=x+edge.dx,v=y+edge.dy,nt=roadTier(s,u,v);
    if(nt&&explored(p,u,v))roadPainter()(model,shape.x,shape.y,edge.x,edge.y,Math.min(STREET_WIDTH[tier],STREET_WIDTH[nt]),finish);
   }
  }
  model.layer=2;
  if(!waterTile(t)&&(!tier||tier==='foot')){
   const node=resourceNodeAt(s,x,y),n=node?.kind;if(n==='spring')native.push({x,y,t});
   if(n&&n!=='clear'&&n!=='spring'&&(n!=='grass'||(x-region.x)**2+(y-region.y)**2<=34**2)){
    const h=reliefHeight(s,x+.5,y+.5);
    addLandscapeModel(model,n,x+.5,y+.5,h,v,climate,resourceVisualScale(node),REALM_FLORA[node.species],!node.species||node.food>0);
    if(n==='stump'&&Number.isFinite(node.fellAt)&&node.fellAt+TREE_FALL_SECONDS>=s.time-.5)falls.push({node,x:x+.5,y:y+.5,v});
   }
   if(material==='rubble'){
    const h=reliefHeight(s,x+.5,y+.5);for(let i=0;i<3;i++)model.box(x+.31+i*.15,y+.52-i*.075,h,.14+i*.021,.16,.07+i*.02,'#9b9a8c',v*4+i);
   }
  }
 }
 return {model,native,falls};
}
const WATER_BATCH=12;
const waterBatch=(x,y)=>cellKey(Math.floor(x/WATER_BATCH),Math.floor(y/WATER_BATCH));
function affectWaterBatches(dirty,x,y){
 dirty.add(waterBatch(x,y));
 // Shared corners read four neighboring tiles, even across batch boundaries.
 for(const u of [x-1,x+1])for(const v of [y-1,y+1])dirty.add(waterBatch(u,v));
}
const DRY_GAP=.018;
function fluidSample(s,x,y,ground,shape){
 const m=s.waterMotion?.[cellKey(x,y)];
 let shift=[0,0];
 if(s.waterFlowPace===2&&m?.crest>.018&&shape&&shape.every((q,i)=>q[2]-ground[i][2]>.18)&&
    ground.every(q=>Math.abs(q[2]-ground[4][2])<.22)){
  const sample=(u,v)=>s.waterMotion?.[cellKey(u,v)]?.crest??0;
  shift=waterCrestOffset(m.crest,sample(x-1,y),sample(x+1,y),sample(x,y-1),sample(x,y+1));
 }
 return {shift,z:shape?shape.map(p=>p[2]):ground.map(p=>p[2]-DRY_GAP)};
}
function sampleBetween(a,b,t){
 if(t===0||a===b)return a;if(t===1)return b;
 return {shift:[0,1].map(i=>waterMix(a.shift?.[i]??0,b.shift?.[i]??0,t)),z:a.z.map((v,i)=>waterMix(v,b.z[i],t))};
}
const fluidEqual=(a,b)=>a.z.every((v,i)=>v===b.z[i])&&[0,1].every(i=>(a.shift?.[i]??0)===(b.shift?.[i]??0));
function packFluid(pairs){
 const values=[];
 for(const {ground,from,to} of pairs.values())for(let f=0;f<4;f++)for(const i of [f,(f+1)%4,4]){
  const [u,v,b]=ground[i];
  values.push(u,v,from.z[i],to.z[i],b,
   i===4?from.shift?.[0]??0:0,i===4?from.shift?.[1]??0:0,i===4?to.shift?.[0]??0:0,i===4?to.shift?.[1]??0:0);
 }
 return values;
}
function bakeFluid(s,pairs,t){
 const mesh=new RealmMesh();mesh.layer=1;
 for(const {ground,from,to,x,y} of pairs.values()){
  const m=sampleBetween(from,to,t);
  if(!m.z.some((z,i)=>z>ground[i][2]))continue;
  const rel=ground.map(([u,v,z],i)=>i===4&&m.shift?[u+m.shift[0],v+m.shift[1],z]:[u,v,z]);
  const shape=rel.map(([u,v],i)=>[u,v,m.z[i]]);
  waterFacets(mesh,x,y,shape,rel,0,[],reliefVertical(s),true,0,true);
 }
 return mesh;
}
function paintWaterEndpoints(s,p,region,batch,native,heads,corners,prior,seen,time,loaded){
 const snow=new RealmMesh(),pairs=new Map();
 let changed=false,wetNow=false;
 snow.layer=1;
 const priorPhase=prior?waterBlend(time,prior.start,prior.duration):1;
 const head=(x,y)=>{
  const id=cellKey(x,y);
  if(!heads.has(id))heads.set(id,waterRenderHead(s,x,y,tileElevation(s,x,y)));
  return heads.get(id);
 };
 const corner=(x,y)=>{
  const id=cellKey(x,y);
  if(!corners.has(id))corners.set(id,joinedWaterCorner(s,x,y,head));
  return corners.get(id);
 };
 const [bx,by]=batch.split(',').map(Number);
 const x0=Math.max(region.x-region.r,bx*WATER_BATCH),y0=Math.max(region.y-region.r,by*WATER_BATCH);
 const x1=Math.min(region.x+region.r,(bx+1)*WATER_BATCH-1),y1=Math.min(region.y+region.r,(by+1)*WATER_BATCH-1);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const id=cellKey(x,y),t=native?.get(id),n=s.snowWater?.[id]??0,old=prior?.pairs.get(id);
  if((t===undefined&&!s.voxelWater?.[id]&&!s.waterFeeds?.[id]&&!n&&!old)||!loaded(x,y)||!explored(p,x,y))continue;
  const shape=waterDiamond(s,x,y,head,corner);
  if(shape||old){
   const ground=reliefDiamond(s,x,y),to=fluidSample(s,x,y,ground,shape);
   const from=old?sampleBetween(old.from,old.to,priorPhase):
    seen?.(x,y)&&shape?{z:ground.map(p=>p[2]-DRY_GAP)}:to;
   if(shape||from.z.some((z,i)=>z>ground[i][2])){
    pairs.set(id,{x,y,from,to,ground});
    if(!fluidEqual(from,to))changed=true;
    if(shape)wetNow=true;
   }
  }
  if(!n||shape)continue;
  // Small drifts are individual stored snow units, not another water surface.
  const extent=Math.min(.85,.36+Math.sqrt(n)*.11),cx=x+.5,cy=y+.5;
  const rim=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>{
   const u=cx+dx*extent*.5,v=cy+dy*extent*.5;return [u,v,reliefHeight(s,u,v)+.017];
  });
  const tip=[cx,cy,reliefHeight(s,cx,cy)+Math.min(.085,.025+n*.007)];
  for(let i=0;i<4;i++)snow.tri(rim[i],rim[(i+1)%4],tip,i%2?'#d6e3e3':'#baccd3');
 }
 return {snow,pairs,changed,wetNow};
}
function sameWaterBatch(a,b){
 if(a.pairs.size!==b.pairs.size)return false;
 for(const [id,v] of a.pairs){
  const next=b.pairs.get(id);
  if(!next||!fluidEqual(v.to,next.to)||v.ground.some((q,i)=>q[2]!==next.ground[i][2]))return false;
 }
 return true;
}

function waterDrawCache(backend){
 const uploaded=new Set(),snowDrawn=new Set(),active=new Map(),packets=new Map();
 let fresh=new Set(),view=new Map(),region=null,prevSight=()=>false;
 let fixed=new Map(),marine=new Set(),seenView=null;
 let prevPhysical=new Map(),prevMotion=new Map(),version=null,seenTide=null,lastTime=null,lastSpill=null;
 let motionAt=null,volumeAt=null,lastMotion=null,lastVolume=null,motionCadence=0,volumeCadence=0;
 const at=(map,x,y)=>map.get(cellKey(Math.floor(x/RELIEF_BATCH),Math.floor(y/RELIEF_BATCH)))?.covers(x,y)??false;
 return {backend,stream(next,nextView){
   const old=view;
   view=new Map(nextView);region=next;
   prevSight=(x,y)=>at(old,x,y);
   const changed=(q,prior)=>{
    if(!q.wet&&!prior?.wet)return;
    if(q.wet===prior?.wet&&q.groundStamp===prior.groundStamp&&q.land===prior.land)return;
    // A 4×4 section belongs to one 12×12 GPU fluid batch. The canonical
    // simulation heads, not the loaded graphics neighbors, define corners.
    fresh.add(waterBatch(q.x,q.y));
   };
   for(const [id,q] of old)if(!view.has(id))changed(q,null);
   for(const [id,q] of view)if(old.get(id)!==q)changed(q,old.get(id));
   // Native beds are streamed with their charted terrain; live volumes
   // still come from the same, independent global water simulation.
   fixed=new Map();marine=new Set();
   for(const q of view.values())for(const {x,y,t,tidal} of q.scenery.native){
    const b=waterBatch(x,y);
    if(!fixed.has(b))fixed.set(b,new Map());
    fixed.get(b).set(cellKey(x,y),t);
    if(tidal)affectWaterBatches(marine,x,y);
   }
  },
  clear(){
   for(const b of uploaded){backend.setWater(b,null);backend.setFluid?.(b,null);}
   for(const b of snowDrawn)backend.setWater(b+'/snow',null);
  },update(s,p,time,cam){
  const tide=Math.round(tideLevel(s)*48),rev=s.waterRevision??0,motion=s.waterMotionRevision??0;
  const nextVersion=tide+'/'+rev+'/'+motion;
  if(version!==nextVersion||fresh.size){
   const packetChange=version!==nextVersion,spill=s.waterSpillRevision??0,fast=lastSpill!==null&&lastSpill!==spill;
   let duration=waterBlendDuration(time,lastTime);
   if(s.waterFlowPace===2){
    const crest=lastMotion!==motion;
    const observed=crest?waterTravelDuration(time,motionAt,motionCadence,.56):waterTravelDuration(time,volumeAt,volumeCadence,.24);
    duration=observed.duration;
    if(crest){lastMotion=motion;motionAt=time;motionCadence=observed.cadence;}
    if(lastVolume!==rev){
     lastVolume=rev;
     volumeCadence=waterTravelDuration(time,volumeAt,volumeCadence,.24).cadence;
     volumeAt=time;
    }
   }
   if(fast)duration=Math.min(.095,duration);
   const dirty=fresh;fresh=new Set();
   const seen=seenView===view?(x,y)=>at(view,x,y):prevSight;seenView=view;
   if(packetChange){
    version=nextVersion;lastTime=time;lastSpill=spill;
    if(seenTide!==tide){for(const b of marine)dirty.add(b);seenTide=tide;}
   }
   const signatures=new Map(),motions=new Map();
   const sampled=(id)=>{const [x,y]=id.split(',').map(Number);
    return at(view,x,y);};
   for(const bank of [s.voxelWater,s.waterFeeds,s.waters,s.snowWater]){
    if(!bank)continue;
    for(const [id,v] of Object.entries(bank))if(sampled(id)){
     const key=signatures.get(id)??'';
     signatures.set(id,key+'/'+(typeof v==='number'?v:v?.used??0));
    }
   }
   for(const [id,m] of Object.entries(s.waterMotion??{})){
    if(Number.isFinite(m.crest)&&m.crest!==0&&sampled(id))motions.set(id,m.crest);
   }
   const touched=id=>{
    const [x,y]=id.split(',').map(Number);affectWaterBatches(dirty,x,y);
   };
   const compare=(old,next)=>{
    for(const [id,v] of next)if(old.get(id)!==v)touched(id);
    for(const id of old.keys())if(!next.has(id))touched(id);
   };
   compare(prevPhysical,signatures);compare(prevMotion,motions);
   prevPhysical=signatures;prevMotion=motions;
   const heads=new Map(),corners=new Map();
   const queue=backend.setFluid?dirty:[...dirty].sort((a,b)=>{
    const rank=id=>{const [x,y]=id.split(',').map(Number);return (x*WATER_BATCH+WATER_BATCH/2-region.x)**2+(y*WATER_BATCH+WATER_BATCH/2-region.y)**2;};
    return rank(a)-rank(b);
   });
   for(const b of queue){
    const existing=packets.get(b);
    const [bx,by]=b.split(',').map(Number).map(v=>v*WATER_BATCH);
    const f=region.mist;
    if(f&&!fogRectangle({...f,x:f.sx,y:f.sy,outer:f.outer+8},bx,by,bx+WATER_BATCH,by+WATER_BATCH)){
     packets.delete(b);active.delete(b);uploaded.delete(b);
     backend.setWater(b,null);backend.setFluid?.(b,null);
     if(snowDrawn.delete(b))backend.setWater(b+'/snow',null);
     continue;
    }
    const built=paintWaterEndpoints(s,p,region,b,fixed.get(b),heads,corners,existing,seen,time,(x,y)=>at(view,x,y));
    if(built.snow.values.length||snowDrawn.has(b)){
     backend.setWater(b+'/snow',built.snow);
     if(built.snow.values.length)snowDrawn.add(b);else snowDrawn.delete(b);
    }
    if(!built.pairs.size){packets.delete(b);active.delete(b);if(uploaded.delete(b)){backend.setWater(b,null);backend.setFluid?.(b,null);}continue;}
    // Camera and fog updates may reselect batches, but must not reset
    // unchanged water's interpolation or use the opaque scenery shader.
    if(existing&&sameWaterBatch(existing,built))continue;
    const q={...built,start:time,duration:built.changed?duration:0};packets.set(b,q);uploaded.add(b);
    if(backend.setFluid){
     backend.setFluid(b,packFluid(q.pairs),q.start,q.duration,!q.wetNow);
    }else if(q.duration&&(active.has(b)||active.size<8)){
     active.set(b,{q,step:-1});
    }else{
     active.delete(b);backend.setFluid?.(b,null);backend.setWater(b,bakeFluid(s,q.pairs,1));
    }
   }

  }
  // Software-only fallback: up to eight locally changing batches, sampled at
  // ~16 Hz. GPU batches need only a single phase uniform at display refresh.
  for(const [b,a] of active){
   const phase=waterBlend(time,a.q.start,a.q.duration),step=Math.floor((time-a.q.start)*(s.waterFlowPace===2?24:16));
   if(step===a.step&&phase!==1)continue;
   backend.setWater(b,bakeFluid(s,a.q.pairs,phase));a.step=step;
   if(phase===1)active.delete(b);
  }
  for(const [b,q] of packets){
   if(q.wetNow||waterBlend(time,q.start,q.duration)<1)continue;
   packets.delete(b);active.delete(b);uploaded.delete(b);
   backend.setWater(b,null);backend.setFluid?.(b,null);
  }
 }};
}
export function realmVisualHeight(s,o,offset=0){
 const b=o.inside&&s.buildings[o.inside];
 return (b?reliefHeight(s,b.x,b.y)+ROOM_HEIGHT*(o.houseHeight??0):o.bridgeUnder?reliefHeight(s,o.x,o.y):reliefTravelHeight(s,o.x,o.y))+offset;
}
function ring(ctx,q,r,color){
 ctx.lineWidth=2;ctx.strokeStyle=color;ctx.beginPath();ctx.ellipse(q.x,q.y,r,r*.58,0,0,Math.PI*2);ctx.stroke();
}
// Neighboring ground patches share the same corner and color samplers.
// Only explored faces are compiled. New sight or earthwork replaces the
// affected patch, not every landscape buffer in the viewport.
export function createGroundChunks(limit=112){
 let world=null,hero=null;
 const cache=new Map();
 return (s,p,region,c)=>{
  if(s!==world||p!==hero){cache.clear();world=s;hero=p;}
  const terrainGeo=g=>[g?.version,g?.drift,g?.revision];
  const environment=JSON.stringify([s.seed,s.settlementGen,s.basinRelief,s.biomeEcology,terrainGeo(s.geology),
   (s.atlas??[]).map(a=>[a.seed,a.dx,a.dy,a.l,a.t,a.r,a.b,a.west,a.east,a.north,a.south,terrainGeo(a.geology)]),
   c.index,c.blendTo,Math.round(c.blend*12),Math.round(c.snowCover*10)]);
  const {x,y,r}=region,active=new Map();
  let shade;
  for(let cy=Math.floor((y-r)/SIDE);cy<=Math.floor((y+r)/SIDE);cy++)
   for(let cx=Math.floor((x-r)/SIDE);cx<=Math.floor((x+r)/SIDE);cx++){
    const id=cellKey(cx,cy),rows=p.vision[id];
    if(!rows?.some(Boolean))continue;
    const x0=cx*SIDE,y0=cy*SIDE,fog=rows.join(',');
    let entry=cache.get(id);
    if(!entry||entry.rev!==s.mapRevision||entry.env!==environment||entry.fog!==fog){
     // A one-tile halo covers shared corners and the central normals.
     const banks=[s.tileEarth,s.terrainGrade,s.riverBeds,s.sedimentBed,s.footpaths,s.voxelStrata];
     const edits=[];
     for(let j=cy-1;j<=cy+1;j++)for(let i=cx-1;i<=cx+1;i++)edits.push(s.earth?.[cellKey(i,j)]??0);
     if(banks.some(Boolean))for(let v=y0-1;v<=y0+SIDE;v++)for(let u=x0-1;u<=x0+SIDE;u++){
      const key=cellKey(u,v),level=s.tileEarth?.[key]??0;
      const soil=s.voxelStrata?.[key]?.[level],foot=s.footpaths?.[key],bed=s.sedimentBed?.[key],channel=s.riverBeds?.[key],grade=s.terrainGrade?.[key];
      if(level||soil||foot||bed||channel||grade)edits.push(key,level,soil,foot,bed,channel,grade);
     }
     const data=edits.join('|');
     if(!entry||entry.env!==environment||entry.fog!==fog||entry.data!==data){
      const terrainCells=[];
      for(let j=0;j<SIDE;j++){
       const row=rows[j]??0;
       if(!row)continue;
       for(let i=0;i<SIDE;i++)if(row&(1<<i))terrainCells.push({x:x0+i,y:y0+j});
      }
      shade??=makeGroundShading(s,c,Math.round(c.snowCover*10)/10);
      entry={env:environment,fog,data,model:buildGround(s,shade,terrainCells)};
     }
     entry.rev=s.mapRevision;
    }
    cache.delete(id);cache.set(id,entry);
    active.set(id,entry.model);
   }
  // Keep a short two-chunk return buffer, then forget off-screen meshes.
  // Neither this cache nor GPU buffer eviction can touch the realm itself.
  const margin=2*SIDE;
  for(const id of cache.keys())if(!active.has(id)){
   const [cx,cy]=id.split(',').map(Number),u=cx*SIDE,v=cy*SIDE;
   if(u+SIDE<x-r-margin||v+SIDE<y-r-margin||u>x+r+margin||v>y+r+margin)cache.delete(id);
  }
  // One full visible set always fits; recent off-screen patches occupy
  // only the remainder and are evicted least-recently-used.
  const bound=Math.max(limit,active.size);
  while(cache.size>bound)cache.delete(cache.keys().next().value);
  active.resident=new Set(cache.keys());
  return active;
 };
}
// Draw only controlled, charted boundaries, not a grid or full-world mesh.
export function drawReliefClaimEdges(ctx,s,p,cam,region,heraldry,loaded=()=>true){
 if(cam.fp||cam.scale>27)return;
 const left=Math.floor((region.x-region.r)/SIDE),right=Math.floor((region.x+region.r)/SIDE);
 const top=Math.floor((region.y-region.r)/SIDE),bottom=Math.floor((region.y+region.r)/SIDE);
 ctx.save();ctx.lineWidth=1.25;
 for(let cy=top;cy<=bottom;cy++)for(let cx=left;cx<=right;cx++){
  const key=cellKey(cx,cy),owner=s.claims[key],style=owner&&p.vision[key]&&heraldry.banner(owner);
  if(!style)continue;
  const x=cx*SIDE,y=cy*SIDE;
  ctx.strokeStyle=style.color+'b2';
  for(const [dx,dy,px,py,ix,iy] of [[-1,0,x,y,0,1],[1,0,x+SIDE,y,0,1],[0,-1,x,y,1,0],[0,1,x,y+SIDE,1,0]]){
   const other=s.claims[cellKey(cx+dx,cy+dy)];
   if(other===owner||other&&heraldry.banner(other)?.id===style.id)continue;
   ctx.beginPath();let count=0;
   for(let i=0;i<SIDE;i+=2){
    const a=px+ix*i,b=py+iy*i,u=a+2*ix,v=b+2*iy,mx=(a+u)*.5-dx*.45,my=(b+v)*.5-dy*.45;
    if(!explored(p,mx,my)||!fogShown(cam.mist,mx,my,1)||!loaded(Math.floor(mx),Math.floor(my)))continue;
    const start=reliefProject(cam,a,b,reliefHeight(s,a,b)+.045),end=reliefProject(cam,u,v,reliefHeight(s,u,v)+.045);
    ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);count++;
   }
   if(count)ctx.stroke();
  }
 }
 ctx.restore();
}
// Read chart bits before doing any height, material, river, road, or flora
// work. An empty bit never creates a mesh or a water packet. Ground keeps
// the original chunk bounds; detail keeps its original clip and mist.
function reliefPlan(p,region,cam,edits,environment,style){
 const {x,y,r}=region,left=x-r,top=y-r,right=x+r,bottom=y+r,plan=[];
 const maskLimit=(1<<RELIEF_BATCH)-1;
 const pop=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4];
 for(let cy=Math.floor(top/SIDE);cy<=Math.floor(bottom/SIDE);cy++)
  for(let cx=Math.floor(left/SIDE);cx<=Math.floor(right/SIDE);cx++){
   const rows=p.vision[cellKey(cx,cy)];
   if(!rows?.some(Boolean))continue;
   for(let row=0;row<SIDE;row+=RELIEF_BATCH)for(let col=0;col<SIDE;col+=RELIEF_BATCH){
    const u=cx*SIDE+col,v=cy*SIDE+row;
    const full=u>=left&&v>=top&&u+RELIEF_BATCH-1<=right&&v+RELIEF_BATCH-1<=bottom;
    let ground=0,land=0,count=0,wet=0;
    for(let j=0;j<RELIEF_BATCH;j++){
     let bits=(rows[row+j]??0)>>>col&maskLimit;
     const vbits=bits<<(j*RELIEF_BATCH);
     ground|=vbits;count+=pop[bits];
     if(full&&!cam.mist){land|=vbits;wet|=vbits;continue;}
     while(bits){
      const i=31-Math.clz32(bits&-bits),X=u+i,Y=v+j,bit=1<<(j*RELIEF_BATCH+i);
      bits&=bits-1;
      if(X<left||X>right||Y<top||Y>bottom)continue;
      if(fogShown(cam.mist,X+.5,Y+.5,6,true))land|=bit;
      if(fogShown(cam.mist,X+.5,Y+.5,11,true))wet|=bit;
     }
    }
    if(!ground)continue;
    const id=cellKey(Math.floor(u/RELIEF_BATCH),Math.floor(v/RELIEF_BATCH));
    const cover=ground+'/'+land+'/'+wet,local=edits.get(id)??'';
    const groundStamp=[environment,ground,local].join('/');
    // A road or bridge can acquire a missing half-span when the chart
    // opens its adjoining tile, even if this batch was already complete.
    // Read the 1-tile sight halo via chart masks, not world generation.
    let sightHalo=0,part=0;
    if(land)for(let j=-1;j<=RELIEF_BATCH;j++){
     const y=v+j,by=Math.floor(y/SIDE),r=y-by*SIDE;
     const own=by===cy?rows:p.vision[cellKey(cx,by)];
     let bits;
     if(col===0)bits=((own?.[r]??0)<<1)|((p.vision[cellKey(cx-1,by)]?.[r]??0)>>(SIDE-1)&1);
     else if(col===SIDE-RELIEF_BATCH)
      bits=((own?.[r]??0)>>(col-1))|((p.vision[cellKey(cx+1,by)]?.[r]??0)&1)<<(RELIEF_BATCH+1);
     else bits=(own?.[r]??0)>>(col-1);
     sightHalo+=(bits&((1<<(RELIEF_BATCH+2))-1))*64**part++;
    }
    const stamp=[groundStamp,cover,sightHalo,style(u,v,land)].join('/');
    const covers=(x,y)=>!!(wet&(1<<((y-v)*RELIEF_BATCH+x-u)));
    plan.push({id,x:u,y:v,cover,stamp,groundStamp,ground,land,wet,covers,count,group:cellKey(cx,cy)});
   }
  }
 return plan;
}
// The region or art anchor can move without changing an entire band of
// scenery. A footprint crossing the band edge is rechecked locally.
function reliefBand(x,y,ax,ay,r){
 const d=Math.hypot(x+RELIEF_BATCH*.5-ax,y+RELIEF_BATCH*.5-ay),pad=3.6;
 return d+pad<=r?'in':d-pad>r?'out':ax+','+ay;
}
function reliefCells(x,y,bits){
 const list=[];
 while(bits){
  const i=31-Math.clz32(bits&-bits);
  list.push({x:x+i%RELIEF_BATCH,y:y+Math.floor(i/RELIEF_BATCH)});bits&=bits-1;
 }
 return list;
}
function buildGround(s,shade,terrainCells){
 const model=new RealmMesh(),{vertices,faces}=stitchedRelief(s,terrainCells);
 const colors=vertices.map(([x,y])=>shade(x,y));
 model.layer=0;
 for(const {a,b,c} of faces)model.groundTri(vertices[a],vertices[b],vertices[c],colors[a],colors[b],colors[c]);
 model.values=new Float32Array(model.values);
 return model;
}
// Keep GPU draw calls at the old 16×16 chunk granularity. Only groups
// with a changed member (or outer scenery detail selection) are repacked.
function packRelief(models){
 const mesh=new RealmMesh();
 mesh.values=new Float32Array(models.reduce((n,m)=>n+m.values.length,0));
 let start=0;
 for(const m of models){
  mesh.values.set(m.values,start);start+=m.values.length;
  for(let i=0;i<m.layers.length;i++){mesh.layers.push(m.layers[i]);mesh.opacity.push(m.opacity[i]??1);}
 }
 return mesh;
}
function groupRelief(active,old,outer){
 const groups=new Map(),patches=new Map();
 for(const q of active.values()){
  if(!groups.has(q.group))groups.set(q.group,[]);
  groups.get(q.group).push(q);
 }
 for(const [id,members] of groups){
  // Stable member order means unchanged buffers survive a zoom or pan.
  members.sort((a,b)=>a.y-b.y||a.x-b.x);
  const detail=members.flatMap(q=>(q.scenery.outer??[]).map(o=>outer.has(o.key)?o.rich:o.plain));
  const last=old.get(id);
  const same=(a,b)=>a.length===b.length&&a.every((q,i)=>q===b[i]);
  if(!last||!same(members,last.members)||!same(detail,last.detail)){
   const model=packRelief([...members.map(q=>q.mesh),...members.map(q=>q.scenery.model),...detail]);
   old.set(id,{members,detail,model});
  }
  patches.set(id,old.get(id).model);
 }
 for(const id of old.keys())if(!groups.has(id))old.delete(id);
 patches.resident=new Set(patches.keys());
 return patches;
}
export function createRealm3d(canvas){
 let surface=null,backend=null,version=null,waterCache=null,falls=[];
 const bodyCartModels=new Map(),buildingModels=new Map(),schedule=createReliefSchedule(),groups=new Map(),blank=new RealmMesh();
 const ready=()=>{
  if(!backend){
   try{
    surface=canvas.ownerDocument.createElement('canvas');
    backend=makeGPU(surface);
    if(backend){
     surface.addEventListener('webglcontextlost',e=>{e.preventDefault();backend=makeSoftware(canvas.ownerDocument);version=null;});
     surface.addEventListener('webglcontextrestored',()=>{try{backend=makeGPU(surface)??makeSoftware(canvas.ownerDocument);}catch{backend=makeSoftware(canvas.ownerDocument);}version=null;});
    }
   }catch{}
   if(!backend)backend=makeSoftware(canvas.ownerDocument);
  }
  return true;
 };
 return {available:ready,draw(ctx,s,p,cam,selection,units,t,combatTime=s.time,hudless=false,footsteps=[]){
  if(!ready())return false;
  const eye={...p,...units.get(p.id)},c=realmClimate(s),heraldry=factionVisuals(s);
  cam.h3=cam.fp?realmVisualHeight(s,eye,.80):reliefCenter(s,cam,eye);
  const width=canvas.width,height=canvas.height;
  if(backend.kind==='webgl'){if(surface.width!==width)surface.width=width;if(surface.height!==height)surface.height=height;}
  const rx=Math.floor(cam.x/8)*8+4,ry=Math.floor(cam.y/8)*8+4;
  const region={x:rx,y:ry,mist:cam.mist,r:cam.fp?(backend.kind==='webgl'?46:23):Math.min(92,Math.ceil((cam.w+cam.h/.72)*.36/cam.scale)+12)};

  const calendar=Math.floor(realmCalendarTime(s)/DAY*4);
  const terrainGeo=g=>[g?.version,g?.drift,g?.revision];
  const environment=JSON.stringify([s.seed,s.settlementGen,s.basinRelief,s.biomeEcology,terrainGeo(s.geology),
   (s.atlas??[]).map(a=>[a.seed,a.dx,a.dy,a.l,a.t,a.r,a.b,a.west,a.east,a.north,a.south,terrainGeo(a.geology)]),
   c.index,c.blendTo,Math.round(c.blend*12),Math.round(c.snowCover*10)]);
  const style=(x,y,land)=>land?calendar+'/'+reliefBand(x,y,rx,ry,34):'-';
  const key=[environment,calendar,fogStamp(cam.mist),rx,ry,region.r,p.role,s.mapRevision,p.fogRevision].join('/');
  let shade,roads;
  const roadPainter=()=>roads??=createTerrainRoadPainter({
   see:(x,y)=>explored(p,x,y),diamond:(x,y)=>reliefDiamond(s,x,y),
   shade:shade??=makeGroundShading(s,c,Math.round(c.snowCover*10)/10)
  });
  const frame=schedule(s,p,region,key,cam,reliefBudget(cam.mist?.mode==='low',backend.kind!=='webgl'),{
   plan:edits=>reliefPlan(p,region,cam,edits,environment,style),
   build:(q,old)=>{
    let mesh=old?.groundStamp===q.groundStamp?old.mesh:null;
    if(!mesh){
     shade??=makeGroundShading(s,c,Math.round(c.snowCover*10)/10);
     mesh=buildGround(s,shade,reliefCells(q.x,q.y,q.ground));
    }
    return {mesh,
     scenery:paintLand(s,p,cam,c,region,reliefCells(q.x,q.y,q.land),roadPainter)};
   }
  });
  canvas.dataset.reliefPending=String(frame.pending);canvas.dataset.reliefNear=String(frame.local);canvas.dataset.reliefFar=String(frame.far);
  const oldWater=waterCache?.backend===backend&&waterCache.world===s&&waterCache.hero===p;
  if(!oldWater){waterCache?.clear();waterCache=waterDrawCache(backend);waterCache.world=s;waterCache.hero=p;}
  if(frame.changed||version!==key||!oldWater){
   const outer=new Set();

   const patches=groupRelief(frame.active,groups,outer);
   backend.setTerrain(blank,cam.mist?{...cam.mist,x:cam.mist.sx,y:cam.mist.sy}:null,patches);
   falls=[];
   for(const q of frame.active.values()){
    for(const item of q.scenery.falls)falls.push(item);
    for(const item of q.scenery.outer??[]){const f=outer.has(item.key)?item.b:item.a;if(f)falls.push(f);}
   }
   canvas.dataset.terrainVertices=String([...patches.values()].reduce((n,m)=>n+m.values.length,0)/6);
   waterCache.stream(region,frame.active);
   version=key;
  }
  waterCache.update(s,p,t,cam);
  const carriers=constructionCarriers(s),scene=new RealmMesh(),floors=new Map(),labels=[],advisors=[],wards=[],entranceLabels=[],z=cam.fp?22:cam.scale;
  const visible=o=>{
   if(!fogShown(cam.mist,o.x,o.y,2)||!explored(p,o.x,o.y)||!frame.loaded(Math.floor(o.x),Math.floor(o.y)))return false;
   if(cam.fp)return Math.hypot(o.x-cam.x,o.y-cam.y)<region.r-4;
   const d=reliefProject(cam,o.x,o.y,realmVisualHeight(s,o));return d.x>-110&&d.x<cam.w+110&&d.y>-130&&d.y<cam.h+120;
  };
  if(falls.length)falls=falls.filter(q=>{
   if(combatTime>=q.node.fellAt+TREE_FALL_SECONDS)return false;
   if(visible(q))addFallingTreeModel(scene,q.node,q.x,q.y,reliefHeight(s,q.x,q.y),q.v,c,combatTime);
   return true;
  });
  for(const job of Object.values(s.construction??{}))if(visible(job))addWorldProp(scene,'construction',job,reliefHeight(s,job.x,job.y));
  for(const b of Object.values(s.buildings))if(!b.buried&&visible(b)){
   const spec=houseSpec(s,b),story=cam.fp?(eye.inside===b.id?houseLevel(eye):null):
    spec?houseView(b,eye,z):eye.inside===b.id||b.door?.open&&distance(eye,b)<4?0:null;
   floors.set(b.id,story);
   const h=reliefHeight(s,b.x,b.y),snow=Math.round(c.snowCover*10)/10,factionColor=b.type==='flag'?heraldry.banner(b.id)?.color:null;
   const stamp=[s.seed,b.id,b.type,b.x,b.y,b.hp===0,b.radius,b.angle,b.facing,h,story,spec?.variant,spec?.stories,b.door?.open,b.door?.hp===0,snow,factionColor].join('/');
   let prior=buildingModels.get(b.id);
   if(prior?.stamp!==stamp){
    const model=new RealmMesh();addBuildingModel(model,factionColor?{...b,factionColor}:b,h,story,spec,snow);prior={stamp,model};
    if(buildingModels.size>180)buildingModels.clear();buildingModels.set(b.id,prior);
   }
   scene.append(prior.model);
   const yard=b.hp>0&&b.yardClutter&&b.yardClutter.kind!=='handcart'&&yardPropAt(b);
   if(yard&&(z>=8||cam.fp)&&visible(yard)&&distance(eye,yard)<105&&!roadAt(s,Math.floor(yard.x),Math.floor(yard.y))){
    const ground=reliefHeight(s,yard.x,yard.y),mark=[yard.x,yard.y,yard.angle,yard.kind,yard.variant,ground].join('/');
    if(prior.yardStamp!==mark){prior.yardStamp=mark;prior.yardModel=new RealmMesh();addYardProp(prior.yardModel,yard,ground);}
    scene.append(prior.yardModel);
   }
   if(cam.fp&&story!==null&&b.type!=='tent'){
    // The orthographic cutaway removes the ceiling. Restore it above the
    // occupied floor in first person, leaving the actual stairwell open.
    const plane=h+((story+1)*ROOM_HEIGHT);
    const ascent=spec?.ramps?.find(r=>r.lower===story);
    const angle=b.angle??((b.facing??0)*Math.PI/2);
    const rect=(u,v,w,d)=>scene.box(b.x+u*Math.cos(angle)-v*Math.sin(angle),b.y+u*Math.sin(angle)+v*Math.cos(angle),plane,w,d,.075,'#6b5136',angle);
    const w=b.radius*.84,d=b.radius*.67;
    if(ascent){const lo=ascent.v-ascent.half-.07,hi=ascent.v+ascent.half+.07;
     if(lo>-d)rect(0,(lo-d)*.5,2*w,lo+d);if(hi<d)rect(0,(hi+d)*.5,2*w,d-hi);
    }else rect(0,0,2*w,2*d);
   }
   if(z>=16&&distance(eye,b)<20){const sign=entranceSign(b);if(sign)entranceLabels.push({sign,h});}
  }
  for(const o of Object.values(s.walls??{})){
   const d=Math.hypot(o.b.x-o.a.x,o.b.y-o.a.y),x=(o.a.x+o.b.x)*.5,y=(o.a.y+o.b.y)*.5;
   if(visible({x,y}))addWorldProp(scene,'wall',o,reliefHeight(s,x,y));
  }
  for(const id of buildingModels.keys()){
   const b=s.buildings[id];
   if(!b||Math.max(Math.abs(b.x-region.x),Math.abs(b.y-region.y))>region.r+2*SIDE)buildingModels.delete(id);
  }
  const same=o=>!o.inside||floors.get(o.inside)===houseLevel(o)&&matchingHouseFloor(eye,o);
  const actorLens=cam.fp?perspectiveBasis(cam):null;
  for(const n of Object.values(s.people))if(n.hp>0&&n.civicStall?.phase==='open'&&!n.civicStall.counter&&visible(n.civicStall)){
   const a=n.civicStall,h=reliefHeight(s,a.x,a.y);
   addBuildingModel(scene,{type:'tent',x:a.x,y:a.y,radius:.65,hp:1,angle:a.angle??0,noSign:true},h);
   scene.box(a.x+.40,a.y+.17,h,.27,.24,.28,'#b8864f');
  }
  if(z>=8||cam.fp)for(const c of bodyCartViews(s,units))if(visible(c)&&distance(eye,c)<105){
   const h=reliefHeight(s,c.x,c.y);
   if(c.driverRole)addYardProp(scene,c,h);
   else{
    const stamp=[s.seed,c.x,c.y,c.angle,c.variant,h].join('/');
    let prior=bodyCartModels.get(c.id);
    if(prior?.stamp!==stamp){
     const model=new RealmMesh();addYardProp(model,c,h);prior={stamp,model};
     if(bodyCartModels.size>=180)bodyCartModels.clear();
     bodyCartModels.set(c.id,prior);
    }
    scene.append(prior.model);
   }
   if(c.bodyIds?.length){
    const a=c.angle??0;
    for(const [i,id] of c.bodyIds.entries()){
     const d=s.drops[id];if(!d?.corpse)continue;
     const offset=(i-(c.bodyIds.length-1)/2)*.15;
     scene.box(c.x-Math.sin(a)*offset,c.y+Math.cos(a)*offset,h+.39,.44,.14,.13,d.corpse.color??'#665c4b',a);
    }
   }
  }
  for(const o of Object.values(s.drops))if(corpseOnGround(o)&&same(o)&&visible(o))addWorldProp(scene,o.corpse?'corpse':'drop',o,realmVisualHeight(s,o));
  for(const o of Object.values(s.ballistae))if(same(o)&&visible(o))addWorldProp(scene,'ballista',o,realmVisualHeight(s,o));
  for(const item of [...Object.values(s.players),...Object.values(s.people),...Object.values(s.foes)]){
   if(!fogShown(cam.mist,item.x,item.y,4))continue;
   const o={...item,...units.get(item.id)};
   if(cam.fp&&o.id===eye.id)continue;
   if(o.dead&&Number.isFinite(o.absorbedAt)&&s.time-o.absorbedAt<3&&same(o)&&visible(o))
    addWorldProp(scene,'corpse',{...o,corpse:{shape:'ooze',color:'#687556',angle:0}},realmVisualHeight(s,o));
   if(!o.dead&&!o.bed&&visible(o)&&(same(o)||o.id===eye.id)){
    const h=realmVisualHeight(s,o),field=heraldry.actor(o),detail=actorMeshDetail(cam,o,eye.id,h,actorLens);
    addActorModel(scene,field?{...o,factionColor:field.color}:o,h,t,combatTime,s.seed,detail);
    if(o.hp>0&&z>=9&&isWildPackAlpha(s,o))for(let i=0;i<4;i++){
     const spin=t*2+i*Math.PI/2;
     scene.box(o.x+Math.cos(spin)*.47,o.y+Math.sin(spin)*.47,h+.67+(1+Math.sin(spin*1.5))*.19,.071,.071,.071,i%2?'#edc47e':'#fff0ad');
    }
    const held=corpseOnActor(s,o);
    if(held)addWorldProp(scene,'corpse',corpseCarryPose(held,o),h+.43);
    if(o.hp>0&&carriers.has(o.id))scene.box(o.x+(o.aimX??1)*.21,o.y+(o.aimY??0)*.21,h+.39,.30,.23,.22,'#bf965c');
    if(o.wardHP>0)wards.push({o,h});
    if(!hudless&&o.advisor&&o.hp>0&&z>=7)advisors.push({o,h});
    if(!hudless&&(o.id===eye.id||z>25&&(o.role||o.creature)))labels.push({o,h});
    if(o.task?.kind==='caravan')addWorldProp(scene,'caravan',{...o,x:o.x+.42,y:o.y+.28},h);
   }
  }
  for(const job of Object.values(s.roadJobs??{})){
   if(job.phase==='complete')continue;
   for(const tile of job.tiles.slice(job.i,job.i+100)){
    const x=tile.x+(job.project==='wall'?0:.5),y=tile.y+(job.project==='wall'?0:.5);
    if(visible({x,y}))addWorldProp(scene,s.retribution&&tile===job.tiles[job.i]?'construction':'stakes',{x,y,radius:.43},reliefHeight(s,x,y));
   }
  }
  // World geometry keeps the spray behind nearer bodies and scenery.
  const splashTint=(alpha,bright)=>{
   const t=Math.round(Math.max(0,Math.min(1,alpha))*12)/12;
   return '#'+[bright?102:71,bright?169:139,bright?188:158].map((a,i)=>Math.round(a+([236,252,255][i]-a)*t).toString(16).padStart(2,'0')).join('');
  };
  paintFootSplashes(s,footsteps,visible,cam.mist?.mode==='low'||backend.kind!=='webgl',
   (a,b,alpha)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],m=.019*alpha/Math.max(.001,Math.hypot(dx,dy)),u=dy*m,v=-dx*m;
    scene.quad([a[0]-u,a[1]-v,a[2]],[b[0]-u,b[1]-v,b[2]],[b[0]+u,b[1]+v,b[2]],[a[0]+u,a[1]+v,a[2]],splashTint(alpha,false));
   },
   ([x,y,z],lift,alpha,size)=>{
    const r=size*(.3+alpha*.7),top=[x,y,z+r*1.7],rim=[[x+r,y,z],[x,y+r,z],[x-r,y,z],[x,y-r,z]],color=splashTint(alpha,true);
    for(let i=0;i<4;i++)scene.tri(rim[i],rim[(i+1)%4],top,color);
   });
  const darkness=realmNightShade(s,combatTime);
  if(!backend.render(cam,scene,c,darkness,ctx,t,reliefVertical(s)))return false;
  canvas.dataset.backend=backend.kind;
  if(backend.kind==='webgl')ctx.drawImage(surface,0,0,cam.w,cam.h);

  if(!cam.fp&&backend.kind!=='webgl'&&darkness>0){ctx.fillStyle='rgba(16,27,61,'+(darkness*.30)+')';ctx.fillRect(0,0,cam.w,cam.h);}
  drawReliefClaimEdges(ctx,s,p,cam,region,heraldry,frame.loaded);
  drawSky(ctx,s,c,cam,t,!!eye.inside,true);
  ctx.textAlign='center';ctx.font='700 '+Math.min(13,Math.max(10,z*.30))+'px system-ui';
  for(const {sign,h} of entranceLabels){
   const a=reliefProject(cam,sign.x,sign.y,h+sign.z);if(a.behind||cam.fp&&a.forward>9)continue;
   drawEntrancePlaque(ctx,sign,a.x,a.y,z);
  }
  for(const {o,h} of labels){
   const v=reliefProject(cam,o.x,o.y,h+(o.creature&&o.tier===3?1.85:1.13*actorVisualHeight(o,s.seed)));const text=o.id===eye.id?'YOU':o.role?(o.name??'Wayfarer'):hostileRankLabel(o);
   if(v.behind||cam.fp&&v.forward>17)continue;
   ctx.strokeStyle='#1a262bcc';ctx.lineWidth=3;ctx.strokeText(text,v.x,v.y);
   ctx.fillStyle=o.creature?'#f0ad97':o.id===eye.id?'#ffe0a9':'#a2dfc3';ctx.fillText(text,v.x,v.y);
  }
  for(const {o,h} of advisors){
   const a=reliefProject(cam,o.x,o.y,h+1.53*actorVisualHeight(o,s.seed));if(a.behind)continue;
   ctx.save();ctx.font='700 '+Math.max(11,Math.min(z*.56,19))+'px system-ui';ctx.strokeStyle='#163334';
   ctx.lineWidth=3;ctx.strokeText('◆',a.x,a.y);ctx.fillStyle='#83e8e6';ctx.fillText('◆',a.x,a.y);ctx.restore();
  }
  if(!eye.inside&&z>=7){
   const pixel=o=>reliefProject(cam,o.x,o.y,reliefHeight(s,o.x,o.y)+.03);
   for(const b of Object.values(s.buildings))if(b.hp>0)for(const [i,o] of (b.marketZone?.points??[]).entries()){
    if(!visible(o)||pixel(o).behind)continue;
    const a=pixel(o),next=b.marketZone.points[(i+1)%b.marketZone.points.length];
    if(visible(next)&&!pixel(next).behind){const q=pixel(next);ctx.strokeStyle='#e9b46b65';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
    drawMarchPennant(ctx,a.x,a.y,z*.65);
   }
   for(const o of marchBanners(s,units))if(visible(o)){const a=pixel(o);if(a.behind)continue;drawMarchPennant(ctx,a.x,a.y,z);}
  }
  if(!hudless&&selection?.x!=null&&visible(selection)){const q=reliefProject(cam,selection.x,selection.y,realmVisualHeight(s,selection,.04));if(!q.behind)ring(ctx,q,Math.max(6,Math.min(z*.39,(q.pixelScale??z)*.39)),'#f6d49b');}
  for(const {o,h} of wards){const q=reliefProject(cam,o.x,o.y,h+.52);if(!q.behind)ring(ctx,q,Math.max(5,z*.46),'#b5a5fcb8');}
  const drawMissile=(o,vx=0,vy=0,magic=false,spit=o.w?.spit??o.spit)=>{
   if(!visible(o))return;
   const h=realmVisualHeight(s,o,spit?.32:.58),q=reliefProject(cam,o.x,o.y,h);if(q.behind)return;
   const slime=spit==='blue'?'#76ceff':spit==='orange'?'#ff9d48':null;
   if(vx||vy){
    const size=slime?.34:magic?.65:.43,tail=reliefProject(cam,o.x-vx*size,o.y-vy*size,h);
    if(!tail.behind){ctx.strokeStyle=slime??(magic?'#ff9a5e':'#f5db9d');ctx.lineWidth=Math.max(1.4,z*((magic||slime)?.085:.046));
    ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
   }
   ctx.fillStyle=slime??(magic?'#ffd09b':'#eddfa3');ctx.beginPath();ctx.arc(q.x,q.y,Math.max(1.5,z*(slime?.112:magic?.09:.035)),0,Math.PI*2);ctx.fill();
  };
  for(const shot of s.shots??[]){
   if(!same(shot))continue;
   if(!shot.free){drawMissile(shot,0,0,shot.w?.line==='magic');continue;}
   if(combatTime<shot.born)continue;
   const shown=Math.hypot(shot.x-shot.x0,shot.y-shot.y0)+Math.min(shot.left,shot.speed*.2);
   const dist=Math.min((combatTime-shot.born)*shot.speed,shown);
   drawMissile({...shot,x:shot.x0+shot.vx*dist,y:shot.y0+shot.vy*dist},shot.vx,shot.vy,shot.w.line==='magic');
  }
  for(const f of s.fx){
   if(f.k==='trace'){
    if(same(f)&&combatTime>=f.born&&combatTime<=f.t+.055){
     const dx=f.tx-f.x,dy=f.ty-f.y,dist=Math.max(.01,Math.hypot(dx,dy));
     const u=Math.max(0,Math.min(1,(combatTime-f.born)/Math.max(.09,f.t-f.born)));
     drawMissile({...f,x:f.x+dx*u,y:f.y+dy*u},dx/dist,dy/dist,f.line==='magic');
    }
    continue;
   }
   if(f.k==='rally'||f.k==='townAlarm'||f.k==='watchMuster'||f.k==='townBell'){
    const age=(combatTime-f.t)/.68;
    if(!hudless&&age>=0&&age<1&&impactSpace(f,eye)&&same(f)&&visible(f)){
     const q=reliefProject(cam,f.x,f.y,realmVisualHeight(s,f,1.28));
     if(!q.behind)drawRallyCall(ctx,q.x,q.y,q.pixelScale??z,age,f.contact);
    }
    continue;
   }
   if(!same(f)||!visible({x:f.tx,y:f.ty})||combatTime<f.t||combatTime-f.t>.43)continue;
   const q=reliefProject(cam,f.tx,f.ty,realmVisualHeight(s,{...f,x:f.tx,y:f.ty},.6));
   if(q.behind)continue;
   const age=Math.max(0,(combatTime-f.t)/.43),size=Math.min(38,Math.max(4,(q.pixelScale??z)*.46));
   const hue=f.k==='heal'?'#9ef4bf':f.k==='ward'?'#b5a5ff':f.k==='burst'?'#ffab65':
    f.contact==='guard'?'#d2ebff':f.material==='foliage'?'#a8cd78':f.material==='water'?'#9bd3ef':f.contact==='door'?'#d1a36f':'#ffe2a6';
   ctx.globalAlpha=(1-age)*.78;
   ring(ctx,q,3+age*size,hue);
   if(f.contact&&size>6){
    const n=f.k==='burst'?8:5,spin=(f.impactId??0)*2.39996;
    ctx.strokeStyle=hue;ctx.lineWidth=f.k==='burst'?2.3:1.55;ctx.beginPath();
    for(let i=0;i<n;i++){
     const a=spin+i*Math.PI*2/n,dx=Math.cos(a),dy=Math.sin(a),r=size*(.21+age)*(.68+(i%3)*.14);
     ctx.moveTo(q.x+dx*r,q.y+dy*r*.64-age*size*.36);
     ctx.lineTo(q.x+dx*(r+size*.23*(1-age)),q.y+dy*(r+size*.23*(1-age))*.64-age*size*.36);
    }
    ctx.stroke();
   }
   ctx.globalAlpha=1;
  }
  return true;
 }};
}
