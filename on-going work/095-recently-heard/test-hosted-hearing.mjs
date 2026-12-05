import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('heard-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'096',ASHEN_PORT:String(port)},stdio:'inherit'});
let db;
async function call(body,cookie){
 return (await fetch(url+'/api/realms',{method:'POST',headers:{Origin:url,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
}
const seat=async()=>{const r=await fetch(url);assert(r.ok);return r.headers.get('set-cookie').split(';')[0];};
const ok=v=>{assert(v.ok,v.error);assert(v.result?.ok,v.result?.message??JSON.stringify(v.result));return v;};
const denied=v=>{assert(v.ok,v.error);assert.equal(v.result?.ok,false);return v;};
const appearance={hair:'braid',head:'round',body:'athletic',height:180,gender:'female',skin:'bronze'};
try{
 for(let i=0;i<70;i++){try{if((await fetch(url)).ok)break;}catch{}await sleep(90);}

 const own=await seat(),friend=await seat();
 const start=await call({action:'create',appearance},own);assert(start.ok,start.error);
 const host=a=>call({...a,key:start.key},own);
 const {room,token}=ok(await host({action:'partyInvite',kind:'player'})).result;
 const guest=a=>call({...a,room},friend);
 const g=await guest({action:'partyJoin',token,name:'Alder',appearance});assert(g.ok,g.error);
 const {reveal}=await import(pathToFileURL(resolve(hostRoot,'public/realms/sim.mjs')));
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const move=(distance,inside=null,houseHeight=0,selfInside=null)=>{
  const q=read(),s=q.world;
  s.foes={};s.people={};s.buildings={};s.drops={};
  const a=s.players[2],b=s.players[g.role];
  Object.assign(a,{x:10,y:10,inside:selfInside,houseHeight:0,offline:false,goal:null});
  Object.assign(b,{x:10+distance,y:10,inside,houseHeight,offline:false,goal:null});
  reveal(s,b,30);reveal(s,a,30);
  db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);
 };
 const raw='Meet behind the western guardhouse when the north gate opens.';
 move(21);
 const sent=ok(await host({action:'realmSay',text:raw,nonce:'hearing-1'}));
 assert.equal(sent.speech[0].text,raw);
 const hear=async()=>{const v=await guest({action:'status'});assert(v.ok,v.error);return v.speech;};
 const far=(await hear())[0];
 assert.equal(far.clarity,0);assert.match(far.text,/^[#*&@!$%^\s]+$/u);assert(!JSON.stringify(far).includes(raw));
 move(12);const mid=(await hear())[0];assert.equal(mid.id,far.id);assert.equal(mid.clarity,50);assert.notEqual(mid.text,raw);assert.notEqual(mid.text,far.text);
 move(3);const clear=(await hear())[0];assert.equal(clear.id,far.id);assert.equal(clear.text,raw);
 move(24);assert.deepEqual(await hear(),[],'outside hearing range');
 move(3,'room');assert.deepEqual(await hear(),[],'walls still keep speech private');
 move(3,'shared',1,'shared');assert.deepEqual(await hear(),[],'separate floors are still private');
 assert(!JSON.stringify(read()).includes(raw),'speech is not written to world saves');
 console.log('PASS actual two-seat host: the raw message never leaves the server at long distance; same message progressively resolves; range, rooms, floors and save privacy held.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
