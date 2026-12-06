import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=k=>import(pathToFileURL(resolve(process.argv[2],k+'.mjs')));
const {createRealm,advanceRealm,enableDirector,enableRetribution,applyRealm,inspectStructurePlacement,buildingsOf}=await load('sim');
const {cellKey,wetPlacementTile,foundationWaterAt,setRealmOptions,terrain}=await load('world');
const {BUILD}=await load('rules');
const act=(s,a)=>{const r=applyRealm(s,2,a);assert(r.ok,r.message);return r;};
function fixture(){
 const s=createRealm(404,5),d=enableDirector(s,{combat:true});
 s.localDialogue=true;enableRetribution(s);s.foes={};s.people={};s.drops={};
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])d[k]=1e6;
 assert(setRealmOptions(s,{hunger:0,thirst:0,hazards:0,worldEvents:0,weatherIntensity:0,raidFrequency:0,visitorRate:0,
   townGrowth:0,diplomacy:0,expeditions:0,foundationTilt:.6,workSpeed:4,voxelDynamics:0}).ok);
 s.time=60;s.voxelWater={};s.waterPacking=80;
 for(let j=-35;j<=35;j++)for(let i=-35;i<=35;i++)s.nodes[cellKey(i,j)]={kind:'clear'};
 const p=s.players[2],flag={type:'flag',id:'town',x:7.5,y:7.5,radius:1,hp:100,owner:2,flag:'town',stock:{},queue:[],qualities:{},nextVisitor:1e6};
 s.buildings[flag.id]=flag;
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)s.claims[cellKey(i,j)]=flag.id;
 let at;
 for(let y=3;y<=11&&!at;y++)for(let x=3;x<=11;x++)if(inspectStructurePlacement(s,{...p,x,y},'tent',x+.5,y+.5).ok){at={x:x+.5,y:y+.5};break;}
 assert(at,'real valid foundation');
 Object.assign(p,at,{pack:{...BUILD.tent[1]}});
 const key=cellKey(Math.floor(at.x),Math.floor(at.y));
 return {s,p,at,key};
}
const stake=(s,at)=>{
 act(s,{action:'build',type:'tent',...at});
 return Object.values(s.construction).find(j=>j.type==='tent');
};
{
 const {s,p,at}=fixture(),j=stake(s,at);
 assert(!inspectStructurePlacement(s,p,'tent',at.x,at.y).ok);
 const prior=s.mapRevision;
 act(s,{action:'cancelConstruction',id:j.id});
 assert(s.mapRevision>prior,'same-frame preview cache is invalidated');
 assert(!s.construction[j.id]);assert(inspectStructurePlacement(s,p,'tent',at.x,at.y).ok);
 assert.equal(Object.keys(s.drops).length,0,'do not refund undelivered material');
 assert(!applyRealm(s,2,{action:'cancelConstruction',id:j.id}).ok);
 assert(stake(s,at),'can immediately stake the same spot again');
}
{
 const {s,p,at,key}=fixture(),j=stake(s,at);
 act(s,{action:'deliverConstruction',id:j.id});
 j.work=j.labor;
 s.voxelWater[key]=1; // 0.0125 high and effectively invisible
 assert(wetPlacementTile(s,at.x,at.y),'this reproduced the overly strict old test');
 advanceRealm(s,.2,[2]);
 assert(buildingsOf(s,'tent').length===1&&!s.construction[j.id],'old 100% construction recovers through a film');
 assert.equal(s.voxelWater[key],1,'construction does not remove water to pass validation');
}
{
 const {s,p,at,key}=fixture(),j=stake(s,at);
 act(s,{action:'deliverConstruction',id:j.id});
 j.work=j.labor*.7;
 s.voxelWater[key]=20;
 const wet=foundationWaterAt(s,at.x,at.y);assert.match(wet,/standing water \(0.25 deep\)/);
 advanceRealm(s,.2,[2]);
 assert.equal(j.work,j.labor*.7,'real flooding pauses progress before 100%');
 assert.match(j.state,new RegExp('standing water.*'+key.replace(',',', ')));
 assert(!buildingsOf(s,'tent').length);
 delete s.voxelWater[key];j.work=j.labor;advanceRealm(s,.2,[2]);
 assert(buildingsOf(s,'tent').length===1,'draining a real flood allows completion');
}
{
 const {s,p,at}=fixture(),j=stake(s,at);act(s,{action:'deliverConstruction',id:j.id});
 j.haul={courier:'porter',bag:{stone:3}};j.worker='porter';
 s.people.porter={id:'porter',x:at.x+1,y:at.y,construction:j.id,workApproachId:j.id,workApproachAt:900};
 for(let y=at.y-5;y<=at.y+5;y++)for(let x=at.x-5;x<=at.x+5;x++)s.voxelWater[cellKey(Math.floor(x),Math.floor(y))]=20;
 act(s,{action:'cancelConstruction',id:j.id});
 assert(!s.construction[j.id],'all flooded land still permits cancellation');
 assert(!s.people.porter.construction&&!s.people.porter.workApproachId);
 assert.equal(Object.values(s.drops).length,2);
 const atSite=Object.values(s.drops).find(d=>d.x===at.x),atCarrier=Object.values(s.drops).find(d=>d.x===at.x+1);
 assert.deepEqual(atSite.pack,BUILD.tent[1]);assert.deepEqual(atCarrier.pack,{stone:3});
 assert.equal(atSite.ownerRole,2);assert.equal(atCarrier.ownerRole,2);
 act(s,{action:'pickup',id:atSite.id});assert.deepEqual(p.pack,BUILD.tent[1]);
 s.voxelWater={};
 assert(stake(s,at),'even a saved cancelled flooded lot can be reused after draining');
}
{
 const {s,at}=fixture();
 let known=[];for(let y=-135;y<=135&&known.length<2;y++)for(let x=-135;x<=135&&known.length<2;x++){
  const kind=terrain(s,x,y);
  if(['river','ocean'].includes(kind)&&!known.includes(kind)){assert.match(foundationWaterAt(s,x,y),/mapped/);known.push(kind);}
 }
 assert(known.length,'at least one mapped channel or ocean served as control');
}
console.log('PASS same-lot cancellation/re-staking, no missing or duplicate supplies, real inundation pauses construction, harmless runoff does not.');
