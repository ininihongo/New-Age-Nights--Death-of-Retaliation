import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const from=k=>import(pathToFileURL(resolve(process.argv[2],k+'.mjs')));
const {createRealm,enableDirector,enableRetribution,enableCargoLimits,applyRealm,playerCargo,cargoWeight,PLAYER_CARGO,CART_CARGO,STOREHOUSE_CARGO,canReadCartCargo,advanceRealm}=await from('sim');
const {setRealmOptions,sameRealmLand,cellKey,chunkAt,annexWorld}=await from('world');
const base=()=>{
 const s=createRealm(1234,5),d=enableDirector(s,{combat:true});s.localDialogue=true;enableRetribution(s);enableCargoLimits(s);
 setRealmOptions(s,{hunger:0,thirst:0,worldEvents:0,visitorRate:0,townGrowth:0,weatherIntensity:0,hazards:0});
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])d[k]=1e7;
 s.time=60;s.people={};s.foes={};s.buildings={};s.claims={};s.drops={};
 for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++)s.nodes[cellKey(i,j)]={kind:'clear'};
 const p=s.players[2];Object.assign(p,{x:1.5,y:.5,inside:null,pack:{},quality:{},offline:false});
 return {s,p};
};
const okay=r=>{assert(r.ok,r.message);return r;};
const run=(s,action,a={})=>applyRealm(s,2,{action,...a});
assert.equal(PLAYER_CARGO,100);assert.equal(CART_CARGO,3*PLAYER_CARGO);assert.equal(STOREHOUSE_CARGO,1000);
const {s,p}=base(),cart={id:'cart',kind:'handcart',x:1.85,y:.5,unclaimed:true,bodyIds:[],angle:0};
s.bodyCarts={cart};
p.pack={wood:100,gold:220};p.quality={wood:3};cargoWeight(p.pack);
okay(run(s,'cartStore',{id:'cart',item:'wood',qty:100}));
assert.deepEqual(p.pack,{gold:220});assert.equal(cart.cargo.wood,100);assert.equal(cart.cargoQualities.wood,3);
p.pack.stone=165; // legacy overloaded inventory remains intact and may unload
okay(run(s,'cartStore',{id:'cart',item:'stone',qty:165}));
p.pack.fiber=70;okay(run(s,'cartStore',{id:'cart',item:'fiber',qty:70}));
assert.equal(cargoWeight(cart.cargo),300);assert.equal(p.pack.fiber,35);
assert.match(run(s,'cartStore',{id:'cart',item:'fiber'}).message,/full/);
s.drops.body={id:'body',x:1.6,y:.5,unclaimed:true,corpse:{name:'Wolf',meat:2,angle:0,fadesAt:1000},pack:{}};
okay(run(s,'loadBodyCart',{id:'cart',body:'body'}));
assert.deepEqual(cart.bodyIds,['body']);assert.equal(cargoWeight(cart.cargo),300);
okay(run(s,'unloadBodyCart',{id:'cart',body:'body'}));

assert.equal(p.pack.fiber,35);
okay(run(s,'cartTake',{id:'cart',item:'wood',qty:100}));
assert.equal(p.pack.wood,65);assert.equal(p.quality.wood,3);assert.equal(cart.cargo.wood,35);
assert.equal(playerCargo(p),100);assert.match(run(s,'cartTake',{id:'cart',item:'wood'}).message,/full/);
s.drops.pile={id:'pile',x:p.x,y:p.y,unclaimed:true,pack:{stone:5}};
assert(!run(s,'pickup',{id:'pile'}).ok);assert.equal(s.drops.pile.pack.stone,5);
const state=JSON.parse(JSON.stringify(s));assert.equal(state.bodyCarts.cart.cargo.wood,35);
const cargo=annexWorld(base().s,state);assert(cargo.ok,cargo.message);
const host=base().s;host.seed++;
const annex=annexWorld(host,state);assert(annex.ok,annex.message);
assert.equal(Object.values(host.bodyCarts).find(c=>c.cargo?.wood===35)?.cargoQualities.wood,3);
const p2=state.players[2];p2.x+=8;
assert(!run(state,'cartTake',{id:'cart',item:'wood'}).ok);
{
 const {s,p}=base(),f={id:'f',flag:'f',type:'flag',owner:2,x:1.5,y:.5,radius:1,hp:100,stock:{},qualities:{},queue:[]};
 const b={id:'b',type:'store',flag:'f',owner:2,x:1.5,y:.5,radius:.9,hp:100,stock:{wood:990},qualities:{},queue:[]};
 s.buildings={f,b};s.claims[cellKey(...chunkAt(1,.5))]='f';
 Object.assign(p,{inside:b.id,pack:{stone:90,gold:200}});
 okay(run(s,'deposit',{id:b.id,item:'stone',qty:25}));
 assert.equal(b.stock.stone,10);assert.equal(p.pack.stone,80);assert.equal(cargoWeight(b.stock),1000);
 assert.match(run(s,'deposit',{id:b.id,item:'stone'}).message,/full/);
 okay(run(s,'withdraw',{id:b.id,item:'wood',qty:90}));
 assert.equal(p.pack.wood,20);assert.equal(b.stock.wood,970);
 b.stock.wood=1140; // Never trim old excess just for loading or ticking.
 advanceRealm(s,.05,[2]);assert.equal(b.stock.wood,1140);assert.equal(b.stock.stone,10);
 assert(!run(s,'deposit',{id:b.id,item:'stone'}).ok);
 b.stock={wood:998};
 s.people.porter={id:'porter',name:'Porter',x:b.x,y:b.y,inside:b.id,houseHeight:0,hp:100,food:95,water:95,stamina:100,
  home:null,job:b.id,flag:f.id,settled:true,mode:'resident',pack:{stone:12},quality:{stone:2}};
 for(let i=0;i<18&&cargoWeight(b.stock)<1000;i++)advanceRealm(s,.2,[2]);
 assert.equal(b.stock.stone,2,'town deliveries also respect capacity');
 const outside=Object.values(s.drops).find(v=>v.overflowFor===b.id);
 assert.equal(outside?.pack.stone,10,'porter overflow stays recoverable by the storehouse');
 assert.equal(outside.qualities.stone,2);
 advanceRealm(s,2,[2]);assert.equal(outside.pack.stone,10,'full storehouse does not cycle overflow repeatedly');
}
console.log('PASS: capacity boundaries, partial cart and storehouse transfers, protected pickup, legacy overfull stock, quality, reload and annex conservation.');
