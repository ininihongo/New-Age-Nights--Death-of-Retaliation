import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
for(const root of process.argv.slice(2)){
 const ui=readFileSync(root+'/ui.mjs','utf8');
 const block=ui.slice(ui.indexOf('function mayEditGameRules()'),ui.indexOf('function filterGameOptions()'));
 const context={SELF:true,OFFLINE:false,mode:'live',role:3,party:{host:false,permissions:[]},
  REALM_OPTIONS:{fogRadius:{label:'Base sight distance (tiles)',group:'Travel'},walk:{label:'Walking speed',group:'Travel'}},
  dialogContext:{},s:{},realmOption:()=>22,esc:String,button:()=>''};
 const panel=()=>runInNewContext(block+'\ngameOptionsPanel()',context);
 assert(!panel().includes('fogRadius'));assert(panel().includes('Walking speed'));
 context.party.permissions=['event'];
 assert(panel().includes('data-rule-key="fogRadius"'));assert(!panel().includes('name="fogRadius"'));
 context.party.permissions=[];
 assert(!panel().includes('fogRadius'));
 context.role=2;context.party.host=true;
 assert(panel().includes('name="fogRadius"'));
 context.mode='solo';context.party={};
 assert(panel().includes('name="fogRadius"'));
 context.mode=null;context.SELF=false;context.OFFLINE=true;context.get=()=>({});context.OPTIONS_KEY='test';
 assert(panel().includes('name="fogRadius"'));
}
console.log('PASS: ordinary guests cannot see or search for the sight rule, developer guests can read it, and host/solo can edit it in both editions.');
