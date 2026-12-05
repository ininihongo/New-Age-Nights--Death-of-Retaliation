import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createServer} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hostRoot=resolve(process.argv[2]??'host');
const {unwrapLocalState}=await import(pathToFileURL(resolve(hostRoot,'worker/local-transfer.mjs')));
const temp=mkdtempSync(resolve('cargo-host-')),lease=createServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
await new Promise(r=>lease.listen(0,'127.0.0.1',r));const port=lease.address().port,url='http://127.0.0.1:'+port;
await new Promise(r=>lease.close(r));
const proc=spawn(process.execPath,['worker/local-host.mjs'],{cwd:hostRoot,env:{...process.env,ASHEN_DATA_DIR:temp,ASHEN_HOST_RELEASE:'097',ASHEN_PORT:String(port)},stdio:'inherit'});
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
 db=new DatabaseSync(temp+'/worlds.sqlite');
 const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(room).state);
 const edit=fn=>{const q=read();fn(q.world);db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),room);};
 assert.equal(read().world.cargoCapacityVersion,1);
 edit(s=>{
  s.people={};s.foes={};s.buildings={};s.drops={};
  Object.assign(s.players[2],{x:1.5,y:.5,inside:null,goal:null,pack:{wood:65},quality:{wood:3}});
  Object.assign(s.players[g.role],{x:1.6,y:.5,inside:null,goal:null,pack:{}});
  s.bodyCarts={cart:{id:'cart',kind:'handcart',x:2.15,y:.5,ownerRole:2,bodyIds:[],angle:0,cargo:{stone:270}}};
 });
 const filled=ok(await host({action:'cartStore',id:'cart',item:'wood',qty:65}));
 assert.equal(filled.world.bodyCarts.cart.cargo.wood,30);
 assert.equal(filled.world.players[2].pack.wood,35);
 const guestView=await guest({action:'status'});assert(!guestView.world.bodyCarts.cart?.cargo,'private cart contents not sent to unrelated seats');
 denied(await guest({action:'cartTake',id:'cart',item:'wood'}));
 edit(s=>{s.players[2].pack.food=60;});
 const out=ok(await host({action:'cartTake',id:'cart',item:'wood',qty:50}));
 assert.equal(out.world.bodyCarts.cart.cargo.wood,25);assert.equal(out.world.players[2].pack.wood,40);
 assert.equal(out.world.players[2].quality.wood,3);
 assert.equal(read().world.bodyCarts.cart.cargo.wood,25);
 console.log('PASS real host: 100/300 capacities, partial transfer, unauthorized guest denied without receiving manifests, quality and save persistence.');
}finally{
 db?.close();const end=new Promise(r=>proc.once('exit',r));proc.kill('SIGINT');await Promise.race([end,sleep(2000)]);rmSync(temp,{recursive:true,force:true});
}
