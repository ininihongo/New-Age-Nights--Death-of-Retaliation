import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load=path=>import(pathToFileURL(resolve(path)));
const {unwrapLocalState}=await load('worker/local-transfer.mjs');
const {blocked}=await load('public/realms/sim.mjs');
const {gradeAllows,roadAt,wetPlacementTile}=await load('public/realms/world.mjs');

const state=mkdtempSync('/tmp/nan-talk-'),listener=createServer(),pause=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>listener.close(r));
const child=spawn(process.execPath,['worker/local-host.mjs','--direct'],{env:{...process.env,ASHEN_DATA_DIR:state,ASHEN_PORT:String(port)},stdio:'ignore'});
async function request(body,cookie){
 const res=await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
 return res.json();
}
async function browserSeat(){
 const r=await fetch(url+'/');assert(r.ok);
 return r.headers.get('set-cookie').split(';')[0];
}
try {
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await pause(80);}
 const host=await browserSeat(),guest=await browserSeat(),other=await browserSeat();
 const newGame=await request({action:'create'},host);assert(newGame.ok,newGame.error);
 const key=newGame.key,owner=(a)=>request({...a,key},host);
 const invite=await owner({action:'partyInvite',kind:'player'});assert(invite.result.ok,invite.result.message);
 const {room,token}=invite.result;
 const join=await request({action:'partyJoin',room,token,name:'Touch guest'},guest);assert(join.result.ok,join.error??join.result.message);
 const visitor=a=>request({...a,room},guest);
 // The live host creates random worlds. Compare speeds on one traversable
 // surface, not across a cliff, footpath or river bank at an arbitrary spawn.
 const db=new DatabaseSync(state+'/worlds.sqlite');
 try{
  const q=unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state),s=q.world;
  s.foes={};s.people={};s.buildings={};s.roads={};s.roadLines={};s.footpaths={};
  const p=s.players[2];
  let course=null;
  for(let y=-14;y<=14&&!course;y++)for(let x=-14;x<=14;x++){
   const a={...p,x:x+.25,y:y+.5,inside:null,houseHeight:0,houseRamp:null,rest:null,goal:null,guardHeld:false,stamina:100};
   const finish=x+.82;
   if(!wetPlacementTile(s,x,y)&&!roadAt(s,x,y)&&gradeAllows(s,a.x,a.y,finish,a.y)&&
     [a.x,x+.42,x+.58,finish].every(u=>!blocked(s,u,a.y))){
    course=a;break;
   }
  }
  assert(course,'find an open test course in the random realm');
  Object.assign(p,course);
  db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 }finally{db.close();}
 await visitor({action:'status'});await owner({action:'status'});
 const before=await owner({action:'status'});
 assert.equal(before.world.sprintVersion,1);
 const p=before.world.players[2];
 const walk=await owner({action:'status',motion:{id:'sprint-walk',active:true,path:[[1,0,100]]}});
 assert.equal(walk.ack,'sprint-walk');
 await pause(130); // Time credit arrives from elapsed real time, not input flags.
 const move={id:'sprint-run',active:true,path:[[1,0,100,true]]};
 const sprint=await owner({action:'status',motion:move});
 assert.equal(sprint.ack,'sprint-run');
 const w=walk.world.players[2],r=sprint.world.players[2];
 assert(Math.abs((r.x-w.x)-2*(w.x-p.x))<1e-8);
 assert(r.stamina<w.stamina);assert(r.sprinting);
 const peer=await visitor({action:'status'});
 assert(Math.abs(peer.world.players[2].x-r.x)<1e-7);
 const replay=await owner({action:'status',motion:move});
 assert.equal(replay.world.players[2].x,r.x);
 assert(replay.world.players[2].stamina>=r.stamina);
 const rejected=await owner({action:'status',motion:{id:'sprint-fake',active:true,path:[[1,0,100,9]]}});
 assert.equal(rejected.motionRejected,'sprint-fake');
 assert.equal(rejected.world.players[2].x,r.x);
 const stop=await owner({action:'status',motion:{id:'sprint-stop',active:false,path:[]}});
 assert.equal(stop.world.players[2].sprinting,undefined);
 console.log('PASS: existing host authoritative sprint uses elapsed-time budget, consumes stamina once, replicates position to the guest, rejects malformed flags, and stops immediately.');

}finally{
 const ended=new Promise(r=>child.once('exit',r));child.kill('SIGINT');await Promise.race([ended,pause(1500)]);rmSync(state,{recursive:true,force:true});
}
