import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {realmHearingClarity,maskRealmSpeech,createRealmSpeechStore,createRealmHearingLog,createRealmSpeechOverlay}=await import(pathToFileURL(resolve(process.argv[2],'speech.mjs')));
const raw='Follow the winding road beneath the western wall. 🧭',begin=50;
const store=createRealmSpeechStore(),get=(distance,t=begin+20)=>store.view('r',t,()=>realmHearingClarity(distance));
assert(store.say('r','speaker',raw,begin).ok);
assert.equal(realmHearingClarity(6),100);
assert.equal(realmHearingClarity(12),50);
assert.equal(realmHearingClarity(22),0);
assert.deepEqual(get(24),[]);
const far=get(22)[0],middle=get(12)[0],near=get(5)[0];
assert.match(far.text,/^[#*&@!$%^\s]+$/u);
assert.notEqual(middle.text,far.text);assert.notEqual(middle.text,raw);
assert.equal(near.text,raw);
assert.equal(far.text,maskRealmSpeech(raw,far.id,0));
assert.equal(get(12,begin+1700)[0].text,middle.text);
for(const [i,grapheme] of Array.from(middle.text).entries())
 if(/^[a-z]$/i.test(grapheme))assert.equal(Array.from(raw)[i],grapheme);
assert(!Object.hasOwn(far,'raw')&&!JSON.stringify(far).includes(raw));
const log=createRealmHearingLog(),name=()=>'<Speaker>';
log.receive([far],100,'self',name);assert.equal(log.read(100)[0].text,far.text);
log.receive([middle],120,'self',name);assert.equal(log.read(120)[0].text,middle.text);
log.receive([near],140,'self',name);assert.equal(log.read(140)[0].text,raw);
log.receive([far],180,'self',name);assert.equal(log.read(180)[0].text,raw,'hearing history does not forget words already heard');
assert.equal(log.read(10_500).length,1,'log outlives the bubble');
assert.equal(log.read(300_101).length,0,'history expires and was not refreshed by repeated frames');
log.receive([near],350_000,'speaker',name);assert.equal(log.read(350_000).length,0,'do not include own messages');
class El{
 constructor(){this.ownerDocument={createElement:()=>new El()};this.children=[];this.style={};this.classList={toggle(){}};}
 append(c){this.children.push(c);c.parent=this;}
 remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
 replaceChildren(){this.children=[];}
}
const layer=new El(),bubble=createRealmSpeechOverlay(layer);
const draw=t=>bubble.frame(t,()=>({x:100,y:100}),300,200);
bubble.receive([far],20);draw(20);const row=layer.children[0].children[0];
assert.equal(row.textContent,far.text);
bubble.receive([middle],80);draw(80);assert.equal(row.textContent,middle.text);
bubble.receive([near],110);draw(110);assert.equal(row.textContent,raw);
draw(10500);assert.equal(layer.children.length,0,'clarity updates do not restart the bubble timer');
console.log('PASS deterministic audible letters, fully muffled text, exclusion, bounded history, and in-place bubble updates without resetting lifetime.');
