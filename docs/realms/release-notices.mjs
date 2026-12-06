// Release notices are edge-triggered: service-worker readiness or a relay
// event. There is deliberately no timed fetch loop.
export const NOTICE_MS=5000;
const REPO='https://ininihongo.github.io/New-Age-Nights--Death-of-Retribution/';
const label=n=>String(n).padStart(3,'0');
const positive=n=>Number.isInteger(n)&&n>0&&n<=9999;
function cleanText(v,n){return typeof v==='string'&&v.length<=n?v.trim():'';}
export function validateReleaseNotice(data){
 if(!positive(data?.version)||!Array.isArray(data.patches)||!data.patches.length||data.patches.length>128)return null;
 const patches=[],seen=new Set();
 for(const row of data.patches){
  const title=cleanText(row?.title,120);
  if(!positive(row?.version)||row.version>data.version||seen.has(row.version)||!title||
     !Array.isArray(row.bullets)||!row.bullets.length||row.bullets.length>10)return null;
  const bullets=row.bullets.map(b=>cleanText(b,400));
  if(bullets.some(b=>!b))return null;
  seen.add(row.version);patches.push({version:row.version,title,bullets});
 }
 if(!seen.has(data.version))return null;
 return {version:data.version,patches:patches.sort((a,b)=>b.version-a.version)};
}
export function relayEventsURL(config){
 try{
  const url=new URL(config?.url);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/')return null;
  return new URL('events',url).href;
 }catch{return null;}
}
export function releaseRowState(version,installed,latest){
 return version>installed?'available':version===installed?latest>installed?'outdated':'current':'';
}
function makePanelList(doc,rows,installed,latest,openSet=null){
 const list=doc.createElement('div');list.className='lobby-history-list release-history-list';
 list.tabIndex=0;list.setAttribute('role','region');list.setAttribute('aria-label','Scrollable patch notes');
 for(const row of rows){
  const details=doc.createElement('details'),summary=doc.createElement('summary'),version=doc.createElement('span');
  const state=releaseRowState(row.version,installed,latest);
  details.className='lobby-patch';
  details.dataset.version=String(row.version);
  if(state)details.dataset.releaseState=state;
  details.open=openSet?openSet.has(row.version):row.version===latest;
  version.className='lobby-patch-version';version.textContent=label(row.version);version.setAttribute('aria-label','Preview '+label(row.version));
  const title=doc.createElement('span');title.className='release-note-title';title.textContent=row.title;
  if(state){
   const status=doc.createElement('small');status.className='release-note-state';
   status.textContent=state==='available'?'Available':state==='outdated'?'Your version (outdated)':'Your version';
   title.append(status);
  }
  summary.append(version,title);
  const bullets=doc.createElement('ul');
  for(const text of row.bullets){const li=doc.createElement('li');li.textContent=text;bullets.append(li);}
  details.append(summary,bullets);list.append(details);
 }
 return list;
}
function drawHistory(doc,root,rows,installed,latest){
 let current=root.querySelector('.lobby-history-list');
 const previous=current?.dataset.releaseRevision;
 if(previous===String(latest))return;
 const oldVersion=previous?Number(previous):null,scroll=current?.scrollTop??0;
 const isFocused=current?.contains(doc.activeElement)?doc.activeElement:null;
 const focusedVersion=Number(isFocused?.closest('details')?.dataset.version);
 const openSet=oldVersion?new Set([latest,...[...current.querySelectorAll('details[open]')].map(e=>Number(e.dataset.version))]):null;
 const heading=root.querySelector('.lobby-history-heading');
 let subtitle=root.querySelector('.release-history-status');
 if(!subtitle){
  subtitle=doc.createElement('p');subtitle.className='release-history-status';
  if(heading)heading.append(subtitle);
  else if(current)current.before(subtitle);
  else root.prepend(subtitle);
 }
 subtitle.textContent=latest>installed?'Playing Preview '+label(installed)+' · Latest Preview '+label(latest):
  'You’re playing Preview '+label(installed)+'.';
 const list=makePanelList(doc,rows,installed,latest,openSet);list.dataset.releaseRevision=String(latest);
 if(current)current.replaceWith(list);else root.append(list);
 // If the user opened an older patch, do not take their place or focus away.
 if(scroll&&isFocused)list.scrollTop=scroll;
 if(isFocused){const focus=positive(focusedVersion)?list.querySelector('[data-version="'+focusedVersion+'"] summary'):list;focus?.focus({preventScroll:true});}
}

export function installReleaseNotices({doc=document,win=window,onOpen}={}){
 const banner=doc.getElementById('patchNotice'),liveText=doc.getElementById('patchNoticeStatus');
 const history=doc.querySelector('#lobby .lobby-history');
 const lobbyRows=[...history.querySelectorAll('.lobby-patch')].map(d=>({
  version:Number(d.querySelector('.lobby-patch-version').textContent),
  title:d.querySelector('summary span:nth-child(2)').textContent,
  bullets:[...d.querySelectorAll('li')].map(li=>li.textContent)
 }));
 const installed=lobbyRows[0].version,rows=new Map(lobbyRows.map(row=>[row.version,row]));
 let latest=installed,shown=installed,hideTimer=0,handshake=false,stream=null,epoch=0;
 let panel=null;
 const list=()=>[...rows.values()].sort((a,b)=>b.version-a.version);
 function hide(){win.clearTimeout(hideTimer);hideTimer=0;banner.hidden=true;liveText.textContent='';}
 function showIfPlaying(){
  if(doc.body.dataset.playing!=='true'){if(!banner.hidden)hide();return;}
  if(latest<=shown||doc.hidden||doc.getElementById('dialog').open)return;
  hide();
  const text='New update · Preview '+label(latest);
  banner.textContent=text;banner.hidden=false;liveText.textContent=text+'. Open Recent changes for details.';
  shown=latest;hideTimer=win.setTimeout(hide,NOTICE_MS);
 }
 function draw(root){drawHistory(doc,root,list(),installed,latest);}
 function accept(value){
  const data=validateReleaseNotice(value);
  if(!data||data.version<=latest)return false;
  for(const row of data.patches)rows.set(row.version,row);
  latest=data.version;
  draw(history);
  if(panel?.isConnected)draw(panel);
  showIfPlaying();return true;
 }
 banner.onclick=()=>{hide();onOpen?.();};
 new win.MutationObserver(showIfPlaying).observe(doc.body,{attributes:true,attributeFilter:['data-playing']});
 doc.addEventListener('visibilitychange',showIfPlaying);
 doc.getElementById('dialog').addEventListener('close',showIfPlaying);
 const sw=win.navigator.serviceWorker;
 if(sw)sw.addEventListener('message',e=>{
  if(e.data?.type!=='realm-release-ready')return;
  try{const at=new URL(e.source?.scriptURL);
   if(at.origin!==win.location.origin||!at.pathname.endsWith('/sw.js'))return;
   accept(e.data.release);
  }catch{}
 });
 async function connect(){
  if(handshake||typeof win.EventSource!=='function')return;
  handshake=true;const started=epoch;
  try{
   // One public configuration read on launch, never a GitHub polling loop.
   const source=doc.documentElement.dataset.release==='browser-preview'?new URL('./patch-stream.json',win.location.href):new URL('patch-stream.json',REPO);
   const response=await win.fetch(source,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)});
   if(!response.ok)return;
   const url=relayEventsURL(await response.json());
   if(!url||epoch!==started)return;
   stream=new win.EventSource(url);
   stream.addEventListener('patch',e=>{
    if(typeof e.data!=='string'||e.data.length>128000)return;
    try{accept(JSON.parse(e.data));}catch{}
   });
  }catch{/* Offline and unconfigured play are still available. */}
 }
 win.addEventListener('online',()=>{if(!stream){handshake=false;epoch++;void connect();}});
 win.addEventListener('pagehide',()=>{if(stream){stream.close();stream=null;}epoch++;handshake=false;});
 win.addEventListener('pageshow',()=>void connect());
 draw(history);void connect();
 return {render(root){panel=root;draw(root);}};
}
