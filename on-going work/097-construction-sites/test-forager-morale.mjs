import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=name=>import(pathToFileURL(resolve(process.argv[2]??'realms',name+'.mjs')));
const {createRealm,advanceRealm,enableDirector,enableHostileFrontier,enableGoblinBands,enableRetribution}=await load('sim');
const {rivalWildWarbands,WAR_KIN,advanceWildWarbands,hostileBandWalk}=await load('wildlife');
const {setRealmOptions,cellKey,distance,chunkAt,terrain,wetPlacementTile}=await load('world');
function arena(seed=91822){
 const s=createRealm(seed,5),d=enableDirector(s,{combat:true});
 s.localDialogue=true;enableHostileFrontier(s);enableGoblinBands(s);enableRetribution(s);
 d.nextWildSurvey=d.nextPioneers=d.nextCampSeed=d.nextEvent=d.nextStrategy=d.nextEvolution=d.nextOrcFounding=1e6;
 setRealmOptions(s,{hunger:0,thirst:0,hazards:0,worldEvents:0});
 for(const p of Object.values(s.players))p.offline=true;
 for(let y=-25;y<25;y++)for(let x=-25;x<29;x++)s.nodes[cellKey(x,y)]={kind:'clear'};
 s.hostileBands={};s.foes={};
 return s;
}
function crew(s,id,kin,rows){
 const b=s.hostileBands[id]={id,kind:kin.toLowerCase(),members:[],x:rows[0][1],y:rows[0][2],turn:0,moveAt:1e6};
 for(const [k,x,y,details] of rows){
  const hp=WAR_KIN[kin].hp;
  const n=s.foes[k]={id:k,x,y,x0:x,y0:y,creature:kin+' warrior',warKind:kin,bandId:id,packSite:'old-den:'+id,
   hp,maxHp:hp,tier:1,dead:false,pack:{},stats:{},buffs:{},quality:{},food:100,water:100,stamina:100,mana:100,nextHit:0,...details};
  if(n.chieftain){b.leader=k;n.advisor=true;n.creature='Orc chieftain';}
  b.members.push(k);
 }
 return b;
}

const tick=s=>advanceRealm(s,.18,[]);
const field=()=>Array.from({length:6},(_,i)=>['g'+i,.5-Math.floor(i/3)*.8,.5+(i%3)*.55,
 {bandJob:i===0?'forager':'warrior',nextHit:1e6}]);
for(const mixed of [false,true]){
 const s=arena(),b=crew(s,'provisioners','Goblin',field()),n=s.foes.g0,p=s.players[2];
 if(mixed){
  b.kind='orc';b.mixed=true;
  for(const id of ['g3','g4','g5'])Object.assign(s.foes[id],{warKind:'Orc',creature:'Orc warrior'});
 }
 Object.assign(p,{x:1.7,y:.52,offline:false});
 n.hp=15;
 tick(s);
 assert(!n.goblinFear&&!n.battleRetreat,'wounded forager holds with a large group');
 assert.equal(n.goblinResolve.roster.length,6);
 // A patrol moving away is not a death, and one casualty is not enough.
 s.foes.g4.x-=20;
 Object.assign(s.foes.g1,{dead:true,hp:0});tick(s);
 assert(!n.goblinFear,'the first casualty alone does not scatter large bands');
 const saved=structuredClone(s),survivor=saved.foes.g0;
 // Two real missing lives out of six break their nerve, even at full HP.
 survivor.hp=survivor.maxHp;
 Object.assign(saved.foes.g2,{dead:true,hp:0});
 const before=distance(survivor,saved.players[2]);
 tick(saved);
 assert(survivor.goblinFear,'once the group has dwindled the forager withdraws after save/reload too');
 assert(distance(survivor,saved.players[2])>before,'they run away by moving, not teleporting');
}
{
 const s=arena(),b=crew(s,'small','Goblin',field().slice(0,3)),n=s.foes.g0;
 Object.assign(s.players[2],{x:1.7,y:.52,offline:false});n.hp=15;
 tick(s);assert(n.goblinFear,'small forager parties still withdraw early when wounded');
}
{
 const s=arena(),d=s.director,b=crew(s,'raid','Goblin',field()),p=s.players[2];
 s.buildings.bell={id:'bell',type:'flag',flag:'bell',x:5,y:1,radius:1,hp:90,owner:2,stock:{}};
 b.harass={flag:'bell',home:{x:-5,y:0},point:{x:.5,y:.5},phase:'skirmish',initial:6,cohesive:true,until:100};
 s.foes.g3.goblinFear={safeAt:100};
 Object.assign(s.foes.g1,{hp:0,dead:true});
 tick(s);assert.equal(b.harass.phase,'skirmish','a single casualty and one frightened member do not route the whole raid');
 Object.assign(s.foes.g2,{hp:0,dead:true});d.goblinRaidAt=0;
 tick(s);assert.equal(b.harass.phase,'withdraw','large raids withdraw when enough members are lost');
}
console.log('PASS large and mixed Goblin forager parties stay with nearby allies through early wounds, retain morale across reload, and flee after attrition.');
