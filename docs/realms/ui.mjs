import {createFootSplashes} from './foot-splash.mjs';
import {renderSpecialTree} from './special-panel.mjs';
import {equippedSpecial} from './special-tree.mjs';
import {civicRankLevel,isCivicCaptain} from './civic-ranks.mjs';
import {enableRoyalRealms,enableCargoLimits,PLAYER_CARGO,CART_CARGO,STOREHOUSE_CARGO,cargoWeight,playerCargo} from './sim.mjs';
import {canReachWell,wellWaterStatus} from './sim.mjs';
import {archiveSoloFall,exportSoloFall} from './dynasty-saves.mjs';
import {installReleaseNotices} from './release-notices.mjs';
import {createRealmHover} from './hover-card.mjs';
import {realmControlCard,realmWorldCard} from './field-guide.mjs';
import {factionVisuals,playerFactionStyle,playerFactionKey,cleanFactionName,cleanFactionColor} from './factions.mjs';
import {SPEECH_LIMIT,cleanRealmSpeech,createRealmSpeechStore,createRealmSpeechOverlay,createRealmHearingLog} from './speech.mjs';
import {unlockedMoves,metersHTML,presentAbilities} from './hud-ui.mjs';
import {distanceFog,fogShown} from './distance-fog.mjs';
import {attachTouchControls,touchFacingBearing,touchTravelBearing} from './touch.mjs';
import {createScreenshotControl} from './screenshot.mjs';
import {realmGameplayGuide} from './gameplay-guide.mjs';
import {PAD,createRealmGamepad,createRealmPadMenus} from './gamepad.mjs';
import {installLayoutEditor} from './layout-editor.mjs';
import {socialPane} from './social-ui.mjs';
import {createImpactAudio,createImpactReader,impactSettings} from './impact-audio.mjs';
import {TAVERN_MENU} from './civic-economy.mjs';
import {industryPane} from './industry-ui.mjs';
import {industryStation,INDUSTRY_FOOD,REALM_FORAGE} from './industry.mjs';
import {enableOceanCycle,enableFullerWater,enableDoubledWater} from './hydrology.mjs';
import {renderRealmShop,installRealmShop} from './shop-ui.mjs';
import {renderRealmForge} from './gear-ui.mjs';
import {renderRpgPack,renderRpgDossier,rpgTabs,rpgButton} from './rpg-menu.mjs';
import {partyPanel,readPartyInvite} from './party-ui.mjs';
import {ASHEN_REPOSITORY} from './radio.mjs';
import {hubQuestOffers,validateHubQuests} from './campaign.mjs';
import {enableBountifulResources,REALM_BIOMES,REALM_FLORA,realmBiomeAt,SIDE,DAY,CURRENT_REALM_GEN,realmCalendarTime,realmClimate,terrain,chunkAt,sitesFor,nearSites,waterTile,nodeAt,resourceNodeAt,cellKey,distance,wallRun,roadTier,STREET_WIDTH,groundHeight,foundationFootprint,REALM_OPTIONS,realmOption,setRealmOptions,realmCost,waterAt,waterHarvestInfo,looseWaterAt,voxelType,surfaceAt} from './world.mjs';
import {STATS,GEAR,WEAPONS,REALM_SPELLS,BUILD,structureLabor,JOBS,MILITARY,HOUSING,COMMODITIES,display} from './rules.mjs';
import {sealRealmAppearances,realmHeirs,familyOptions,familyEligibleBed,sharedHeroHome,familyTree,realmAge,heirCareerOptions,enableDynasty,residentFavor,residentPartyReadiness,residentGiftReadyAt,RESIDENT_GIFT_ITEMS,canUseBed,canBuildSite,canBuildProperty,canInteractProperty,canManageFactionJobs,canUseFactionService,canOpenFactionDoor,canTakeDrop,canReachCorpse,corpseOnGround,corpseOnActor,bodyCartViews,canReachBodyCart,ownsProperty,createRealm,advanceRestingRealm,applyRealm,usesConstruction,REALM_PLAY_RATE,reveal,explored,isNight,buildingsOf,predictRealmGoal,replayRealmMotion,stopRealmStride,enableDirector,enableHostileFrontier,enableGoblinBands,enableSteadyWater,enableRetribution,workSite,heroBed,enableLivingFrontier,enableSlowerClock,roomAt,doorPoint,houseSpec,houseLevel,matchingHouseFloor,realmEditStock,realmCustomEvent,applyRealmCreationOptions,realmTradePrice,realmCommissionSeconds,previewCombatCue,combatIsHot,setRealmFacing,inspectStructurePlacement,inspectRoadTile,inspectRoadPlacement,industryEarthMaterial} from './sim.mjs';
import {drawRealm} from './render.mjs';
import {createRealm3d,realmVisualHeight,drawHeroPreview} from './render3d.mjs';
import {createCharacterCreator} from './character-create.mjs';
import {reliefHeight,reliefProject,reliefUnproject,screenShift3d,keyboardWorldAxes,pointerWorldAim,reliefCenter,reliefDiamond,hiddenPerspectiveKeys,perspectiveAxes} from './terrain3d.mjs';
import {createDisplay} from './display.mjs';
import {realmMotionVector,realmTravelOffset,realmTravelFrame,motionBuffer,createRealmTransport,realmPeerDelay,realmActorAtPair,realmActorSamples,createRealmPlayback,createCombatPresentation} from './motion.mjs';
const $=id=>document.getElementById(id),canvas=$('map'),ctx=canvas.getContext('2d',{alpha:false});
canvas.setAttribute('aria-label','Explorable map. WASD moves. Left-click attacks or gathers ahead. Hold right-click to block. E opens doors or talks. Middle-drag pans. Use arrow keys to zoom.');
const landscape3d=createRealm3d(canvas),characterCreator=createCharacterCreator({drawPreview:drawHeroPreview});
const OFFLINE=document.documentElement.dataset.edition==='local', SELF=document.documentElement.dataset.edition==='self-hosted';
const scripted=()=>true;
const KEY='ember-realms-v1',LIVE='ember-realms-live-v1',ARCHIVE=LIVE+'-archive',OPTIONS_KEY=KEY+'-next-options';
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const previewSeat=document.documentElement.dataset.previewStorage;
const storagePrefix=SELF&&/^ashen_preview_[a-f0-9]{16}$/.test(previewSeat??'')?previewSeat+':':
 OFFLINE&&document.documentElement.dataset.release==='shorelines-preview'?'nan-shorelines-preview:':
 OFFLINE&&document.documentElement.dataset.release==='browser-preview'?'nan-browser-preview:':
 OFFLINE&&document.documentElement.dataset.release==='living-frontier'?'nan-living-frontier:':'';
const storageKey=k=>storagePrefix+k;
const screenSettings=createDisplay(document.documentElement,canvas.parentElement,canvas,ctx,storageKey);
const get=k=>{try{return JSON.parse(localStorage.getItem(storageKey(k)));}catch{return null;}};
const put=(k,v)=>{try{localStorage.setItem(storageKey(k),JSON.stringify(v));return true;}catch{return false;}};
const AUDIO_PREF=KEY+'-audio';
const impacts=createImpactReader(),impactAudio=createImpactAudio();
let audioPref=impactSettings(get(AUDIO_PREF)),contactUntil=0,contactTone=null;
impactAudio.settings(audioPref);
for(const kind of ['pointerdown','keydown'])window.addEventListener(kind,e=>{if(e.isTrusted)impactAudio.unlock();},{capture:true,passive:true});
const VIEW_PREF=KEY+'-view-style';
let viewStyle=get(VIEW_PREF)==='flat'?'flat':'relief',drawingRelief=false;
const FOG_PREF=KEY+'-distance-fog';
const chooseFog=value=>['off','standard','low'].includes(value)?value:'standard';
let fogPreference=chooseFog(get(FOG_PREF));
const FIRST_VIEW_PREF=KEY+'-perspective-unlocked';
let firstUnlocked=get(FIRST_VIEW_PREF)===true;
const revealFirst=hiddenPerspectiveKeys(()=>{
 if(firstUnlocked)return;
 firstUnlocked=true;put(FIRST_VIEW_PREF,true);
 hint(viewStyle==='flat'?'Perspective unlocked. Switch Display to Relief before pressing V.':'Perspective unlocked. Press V to switch.');
});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list=(obj={})=>Object.entries(obj).filter(([,v])=>v>0);
const showQty=(obj={})=>list(obj).map(([k,v])=>v+' '+display(k)).join(' · ')||'None';
const grade=n=>['','Plain','Fine','Superior','Masterwork','Legendary'][n??1]??'Plain';
const button=(text,data={})=>'<button '+Object.entries(data).map(([k,v])=>'data-'+k+'="'+esc(v)+'"').join(' ')+'>'+esc(text)+'</button>';
const nice=n=>Number(n.toFixed(1));
let s=createRealm(seed(),CURRENT_REALM_GEN),role=2,mode=null,key=null,invite=null,active=[],busy=false,renderAt=-Infinity,lastHud=0,lastSave=0;
let serverWork={},replyTransfer=0,replyDecode=0;
let fps=60,frameMs=0,maxFrameMs=0,simMs=0,maxSimMs=0,rtt=0,walkFrames=0,walkMoved=0,walkPeak=0;
const footSplashes=createFootSplashes();
const travel=motionBuffer(),combatPresentation=createCombatPresentation(),worldPlayback=createRealmPlayback(REALM_PLAY_RATE);
let catalogBusy=false,catalogLine='Rules bundled with the game';
const ON_HOST=SELF&&['localhost','127.0.0.1'].includes(location.hostname);
let connectionStatus=null,connectionError='',connectionBusy=false;
let revision=null,net=null,inputClock=performance.now(),clickPrediction=null,history=[],averageArrival=205,arrival=0,localPose=null,correction=null;
let strideX=0,strideY=0,lastVisualStride=null;
const seenLetters=new Set();
let party={},guestRoom=null,createdPartyLink='';
const incoming=OFFLINE?null:readPartyInvite(location.hash);
if(OFFLINE)$('live').hidden=true;
if(incoming){
 $('partyJoin').hidden=false;
 $('partyJoinTitle').textContent=incoming.kind==='world'?'Join with your hero and propose a world annex':'Join with your hero';
 const home=$('partyJoin').elements.home,last=get(LIVE);home.required=incoming.kind==='world';
 if(last?.key)home.value=last.key;
 const help=document.createElement('p');help.className='party-create-note';help.id='partyTransferHelp';
 help.textContent=home.required?'A world invite needs a transfer code. Your imported hero keeps their appearance.':
  'Leave the transfer code blank to create a new hero. Imported heroes keep their appearance.';
 home.closest('label')?.after(help);home.setAttribute('aria-describedby',help.id);
}
$('partyJoin').onsubmit=async e=>{
 e.preventDefault();if(!incoming||mode||busy||characterCreator.open)return;
 const f=new FormData(e.target),home=String(f.get('home')??'').trim();
 const join={action:'partyJoin',room:incoming.room,token:incoming.token,name:f.get('name'),...(home?{home}:{})};
 // World annexes and hero transfers bring the existing hero verbatim.
 if(home||incoming.kind==='world')return live(null,false,join);
 const appearance=await characterCreator.choose({kind:'guest',trigger:e.submitter});
 if(appearance)return live(null,false,{...join,appearance});
};
let guardKey=false,pointer=null,localAim=null,gatherPending=false;
let touchOwnsFacing=false,touchHeading=null,touchStrike=null;
function releaseTouchFacing(){touchOwnsFacing=false;touchHeading=null;touchStrike=null;}
const guardInputs=new Set();
let selected=null,placing=null,army=null,keys=new Set(),noticeUntil=0,dialogContext=null,drag=null,pan=false,cursor=null;
const interpolated=new Map(),cam={x:0,y:0,w:800,h:530,f:.64,scale:24};
const me=()=>s.players[role];
const overheadSpeech=createRealmSpeechOverlay($('speechLayer'));
const heardSpeech=createRealmHearingLog();
function renderHeardNearby(now=performance.now()){
 const list=$('heardNearby');if(!list||dialogContext?.which!=='talk'||!$('dialog').open)return;
 const heard=heardSpeech.read(now);
 if(list.dataset.version===String(heardSpeech.version))return;
 list.dataset.version=String(heardSpeech.version);
 const doc=list.ownerDocument,rows=heard.map(q=>{
  const li=doc.createElement('li'),from=doc.createElement('strong'),line=doc.createElement('span');
  from.textContent=q.name+(q.clarity===0?' · too far to make out':q.clarity<100?' · muffled':'');
  line.textContent=q.text;line.dir='auto';li.append(from,line);return li;
 });
 list.replaceChildren(...rows);
 $('heardNearbyEmpty').hidden=rows.length>0;
}
function receiveNearbySpeech(payload,now=performance.now()){
 overheadSpeech.receive(payload,now);
 heardSpeech.receive(payload,now,me().id,id=>Object.values(s.players).find(p=>p.id===id)?.name);
 renderHeardNearby(now);
}
function clearTalkDraft(){
 const input=$('talkInput'),status=$('talkStatus');
 if(input)input.value='';
 if(status)status.textContent='';
}

const soloSpeech=createRealmSpeechStore();
let soloSpeechRoom=0;
function drawPlayerSpeech(t){
 if(!mode||!overheadSpeech.active())return;
 const self=me(),ox=canvas.offsetLeft,oy=canvas.offsetTop;
 overheadSpeech.frame(t,id=>{
  const p=Object.values(s.players).find(p=>p.id===id);
  if(!p||p.offline||p.ghost&&p!==self)return null;
  const eye={...self,...interpolated.get(self.id)},who={...p,...interpolated.get(p.id)};
  if(p!==self&&((eye.inside??null)!==(who.inside??null)||!matchingHouseFloor(eye,who)||
    !explored(self,who.x,who.y)||!fogShown(cam.mist,who.x,who.y,1)))return null;
  if(p===self&&cam.fp)return {x:ox+cam.w*.5,y:oy+54,firstPerson:true};
  const q=drawingRelief?reliefProject(cam,who.x,who.y,realmVisualHeight(s,who,1.18)):
   {x:(who.x-cam.x)*cam.scale+cam.w*.5,y:(who.y-cam.y)*cam.scale+cam.h*.5-Math.max(12,cam.scale*.56)};
  return !q.behind&&q.x>=0&&q.y>=0&&q.x<=cam.w&&q.y<=cam.h?{x:q.x+ox,y:q.y+oy}:null;
 },$('speechLayer').clientWidth,$('speechLayer').clientHeight);
}
$('resume').hidden=!(get(KEY)||!OFFLINE&&get(LIVE));
$('otherSaves').hidden=OFFLINE||!(get(ARCHIVE)?.length||get(LIVE+'-guest')?.length);
$('otherSaves').onclick=()=>open('saves');
function hint(text){$('notice').textContent=text;noticeUntil=performance.now()+4600;}
const screenshots=createScreenshotControl({button:$('captureScreenshot'),download:$('downloadScreenshot'),canvas,
 canCapture:()=>!!mode&&!document.hidden&&!$('dialog').open,notice:hint});
function html(el,value){if(el.dataset.rendered!==value){el.innerHTML=value;el.dataset.rendered=value;}}
let socialPeers={},socialMark='',socialPingAt=0;
async function request(a,gameplay=false){
 if(a.action==='status'&&s.socialView&&rtt>0&&performance.now()>=socialPingAt){
  socialPingAt=performance.now()+12_000;
  a={...a,socialPing:Math.round(rtt/10)*10};
 }
 if(guestRoom&&!a.key&&!a.room)a={...a,room:guestRoom};
 const sent=performance.now();
 const r=await fetch('/api/realms',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(revision!==null&&(a.key||a.room)?{...a,revision}:a),signal:AbortSignal.timeout(gameplay?5000:4600)});
 if(!r.ok)throw Error('Realm connection interrupted.');
 const headersAt=performance.now(),raw=await r.text(),bodyAt=performance.now();
 const v=JSON.parse(raw),done=performance.now();
 rtt=done-sent;replyTransfer=bodyAt-headersAt;replyDecode=done-bodyAt;
 serverWork={};
 for(const row of (r.headers.get('Server-Timing')??'').split(',')){
  const m=/^\s*(realm|save|frame)\s*;\s*dur=(\d+(?:\.\d+)?)/.exec(row);
  if(m)serverWork[m[1]]=Number(m[2]);
 }
 return v;
}
function receive(v,a={}){
 if(!v.ok){
  if(v.accessRevoked){net?.close();net=null;mode=null;playLayout();guestRoom=null;travel.reset();$('dialog').close();$('lobby').hidden=false;$('lobbyStatus').textContent=v.error;}
  else if(a.action!=='status')hint(v.error||'Network request failed.');
  return false;
 }
 const sightRuleWasVisible=maySeeSightRule();
 if(v.party)party=v.party;
 if(v.world||v.patch){
  const wasResting=!!me().rest;
  const t=s.time,lives=new Map(Object.values(s.players).map(p=>[p.id,p.life??0]));
  const clearances=new Map(Object.values(s.players).map(p=>[p.id,p.clearanceMove??0]));
  if(v.patch){
   if(v.from!==revision){revision=null;return false;}
   for(const k of v.patch.unset??[])delete s[k];
   for(const [k,vv] of Object.entries(v.patch.set))s[k]=vv;
   const merge=(o,{put,del})=>{Object.assign(o,put);for(const id of del)delete o[id];};
   for(const [k,changes] of Object.entries(v.patch.maps))merge(s[k]??={},changes);
   const hero=s.players[v.role];merge(hero,v.patch.hero);merge(hero.vision,v.patch.vision);if(v.patch.peers)merge(s.players,v.patch.peers);
  }else s=v.world;
  revision=v.revision??null;role=v.role;active=v.active;
  const mark=performance.now();
  const changed=Object.values(s.players).filter(o=>lives.has(o.id)&&lives.get(o.id)!==(o.life??0));
  if(t>s.time||changed.length){history=[];worldPlayback.reset();interpolated.clear();footSplashes.clear();}
  if(changed.some(o=>o.id===me().id))presentNewLife();
  for(const p of Object.values(s.players))if(clearances.has(p.id)&&clearances.get(p.id)!==(p.clearanceMove??0)){
   for(const frame of history)frame.actors.delete(p.id);
   interpolated.delete(p.id);
   if(p===me()){
    travel.reset();localPose={...p};correction=null;clickPrediction=null;strideX=strideY=0;lastVisualStride=null;pan=false;
    guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');
   }
  }
  if(!history.length||history.at(-1).time<s.time){
   if(arrival)averageArrival=.87*averageArrival+.13*Math.min(900,mark-arrival);
   arrival=mark;worldPlayback.sample(s.time,mark);history.push({time:s.time,actors:realmActorSamples(s,cam,me())});
   if(history.length>12)history.shift();
  }
  if(mode==='live'&&me().rest){
   if(!wasResting)travel.reset();
   localPose={...me()};correction=null;clickPrediction=null;strideX=strideY=0;lastVisualStride=null;
  }else if(localPose&&mode==='live'&&!clickPrediction){
   const predicted=travel.replay(s,me());
   const changedFloor=predicted.inside!==localPose.inside||
     Math.abs((predicted.houseHeight??0)-(localPose.houseHeight??0))>.22||
     predicted.houseRamp!==localPose.houseRamp;
   correction=changedFloor?null:realmTravelOffset(localPose,correction,predicted);
   // Stamina, wall contacts and future inputs start from the accepted
   // position. The rendered offset is never replayed as movement.
   localPose=predicted;
   if(changedFloor){strideX=strideY=0;lastVisualStride=null;}
  }
  if(!movingInput()&&clickPrediction&&(me().goal||a.action==='move')){
   clickPrediction.confirmed=true;
   if(!me().goal&&a.action==='move'&&!v.result?.ok)clickPrediction=null;
  }
 }
 if(dialogContext?.which==='gameOptions'&&sightRuleWasVisible!==maySeeSightRule())body();
 if(Array.isArray(v.speech))receiveNearbySpeech(v.speech);
 if(v.socialView){
  s.socialView=v.socialView;socialPeers=v.socialPeers??{};
  const badge=$('friendsMenu'),count=v.socialView.incoming.length;
  badge.textContent=count?'Friends ('+count+' new)':'Friends';badge.hidden=false;
  const mark=JSON.stringify([v.socialView,socialPeers]);
  if(mark!==socialMark){
   socialMark=mark;
   if(dialogContext?.which==='social'){
    const focus=document.activeElement,prior=focus?.closest?.('#body [data-act]')?JSON.stringify({...focus.dataset}):null;
    body();
    if(prior&&focus!==document.activeElement)
     [...$('body').querySelectorAll('[data-act]')].find(b=>JSON.stringify({...b.dataset})===prior)?.focus({preventScroll:true});
   }
  }
 }else if(v.world){
  delete s.socialView;socialPeers={};socialMark='';$('friendsMenu').hidden=true;
 }
 return true;
}
let touchX=0,touchY=0,touchSprint=false;
let padX=0,padY=0,padSprint=false,padCursorMode=false,padCursor=null,padAt=0,padScope=null,padReady=false,padWasPlacing=false,padMovementNeedsCenter=false,padGuardNeedsRelease=false,padOwnsCursor=false;
const realmPad=createRealmGamepad(),padMenus=createRealmPadMenus(),reticle=document.createElement('div');
const padActivityButtons=Object.values(PAD).filter(i=>i<PAD.up);
function yieldPadCursor(event){
 if(event.isTrusted&&!(typeof event.key==='string'&&event.key.startsWith('Gamepad'))){
  padOwnsCursor=false;padCursorMode=false;padCursor=null;reticle.hidden=true;
 }
}
document.addEventListener('pointerdown',yieldPadCursor,true);
canvas.addEventListener('pointermove',yieldPadCursor,true);
document.addEventListener('keydown',yieldPadCursor,true);
reticle.className='realm-gamepad-reticle';reticle.hidden=true;reticle.setAttribute('aria-hidden','true');canvas.parentElement.append(reticle);

function setTouchSprint(on){
 touchSprint=on;
 $('touchSprint').setAttribute('aria-pressed',String(on));
}
const shiftKeys=new Set();
 const movingInput=()=>keys.size||touchX!==0||touchY!==0||padX!==0||padY!==0;
 let resetTouch=()=>{},touchInspect=false;
 function sample(now){
 const ms=Math.max(0,Math.min(60,now-inputClock));inputClock=Math.max(now,inputClock);
 if(!mode||!movingInput()||$('dialog').open||document.hidden||me().hp<=0||me().rest||ms<=0)return;
 const onTouch=touchX!==0||touchY!==0,onPad=!onTouch&&!keys.size&&(padX!==0||padY!==0);
 if(cam.fp&&!onPad&&document.pointerLockElement!==canvas)return;
 const u=onTouch?touchX:onPad?padX:Number(keys.has('d'))-Number(keys.has('a'));
 const v=onTouch?touchY:onPad?padY:Number(keys.has('s'))-Number(keys.has('w'));
 const analog=onTouch||onPad,touchDirection=analog&&drawingRelief&&!cam.fp?screenShift3d(cam,u,v):null;
 const [x,y]=touchDirection?[touchDirection.x,touchDirection.y]:cam.fp?perspectiveAxes(u,v,cam.fp.yaw):keyboardWorldAxes(u,v,drawingRelief);
 const direction=realmMotionVector(x,y);if(!direction)return;
 const travelMs=analog?ms*Math.min(1,Math.hypot(u,v)):ms;
 const run=analog?((onTouch?touchSprint:padSprint)&&(mode==='solo'||s.autoSprintVersion===1)?'auto':false):shiftKeys.size>0&&(mode==='solo'||s.sprintVersion===1);
 if(mode==='solo'){
  const p=me(),ox=p.x,oy=p.y;p.goal=null;replayRealmMotion(s,p,[[...direction,travelMs,run]]);
  if(onTouch)touchHeading=touchTravelBearing(touchHeading,p.x-ox,p.y-oy);
  snapPanOnMove(ox,oy,p);return;
 }
 if(clickPrediction){localPose={...clickPrediction};clickPrediction=null;correction=null;}
 localPose??={...me()};
 const accepted=travel.buffer(...direction,travelMs,run);if(!accepted)return;
 localPose.specialPicks=me().specialPicks;localPose.lastHurt=me().lastHurt;localPose.armor=me().armor;localPose.gearEquipped=me().gearEquipped;localPose.gearItems=me().gearItems;localPose.stats=me().stats;localPose.buffs=me().buffs;localPose.guardHeld=guardKey&&me().stamina>0;
 const ox=localPose.x,oy=localPose.y;
 replayRealmMotion(s,localPose,[[...direction,accepted,run]]);
 const dx=localPose.x-ox,dy=localPose.y-oy,step=Math.hypot(dx,dy);
 if(onTouch)touchHeading=touchTravelBearing(touchHeading,dx,dy);
 if(step>1e-6){
  strideX+=dx;strideY+=dy;lastVisualStride={x:dx/step,y:dy/step,at:now};
 }
 snapPanOnMove(ox,oy,localPose);
}
function snapPanOnMove(ox,oy,pose){
 if(!pan||Math.hypot(pose.x-ox,pose.y-oy)<1e-6)return;
 // Reattach to real movement, not a locked key, a server correction or a
 // bump against an impassable wall. Aim is recalculated on the new view.
 pan=false;drag=null;cam.x=pose.x;cam.y=pose.y;
 if(drawingRelief)cam.h3=reliefCenter(s,cam,pose);
}
function updateMouseAim(e){
 if(cam.fp)return;
 if(e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents){releaseTouchFacing();pointer={x:e.clientX,y:e.clientY};}
}
function canvasPoint(e){
 const box=canvas.getBoundingClientRect();
 return {x:(e.x-box.left)*cam.w/Math.max(1,box.width),y:(e.y-box.top)*cam.h/Math.max(1,box.height)};
}
function aimHero(hero,relief=drawingRelief){
 if(cam.fp)return [Math.cos(cam.fp.yaw),Math.sin(cam.fp.yaw)];
 if(touchOwnsFacing)return touchFacingBearing(touchHeading,touchStrike?.aim,me().combatCue,s.time,localAim);
 if(mode&&!document.hidden&&!$('dialog').open&&me().hp>0&&pointer&&!drag?.travel){
  const {x,y}=canvasPoint(pointer);
  if(x>=0&&y>=0&&x<=cam.w&&y<=cam.h){
   const dir=pointerWorldAim(cam,hero,relief?realmVisualHeight(s,hero,.56):0,x,y,relief);
   if(dir)localAim=dir;
  }
 }
 return localAim;
}
function pendingAim(){
 const p=me();
 const aim=touchOwnsFacing?aimHero(p):localAim;
 if(!aim||p.hp<=0)return null;
 return !p.mouseFacing||Math.hypot(aim[0]-p.aimX,aim[1]-p.aimY)>.025?aim:null;
}
function blockInput(source,on){
 if(on&&(!mode||$('dialog').open||s.combatRules!==2||me().hp<=0))return;
 if(on)guardInputs.add(source);else guardInputs.delete(source);
 const held=guardInputs.size>0;
 if(held===guardKey)return;
 guardKey=held;
 $('block').setAttribute('aria-pressed',String(held));
 if(mode)action({action:'guard',held},!held).then(ok=>{
  if(!ok&&held&&guardKey){guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');}
 });
}
function stopMotion(){
 if(movingInput()){sample(performance.now());if(mode==='live')travel.stop();}
 if(mode==='solo')stopRealmStride(me());
 shiftKeys.clear();resetTouch();keys.clear();padX=padY=0;inputClock=performance.now();
 blockInput('key',false);blockInput('mouse',false);blockInput('button',false);blockInput('gamepad',false);drag=null;
}
function presentNewLife(){
 releaseTouchFacing();
 setTouchSprint(false);padOwnsCursor=false;padSprint=false;padCursorMode=false;padCursor=null;
 const p=me();
 localPose={...p};correction=null;strideX=strideY=0;lastVisualStride=null;clickPrediction=null;pan=false;drag=null;
 selected=null;placing=null;army=null;interpolated.delete(p.id);
 // Do not reconcile movement or a buffered swing from the previous body.
 travel.reset();combatPresentation.clear();shiftKeys.clear();keys.clear();resetTouch();
 guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');
 cam.x=p.x;cam.y=p.y;if(drawingRelief)cam.h3=reliefCenter(s,cam,p);
}
function action(a,quiet=false){
 if(!mode){if(!quiet)hint('Start or continue a realm first.');return Promise.resolve(false);}
 return (async()=>{
  let feedback=null,strike=null;
  try{
   let res;
   if(mode==='solo'){
    enableDirector(s);
    setRealmFacing(me(),a.aim??aimHero(me()));
    if(a.action==='partyStock')res=realmEditStock(s,role,a);
    else if(a.action==='realmOptions')res=setRealmOptions(s,a.settings);
    else if(a.action==='partyGhost'){me().ghost=!me().ghost;res={ok:true,message:me().ghost?'Ghost mode enabled.':'Ghost mode disabled.'};}
    else if(a.action==='partyEvent'&&a.mode==='direct')res=realmCustomEvent(s,me(),a.kind,a.town,a.rival);
    else if(['chat','speak','parley','dmMode'].includes(a.action))res={ok:false,message:'Use the conversation choices in a local realm.'};
    else res=applyRealm(s,role,a);
    if(a.action==='succession'&&res?.ok)presentNewLife();
   }
   else{
    const mark=performance.now();
    sample(mark);
    const aim=a.aim??aimHero(localPose??interpolated.get(me().id)??me());
    if(aim)a={...a,aim};
    if(!me().rest&&(['attack','spell'].includes(a.action)||a.action==='ability'&&a.stat==='strength')){
     if(combatPresentation.busy())return false;
     const p=me(),actor={...p,...(localPose?{x:localPose.x,y:localPose.y,aimX:localPose.aimX??p.aimX,aimY:localPose.aimY??p.aimY,face:localPose.face??p.face,inside:localPose.inside,houseHeight:localPose.houseHeight}:{}),guardHeld:guardKey};
     setRealmFacing(actor,aim);
     const cue=previewCombatCue(s,actor,a,s.time+Math.min(.36,Math.max(0,mark-arrival)*.001)*REALM_PLAY_RATE);
     feedback=combatPresentation.begin(cue,mark);
     if(touchOwnsFacing&&feedback!=null&&['melee','ranged','magic'].includes(cue?.kind))
      touchStrike=strike={aim:[cue.x,cue.y]};
    }
    if(a.action==='move'&&!movingInput()&&!me().rest){
     const visual=interpolated.get(me().id)??me();
     clickPrediction={...me(),...visual,x:visual.x,y:visual.y,goal:{x:a.x,y:a.y},confirmed:false};
    }
    const v=await net?.send(a,true);if(!v?.ok){combatPresentation.settle(feedback,false);return false;}res=v.result??{ok:true};
    combatPresentation.settle(feedback,res.ok,me().combatCue);
   }
   if(!quiet&&res?.message){
    hint(res.message);
    if(scripted()&&dialogContext){dialogContext.line=res.message;dialogContext.error=!res.ok;body();}
   }
   if(mode==='solo'&&res?.ok&&!['stop','move','guard','keepSpeak'].includes(a.action)&&$('dialog').open)put(KEY,s);
   return !!res?.ok;
  }catch{combatPresentation.settle(feedback,false);if(!quiet)hint(mode==='solo'?'The local action could not be completed.':'Could not reach the realm. Your confirmed progress is still on the server.');return false;}
  finally{if(strike&&touchStrike===strike)touchStrike=null;}
 })();
}
async function refreshBackupStatus(){
 if(!ON_HOST||connectionBusy||dialogContext?.which!=='connections')return;
 const pane=dialogContext;
 try{
  const r=await fetch('/api/local-settings',{cache:'no-store',signal:AbortSignal.timeout(5000)}),v=await r.json();
  if(!r.ok||!v.ok)throw Error(v.error);
  connectionStatus=v;connectionError='';
 }catch{connectionError='Could not read host settings. Your local saves are still available.';}
 if(dialogContext!==pane||pane.which!=='connections')return;
 // Do not destroy a draft form while an upload is finishing.
 const draft=$('githubBackupForm');
 if(draft?.elements.token.value||draft&&draft.elements.repository.value!==draft.elements.repository.defaultValue||
    $('transferStageForm')?.elements.file.files.length||$('transferStageForm')?.elements.fingerprint.value){
  if($('backupResult'))$('backupResult').textContent=backupReadout();
  return;
 }
 body();
 if(connectionStatus?.saving)setTimeout(refreshBackupStatus,1800);
}
function backupReadout(){
 const v=connectionStatus;
 if(connectionError)return connectionError;
 if(!v)return 'Checking backup settings…';
 if(v.saving)return 'Uploading checkpoints…';
 if(!v.configured)return 'Not connected. Saves stay local.';
 if(!v.last)return 'Connected. Choose Back up now to check the first upload.';
 return v.last.ok?'Last backup: '+new Date(v.last.at).toLocaleString()+' · '+v.last.written+' uploaded, '+v.last.unchanged+' unchanged.':v.last.message;
}
async function localSettings(path,payload){
 const pane=dialogContext;
 if(connectionBusy||!ON_HOST||pane?.which!=='connections')return;
 connectionBusy=true;pane.line='';body();
 try{
  const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(17000)}),v=await r.json();
  if(!r.ok||!v.ok)throw Error(v.error??'The game could not finish the request.');
  if(path==='/api/local-settings')connectionStatus=v;
  pane.transferCode=v.code??pane.transferCode;
  pane.line=v.code?(v.kind==='world'?'World':'Hero')+' transfer ready. Give the player the private code below.':
   payload.action==='connect'?'Private repository connected. Choose Back up now to verify the upload.':
   payload.action==='disconnect'?'Backups disconnected. Existing local and GitHub saves were not deleted.':'Backup started. Keep the host open until it finishes.';
  pane.error=false;connectionError='';
 }catch(err){pane.line=err.name==='TimeoutError'?'The request timed out. Check the connection status before retrying.':err.message;pane.error=true;}
 finally{
  connectionBusy=false;
  if(dialogContext===pane){body();if(connectionStatus?.saving)setTimeout(refreshBackupStatus,1200);}
 }
}
function connectionsPanel(){
 if(OFFLINE)return '<h3>Browser solo play</h3><p>This browser keeps your solo save. Export or import it from the title screen.</p><p>This preview does not host multiplayer or connect to GitHub backups.</p>';
 if(!ON_HOST)return '<p>Only the person running the game on this PC can change GitHub settings or stage incoming transfers. On the host PC, open the localhost game address.</p>';
 const v=connectionStatus,d=connectionBusy?' disabled':'';
 return '<h3>Private GitHub backups</h3><p>Back up realms created with <b>Host a local realm</b>. This is an optional one-way backup, not a restore or a sync between players. Browser-only solo saves are separate.</p>'+
  '<details><summary>First time using GitHub?</summary><ol><li><a href="https://github.com/new" target="_blank" rel="noopener noreferrer">Create a repository</a>. Choose <b>Private</b>, enable <b>Add README</b>, and copy its web address.</li>'+
  '<li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Create a fine-grained token</a>. Select only that repository, give <b>Contents</b> Read and write access, and set an expiration.</li>'+
  '<li>Paste the address and token below. After connecting, choose <b>Back up now</b> to test an upload. Keep the token private.</li></ol></details>'+
  '<p id="backupResult" class="dim" role="status">'+esc(backupReadout())+'</p>'+
  '<form id="githubBackupForm" class="connection-form" autocomplete="off"><fieldset'+d+'><legend>Connect or replace GitHub credentials</legend>'+
  '<label>Private repository <input name="repository" required maxlength="220" placeholder="https://github.com/you/realm-saves" value="'+esc(v?.repository??'')+'"></label>'+
  '<label>Access token <input name="token" type="password" required autocomplete="new-password" maxlength="512"></label>'+
  '<button class="prim" type="submit">Connect private repository</button></fieldset></form>'+
  '<p class="dim">The token is stored on the host PC, not in your browser save or transfers. Backups run every 10 minutes while the host is open.</p>'+
  (v?.configured?'<button data-act="backupSync"'+(v.saving||connectionBusy?' disabled':'')+'>Back up now</button> <button data-act="backupDisconnect"'+(v.saving||connectionBusy?' disabled':'')+'>Disconnect GitHub</button> ':'')+
  button('Refresh status',{act:'backupRefresh'})+
  '<hr><h3>Multiplayer transfers</h3><p>Verify the sender fingerprint with someone you trust. Choose the signed hero or charted-world file they sent, then send them the resulting private code to use with your invite.</p>'+
  '<form id="transferStageForm" class="connection-form"><fieldset'+d+'><legend>Prepare an incoming transfer</legend><label>Signed transfer <input name="file" type="file" accept=".json,application/json" required></label>'+
  '<label>Verified sender fingerprint <input name="fingerprint" required pattern="[a-f0-9A-F]{64}" maxlength="64" spellcheck="false"></label><button type="submit">Prepare transfer</button></fieldset></form>'+
  (dialogContext.transferCode?'<p><label>Private transfer code <input readonly value="'+esc(dialogContext.transferCode)+'"></label></p>':'');
}
let hubResult=null;
async function fetchHub(force=false){
 if(!SELF||!mode||role!==2||!s.director?.hub?.enabled||catalogBusy||!force&&document.hidden)return;
 const world=s,k=key,saveMode=mode;
 if(mode==='live'&&!k)return;
 catalogBusy=true;hubResult=null;if(['party','connections'].includes(dialogContext?.which))body();
 try{
  const client=mode==='solo';
  const r=await fetch(client?'/api/local-hub':'/api/campaign-source',{method:'POST',credentials:'same-origin',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:JSON.stringify(client?{optIn:true}:{key:k,force}),signal:AbortSignal.timeout(9500)});
  const a=await r.json();if(k!==key||saveMode!==mode||client&&s!==world)return;
  if(!s.director?.hub?.enabled)return;
  if(client&&a.ok){
   const pack=validateHubQuests(a.pack);
   if(!pack)throw Error('Malformed quest pack.');
   const h=s.director.hub,changed=JSON.stringify(h.pack)!==JSON.stringify(pack);h.pack=pack;
   if(changed)h.importedAt=Date.now();
   delete h.error;
   if(a.catalog||a.conversations)s.director.catalog={...s.director.catalog,...a.catalog,...(a.conversations?{conversations:a.conversations}:{})};
   put(KEY,s);
  }
  hubResult=a.ok?{ok:!a.error,message:a.error??'Quest pack checked.'}:{ok:false,message:a.error??'Could not check the Ashen Hub.'};
  if(force)hint(hubResult.message);
 }catch{
  hubResult={ok:false,message:'The Ashen Hub is unreachable. Your previous quests are unchanged.'};
  if(force)hint(hubResult.message);
 }finally{catalogBusy=false;if(['party','connections'].includes(dialogContext?.which))body();}
}
async function hubPreference(enabled){
 if(!SELF||!mode||role!==2)return;
 let ok;
 if(mode==='solo'){
  (s.director.hub??={}).enabled=enabled;put(KEY,s);ok=true;
 }else ok=await action({action:'hubPreference',enabled},true);
 if(!ok){hint('Could not save the host’s Hub setting.');return;}
 hubResult=null;body();if(enabled)await fetchHub(true);
}
function hubSettings(){
 const h=s.director?.hub??{},pack=h.pack;
 const status=catalogBusy?'Checking GitHub…':typeof h.error==='string'&&h.enabled?h.error:hubResult?.message??'';
 return '<hr><h3>Public Ashen Hub</h3><p>Opt in to pull new quests and compatible campaign content from the public GitHub hub. No save data is sent and no programs are downloaded. Accepted and offered quests stay in your journal.</p>'+
  '<p><b>'+ (h.enabled?'Automatic checks on':'Automatic checks off')+'</b>'+
  (pack?' · '+pack.quests.length+' downloaded quests · '+esc(pack.revision):' · No pack downloaded yet')+'</p>'+
  button(h.enabled?'Turn off Ashen Hub':'Enable Ashen Hub updates',{act:'hubSetting',enabled:h.enabled?'no':'yes'})+' '+
  (h.enabled?'<button data-act="hubSync"'+(catalogBusy?' disabled':'')+'>Pull updated quests now</button>':'')+
  (status?'<p class="dim" role="status">'+esc(status)+'</p>':'')+
  '<p><a href="'+ASHEN_REPOSITORY+'/tree/main/campaign/hub" target="_blank" rel="noopener noreferrer">View the public quest catalog</a></p>';
}
async function fetchCatalog(){
 if(SELF)return fetchHub();
 if(mode!=='live'||role!==2||!key||catalogBusy||document.hidden)return;
 catalogBusy=true;const k=key;
 try{
  const r=await fetch('/api/campaign-source',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({key:k}),signal:AbortSignal.timeout(9000)});
  const a=await r.json();if(k!==key)return;
  catalogLine=a.ok?'GitHub story pack '+a.revision:'Kept existing rules · '+(a.stale?'GitHub last known '+a.stale:a.error??'GitHub unavailable');
 }catch{catalogLine='Kept existing rules · GitHub could not be reached';}finally{catalogBusy=false;}
}
if(!OFFLINE)setInterval(fetchCatalog,180000);
function begin(){
 impacts.reset(s.impactSerial??0);contactUntil=0;
 enableDirector(s,{combat:true});
 if(mode==='solo'){sealRealmAppearances(s);enableRoyalRealms(s);enableDynasty(s);s.localDialogue=true;s.director.radioMode='local';enableSlowerClock(s);enableLivingFrontier(s);enableOceanCycle(s);enableHostileFrontier(s);enableGoblinBands(s);enableSteadyWater(s,true,true,true,true,true);enableFullerWater(s);enableDoubledWater(s);enableRetribution(s);enableBountifulResources(s);enableCargoLimits(s);reveal(s,me());}
 if(SELF&&mode==='solo')setTimeout(fetchCatalog,850);
 if(innerWidth<=720&&cam.f<.75)cam.f=.75;
 releaseTouchFacing();setTouchSprint(false);padOwnsCursor=false;padSprint=false;padCursorMode=false;padCursor=null;$('lobby').hidden=true;playLayout();interpolated.clear();footSplashes.clear();history=[];arrival=0;averageArrival=SELF?90:145;worldPlayback.reset();travel.reset();combatPresentation.clear();inputClock=performance.now();clickPrediction=null;localPose={...me()};correction=null;strideX=strideY=0;lastVisualStride=null;pan=false;pointer=null;localAim=null;gatherPending=false;guardInputs.clear();guardKey=false;$('block').setAttribute('aria-pressed','false');
 cam.x=me().x;cam.y=me().y;cam.f=.64;keys.clear();selected=null;placing=null;army=null;
 canvas.focus({preventScroll:true});hud(true);
}
async function live(code,create=false,join=null,appearance=null){
 if(OFFLINE||busy)return;busy=true;guestRoom=null;party={};createdPartyLink='';revision=null;$('lobbyStatus').textContent='Connecting…';
 try{
  const v=await request(join??(create?{action:'create',appearance,...(SELF&&get(OPTIONS_KEY)?{options:get(OPTIONS_KEY)}:{})}:{key:code,action:'status'}));
  if(!v.ok){$('lobbyStatus').textContent=v.error??'Could not connect.';return;}
  receive(v);mode='live';guestRoom=role>=3?join?.room:null;key=v.key??code;invite=v.invite??(get(LIVE)?.key===key?get(LIVE).invite:null);
  if(guestRoom){
   removePartyFragment();
   const rooms=(get(LIVE+'-guest')??[]).filter(r=>r.room!==guestRoom);
   put(LIVE+'-guest',[{room:guestRoom,seed:s.seed},...rooms].slice(0,12));$('otherSaves').hidden=false;
  }else{
   const previous=get(LIVE),archive=(get(ARCHIVE)??[]).filter(r=>r.key!==key&&r.key!==previous?.key);
   if(previous?.key&&previous.key!==key)archive.unshift(previous);
   put(ARCHIVE,archive.slice(0,20));$('otherSaves').hidden=!(archive.length||get(LIVE+'-guest')?.length);
   put(LIVE,{key,invite,seed:s.seed,gen:s.settlementGen??1});put(KEY+'-last','live');$('resume').hidden=false;
  }
  begin();
  net?.close();
  net=createRealmTransport({request,apply:receive,motion:travel,canPoll:()=>!document.hidden,inCombat:()=>combatPresentation.busy()||combatIsHot(s,role),getAim:pendingAim,hasPeers:()=>active.some(r=>r!==role),getRtt:()=>rtt,local:SELF});
  net.start(key);setTimeout(fetchCatalog,1800);
  if(create)open('room');else if(join?.action==='partyJoin')hint(v.result?.message??'Joined the campaign.');
 }catch{$('lobbyStatus').textContent='The realm service is unavailable.';}
 finally{busy=false;}
}
function removePartyFragment(){if(readPartyInvite(location.hash))window.history.replaceState(null,'',location.pathname+location.search);$('partyJoin').hidden=true;}
$('live').onclick=async e=>{
 if(mode||busy||OFFLINE||characterCreator.open)return;
 const appearance=await characterCreator.choose({kind:'host',trigger:e.currentTarget});
 if(appearance)return live(null,true,null,appearance);
};
$('solo').onclick=async e=>{
 if(mode||busy||characterCreator.open)return;
 if(get(KEY)&&!confirm('Start fresh and replace the solo save in this browser?'))return;
 const appearance=await characterCreator.choose({kind:'solo',trigger:e.currentTarget});
 if(!appearance)return;
 mode='solo';role=2;s=createRealm(seed(),CURRENT_REALM_GEN,appearance);s.biomeEcology=1;enableDirector(s).radioMode='local';
 const next=get(OPTIONS_KEY);if(next&&setRealmOptions(s,next).ok)applyRealmCreationOptions(s);
 put(KEY,s);put(KEY+'-last',mode);$('resume').hidden=false;begin();
};
$('resume').onclick=()=>{
 const a=get(KEY),b=OFFLINE?null:get(LIVE);
 if(b&&(!a||get(KEY+'-last')==='live'))return live(b.key);
 if(a){mode='solo';role=2;s=a;begin();}
};
let talkSession=null,talkPingAfter=0;
function endTalk(){
 const id=talkSession;talkSession=null;
 if(id&&mode)void action({action:'endSpeak',id},true);
}
const pageTrail=[];
const layoutEditor=installLayoutEditor({
 viewport:canvas.parentElement,dialog:$('dialog'),
 targets:[
  [$('heroHud'),'hero','hero status'],[document.querySelector('.world-readout'),'world','world status'],
  [document.querySelector('.action-wrap'),'abilities','action bar'],[document.querySelector('.zoom-tools'),'zoom','zoom controls'],
  [document.querySelector('.combat-tools'),'actions','combat controls'],[document.querySelector('.shell-actions'),'toolbar','toolbar'],
  [$('gameMenu'),'field','Field Menu'],[$('dialog'),'dialog','menu']
 ],
 toggles:[$('layoutToggle'),$('layoutMenu'),$('layoutSheet')],reset:$('layoutReset'),
 canEdit:()=>!!mode&&dialogContext?.which!=='fallen',
 onToggle(on){
  if(on){
   if(document.pointerLockElement===canvas)document.exitPointerLock?.();
   stopMotion();reticle.hidden=true;
   hint('Layout unlocked. Drag ✥ handles. Controller: LB/RB or L1/R1 to select, left stick to move, A/✕ to lock.');
  }else{
   padMovementNeedsCenter=true;padGuardNeedsRelease=true;
   if(mode)hint('Interface layout locked.');
  }
 }
});
for(const type of ['pointerdown','click'])document.addEventListener(type,e=>{
 if(layoutEditor.active()&&e.target.closest?.('.zoom-tools button,.combat-tools button,.ability-bar button:not(.layout-grip)')&&!e.target.closest('.layout-grip')){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
function interactiveMenu(open=false,focus=false){
 $('gameMenu').hidden=!open;$('openMenu').setAttribute('aria-expanded',String(open));
 if(open){stopMotion();const first=[...$('gameMenu').querySelectorAll('button')].find(b=>!b.disabled&&b.offsetParent);first?.focus({preventScroll:true});}
 else if(focus)$('openMenu').focus({preventScroll:true});
}
function playLayout(){
 document.body.dataset.playing=String(!!mode);layoutEditor.sync();
 overheadSpeech.clear();heardSpeech.clear();if(mode==='solo')soloSpeechRoom++;
 if(mode!=='live')$('friendsMenu').hidden=true;else $('friendsMenu').hidden=!s.socialView;
 if(!mode){layoutEditor.lock();interactiveMenu();}
}
$('openMenu').onclick=()=>interactiveMenu($('gameMenu').hidden);
$('menuClose').onclick=()=>interactiveMenu(false,true);
 $('unstuck').onclick=async()=>{
  if(!mode||layoutEditor.active())return;
  const b=$('unstuck');b.disabled=true;
  try{if(await action({action:'unstuck'}))interactiveMenu(false,true);}
  finally{b.disabled=false;}
 };
$('friendsMenu').onclick=()=>{if(mode==='live')open('social');};
// Keep the family view available on keyboard, touch, and the existing gamepad menu.
const carryMenu=document.createElement('button');
carryMenu.type='button';carryMenu.id='corpseCarryMenu';carryMenu.textContent='Put down body';carryMenu.hidden=true;
$('pack').after(carryMenu);
carryMenu.onclick=async()=>{if(await action({action:'dropCorpse'}))interactiveMenu(false,true);};
const familyMenu=document.createElement('button');
familyMenu.type='button';familyMenu.id='familyTree';familyMenu.textContent='Family tree';
$('quests').after(familyMenu);
familyMenu.onclick=()=>{if(mode)open('familyTree');};
function openTalk(){
 if(!mode)return;
 if(mode==='live'&&!SELF){hint('Talk is available on the dedicated host.');return;}
 open('talk');clearTalkDraft();renderHeardNearby();
 $('talkInput')?.focus({preventScroll:true});
}
$('talk').onclick=openTalk;
document.addEventListener('pointerdown',e=>{
 if(!layoutEditor.active()&&!$('gameMenu').hidden&&!e.target.closest('#gameMenu,#openMenu,#layoutToggle')){
  if(e.target===canvas){e.preventDefault();e.stopImmediatePropagation();}
  interactiveMenu();
 }
},true);
$('fullscreen').onclick=async()=>{
 interactiveMenu();
 const entering=screenSettings.current().mode!=='fullscreen'&&document.documentElement.dataset.viewportFit!=='true';
 if(document.documentElement.dataset.viewportFit==='true'){
  delete document.documentElement.dataset.viewportFit;
  $('fullscreen').setAttribute('aria-label','Enter fullscreen');
  return;
 }
 const result=await screenSettings.apply({...screenSettings.current(),mode:entering?'fullscreen':screenSettings.normalLayout()});
 if(!result.ok&&entering){
  document.documentElement.dataset.viewportFit='true';
  $('fullscreen').setAttribute('aria-label','Exit expanded view');
  hint('Browser fullscreen unavailable. Using the full browser window.');
 }else if(!result.ok)hint(result.message);
 screenSettings.resize(cam);
};
document.addEventListener('fullscreenchange',()=>$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen'));
$('menuBack').onclick=()=>{
 const previous=pageTrail.pop();if(previous==='menu'){$('dialog').close();interactiveMenu(true);return;}
 if(previous)open(previous.which,previous.context,true,previous);
};
function open(which,context=null,back=false,restore=null){
 if(cam.fp&&document.pointerLockElement===canvas)document.exitPointerLock?.();
 if(which==='fallen')layoutEditor.lock();
 if(which!=='resident'||context!==talkSession)endTalk();
 const modal=$('dialog').open,fromMenu=!$('gameMenu').hidden;
 if(!back){
  if(!modal){pageTrail.length=0;if(fromMenu)pageTrail.push('menu');}
  else if(dialogContext?.which!==which||dialogContext?.context!==context)pageTrail.push(dialogContext);
 }
 interactiveMenu();stopMotion();dialogContext=restore??{which,context};
 $('menuBack').hidden=which==='fallen'||!pageTrail.length;
 $('close').hidden=which==='fallen';
 $('dialog').scrollTop=0;
 if(!$('dialog').open)$('dialog').showModal();
 body();layoutEditor.syncDialog();
 if(which==='connections')void refreshBackupStatus();
}
$('close').onclick=()=>$('dialog').close();
$('dialog').addEventListener('cancel',e=>{if(layoutEditor.active()){e.preventDefault();layoutEditor.lock();}else if(dialogContext?.which==='fallen')e.preventDefault();});
$('dialog').addEventListener('close',()=>{if($('dialog').open)return;clearTalkDraft();endTalk();dialogContext=null;canvas.focus({preventScroll:true});});
function commands(){
 for(const el of document.querySelectorAll('[data-kind]'))el.setAttribute('aria-pressed',el.dataset.kind===army?'true':'false');
 for(const el of document.querySelectorAll('[data-order]'))el.disabled=!army;
}
function chooseArmy(k){if(mode){army=k===army?null:k;commands();}}
async function order(o){if(!army)return;const k=army;army=null;commands();if(await action({action:'order',kind:k,order:o}))hint(display(k)+': '+o+'.');}
for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>chooseArmy(b.dataset.kind);
for(const b of document.querySelectorAll('[data-order]'))b.onclick=()=>order(b.dataset.order);
$('help').onclick=()=>open('radio');
const releaseNotices=installReleaseNotices({onOpen:()=>open('releaseNotes')});
$('recentChanges').onclick=()=>open('releaseNotes');
for(const id of ['pack','spellbook','special','quests','ledger','room','chronicle'])$(id).onclick=()=>open(id);
$('options').onclick=()=>open('settings');
$('build').onclick=()=>mode?open('build'):hint('Start or continue a realm first.');
const terrainHeightPlan=Object.freeze({heightOnly:true});
let terrainHeightsOn=false;
$('nearbyHeights').onclick=()=>{
 if(!mode||layoutEditor.active())return;
 terrainHeightsOn=!terrainHeightsOn;
 $('nearbyHeights').setAttribute('aria-pressed',String(terrainHeightsOn));
 $('nearbyHeights').textContent='Nearby terrain height: '+(terrainHeightsOn?'On':'Off');
 interactiveMenu(false,true);
 hint(terrainHeightsOn?(cam.scale<12?'Terrain heights on. Zoom in to see the labels.':'Nearby terrain heights on.'):'Nearby terrain heights off.');
};
$('interact').onclick=()=>placing?.type==='marketZone'||!selected?interact():useSelected();
$('attack').onclick=()=>{interactiveMenu();attack();};
$('interior').onclick=()=>{const b=visualRoom();if(b)open('building',b.id);};
function requestLookLock(){
 if(document.pointerLockElement===canvas)return;
 const fail=()=>{if(cam.fp)hint('The browser did not lock the mouse. Click the view to try again.');};
 if(!canvas.requestPointerLock){fail();return;}
 try{const result=canvas.requestPointerLock();if(result?.catch)result.catch(fail);}catch{fail();}
}
function changePerspective(enable,lock=true){
 if(!!cam.fp===enable||enable&&(viewStyle!=='relief'||!firstUnlocked||!mode))return false;
 stopMotion();releaseTouchFacing();pan=false;drag=null;pointer=null;localAim=null;
 if(enable){
  const p=localPose??me(),yaw=Math.atan2(p.aimY??0,p.aimX??p.face??1);
  cam.fp={yaw,pitch:-.12,fov:Math.PI/3};
  cam.x=p.x;cam.y=p.y;cam.h3=realmVisualHeight(s,p,.80);
  if(lock)requestLookLock();
 }else{
  delete cam.fp;
  if(document.pointerLockElement===canvas)document.exitPointerLock?.();
 }
 return true;
}
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===canvas;
 canvas.dataset.mouseLocked=String(locked);
 if(!cam.fp)return;
 if(!locked){
  stopMotion();
  if(mode&&!$('dialog').open)hint('Mouse free. Click the view to lock again, or press V to return.');
 }else canvas.focus({preventScroll:true});
});
document.addEventListener('mousemove',e=>{
 if(!cam.fp||document.pointerLockElement!==canvas||$('dialog').open)return;
 if(!Number.isFinite(e.movementX)||!Number.isFinite(e.movementY))return;
 if(movingInput())sample(performance.now());
 const old=cam.fp;
 old.yaw=(old.yaw+e.movementX*.00245)%(2*Math.PI);
 old.pitch=Math.max(-1.42,Math.min(1.42,old.pitch-e.movementY*.00212));
 const aim=[Math.cos(old.yaw),Math.sin(old.yaw)];
 if(mode==='solo')setRealmFacing(me(),aim);else if(localPose)setRealmFacing(localPose,aim);
 localAim=aim;
 if(placing)cursor=screen(e);
});
function zoom(dir){if(movingInput())sample(performance.now());
 if(cam.fp){cam.fp.fov=Math.max(.66,Math.min(1.39,cam.fp.fov-dir*.045));return;}
 cam.f=Math.min(1,Math.max(0,cam.f+dir*.046));}
$('zoomOut').onclick=()=>zoom(-1);$('zoomIn').onclick=()=>zoom(1);
canvas.addEventListener('wheel',e=>{e.preventDefault();if(layoutEditor.active())return;zoom(Math.sign(-e.deltaY));},{passive:false});
function screen(e){
 if(cam.fp){
  const px=cam.w*.5,py=cam.h*.5,eye={...me(),...interpolated.get(me().id)};
  const plane=eye.inside?realmVisualHeight(s,eye):null;
  return {...reliefUnproject(s,cam,px,py,plane),px,py};
 }
 const {x:px,y:py}=canvasPoint({x:e.clientX,y:e.clientY});
 if(drawingRelief){
  const eye={...me(),...interpolated.get(me().id)};
  return {...reliefUnproject(s,cam,px,py,houseLevel(eye)?realmVisualHeight(s,eye):null),px,py};
 }
 return {x:(px-cam.w/2)/cam.scale+cam.x,y:(py-cam.h/2)/cam.scale+cam.y};}
function mapPoint(x,y,rise=.045){
 return drawingRelief?reliefProject(cam,x,y,reliefHeight(s,x,y)+rise):{x:(x-cam.x)*cam.scale+cam.w/2,y:(y-cam.y)*cam.scale+cam.h/2};
}
function targetAt(pt){
 const x=Math.floor(pt.x),y=Math.floor(pt.y);
 if(!fogShown(cam.mist,x+.5,y+.5,2))return null;
 const eye={...me(),...interpolated.get(me().id)},authed=x=>{
  const house=x.inside&&s.buildings[x.inside];
  return matchingHouseFloor(eye,x)&&(!houseSpec(s,house)||eye.inside===house.id||distance(eye,house)<=house.radius+1.15&&cam.scale>=12);
 };
 const bed=s.retribution?heroBed(s,eye):null;
 const candidates=[
  ...(bed?[{...bed,sel:'bed',label:'Bed',r:.32}]:[]),
  ...Object.values(s.players).filter(x=>x.role!==role&&!x.ghost&&!x.offline&&authed(x)).map(x=>({...x,sel:'partner',label:x.name??'Host',r:.47})),
  ...Object.values(s.foes).filter(x=>!x.dead&&authed(x)).map(x=>({...x,sel:'enemy',label:x.creature,r:.56})),
  ...Object.values(s.people).filter(x=>!x.bed&&x.hp>0&&authed(x)).map(x=>({...x,sel:'person',label:x.name,r:.47})),
  ...Object.values(s.drops).filter(x=>corpseOnGround(x)&&authed(x)).map(x=>({...x,sel:x.corpse?'corpse':'drop',label:x.corpse?x.corpse.name+' · remains':'Dropped supplies',r:x.corpse?(x.corpse.shape==='ooze'?.48:.68):.4})),
  ...bodyCartViews(s,interpolated).filter(authed).map(x=>({...x,sel:'bodyCart',label:'Handcart',r:.77})),
  ...Object.values(s.ballistae).filter(authed).map(x=>({...x,sel:'ballista',label:'Mini-ballista',r:.5})),
  ...(s.retribution?Object.values(s.roadJobs??{}).map(j=>workSite(s,j.id)).filter(Boolean).map(j=>({...j,sel:'project',r:.60})):[]),
  ...Object.values(s.construction??{}).map(x=>({...x,sel:'project',label:display(x.type)+' site',r:x.radius+.18})),
  ...Object.values(s.buildings).filter(b=>b.hp>0&&(b.type==='flag'||b.type==='well')&&authed(b)).map(b=>({...b,sel:'building',label:display(b.type),r:b.radius+.2}))
 ];
 for(const b of Object.values(s.buildings))if(b.type!=='flag'&&b.type!=='well'&&b.hp>0&&!houseLevel(eye)){const d=doorPoint(b);candidates.push({...d,id:b.id,sel:'door',label:display(b.type)+' door',r:.65});}
 const q=sitesFor(s,...chunkAt(pt.x,pt.y));if(q&&!s.directed)candidates.push({...q,sel:'site',label:q.name,r:2.45});
 const nodes=new Set();
 function nodeCandidate(u,v,base=false){
  const id=cellKey(u,v);
  if(nodes.has(id)||!explored(eye,u,v))return;nodes.add(id);
  const n=nodeAt(s,u,v),wet=looseWaterAt(s,u,v);
  if((n&&n!=='clear')||base&&(wet||waterTile(surfaceAt(s,u,v)))){
   const kind=n==='spring'?'spring':(base&&wet>=1||!n||n==='clear')?'water':n;
   candidates.push({x:u+.5,y:v+.5,id,sel:'node',label:display(kind),kind,r:.55,base});
  }
 }
 if(!houseLevel(eye)){
  nodeCandidate(x,y,true);
  if(cam.fp){
   const u=Math.floor(eye.x),v=Math.floor(eye.y);
   for(let b=v-3;b<=v+3;b++)for(let a=u-3;a<=u+3;a++)nodeCandidate(a,b);
  }else if(drawingRelief){
   // Leaves project above the tile beneath the pointer. Sample a short
   // ray through actual plant heights so clicking a crown hits its trunk.
   const floor=reliefHeight(s,pt.x,pt.y);
   for(const h of [.27,.65,1.12,1.62,2.18]){
    const q=reliefUnproject(s,cam,pt.px,pt.py,floor+h),u=Math.floor(q.x),v=Math.floor(q.y);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)nodeCandidate(u+dx,v+dy);
   }
  }
 }
 if(drawingRelief){
  const hits=[];
  for(const raw of candidates){
   const o={...raw,...interpolated.get(raw.id)};
   if(!explored(me(),o.x,o.y))continue;
   if(o.sel==='node'){
    const [rise,width,stretch]=({tree:[.83,.51,1.65],sapling:[.32,.22,.65],bush:[.23,.42,.43],stone:[.22,.39,.45],stump:[.12,.26,.30]}[o.kind]??[.055,.54,.45]);
    const v=reliefProject(cam,o.x,o.y,realmVisualHeight(s,o,rise));
    if(v.behind||cam.fp&&pt.hit&&v.forward>pt.forward+.75)continue;
    const scale=v.pixelScale??cam.scale;
    const d=Math.hypot((pt.px-v.x)/Math.max(6,scale*width),(pt.py-v.y)/Math.max(6,scale*stretch*.54));
    if(d<=1||o.base)hits.push({o,d:d<=1?d:1,depth:v.depth});
    continue;
   }
   const center=realmVisualHeight(s,o,['enemy','partner','person'].includes(o.sel)?.56:['door','building'].includes(o.sel)?.35:.14);
   const q=reliefProject(cam,o.x,o.y,center);
   if(q.behind||cam.fp&&pt.hit&&q.forward>pt.forward+o.r)continue;
   const r=Math.max(9,(q.pixelScale??cam.scale)*o.r),d=Math.hypot(pt.px-q.x,pt.py-q.y)/r;
   if(d<=1)hits.push({o,d,depth:q.depth});
  }
  hits.sort(cam.fp?(a,b)=>b.depth-a.depth||a.d-b.d:(a,b)=>a.d-b.d||b.depth-a.depth);
  return hits[0]?.o??null;
 }
 if(!explored(me(),x,y))return null;
 return candidates.filter(o=>distance(o,pt)<=o.r).sort((a,b)=>distance(a,pt)/a.r-distance(b,pt)/b.r)[0]??null;
}
createRealmHover({
 canvas,dialog:$('dialog'),
 control:el=>realmControlCard(s,me(),el,{clock:$('phase')?.textContent}),
 map:(clientX,clientY)=>{
  if(!mode||!s||!me()||$('dialog').open||drag||placing||cam.fp&&document.pointerLockElement!==canvas)return null;
  const pt=screen({clientX,clientY});
  if(!Number.isFinite(pt.x+pt.y)||cam.fp&&!pt.hit||!fogShown(cam.mist,pt.x,pt.y,1)||!explored(me(),pt.x,pt.y))return null;
  const eye={...me(),...interpolated.get(me().id)};
  const projected=mapPoint(eye.x,eye.y,.54);
  const hit=targetAt(pt)??(!cam.fp&&Math.hypot(pt.px-projected.x,pt.py-projected.y)<Math.max(5,cam.scale*.28)?{...eye,sel:'hero'}:null);
  if(hit&&!fogShown(cam.mist,hit.x,hit.y,1))return null;
  return realmWorldCard(s,me(),hit,pt,{resourceNodeAt});
 }
});
function mapPress(e,isPointer=false){
 if(!mode||$('dialog').open||e.button!==0&&e.button!==1)return;
 if(cam.fp){
  if(e.button!==0)return;
  if(document.pointerLockElement!==canvas){requestLookLock();return;}
 }
 updateMouseAim(e);
 drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,travel:false,button:e.button,touch:e.pointerType==='touch'};
 if(e.button===1)e.preventDefault();
 if(isPointer)canvas.setPointerCapture(e.pointerId);
 // A plain mouse/pen press can swing immediately. Leave selection,
 // building, gathering and touch gestures on their existing release path.
 if(e.button===0&&!e.sourceCapabilities?.firesTouchEvents&&!drag.touch&&!placing&&!touchInspect&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&s.combatRules===2){
  const picked=targetAt(screen(e));
  if(!['building','drop','corpse','bodyCart','ballista','site','project','bed','door','person','partner'].includes(picked?.sel)&&primaryAction(picked,true)){
   drag.didAttack=true;selected=picked;canvas.focus({preventScroll:true});hud(true);
  }
 }
}
canvas.addEventListener('mousedown',e=>{
 if(layoutEditor.active()){e.preventDefault();return;}
 if(e.button===2){
  e.preventDefault();if(cam.fp&&document.pointerLockElement!==canvas)return;pointer={x:e.clientX,y:e.clientY};
  if(placing?.type==='marketZone'){
   if(!placing.pending&&placing.points.length){placing.points.pop();hud();}
   return;
  }
  blockInput('mouse',true);return;
 }
 mapPress(e);
});
canvas.addEventListener('contextmenu',e=>{if(mode)e.preventDefault();});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='pen'&&!layoutEditor.active()){e.preventDefault();mapPress(e,true);}});
canvas.addEventListener('pointermove',e=>{
 if(layoutEditor.active())return;
 updateMouseAim(e);if(placing)cursor=screen(e);
});
function panByScreen(dx,dy,cx=cam.x,cy=cam.y){
 const b=canvas.getBoundingClientRect(),x=dx*cam.w/Math.max(1,b.width),y=dy*cam.h/Math.max(1,b.height);
 const v=drawingRelief?screenShift3d(cam,x,y):{x:x/cam.scale,y:y/cam.scale};
 pan=true;cam.x=cx-v.x;cam.y=cy-v.y;
}
window.addEventListener('pointermove',e=>{
 if(cam.fp||!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>7)drag.travel=true;
 // A primary mouse drag never pulls the camera. Touch still pans since it
 // has no middle button; the window listener allows drags outside the map.
 if(drag.travel&&(drag.button===1||drag.touch)){
  updateMouseAim(e);
  panByScreen(dx,dy,drag.cx,drag.cy);
 }
});
canvas.addEventListener('auxclick',e=>{if(e.button===1&&mode)e.preventDefault();});
function lookingAround(){
 sample(performance.now());
 const hero=me(),eye=mode==='live'&&localPose?{...hero,...localPose,vision:hero.vision}:hero;
 const aim=aimHero(eye)??[eye.aimX??1,eye.aimY??0];
 return {eye,aim};
}
function inFront(eye,aim,x,y,reach){
 const dx=x-eye.x,dy=y-eye.y,d=Math.hypot(dx,dy);
 if(d>reach)return Infinity;
 // The exact tile under the hero has no meaningful bearing. Treat it as
 // a fallback, never ahead of a reachable object in the facing direction.
 if(d<.06)return reach+.06;
 return dx*aim[0]+dy*aim[1]>=d*.57?d:Infinity;
}
function canGather(kind,x,y){
 if(['water','spring'].includes(kind))return waterAt(s,x,y)>=1;
 const stock=resourceNodeAt(s,x,y);
 if(stock)return stock.amount>0||kind==='stump'||kind==='sapling';
 return !(['bush','stone'].includes(kind)&&s.nodes[cellKey(x,y)]?.ready>s.time);
}
function nearbyResources(eye,aim){
 if(eye.inside||houseLevel(eye))return [];
 const found=[],reach=1.7;
 for(let y=Math.floor(eye.y-reach);y<=Math.floor(eye.y+reach);y++)for(let x=Math.floor(eye.x-reach);x<=Math.floor(eye.x+reach);x++){
  const d=inFront(eye,aim,x+.5,y+.5,reach);
  if(!Number.isFinite(d)||!explored(eye,x,y))continue;
  const id=cellKey(x,y),node=nodeAt(s,x,y),bare=!node||node==='clear';
  const kind=node==='spring'?'spring':looseWaterAt(s,x,y)>=1?'water':bare?(waterAt(s,x,y)>=1?'water':null):node;
  if(!kind||!canGather(kind,x,y))continue;
  found.push({x:x+.5,y:y+.5,id,sel:'node',kind,label:display(kind),d});
 }
 return found;
}
function frontActor(eye,aim){
 const weapon=WEAPONS[me().weapon],reach=(weapon?.range??1.4)+(weapon?.line==='ranged'&&eye.buffs?.eye>s.time?4:0);
 let best=null;
 for(const n of Object.values(s.foes)){
  if(n.dead||n.hp<=0||(eye.inside??null)!==(n.inside??null)||!matchingHouseFloor(eye,n)||!explored(eye,n.x,n.y))continue;
  const d=inFront(eye,aim,n.x,n.y,reach);
  if(Number.isFinite(d)&&(!best||d<best.d))best={...n,sel:'enemy',d};
 }
 return best;
}
async function gatherClick(node,aim){
 if(gatherPending||guardKey)return;
 gatherPending=true;
 try{
  const mode=node.kind==='tree'?'cut':['stump','sapling'].includes(node.kind)?'uproot':['water','spring'].includes(node.kind)?'scoop':undefined;
  if(await action({action:'gather',target:node.id,aim,...(mode?{mode}:{})})){
   if(mode==='scoop'){
    const {draws,amount}=waterHarvestInfo(s,Math.floor(node.x),Math.floor(node.y));
    hint(draws?'Drew 0.1 water. '+amount.toFixed(1)+' left here.':'Drew the last 0.1 water from this tile.');
   }else hint('Gathered from '+node.label.toLowerCase()+'.');
  }
 }finally{gatherPending=false;}
}
let corpseDropPending=false;
function dropBodyWithAttack(){
 if(!me().bodyCarry)return false;
 if(!corpseDropPending){
  corpseDropPending=true;
  void action({action:'dropCorpse'}).finally(()=>{corpseDropPending=false;});
 }
 return true;
}
function primaryCombat(aim,meleeOnly=false){
 if(dropBodyWithAttack())return true;
 const spell=me().readySpell;
 const readied=typeof spell==='string'&&Object.hasOwn(REALM_SPELLS,spell)&&me().learnedSpells?.includes(spell);
 if(meleeOnly&&(readied||previewCombatCue(s,me(),{action:'attack'})?.kind!=='melee'))return false;
 return action(readied?{action:'spell',spell,aim}:{action:'attack',aim});
}
function primaryAction(picked,meleeOnly=false){
 if(me().hp<=0)return;
 if((meleeOnly&&picked?.sel==='node')||me().rest)return false;
 if(picked?.sel!=='node'&&dropBodyWithAttack())return true;
 if(guardKey)return;
 const {eye,aim}=lookingAround(),foe=frontActor(eye,aim);
 if(picked?.sel==='node'){
  const d=distance(eye,picked);
  if(!eye.inside&&!houseLevel(eye)&&d<=1.7){
   if(meleeOnly)return false;
   if(!canGather(picked.kind,Math.floor(picked.x),Math.floor(picked.y))){hint('Nothing to gather from that tile right now.');return;}
   // A crown or boulder can be drawn above its root tile in Relief.
   // Use the root bearing for authoritative reach/facing checks.
   return gatherClick(picked,d>.06?[(picked.x-eye.x)/d,(picked.y-eye.y)/d]:aim);
  }
 }
 if(picked?.sel==='enemy'&&foe&&s.combatRules===2)return primaryCombat(aim,meleeOnly);
 const node=nearbyResources(eye,aim).filter(q=>!(foe&&q.kind==='grass')).sort((a,b)=>a.d-b.d)[0];
 if(node&&(!foe||node.d<foe.d))return meleeOnly?false:gatherClick(node,aim);
 if(s.combatRules===2)return primaryCombat(aim,meleeOnly);
 if(foe&&!meleeOnly)return action({action:'attack',target:foe.id,aim});
}
function mapRelease(e){
 if(layoutEditor.active()||!drag||!mode||e.button!==drag.button)return;
 const press=drag;drag=null;
 if(press.didAttack)return;
 const rect=canvas.getBoundingClientRect();
 if(cam.fp?!press.gamepad&&document.pointerLockElement!==canvas:press.travel||press.button===1||e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return;
 if(press.directTap)pointer={x:e.clientX,y:e.clientY};else if(!press.touch)updateMouseAim(e);
 canvas.focus({preventScroll:true});
 if(placing){
  const pt=screen(e);
  if(cam.fp&&!pt.hit){hint('Look at the ground to place the project.');return;}
  const plan=placing,x=Math.floor(pt.x)+.5,y=Math.floor(pt.y)+.5;
  if(plan.pending)return;
  if(plan.type==='marketZone'){
   if(plan.points.length>=12){hint('A market zone can have up to 12 flags. Right-click removes the last one.');return;}
   if(plan.points.some(p=>p.x===x&&p.y===y)){hint('That corner already has a flag. Press E to close the zone.');return;}
   const banner=s.buildings[plan.id];
   if(!banner||distance(banner,{x,y})>18||s.claims[cellKey(...chunkAt(x,y))]!==plan.id||!explored(me(),x,y)){
    hint('Place market flags on explored, claimed ground within 18 tiles of your banner.');return;
   }
   plan.points.push({x,y});hud();return;
  }
  if(plan.type!=='wall'){
   const test=inspectPlacement(plan,pt);
   if(!test.ok){hint(test.reason);return;}
  }
  if(['road','wall'].includes(plan.type)&&!plan.start){plan.start=pt;placementPreview=null;hint('Choose the '+plan.type+' endpoint.');hud();return;}
  plan.pending=true;
  const order=['road','wall'].includes(plan.type)?{action:plan.type,...roadChoice(plan,pt)}:{action:'build',type:plan.type,x,y,...(plan.factionName?{factionName:plan.factionName,factionColor:plan.factionColor}:{})};
  action(order).then(ok=>{
   plan.pending=false;
   if(!ok||placing!==plan)return;
   placing=null;
   hint(s.retribution?'Staked for free. Click the active site to unload materials or stand beside it to build.':['road','wall'].includes(plan.type)?display(plan.type)+' order placed. A resident will carry out the work.':usesConstruction(s)?display(plan.type)+' site staked. Stand beside it to work.':display(plan.type)+' built.');
  });
  return;
 }
 if(press.directTap){
  const point=screen(e),x=Math.floor(point.x),y=Math.floor(point.y);
  if(!fogShown(cam.mist,x+.5,y+.5,2)||!explored(me(),x,y)){
   selected=null;pointer=null;hud(true);return hint('Move closer to this tile to interact.');
  }
  const tile={sel:'ground',label:'Terrain',x:x+.5,y:y+.5,forceTerrain:true};
  if(touchInspect){touchInspect=false;selected=tile;return open('terrain',tile);}
  const picked=targetAt(point);
  selected=picked??tile;hud(true);
  if(me().hp<=0)return;
  if(picked?.sel==='node'){
   if(guardKey)return;
   const {eye,aim}=lookingAround(),d=distance(eye,picked);pointer=null;
   if(d>1.7||eye.inside||houseLevel(eye))return hint('Move closer to gather this resource.');
   if(!canGather(picked.kind,Math.floor(picked.x),Math.floor(picked.y)))return hint('Nothing to gather here right now.');
   return gatherClick(picked,d>.06?[(picked.x-eye.x)/d,(picked.y-eye.y)/d]:aim);
  }
  if(picked?.sel==='enemy'){
   if(dropBodyWithAttack()||guardKey)return;
   const foe=s.foes[picked.id];
   if(!foe||foe.hp<=0||foe.dead)return;
   const {eye,aim:prior}=lookingAround(),dx=foe.x-eye.x,dy=foe.y-eye.y,d=Math.hypot(dx,dy);
   const aim=d>.02?[dx/d,dy/d]:prior;
   pointer=null;localAim=aim;
   if(s.combatRules===2)return void primaryCombat(aim);
   return void action({action:'attack',target:foe.id,aim});
  }
  if(picked)return void useSelected();
  pointer=null;
  return;
 }
 if(touchInspect){touchInspect=false;const pt=screen(e);if(explored(me(),pt.x,pt.y))open('terrain',{x:pt.x,y:pt.y});return;}
 if(e.shiftKey||e.altKey||press.touch){
  const pt=screen(e);
  if(cam.fp&&e.shiftKey&&!pt.hit){hint('Look at a nearby terrain tile to inspect it.');return;}
  const tile={sel:'ground',label:'Terrain',x:Math.floor(pt.x)+.5,y:Math.floor(pt.y)+.5};
  selected=e.shiftKey&&s.directed?{...tile,forceTerrain:true}:targetAt(pt)??tile;
  hud(true);
  if(e.shiftKey&&s.directed)open('terrain',selected);
  else if(press.touch&&selected?.sel==='node')void primaryAction(selected);
  return;
 }
 if(guardKey)return;
 const picked=targetAt(screen(e));
 selected=picked?.sel==='node'?null:picked;hud(true);
 if(['building','drop','corpse','bodyCart','ballista','site','project','bed'].includes(picked?.sel)||picked?.sel==='door'&&s.buildings[picked.id]?.door?.locked)void useSelected();
 else if(!['door','person','partner'].includes(picked?.sel))void primaryAction(picked);
}
window.addEventListener('mouseup',e=>{if(e.button===2)blockInput('mouse',false);else mapRelease(e);});
canvas.addEventListener('pointerup',e=>{if(e.pointerType==='pen')mapRelease(e);});
canvas.addEventListener('pointercancel',()=>{drag=null;pointer=null;blockInput('mouse',false);});
canvas.addEventListener('pointerleave',()=>{pointer=null;});
const blockButton=$('block');
blockButton.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 e.preventDefault();blockButton.setPointerCapture(e.pointerId);blockInput('button',true);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])blockButton.addEventListener(type,()=>blockInput('button',false));
function targetNow(){
 if(!selected)return null;
 if(selected.sel==='corpse'&&(!s.drops[selected.id]?.corpse||!corpseOnGround(s.drops[selected.id])))return null;
 if(selected.sel==='bodyCart'){
  const c=bodyCartViews(s,interpolated).find(x=>x.id===selected.id);return c?{...c,sel:'bodyCart',label:'Handcart'}:null;
 }
 if(selected.sel==='project'&&s.retribution){const j=workSite(s,selected.id);return j?{...selected,...j}:null;}
 if(selected.sel==='door'){const b=s.buildings[selected.id];return b&&!houseLevel({...me(),...interpolated.get(me().id)})?{...selected,...doorPoint(b),door:b.door}:null;}
 if(selected.sel==='partner'){const q=Object.values(s.players).find(v=>v.id===selected.id);return q&&matchingHouseFloor({...me(),...interpolated.get(me().id)},q)?{...selected,...q}:null;}
 const d={enemy:s.foes,building:s.buildings,drop:s.drops,corpse:s.drops,person:s.people,ballista:s.ballistae}[selected.sel]?.[selected.id];
 return d?matchingHouseFloor({...me(),...interpolated.get(me().id)},d)?{...selected,...d}:null:selected;
}
function visualRoom(){const v=interpolated.get(me().id)??me();return roomAt(s,v.x,v.y);}
function nearbyDoor(){
 const p=interpolated.get(me().id)??me();
 if(houseLevel(p))return null;
 return Object.values(s.buildings).find(b=>b.type!=='flag'&&b.hp>0&&distance(p,doorPoint(b))<=1.13);
}
async function attack(){
 if(layoutEditor.active()||dropBodyWithAttack())return;
 const a=targetNow(),door=a?.sel==='door'?s.buildings[a.id]:!a&&!s.combatRules?nearbyDoor():null;
 if(s.combatRules===2)return action({action:'attack',...(door?{door:door.id}:{})});
 if(door)return action({action:'door',id:door.id,mode:'strike'});
 if(a?.sel==='enemy')await action({action:'attack',target:a.id});else hint('Select a hostile creature or door first.');
}
const interactionReach={bed:.83,project:2.75,door:1.2,building:2.4,drop:1.7,corpse:1.7,bodyCart:1.85,person:2.2,partner:1.8,ballista:1.4,node:1.7,site:2.4,enemy:2};
const keyboardInteraction=new Set(['door','person','partner','bed','corpse','bodyCart']);
function interactionTarget(eye,aim){

 let best=null;
 const consider=(o,sel,reach,extra={})=>{
  if(!o)return;
  const d=inFront(eye,aim,o.x,o.y,reach);
  if(Number.isFinite(d)&&(!best||d<best.d))best={...o,sel,...extra,d};
 };
 for(const n of Object.values(s.people))if(n.hp>0&&!n.bed&&(eye.inside??null)===(n.inside??null)&&matchingHouseFloor(eye,n))consider(n,'person',2.2);
 let adjacent=null;
 for(const q of Object.values(s.players))if(q.role!==role&&q.hp>0&&!q.ghost&&!q.offline&&
  (eye.inside??null)===(q.inside??null)&&matchingHouseFloor(eye,q)){
  consider(q,'partner',1.8);
  const d=distance(eye,q);if(d<=1.8&&(!adjacent||d<adjacent.d))adjacent={...q,sel:'partner',d};
 }
 for(const d of Object.values(s.drops))if(canReachCorpse(s,eye,d))consider(d,'corpse',1.7,{label:d.corpse.name+' · remains'});
 for(const c of bodyCartViews(s,interpolated))if(canReachBodyCart(s,eye,c))consider(c,'bodyCart',1.85,{label:'Handcart'});
 if(!houseLevel(eye)){
  for(const b of Object.values(s.buildings))if(b.hp>0&&b.type!=='flag'&&b.door?.hp!==0){
   if(b.type==='well'){if(canReachWell(s,eye,b))consider(b,'building',1.72,{label:'Well'});}
   else consider(doorPoint(b),'door',1.2,{id:b.id});
  }
 }
 return best??adjacent;
}
async function interact(){
 if(layoutEditor.active())return;
 if(placing?.type==='marketZone'){
  const plan=placing;
  if(plan.pending)return;
  if(plan.points.length<3){hint('Place at least three corner flags first.');return;}
  plan.pending=true;
  const ok=await action({action:'marketZone',flag:plan.id,points:plan.points.map(p=>({...p}))});
  plan.pending=false;
  if(ok&&placing===plan){placing=null;hint('Market zone founded. Merchants will pitch their stalls during the day.');hud();}
  return;
 }
 if(placing)return;
 const manual=targetNow(),{eye,aim}=lookingAround();
 const a=manual&&(keyboardInteraction.has(manual.sel)||manual.sel==='building'&&canReachWell(s,eye,s.buildings[manual.id]))&&distance(eye,manual)<=interactionReach[manual.sel]?manual:interactionTarget(eye,aim);
 const bed=s.retribution&&heroBed(s,eye);
 if(bed&&distance(bed,eye)<=.83&&(familyEligibleBed(s,eye,bed)||!a||distance(bed,eye)<distance(a,eye)))return open('bed');
 if(!a){hint('Face a door, a person, remains, a handcart, or a well within reach, then press E.');return;}
 return useTarget(a);
}
function useSelected(){
 if(placing)return;
 const a=targetNow();
 if(!a){const room=visualRoom();if(room)return open('building',room.id);hint('Click something to use it, or press E to talk or open a door.');return;}
 if(a.sel==='ground')return open('terrain',a);
 const {eye}=lookingAround();
 if(distance(eye,a)>(interactionReach[a.sel]??0)){hint('Move closer to use '+a.label.toLowerCase()+'.');return;}
 return useTarget(a);
}
async function useTarget(a){
 if(a.sel==='door'){
  const b=s.buildings[a.id],p=me(),spouse=s.people[p.spouse];
  const homeKey=canOpenFactionDoor(s,p,b)||sharedHeroHome(s,p,b)||s.dynasty===1&&p.home===b?.id&&spouse?.hp>0&&spouse.home===b.id&&familyOptions(s,p,spouse)?.married;
  if(b?.door?.locked&&b.door.hp>0&&!homeKey)return open('lockedDoor',b.id);
  return action({action:'door',id:a.id});
 }
 if(a.sel==='building'){
  if(['tavern','well','school'].includes(s.buildings[a.id]?.type))return open('building',a.id);
  if(a.generated){if(Object.values(s.director?.towns??{}).some(t=>t.flag===a.id&&t.kind==='warcamp'))return open('building',a.id);await talkTo(a.id,true);return;}
  return open('building',a.id);
 }
 if(a.sel==='project')return open('construction',a.id);
 if(a.sel==='bed')return open('bed');
 if(a.sel==='corpse'){
  if(!canReachCorpse(s,me(),s.drops[a.id]))return hint('Stand within reach of the remains on the same floor.');
  return open('corpse',a.id);
 }
 if(a.sel==='enemy'){if(s.combatRules===2){hint('Left-click to attack, or press Space.');return;}return attack();}
 if(a.sel==='site'){if(await action({action:'visit',id:a.id}))open('site',a);}
 if(a.sel==='drop'){if(!canTakeDrop(s,me(),s.drops[a.id]))return hint('These belongings are not yours.');if(await action({action:'pickup',id:a.id}))selected=null;}
 if(a.sel==='person')await talkTo(a.id);
 if(a.sel==='partner'){
  const q=s.players[a.role],p=me();
  if(!q||q.hp<=0||q.ghost||q.offline||distance(p,q)>1.85||(p.inside??null)!==(q.inside??null)||!matchingHouseFloor(p,q)){
   hint('Stand beside the other player to interact.');return;
  }
  open('social',a.role);return;
 }
 if(a.sel==='bodyCart')open('bodyCart',a.id);
 if(a.sel==='ballista')open('ballista',a.id);
 if(a.sel==='node')open('node',a);
}
async function talkTo(id,banner=false){
 const prior=dialogContext;
 if(talkSession!==id)endTalk();
 const ok=await action({action:'dialogue',id,banner,choice:'greet'});
 if(!ok)return;
 if(!banner){talkSession=id;talkPingAfter=performance.now()+12000;}
 open(banner?'parley':'resident',id);
 if(prior?.which==='building')dialogContext.back=prior.context;
 body();
}
function hud(force=false){
 const p=me();
 touchControls.refreshSprint();
 carryMenu.hidden=!corpseOnActor(s,p);
 const time=realmCalendarTime(s),minutes=Math.floor(time%DAY/DAY*1440);
 $('phase').textContent=(isNight(s)?'NIGHT ':'DAY ')+(Math.floor(time/DAY)+1)+' · '+String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 const climate=realmClimate(s);
 $('climate').textContent=climate.season+' '+climate.day+'/'+climate.length+' · '+climate.weather+' · '+climate.temperature+'°C';
 const front=climate.front,climateElement=$('climate'),biome=REALM_BIOMES[realmBiomeAt(s,Math.floor(p.x),Math.floor(p.y))];
 if(biome)climateElement.textContent+=' · '+biome.name;
 climateElement.dataset.tipNative='Year '+climate.year+' · '+climate.season+' · Day '+climate.day+' of '+climate.length+
  (front&&front.kind!=='clear'?' · '+front.name+' front'+(front.severity==='severe'?' · severe':''):'');
 climateElement.classList.toggle('weather-warning',front?.severity==='severe');
 const [cx,cy]=chunkAt(p.x,p.y),site=sitesFor(s,cx,cy,s.settlementGen),q=s.director?.towns?.[site?.id]??site;
 $('region').textContent=(q?q.name.toUpperCase()+(q.stage?' · '+q.stage.toUpperCase():''):null)??(s.claims[cellKey(cx,cy)]?'CLAIMED FRONTIER':'WILDERNESS')+' · '+cx+' / '+cy;
 $('heroTitle').textContent=p.name??'Wayfarer';
 const years=s.dynasty?ageText(realmAge(s,p)):'';
 $('heroLevel').textContent='Lv. '+(1+Math.floor((p.xp??0)/50))+(years?' · '+years:'');
 const room=visualRoom(),plan=room&&houseSpec(s,room),pose=interpolated.get(p.id)??p;
 $('interior').hidden=!room;
 $('interior').textContent=plan?.stories>1?'Floor '+(houseLevel(pose)+1)+' / '+plan.stories:'Use room';
 html($('meters'),metersHTML(p,realmOption(s,'heroHealth'),realmOption(s,'heroNeeds')));
 presentAbilities($('abilityBar'),p,s.time);
 $('undoFlag').hidden=placing?.type!=='marketZone'||!placing.points.length;
 $('cancelAction').hidden=!placing&&!p.rest&&!touchInspect;
 $('cancelAction').textContent=p.rest?'Wake':'Cancel';
 $('zoomLabel').textContent=cam.fp?'FIRST PERSON':drawingRelief?'3D RELIEF':cam.f<.14?'CLOUDMAP':cam.f>.69?'2D TACTICAL':'2D MAP';
 const taskHint=placing?.type==='marketZone'?'Market zone · '+placing.points.length+'/12 flags · L-click add / R-click undo / E finish / Esc cancel':
  placing?(['road','wall'].includes(placing.type)?(placing.start?'Choose the '+placing.type+' endpoint':'Choose the '+placing.type+' start'):'Choose a site on the map')+
   (placing.previewReason?' · '+placing.previewReason:' · Green is buildable')+(cam.scale<12&&placing.type!=='wall'?' · Zoom in for heights':'')+' · Esc cancels':null;
 $('focus').textContent=taskHint??(selected?selected.label+' · '+nice(distance(p,targetNow()??p))+' tiles':p.hp<=0?(p.runEnded?'Game over · no surviving heir':'Game over · choose an heir'):'');

 $('attack').disabled=mode==null||!p.bodyCarry&&(s.combatRules!==2&&(!['enemy','door'].includes(selected?.sel)&&!nearbyDoor()));
 $('block').disabled=!mode||s.combatRules!==2||p.hp<=0;
 $('interact').disabled=!mode||p.hp<=0;
 const useLabel=placing?.type==='marketZone'?'Finish zone':selected?'Use target':'Interact';
 if($('interact').textContent!==useLabel)$('interact').textContent=useLabel;
 commands();
 if(force&&dialogContext)body();
}
const cargoMeter=(used,max)=>'<p class="dim"><strong>'+used+' / '+max+' items</strong>'+(used>max?' · Over capacity. Remove items to make room.':'')+' · Gold uses no item space.</p>';
function inventory(p){return (s.cargoCapacityVersion===1?cargoMeter(playerCargo(p),PLAYER_CARGO):'')+renderRpgPack(p,dialogContext);}
function cartCargoPanel(c,p){
 if(s.cargoCapacityVersion!==1)return '';
 const row=(k,n,act)=>'<li><strong>'+esc(display(k))+' × '+n+'</strong> '+button(act==='cartStore'?'Load 1':'Take 1',{act,id:c.id,item:k,qty:1})+
  (n>1?' '+button(act==='cartStore'?'Load stack':'Take stack',{act,id:c.id,item:k,qty:Math.min(n,500)}):'')+'</li>';
 const section=(title,pack,act)=>{const rows=Object.entries(pack??{}).filter(([k,n])=>n>0&&COMMODITIES.includes(k));
  return '<details'+((dialogContext?.cargoDetails?.[act]??(act==='cartTake'))?' open':'')+' data-cart-section="'+act+'"><summary>'+title+'</summary>'+
   (rows.length?'<ul class="cart-cargo">'+rows.map(([k,n])=>row(k,n,act)).join('')+'</ul>':'<p class="dim">No items here.</p>')+'</details>';};
 return '<h3>Handcart cargo</h3>'+cargoMeter(cargoWeight(c.cargo),CART_CARGO)+
  section('In the cart',c.cargo,'cartTake')+section('Load from your pack ('+playerCargo(p)+' / '+PLAYER_CARGO+')',p.pack,'cartStore');
}
function realmSpellbook(p){
 const known=Object.entries(REALM_SPELLS).filter(([k])=>p.learnedSpells?.includes(k));
 const entries=known.map(([k,v])=>({id:k,icon:'rune',name:v.name,label:'Learned spell',tag:Math.round(v.mana*realmOption(s,'spellCost'))+' MP',
  marked:p.readySpell===k,markLabel:'Readied',desc:v.description,
  info:[['Mana',Math.round(v.mana*realmOption(s,'spellCost'))],['Range',v.range],['Base damage',v.damage]],
  actions:p.readySpell===k?[rpgButton('Clear readied spell','clearSpell')]:[rpgButton('Ready spell','readySpell',{spell:k},true)]}));
 return renderRpgDossier(entries,dialogContext.rpgFocus?.spellbook,{section:'spellbook',name:'Learned spells',
  empty:'No learned spells. Buy a scroll at a market, then choose Learn spell in your pack.'})+
  (known.length?'<p class="rpg-footnote">Equip a magical weapon. The readied spell goes on your primary attack; gathering and Space are unchanged.</p>':'');
}

function storage(b){
 const meter=b.type==='store'&&s.cargoCapacityVersion===1?cargoMeter(cargoWeight(b.stock),STOREHOUSE_CARGO):'';
 const p=me(),items=b.type==='bank'?['gold']:b.type==='smith'?Object.keys(b.stock):COMMODITIES.filter(k=>p.pack[k]||b.stock[k]);
 const permitted=canInteractProperty(s,p,b);
 if(!permitted&&b.type!=='smith')return meter+'<p>Only players with Interaction permission may use these stores.</p>';
 return meter+renderRpgDossier(items.map(k=>({id:k,name:display(k),icon:k==='gold'?'coin':'pack',label:'Stored goods',
  tag:'×'+(b.stock[k]??0),info:[['In storage',b.stock[k]??0],['In your pack',p.pack[k]??0]],
  actions:[p.pack[k]&&permitted&&b.type!=='smith'?rpgButton('Deposit all','deposit',{id:b.id,item:k,qty:Math.min(500,p.pack[k])},true):'',
   b.stock[k]&&permitted?rpgButton('Withdraw one','withdraw',{id:b.id,item:k}):'',
   b.stock[k]&&permitted?rpgButton('Withdraw all','withdraw',{id:b.id,item:k,qty:Math.min(500,b.stock[k])}):'']})),
  dialogContext.rpgFocus?.storage,{section:'storage',name:'Stored goods',empty:'Inventory is empty.',art:false});
}
function localForge(b){
 const old=(b.queue??[]).filter(o=>!o.modular),legacy=Object.entries(b.stock??{}).some(([key,n])=>n>0&&GEAR[key]);
 return renderRealmForge(s,me(),b,dialogContext??{})+
  ((old.length||legacy||!b.generated)?'<details class="workshop-record"><summary>Settlement and older forge orders</summary>'+
   (old.length?'<p class="dim">'+old.length+' other order(s) in progress.</p>':'')+
   (legacy?storage(b):'')+
   (!b.generated?'<p class="dim">Order standard supplies for workers and recruits from town stock.</p><div class="loot-grid">'+Object.entries(GEAR).map(([k,v])=>'<article class="loot-card"><strong>'+esc(v.name)+'</strong><small>'+esc(showQty(realmCost(s,v.cost,'gearCost')))+'</small>'+button('Order for town',{act:'forge',id:b.id,item:k,source:'town'})+'</article>').join('')+'</div>':'')+'</details>':'');
}
function localCounter(t){
 return renderRealmShop(s,me(),t,dialogContext,realmTradePrice);
}
function localOrder(b,stock,gold){
 const d=dialogContext,orders=d.orderDraft??={sell:{},buy:{}};
 const tab=d.orderTab??'sell',side=orders[tab],qtys=[-5,-1,1,5];
 return '<p>Bank gold: '+gold+'. Assign a merchant and a cart will physically carry the order to another settlement.</p>'+
  ['sell','buy'].map(k=>button(k==='sell'?'Set goods to sell':'Set goods to buy',{act:'orderTab',kind:k})).join(' ')+
  '<h3>'+(tab==='sell'?'Sell from your stores':'Buy with bank gold')+'</h3>'+
  COMMODITIES.filter(k=>k!=='gold'&&(tab==='buy'||stock[k]||side[k])).map(k=>'<div class="row"><span>'+esc(display(k))+'<small>'+((stock[k]??0)+' stored · '+(realmTradePrice(s,k,tab))+'g each')+'</small></span><b>'+ (side[k]??0)+'</b><span>'+
   qtys.map(n=>'<button aria-label="'+(n<0?'Remove ':'Add ')+Math.abs(n)+' '+esc(display(k))+'" data-act="orderAmount" data-item="'+esc(k)+'" data-qty="'+n+'">'+(n>0?'+':'−')+Math.abs(n)+'</button>').join(' ')+'</span></div>').join('')+
  '<h3>Order summary</h3><p>Sell: '+esc(showQty(orders.sell))+'<br>Buy: '+esc(showQty(orders.buy))+'</p>'+button('Finalize caravan order',{act:'localOrder',id:b.id});
}
function market(b){
 const o=s.markets[b.id];
 if(o&&!['done','cancelled'].includes(o.phase)){
  return '<h3>Trade in progress</h3><p>'+esc(display(o.phase))+(o.abort?' · Cancel requested':'')+'</p><p>Market: '+esc(showQty(o.staged))+'<br>Cart: '+esc(showQty(o.cargo))+'</p>'+
    (o.abort?'':button('Cancel current trade',{act:'cancel',id:b.id}));
 }
 const st={},gold=buildingsOf(s,'bank',b.flag).reduce((n,a)=>n+(a.stock.gold??0),0);
 for(const a of buildingsOf(s,'store',b.flag))for(const [k,v] of list(a.stock))st[k]=(st[k]??0)+v;
 if(scripted())return (o?'<p>Last order: '+esc(display(o.phase))+'</p>':'')+localOrder(b,st,gold);
 return (o?'<p>Last order: '+esc(display(o.phase))+(o.exchange?' · Sold '+esc(showQty(o.exchange.sold))+' · Bought '+esc(showQty(o.exchange.bought)):'')+'</p>':'')+
 '<p>Bank gold: '+gold+' · Workers collect the listed goods and gold, then take a cart to the nearest settlement.</p>'+
 '<form id="tradeform" data-id="'+b.id+'"><div class="marketgrid"><b>Good</b><b>In store</b><b>Sell</b><b>Buy</b></div>'+
 COMMODITIES.filter(k=>k!=='gold').map(k=>'<div class="marketgrid"><span>'+esc(display(k))+' <small>Buy '+realmTradePrice(s,k,'buy')+'g · Sell '+realmTradePrice(s,k,'sell')+'g</small></span><span>'+(st[k]??0)+'</span>'+
 '<input name="s-'+k+'" type="number" min="0" max="500" value="0" aria-label="Sell '+esc(display(k))+'"><input name="b-'+k+'" type="number" min="0" max="500" value="0" aria-label="Buy '+esc(display(k))+'"></div>').join('')+
 '<div class="submitline"><button class="prim">Finalize order</button></div></form>';
}
function civicForgeStock(b){
 const modular=Object.values(b.civicGear??{}).filter(g=>g?.id&&GEAR[g.kind]);
 const plain=list(b.stock).filter(([k])=>GEAR[k]&&k!=='ballista');
 if(!modular.length&&!plain.length)return '';
 const money=me().pack.gold??0;
 const row=(kind,id,rarity,detail)=>{
  const price=realmTradePrice(s,kind,'buy')+3*rarity;
  return '<div class="row"><span>'+esc(GEAR[kind].name)+'<small>'+esc(grade(rarity+1)+' · '+detail)+'</small></span>'+
   button('Buy · '+price+'g',{act:'civicSmithBuy',id:b.id,gear:id})+'</div>';
 };
 return '<h3>Smith’s ready stock</h3><p class="dim">Your purse: '+money+'g</p>'+
  modular.map(g=>row(g.kind,g.id,g.rarity??0,nice(g.durability)+' / '+nice(g.maxDurability)+' durability')).join('')+
  plain.map(([kind,n])=>row(kind,kind,Math.max(0,Math.min(4,(b.qualities?.[kind]??1)-1)),n+' available')).join('');
}
function civicMarketStock(n,p){
 if(n.civicStall?.phase!=='open')return '';
 const goods=list(n.civicStall.stock).filter(([k])=>k!=='gold'&&COMMODITIES.includes(k));
 return '<h3>'+(n.civicStall.counter?'Market counter':'Market stall')+'</h3><p class="dim">Your purse: '+(p.pack.gold??0)+'g</p>'+
  (goods.map(([k,qty])=>'<div class="row"><span>'+esc(display(k))+'<small>'+qty+' available</small></span>'+
   button('Buy one · '+realmTradePrice(s,k,'buy')+'g',{act:'civicStallBuy',id:n.id,item:k})+'</div>').join('')||'<p>The merchant has no goods left.</p>');
}
function buildingPane(b){
 if(!b)return '<p>This structure no longer exists.</p>';
 const n=Object.values(s.people).filter(n=>n.job===b.id||n.home===b.id||n.unit?.base===b.id);
 if(b.hp<=0)return '<p>This building has been demolished or destroyed.</p>';
 const mayBuild=canBuildProperty(s,me(),b),mayUse=canUseFactionService(s,me(),b);
 let top='<p class="dim">Health '+Math.ceil(b.hp)+' · '+n.length+' assigned or resident</p>';
 if(!mayUse&&!['flag','tavern','school','well'].includes(b.type)&&!HOUSING.includes(b.type))
  return top+'<p>This faction has not given you Interaction permission.</p>';
 if(b.type==='flag'){
  const style=factionVisuals(s).banner(b.id);
  if(style)top+='<p><span style="color:'+style.color+'">&#9670;</span> <b>'+esc(style.name)+'</b></p>';
  const camp=Object.values(s.director?.towns??{}).find(t=>t.kind==='warcamp'&&t.flag===b.id);
  if(camp){
   const guards=Object.values(s.foes).filter(n=>n.hp>0&&!n.dead&&
    (s.claims[cellKey(...chunkAt(n.x,n.y))]===b.id||distance(n,b)<6)).length;
   return top+'<p><b>'+esc(camp.name)+'</b> · '+esc(camp.faction)+'</p><p>'+
    (guards?guards+' hostile '+(guards===1?'defender remains.':'defenders remain.'):'The banner is undefended. Claim it to retain the surviving buildings and stock.')+'</p>'+
    (!guards?button('Claim camp',{act:'captureCamp',id:b.id}):'');
  }
  const f=Object.values(s.formations).filter(f=>f.flag===b.id);
  return top+'<p>'+Object.values(s.claims).filter(x=>x===b.id).length+' chunks claimed.</p>'+(ownsProperty(s,me(),b)?button('Muster army',{act:'muster',id:b.id}):'')+
   (f.some(f=>f.role===role)?' '+button('Form up behind me',{act:'marchAll'}):'')+
   '<p class="dim">'+f.length+' formations. 1 / 2 / 3 select companies; C / G / F give orders.</p>'+
   (mayBuild?(s.localDialogue?button(b.marketZone?'Redraw market zone':'Define market zone',{act:'zoning',id:b.id}):'')+'<h3>Road orders</h3>'+
   '<p class="dim">Pick a green starting tile, then check the route for red obstacles. Faint numbers show terrain height. Major roads carry trade; home lanes reach doorways.</p>'+
   ['major','town','home'].map(t=>'<div class="row"><span>'+display(t)+' road</span><span>'+
    ['dirt','wood','stone'].map(k=>button(display(k),{act:'roadmode',id:b.id,kind:k,tier:t})).join(' ')+'</span></div>').join('')+
   '<h3>Wall orders</h3><p class="dim">Pick two points along one axis. Sections snap every 2 tiles; keep streets open. Each section costs 1 wood or stone plus labor.</p>'+
   ['wood','stone'].map(k=>button(display(k)+' wall',{act:'wallmode',id:b.id,kind:k})).join(' '):'')+
   Object.values(s.roadJobs).filter(r=>r.flag===b.id).map(r=>'<p>'+display(r.kind)+' '+(r.project==='wall'?'wall':display(r.tier??'town')+' road')+' · '+r.i+'/'+r.tiles.length+' · '+esc(r.phase)+(s.retribution&&r.phase!=='complete'?' '+button('View active segment',{act:'viewConstruction',id:r.id}):'')+'</p>').join('');
 }
 if(b.type==='school'){
  const pupils=Object.values(s.people).filter(n=>n.hp>0&&!n.dead&&n.child&&n.inside===b.id);
  const teacher=n.find(job=>job.hp>0&&!job.dead&&job.job===b.id);
  return '<p>Children attend in the morning, then return to their families.</p><p>Teacher: '+
   (teacher?esc(teacher.name??'Assigned'):'Unassigned')+' · Pupils in class: '+pupils.length+'</p>';
 }
 if(b.type==='well'){
  const intake=wellWaterStatus(s,b);
  return '<p>A shallow well taps nearby freshwater for your Gatherers. One draw takes 0.1 depth from the linked supply.</p>'+
   (intake?'<p>Current intake: '+intake.units+' draw'+(intake.units===1?'':'s')+' left. Another nearby intake may still have water.</p>':'<p>The well is dry. It needs a nearby connected freshwater source.</p>')+
   (intake&&canReachWell(s,me(),b)?button('Draw 1 Water',{act:'drawWell',id:b.id}):'');
 }
 if(HOUSING.includes(b.type)){
  const t=HOUSING[HOUSING.indexOf(b.type)+1],project=Object.values(s.construction??{}).find(q=>q.target===b.id);
  return top+'<p>Capacity '+BUILD[b.type][3]+'. Travellers inspect the town and only move in if food and water are stocked.</p>'+
   (b.reservedHome===role?'<p>Reserved as your home.</p>'+button('Release my home',{act:'reserveHome',id:b.id,reserve:'no'}):
    ownsProperty(s,me(),b)&&!n.some(v=>v.home===b.id&&v.hp>0)?button('Reserve as my home',{act:'reserveHome',id:b.id,reserve:'yes'}):'')+
   (project?button('View upgrade',{act:'viewConstruction',id:project.id}):
   t&&mayBuild?button('Upgrade to '+display(t)+' · '+showQty(realmCost(s,BUILD[t][1],'constructionCost'))+(usesConstruction(s)?' · '+structureLabor(t)+' s labor':''),{act:'upgrade',id:b.id}):'');
 }
 const workshop=industryStation(b.type)?industryPane(s,me(),b,{button,esc,display}):'';
 if(scripted()&&b.type==='tavern')return top+(me().inside!==b.id?'<p>Open the door and enter to see the menu.</p>':'<p>The innkeeper carries supplies from the storehouse. The banker collects a quarter of sales each evening.</p><h3>Food &amp; drink</h3>'+Object.entries(TAVERN_MENU).map(([k,price])=>'<div class="row"><span>'+esc(display(k))+' · '+(b.stock[k]??0)+' available</span>'+((b.stock[k]??0)>0?button('Buy · '+price+'g',{act:'tavernBuy',id:b.id,item:k}):'<small>Sold out</small>')+'</div>').join(''));
 if(scripted()&&b.type==='smith')return top+(me().inside===b.id?civicForgeStock(b)+localForge(b)+workshop:'<p>Enter the forge to use the workbench or talk to the smith.</p>'+workshop);
 if(b.type!=='smith'&&workshop)return top+workshop;
 if(b.generated){
  const t=Object.values(s.director?.towns??{}).find(t=>t.flag===b.flag);
  if(b.type==='market'&&t&&visualRoom()?.id===b.id){
   if(scripted())return top+localCounter(t);
   const stock=s.known[t.id]?.stock??{};
   return top+'<p>'+esc(t.name)+' trading counter</p>'+COMMODITIES.filter(k=>k!=='gold'&&(stock[k]||me().pack[k])).map(k=>'<div class="row"><span>'+esc(display(k))+' · '+(stock[k]??0)+' here</span>'+
    (stock[k]?button('Buy',{act:'barter',mode:'buy',id:t.id,item:k}):'')+(me().pack[k]?button('Sell',{act:'barter',mode:'sell',id:t.id,item:k}):'')+'</div>').join('');
  }
  return top+'<p>This building belongs to '+esc(t?.name??'the local leader')+'.</p>';
 }
 if(b.type==='market')return top+market(b);
 if(b.type==='store'||b.type==='bank')return top+(b.type==='bank'&&s.localDialogue?'<p class="dim">Deposit gold to fund wages. Workers collect at dusk; any unpaid balance carries forward.</p>':'')+storage(b);
 if(b.type==='smith'){
  return top+'<p>Self-forge from your pack, or commission legendary work. A smith gathers storehouse materials on foot and works over several days.</p>'+
   (b.queue.length?'<p>'+b.queue.length+' queued · '+esc(display(b.queue[0].item))+' · '+Math.floor(b.queue[0].progress/realmCommissionSeconds(s)*100)+'%</p>':'')+
   storage(b)+Object.entries(GEAR).map(([k,g])=>'<div class="row"><span>'+esc(g.name)+'<small>'+esc(showQty(realmCost(s,g.cost,'gearCost')))+'</small></span>'+
    button('Forge yourself',{act:'forge',id:b.id,item:k,self:1})+button('Commission (pack)',{act:'forge',id:b.id,item:k,source:'pack'})+button('Commission (town)',{act:'forge',id:b.id,item:k,source:'town'})+'</div>').join('');
 }
 if(MILITARY[b.type]){
  const m=MILITARY[b.type],people=Object.values(s.people).filter(x=>x.flag===b.flag&&x.settled&&!x.party&&!x.unit&&x.hp>0);
  return top+'<p>Recruits collect '+esc(m.arms.map(display).join(' / '))+' and '+esc(m.armor.map(display).join(' / '))+' from the storehouse.</p>'+
   people.map(n=>'<div class="row"><span>'+esc(n.name)+'</span>'+button('Recruit',{act:'recruit',id:b.id,person:n.id})+'</div>').join('');
 }
 if(b.type==='builder')return top+'<p>Assign residents here as Builders. They pick up supplies from your Storehouse and walk them to staked buildings, roads, bridges and walls before working.</p>'+
  Object.values(s.people).filter(n=>n.job===b.id&&n.hp>0).map(n=>'<p>'+esc(n.name)+'</p>').join('');
 if(b.type==='tower')return top+'<p>Up to four archers or mages can occupy the watchtower. It has no attack of its own.</p>';
 return top+'<p>Workers bring their output to the ground next to this building. Storehouse porters collect it.</p>';
}
function sitePane(q){
 const p=me(),quest=p.quests[q.id],market=s.known[q.id],gold=p.pack.gold??0;
 return '<p>'+display(q.kind)+' · Your gold: '+gold+'</p>'+
 (quest?'<h3>'+esc(quest.name)+'</h3><p>'+esc(quest.kind==='supplies'?'Bring '+quest.qty+' '+display(quest.item):quest.kind==='scout'?'Survey '+nice(quest.target.x)+', '+nice(quest.target.y):'Hunt near '+nice(quest.target.x)+', '+nice(quest.target.y))+'</p>'+
  (quest.state==='offered'?button('Accept quest',{act:'quest',id:q.id,choice:'accept'}):quest.state==='active'?button('Turn in quest',{act:'quest',id:q.id,choice:'finish'}):'<p>Complete.</p>'):'')+
 '<h3>Trading post</h3>'+renderRealmShop(s,p,q,dialogContext,realmTradePrice);
}
function worldLedger(){
 const towns=Object.values(s.director?.towns??{});
 const known=t=>!!t&&(explored(me(),t.x,t.y)||!t.generated);
 const places=towns.filter(known).slice(-24);
 const wars=Object.values(s.director?.wars??{}).filter(w=>w.state==='active'||w.state==='truce').slice(-8);
 const pacts=Object.values(s.director?.alliances??{}).filter(w=>w.until>s.time&&s.director.towns[w.a]?.faction===w.originFaction&&s.director.towns[w.b]?.faction===w.targetFaction).slice(-8);
 const missions=Object.values(s.director?.events??{}).filter(e=>!e.finished&&known(s.director.towns[e.plan.origin])).slice(-8);
 const orcCampaigns=Object.values(s.director?.orcPacts??{}).filter(q=>q.leaders?.some(id=>known(s.director.towns[id]))).slice(-6);
 const crowns=Object.values(s.crowns??{}).filter(c=>!c.ended&&known(s.director.towns[c.town])).slice(0,12);
 const crownLines=crowns.map(c=>{
  const seat=s.director.towns[c.town],king=s.people[c.king],campaign=c.campaign,target=campaign&&s.director.towns[campaign.target];
  const phase={muster:'Mustering regiments',march:'Marching in column',deploy:'Forming the battle line',charge:'Charge ordered',return:'Returning',resolved:'Campaign ended'}[campaign?.phase];
  const muster=campaign?.phase==='muster'?(campaign.ready??(campaign.regiments??[]).filter(r=>r.arrivedAt!=null).length)+' / '+(campaign.total??campaign.regiments?.length??0)+' regiments arrived':null;
  return '<p><b>'+esc(king?'King '+king.name:c.king?'The Crown':'Crown vacant')+'</b> · '+esc(seat.name)+(phase?' · '+esc(phase):'')+(muster?' · '+esc(muster):'')+(phase&&known(target)?' · '+esc(target.name):'')+'</p>';
 });
 const royalMissions=Object.values(s.director?.royalRegiments??{}).filter(r=>r.mission&&places.some(t=>t.flag===r.flag)).slice(-8);
 const coalitionLine=q=>{
  const names=q.leaders.map(id=>{const t=s.director.towns[id];return known(t)?t.name:'Unknown hold';}).join(' / ');
  const n=q.captured??q.captures?.length??0;
  const text=q.state==='feud'?'Chieftains at war':q.state==='ceasefire'?'Chieftains in a temporary ceasefire':
   Number.isInteger(q.goal)?'Joint campaign · '+n+'/'+q.goal+' settlements captured':'Joint campaign';
  return '<p><b>'+esc(names)+'</b> · '+esc(text)+'</p>';
 };

 if(!places.length&&!wars.length&&!orcCampaigns.length)return '';
 return '<hr><h3>World chronicle</h3>'+
  places.map(t=>'<p><b>'+esc(t.name)+'</b> · '+esc(t.kind==='warcamp'?(t.warKind??'Goblin')+' camp · '+t.faction+' · '+display(t.stage):display(t.stage??t.kind))+
   (t.kind==='warcamp'?' · '+t.roster.filter(id=>s.foes[id]?.hp>0).length+' members':
   (t.captain&&s.people[t.captain]?' · '+(isCivicCaptain(s.people[t.captain])?'Captain ':'Watch commander ')+esc(s.people[t.captain].name??'of the Watch'):'')+
   (t.regent&&s.people[t.regent]?' · Stand-in king '+esc(s.people[t.regent].name):'')+
   (t.advisor&&s.people[t.advisor]?' · Advisor '+esc(s.people[t.advisor].name):'')+(t.army?.size?' · '+t.army.size+' armed residents':'')+(t.wallLayers?.length?' · '+t.wallLayers.length+' wall belts':''))+'</p>').join('')+
  missions.map(e=>'<p>'+esc(s.director.towns[e.plan.origin].name+' · '+e.plan.title+' · '+(e.roadContact?'Fighting on the road':({assemble:'Preparing',load:'Loading supplies',outbound:'On the road',resolve:'At destination',return:'Returning',unload:'Reporting back'}[e.stage]??display(e.stage))))+'</p>').join('')+
  crownLines.join('')+
  royalMissions.map(r=>'<p>'+esc((s.people[r.captain]?.name??'Captain')+' · '+({escort:'Escorting a caravan',hunt:'Hunting hostiles',camp:'Manning a protective camp',campaign:'Royal muster'}[r.mission.kind]??'Regiment duty')+' · '+display(r.mission.stage))+'</p>').join('')+
  orcCampaigns.map(coalitionLine).join('')+
  pacts.map(w=>{const a=s.director.towns[w.a],b=s.director.towns[w.b];return known(a)||known(b)?'<p>'+esc(a.name+' / '+b.name)+' · Allied</p>':'';}).join('')+
  wars.map(w=>{const a=s.director.towns[w.origin],b=s.director.towns[w.target];return known(a)||known(b)?'<p>'+esc((a?.name??'Unknown')+' / '+(b?.name??'Unknown'))+' · '+(w.state==='active'?'At war':'Truce')+'</p>':'';}).join('');
}
function summary(){
 const camps=buildingsOf(s,'flag').filter(x=>!x.generated);
 const pending=Object.values(s.construction??{}).filter(q=>q.role===role);
 const queue=pending.length?'<h3>Construction</h3>'+pending.map(q=>'<div class="row"><span>'+esc(display(q.type))+' · '+(q.work>=q.labor?'Labor complete':Math.floor(q.work/q.labor*100)+'% labor')+' <small>'+esc(q.state)+'</small></span>'+
  button('View site',{act:'viewConstruction',id:q.id})+' '+button('Walk there',{act:'goto',x:q.x,y:q.y})+'</div>').join(''):'';
 const names=camps.map(b=>'<h3>'+esc(s.founding)+' · Banner '+b.id+'</h3><p>'+
   Object.values(s.people).filter(n=>n.settled&&!n.party&&n.flag===b.id&&n.hp>0).length+' residents · '+
   buildingsOf(s,null,b.id).length+' structures</p>'+
   buildingsOf(s,null,b.id).map(a=>'<div class="row"><span>'+display(a.type)+' · '+nice(a.x)+', '+nice(a.y)+'</span>'+button('Walk there',{act:'goto',x:doorPoint(a,.65).x,y:doorPoint(a,.65).y})+
   button('View',{act:'view',id:a.id})+'</div>').join('')+
   Object.values(s.people).filter(n=>n.flag===b.id).map(n=>'<p>'+esc(n.name)+' · '+esc(n.bed?'Resting':n.party?'Party companion':n.unit?n.unit.kind:n.advisor?'Advisor':n.civicMerchant?'Market vendor':n.inside?'Indoors':n.task?.kind??(s.buildings[n.job]?display(s.buildings[n.job].type):n.mode))+'</p>').join(''));
 return queue+(names.join('')||'<p>Build a claim flag to found a settlement.</p>');
}
const choice=(label,id,what,extra={})=>button(label,{act:'localReply',id,choice:what,...extra});
function localTown(id,t){
 if(!t)return '<p>No leader is available.</p>';
 const n=s.people[t.leader], opts={banner:'yes'};
 return '<p><b>'+esc(t.name)+'</b> · '+esc(n?.name??'The leader')+' · Relations '+(t.relation??0)+(t.pact?' · Allied':'')+'</p>'+
  choice('Tell me about this settlement',id,'town',opts)+' '+choice('Where can I trade?',id,'trade',opts)+' '+
  choice('Offer 3 food as a gift',id,'gift',opts)+' '+choice(t.pact?'Ask about our alliance':'Propose an alliance',id,'pact',opts)+' '+choice('Ask for reinforcements',id,'reinforcements',opts)+
  (Object.values(s.director.towns).some(v=>v.faction==='hero:'+role)?
    ' '+choice('Declare war',id,'declareWar',opts)+' '+choice('Offer a truce',id,'offerTruce',opts):'');
}
function hubResidentChoices(n,p,scope){
 const offers=hubQuestOffers(s,p,n);if(!offers.length)return '';
 const page=Math.min(Math.max(0,scope.hubPage??0),Math.ceil(offers.length/7)-1),first=page*7;
 return '<h3>Ashen Hub requests</h3>'+
  offers.slice(first,first+7).map(q=>'<div class="row"><span>'+esc(q.title)+'<small>'+esc(q.brief)+'</small></span>'+button('Discuss quest',{act:'hubOffer',id:n.id,quest:q.id})+'</div>').join('')+
  (page>0?button('Previous requests',{act:'hubPage',page:page-1}):'')+
  (first+7<offers.length?button('More requests',{act:'hubPage',page:page+1}):'')+'<hr>';
}
function localResident(n,qs,p){
 if(!n)return '<p>This resident has moved on.</p>';
 const town=s.buildings[n.flag],work=s.buildings[n.job],mission=s.director?.messengers?.[n.messenger];
 const scope=dialogContext;
 const title=n.royalCrown||n.royalTitle?'King':n.royalDeputy?'Stand-in king':isCivicCaptain(n)?'Captain':null;
 const b=(s.royalRealms===1&&n.settled?'<p class="dim">Level '+civicRankLevel(n)+(title?' · '+esc(title):'')+'</p>':'')+
  '<blockquote class="rpg-voice">'+esc(n.persona?.voice??'Good to see you.')+'</blockquote>';
 const govern=town&&!town.generated&&(town.owner??2)===p.role,jobAccess=canManageFactionJobs(s,p,town);
 const counsel=n.advisor&&govern?n.counsel:null;
 const favor=n.royalFavor?.offered&&n.royalFavor.role===p.role&&n.royalFavor.expiry>s.time?n.royalFavor:null;
 const back='';
 const career=[...heirCareerOptions(s,p,n)];
 const track=typeof n.career==='string'?(career.find(o=>o.job===n.career)?.label??JOBS[n.career]??display(n.career)):null;
 const careerHint=track?'<p class="dim">Pursuing '+esc(track)+'.</p>':n.child?'<p class="dim">No profession chosen yet.</p>':'';
 const careerButton=career.length?button('Discuss a profession',{act:'talkPage',kind:'heirCareer'}):'';
 if(scope.page==='heirCareer')return '<h3>Career guidance</h3>'+
  (career.length?'<p>Choose a profession offered by their birth settlement.</p><div class="replyChoices">'+
   career.map(o=>choice(o.label,n.id,'career',{job:o.job})).join(' ')+'</div>':
   '<p>No professions are available to discuss here.</p>')+
  '<p>'+button('Back to conversation',{act:'talkPage',kind:''})+'</p>';
 if(mission?.phase==='waiting')return '<h3>'+esc(mission.title)+'</h3><p>'+esc(mission.text)+'</p>'+
  [choice('Accept the request',n.id,'accept'),choice('Ask for better terms',n.id,'negotiate'),choice('Decline politely',n.id,'decline')].join(' ')+back;
 if(mission?.phase==='returning')return '<p>I’m on my way home with your answer.</p>'+back;
 if(scope.page==='jobs'){
  if(!jobAccess)return '<p>This faction has not given you Jobs permission.</p>'+button('Back to conversation',{act:'talkPage',kind:''});
  const types={...JOBS,planter:'Planter',...(jobAccess?{advisor:'Advisor',...(town.marketZone?{civicMerchant:'Market stall vendor'}:{})}:{})};
  return '<p>Choose a job. The resident walks to the workplace and carries out its normal duties.</p>'+
   Object.entries(types).filter(([k])=>['advisor','civicMerchant'].includes(k)||buildingsOf(s,k==='planter'?'store':k,n.flag).length) .map(([k,label])=>k==='civicMerchant'?button(label,{act:'civicMerchant',id:n.id}):choice(label,n.id,'job',{job:k})).join(' ')+
   '<p>'+button('Back to conversation',{act:'talkPage',kind:''})+'</p>';
 }
 if(scope.page==='quests')return hubResidentChoices(n,p,scope)+(qs.map(q=>'<div class="row"><span>'+esc(q.name)+'<small>'+esc(q.description??(q.kind==='supplies'?'Bring '+q.qty+' '+display(q.item):q.kind==='hunt'?'Defeat the foe near the marked objective':'Visit the marked survey point'))+'</small></span>'+
  (q.state==='offered'?button('Accept quest',{act:'npcQuest',id:q.id,choice:'accept'}):q.state==='active'?button('Turn in quest',{act:'npcQuest',id:q.id,choice:'finish'}):q.state==='failed'?'Failed':'Complete')+'</div>').join('')||'<p>They have no work for you right now.</p>')+
  button('Back to conversation',{act:'talkPage',kind:''});
 if(scope.page==='give')return Object.keys(p.pack).filter(k=>COMMODITIES.includes(k)).map(k=>'<div class="row"><span>'+esc(display(k))+' · '+p.pack[k]+'</span>'+button('Give one',{act:'give',id:n.id,item:k})+'</div>').join('')+button('Back to conversation',{act:'talkPage',kind:''});
 if(scope.page==='gift'){
  if(residentGiftReadyAt(p,n)>s.time)return '<p>You already gave them a gift today. You can offer another tomorrow.</p>'+button('Back to conversation',{act:'talkPage',kind:''});
  const items=Object.keys(p.pack).filter(k=>Array.from(RESIDENT_GIFT_ITEMS).includes(k)&&p.pack[k]>0);
  return '<p>Give one item from your pack. Small gifts earn personal favor; completing their quests earns more.</p>'+
   (items.map(k=>'<div class="row"><span>'+esc(display(k))+' · '+p.pack[k]+'</span>'+button('Give one',{act:'residentGift',id:n.id,item:k})+'</div>').join('')||'<p>No suitable gifts in your pack.</p>')+
   button('Back to conversation',{act:'talkPage',kind:''});
 }
 if(n.child)return '<p>'+esc(n.name)+' is growing up with their family.'+
  (ageText(realmAge(s,n))?' Age: '+esc(ageText(realmAge(s,n)))+'.':'')+'</p>'+careerHint+careerButton+back;
 const family=familyOptions(s,p,n),joinSpouse=family?.married&&familyEligibleBed(s,p);
 const household=family?'<div class="replyChoices"><small>'+esc((family.gender??'')+(family.married?' · Your spouse':family.partner?' · Married to '+family.partner:''))+'</small> '+
  (family.attracted?(family.courting?choice('Propose marriage',n.id,'propose'):choice('Begin courtship',n.id,'court')):'')+
  (joinSpouse?button('Join your spouse',{act:'sleep',mode:'family'}):family.married&&family.canAskChild!==false?choice('I’d like to try for a child',n.id,'tryChild'):'')+
  '</div>':'';
 const canAssign=(n.home||n.partySettler)&&n.settled&&!n.party&&!n.unit&&!n.leader&&!n.event&&!n.royalRegiment&&!n.royalDuty&&jobAccess;
 const readiness=residentPartyReadiness(s,p,n);
 const trust='<p class="dim">Personal favor: '+residentFavor(p,n)+' / 100. Complete their quests or offer gifts.</p>';
 const invite=n.party===p.role?button('Release from party',{act:'party',id:n.id}):
  n.party?'':readiness.ok?button('Invite to party',{act:'party',id:n.id}):
  '<button type="button" disabled>Invite to party</button><small>'+esc(readiness.reason??'They are not ready to leave.')+'</small>';
 
 const services={tavern:'See the tavern menu',smith:'Craft me something',market:'Let’s trade',bank:'Use the bank',store:'Open the storehouse',barracks:'See recruits',range:'See recruits',university:'See recruits'};
 const royal=(n.adventurer?'<p class="dim">Signed on with a tavern company.</p>':'')+(counsel?'<h3>Morning counsel</h3><p>'+esc(counsel.text)+'</p>':'')+
  (favor?'<h3>A petition for the crown</h3><p>'+esc(favor.why??'I could use your help.')+' · '+esc(favor.qty+' '+display(favor.item))+'</p><p>'+
   [choice('Tell me what you need',n.id,'royalFavor'),choice('Grant the request',n.id,'royalFavorHelp'),choice('Decline the request',n.id,'royalFavorDecline')].join(' ')+'</p>':'');
 return b+(govern&&isCivicCaptain(n)&&!n.royalRegiment?button('Commission a regiment',{act:'commissionRegiment',id:n.id}):'')+trust+household+careerHint+careerButton+royal+civicMarketStock(n,p)+'<div class="replyChoices">'+choice('What do you do?',n.id,'work')+' '+choice('Tell me about this settlement',n.id,'town')+' '+
  (services[work?.type]||industryStation(work?.type)?button(services[work.type]??'Use the workshop',{act:'residentService',id:work.id,person:n.id})+' ':'')+
  button('Do you have a quest?',{act:'talkPage',kind:'quests'})+' '+
  (canAssign?button('I have a job for you',{act:'talkPage',kind:'jobs'})+' ':'')+
  (n.advisor&&govern?choice('What should I build next?',n.id,'royalCounsel')+' ':'')+
  invite+' '+button('Offer a gift',{act:'talkPage',kind:'gift'})+' '+
  (n.party===p.role?button('Give supplies or gear',{act:'talkPage',kind:'give'})+' ':'')+back+'</div>';
}
function mayEditGameRules(){
 return !mode?SELF||OFFLINE:mode==='solo'||SELF&&role===2&&party.host;
}
function maySeeSightRule(){
 return mayEditGameRules()||mode==='live'&&(party.host===true||party.permissions?.length>0);
}
function gameOptionsPanel(){
 const source=mode?s:{calendar:{version:1,anchor:30,pace:5},options:get(OPTIONS_KEY)??{}},edit=mayEditGameRules(),groups={};
 for(const [key,f] of Object.entries(REALM_OPTIONS)){
  if(key==='fogRadius'&&!maySeeSightRule())continue;
  (groups[f.group]??=[]).push([key,f]);
 }
 const readouts=Object.entries(groups).map(([name,fields],i)=>{
  const opened=dialogContext.optionGroups?dialogContext.optionGroups.has(name):i===0;
  return '<details data-option-group="'+esc(name)+'"'+(opened?' open':'')+'><summary>'+esc(name)+' · '+fields.length+'</summary>'+
   fields.map(([key,f])=>{
    const value=realmOption(source,key);
    return '<label class="rule-field" data-rule-key="'+esc(key)+'" data-rule-search="'+esc((name+' '+f.label+' '+f.description).toLowerCase())+'"><span><b>'+esc(f.label)+'</b><small>'+esc(f.description)+' Default: '+esc(f.default)+' · Range '+esc(f.min)+' to '+esc(f.max)+'.</small></span>'+
     (edit?'<input aria-label="'+esc(f.label)+'" name="'+esc(key)+'" type="number" required min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" value="'+value+'">':'<output>'+esc(value)+'</output>')+'</label>';
   }).join('')+'</details>';
 }).join('');
 const title=mode?edit?'Changes take effect in this realm after you save. All multiplayer guests use the host’s rules.':'These rules are set by your host.':
  'Set defaults for the next realm you create in this browser. Your current saves won’t change.';
 const bound='<p class="dim">These are supported game rules, not a save-file editor. Placement, display, privacy, and invite permissions still have their own controls.</p>';
 return '<p>'+title+'</p>'+bound+'<label class="rule-filter">Find a setting <input id="ruleFilter" type="search" placeholder="e.g. movement, price, tides" value="'+esc(dialogContext.ruleFilter??'')+'"></label><p id="ruleFilterEmpty" hidden>No matching settings.</p>'+(edit?'<form id="realmOptionsForm" class="realm-options">'+readouts+
  '<div class="realm-options-actions"><button class="prim" type="submit">Save game options</button> '+button('Restore defaults',{act:'realmOptionsReset'})+'</div></form>':
  '<div class="realm-options">'+readouts+'</div>');
}
function filterGameOptions(){
 const q=dialogContext?.ruleFilter?.trim().toLowerCase()??'';
 if(dialogContext?.which!=='gameOptions')return;
 let matches=0;
 for(const group of $('body').querySelectorAll('[data-option-group]')){
  let visible=0;
  for(const row of group.querySelectorAll('[data-rule-search]')){row.hidden=!!q&&!row.dataset.ruleSearch.includes(q);if(!row.hidden)visible++;}
  group.hidden=visible===0;matches+=visible;
  if(q&&visible)group.open=true;
 }
 if($('ruleFilterEmpty'))$('ruleFilterEmpty').hidden=matches>0;
}
async function saveGameOptions(settings){
 if(!mayEditGameRules())return;
 if(!mode){
  const sample={time:30,options:get(OPTIONS_KEY)??{}};const result=setRealmOptions(sample,settings);
  if(result.ok)put(OPTIONS_KEY,sample.options??{});
  if(dialogContext?.which==='gameOptions'){dialogContext.line=result.ok?'Default rules saved for your next new realm.':result.message;dialogContext.error=!result.ok;body();}
  return;
 }
 const ok=await action({action:'realmOptions',settings});
 if(ok&&dialogContext?.which==='gameOptions'){dialogContext.line=settings?'Game options saved.':'Default game options restored.';dialogContext.error=false;body();}
}
function ageText(age){
 if(!Number.isFinite(age))return '';
 age=Math.max(0,Math.floor(age));return age+' '+(age===1?'year':'years');
}
function familyChart(p,fallen=false){
 const scope=dialogContext,rows=familyTree(s,p)??[];
 const people=new Map(rows.filter(r=>r&&typeof r.id==='string').map(r=>[r.id,r]));
 const heirs=new Set(realmHeirs(s,p).map(n=>n.id));
 const name=id=>people.get(id)?.name??id??'Unnamed';
 const self=p.familyIdentity??(p.id+'@'+(p.life??0));
 const current=r=>r.id===self||r.id===p.id;
 const parentsOf=r=>Array.isArray(r.parents)?[...new Set(r.parents.filter(id=>id!==r.id&&people.has(id)))]:[];
 const boards=new Map(),children=new Map(),pending=new Map(),rank=new Map(),queue=[];
 for(const r of people.values()){
  const parents=parentsOf(r);
  pending.set(r.id,parents.length);
  if(!parents.length){queue.push(r.id);rank.set(r.id,0);}
  for(const id of parents){const branches=children.get(id)??[];branches.push(r.id);children.set(id,branches);}
 }
 for(let i=0;i<queue.length;i++){
  const id=queue[i];
  for(const child of children.get(id)??[]){
   rank.set(child,Math.max(rank.get(child)??0,(rank.get(id)??0)+1));
   const n=pending.get(child)-1;pending.set(child,n);
   if(n===0)queue.push(child);
  }
 }
 for(const r of people.values()){
  const g=pending.get(r.id)===0?(rank.get(r.id)??0):-1;
  const board=boards.get(g)??[];board.push(r);boards.set(g,board);
 }
 const card=r=>{
  const parents=parentsOf(r),offspring=children.get(r.id)??[];
  const spouse=typeof r.spouse==='string'?people.get(r.spouse):null;
  const successor=!!r.alive&&(!!r.eligible||heirs.has(r.id));
  const relation=[current(r)?'Current character':typeof r.relation==='string'?r.relation:'',ageText(r.age),r.gender??''].filter(Boolean).join(' · ');
  const label=r.alive?(successor?'Living heir':'Living'):'Deceased';
  return '<article class="family-card" data-family-id="'+esc(r.id)+'" data-family-state="'+(r.alive?(successor?'heir':'alive'):'deceased')+'">'+
   '<div class="family-card-title"><strong>'+esc(r.name??'Unnamed')+'</strong><span>'+label+'</span></div>'+
   (relation?'<small>'+esc(relation)+'</small>':'')+
   (parents.length?'<p><b>Parents:</b> '+esc(parents.map(name).join(', '))+'</p>':'')+
   (spouse?'<p><b>Spouse:</b> '+esc(spouse.name??'Unnamed')+'</p>':'')+
   (offspring.length?'<p><b>Children:</b> '+esc(offspring.map(name).join(', '))+'</p>':'')+
   (fallen&&successor?'<small>Your heir inherits some base stats, but starts with a fresh SPECIAL perk tree.</small>'+button('Continue as '+(r.name??'this heir'),{act:'succession',choice:'heir',id:r.id}):'')+'</article>';
 };
 const groups=[...boards.entries()].sort(([a],[b])=>(a<0?Infinity:a)-(b<0?Infinity:b));
 const roster=groups.map(([g,members])=>{
  const key=String(g),possible=members.filter(r=>r.alive&&(r.eligible||heirs.has(r.id))).length;
  const shown=scope.familyGroups?.[key]??(g===0||members.some(current)||fallen&&possible>0);
  return '<details class="family-generation" data-family-group="'+key+'"'+(shown?' open':'')+'><summary>'+
   '<span>'+(g<0?'Other relatives':'Generation '+(g+1))+'</span><small>'+members.length+' '+(members.length===1?'person':'people')+(possible?' · '+possible+' '+(possible===1?'living heir':'living heirs'):'')+
   '</small></summary><div class="family-cards">'+members.slice().sort((a,b)=>Number(current(b))-Number(current(a))||String(a.name??'').localeCompare(String(b.name??''))).map(card).join('')+'</div></details>';
 }).join('');
 return roster?'<section class="family-chart" aria-label="Family tree by generation">'+roster+'</section>':'<p class="family-empty">No family relationships have been recorded yet.</p>';
}
const dynastyArchives=new WeakMap();
function queueSoloFallArchive(p){
 if(mode!=='solo'||!p.runEnded||realmHeirs(s,p).length||dynastyArchives.has(s))return;
 const world=s,seat=role;
 const state={pending:true,error:false};dynastyArchives.set(world,state);
 Promise.resolve().then(()=>archiveSoloFall(world,seat)).then(ok=>{
  state.error=ok===false;
 },()=>{state.error=true;}).finally(()=>{
  state.pending=false;
  if(mode==='solo'&&world===s&&dialogContext?.which==='fallen')body();
 });
}
function showRealmLobby(message=''){
 changePerspective(false);revealFirst.reset();net?.close();net=null;travel.reset();mode=null;playLayout();
 $('dialog').close();$('lobby').hidden=false;$('resume').hidden=!(get(KEY)||!OFFLINE&&get(LIVE));
 if(message)$('lobbyStatus').textContent=message;
}
function showFallen(p){
 const heirs=realmHeirs(s,p),terminal=Boolean(p.runEnded)||!heirs.length,ofAge=p.deathCause==='oldAge'||p.deathCause==='old age';
 if(terminal)queueSoloFallArchive(p);
 const archived=dynastyArchives.get(s);
 const briefing='<p>'+esc(p.name??'Your wayfarer')+(ofAge?' has died of old age.':' has fallen.')+'</p>';
 if(!terminal)return briefing+'<p>Choose a living heir from your family tree. This life is over, but the realm and your family continue.</p>'+familyChart(p,true);
 const archiveLine=mode==='solo'?(archived?.pending?'Saving a final snapshot…':archived?.error?'The browser could not archive this world. You can still download a copy below.':
  p.runEnded?'A final snapshot of the world was saved.':'You can download the world as it stands.'):
  'The host keeps the final snapshot for this run.';
 const note='<p class="family-end-status" role="status">'+esc(archiveLine)+'</p>';
 return briefing+'<p>No living heir remains. Your run has ended.</p>'+note+
  '<div class="family-end-actions">'+(mode==='solo'?button('Download final world snapshot',{act:'fallExport'})+' ':'')+
  button('Return to the realm lobby',{act:'endRun'})+'</div>'+familyChart(p,false);
}

function body(){
 if(!dialogContext)return;
 const {which,context}=dialogContext,p=me(),b=s.buildings[context],h=$('body');
 if(which==='releaseNotes'){
  const shell=$('dialog');
  $('title').textContent='Recent changes';$('sheetSection').textContent='New Age Nights';
  shell.dataset.sheet=which;shell.classList.remove('wide-workshop');
  let panel=h.querySelector('.release-notes-panel');
  if(!panel){panel=document.createElement('div');panel.className='lobby-history release-notes-panel';h.replaceChildren(panel);}
  releaseNotices.render(panel);return;
 }
 const corpse=which==='corpse'?s.drops[context]:null;
 const title=which==='corpse'?(corpse?.corpse?.name??'Remains')+' · loot':b&&which==='building'?display(b.type):({bodyCart:'Handcart',social:context!=null?'Player interaction':'Friends',fallen:'Game over',familyTree:'Family tree',saves:'Earlier cloud realms',party:'Players and developer options',settings:'Settings',gameOptions:'Game rules',chronicle:'Chronicle',talk:'Talk',sound:'Sound settings',connections:'Connections & saves',room:'Realm',display:'Display settings',build:'Build a settlement',foundFaction:'Found your faction',construction:'Construction site',bed:'Rest in bed',lockedDoor:'Locked door',help:'Controls',special:'S.P.E.C.I.A.L.',pack:'Your pack',spellbook:'Spellbook',quests:'Quest journal',ledger:'Town ledger',radio:'Field Guide',site:context?.name,resident:s.people[context]?.name,node:context?.label,terrain:'Terrain and water',ballista:'Mini-ballista'})[which]??'New Age Nights: Death of Retribution';
 $('title').textContent=which==='pack'?'Inventory':title;
 const sections={social:'Relationships',fallen:'Succession',familyTree:'Household',pack:'Character',spellbook:'Character',special:'Character',quests:'Journal',chronicle:'Journal',ledger:'Settlement',
  build:'Settlement',construction:'Settlement',building:'Interior',resident:'Conversation',parley:'Diplomacy',site:'Travel',
  lockedDoor:'Interaction',bed:'Interaction',corpse:'Scavenging',bodyCart:'Hauling',node:'Field notes',terrain:'Field notes',ballista:'Interaction',radio:'Field guide',
  party:'Campaign',room:'Campaign',saves:'Campaign',talk:'Nearby speech',connections:'Settings',settings:'System',
  gameOptions:'Settings',display:'Settings',sound:'Settings',help:'System'};
 const shell=$('dialog');shell.dataset.sheet=which;
 $('sheetSection').textContent=sections[which]??'New Age Nights';
 shell.classList.toggle('wide-workshop',['pack','spellbook','quests','site','build','ledger','party','fallen','familyTree'].includes(which)||
  which==='building'&&['market','smith'].includes(b?.type));
 let out='';
 if(which==='social'){
  const q=s.players[context],near=q&&!q.ghost&&!q.offline&&q.hp>0&&active.includes(Number(context))&&distance(p,q)<=1.85&&
   (p.inside??null)===(q.inside??null)&&matchingHouseFloor(p,q);
  const peers=q&&!q.ghost?{...socialPeers,[context]:{name:q.name??'Wayfarer',online:active.includes(Number(context)),...socialPeers[context]}}:socialPeers;
  out=socialPane({role,target:context,view:s.socialView,peers,near,button,esc,memberTabs:dialogContext.factionMemberTabs});
 }
 if(which==='corpse'){
  const c=corpse?.corpse;
  const rows=c?Object.entries(corpse.pack??{}).filter(([k,n])=>COMMODITIES.includes(k)&&n>0):[];
  const accessible=c&&canReachCorpse(s,p,corpse);
  out=!c?'<p class="dim">The body is no longer here.</p>':!accessible?'<p class="dim">Stand within reach of the remains to take anything.</p>':
   (rows.length?'<div class="loot-grid">'+rows.map(([k,n])=>'<article class="loot-card"><strong>'+esc(display(k))+' × '+n+'</strong>'+
    button('Take one',{act:'corpseLoot',id:context,item:k,qty:1})+(n>1?' '+button('Take stack',{act:'corpseLoot',id:context,item:k,stack:'yes'}):'')+
    '</article>').join('')+'</div><p>'+button('Loot all',{act:'corpseLoot',id:context,all:'yes'})+'</p>':'<p class="dim">No belongings remain.</p>')+
   (c.meat>0?'<p><strong>Meat available: '+c.meat+'</strong></p>'+button('Harvest 1 Meat',{act:'harvestCorpse',id:context}):'')+
   '<p>'+(!p.bodyCarry&&!p.bodyCart?button('Carry body',{act:'carryCorpse',id:context}):'')+
    bodyCartViews(s).filter(q=>canReachBodyCart(s,p,q)&&distance(q,corpse)<=2.2&&(q.bodyIds?.length??0)<3).slice(0,1)
     .map(q=>button('Load onto nearby handcart',{act:'loadBodyCart',id:q.id,body:context})).join('')+'</p>';
 }
 if(which==='bodyCart'){
  const c=bodyCartViews(s).find(q=>q.id===context),held=corpseOnActor(s,p);
  const bodies=c?.bodyIds?.map(id=>s.drops[id]).filter(d=>d?.corpse)??[];
  out=!c?'<p class="dim">The handcart is no longer here.</p>':
   '<p>Body spaces: '+bodies.length+'/3. Hitch the handcart and walk to pull it outdoors.</p>'+
   (canReachBodyCart(s,p,c)?'<p>'+button(p.bodyCart===c.id?'Unhitch cart':'Hitch cart',{act:'hitchBodyCart',id:context})+
    (held&&bodies.length<3?' '+button('Load carried body',{act:'loadBodyCart',id:context}):'')+'</p>'+
    cartCargoPanel(c,p)+bodies.map(d=>'<article class="loot-card"><strong>'+esc(d.corpse.name)+'</strong>'+button('Unload at your feet',{act:'unloadBodyCart',id:context,body:d.id})+'</article>').join(''):
    '<p class="dim">Stand within reach of a handcart you are allowed to use.</p>');
 }
 if(which==='familyTree')out='<p class="dim">Follow parents and children across generations. A living heir can carry on your run after your death.</p>'+familyChart(p);
 if(which==='fallen')out=showFallen(p);
 if(which==='display'){
  const d=screenSettings.current(),pick=(value,label,current)=>'<option value="'+value+'"'+(value===current?' selected':'')+'>'+label+'</option>';
  const status=screenSettings.status();
  out='<form id="displayForm" class="display-settings"><label>Window mode <select name="mode">'+
   pick('windowed','Windowed',d.mode)+pick('borderless','Fit browser window',d.mode==='fullscreen'?'borderless':d.mode)+'</select></label>'+
   '<label>World view <select name="worldView">'+pick('relief','Orthographic 3D',viewStyle)+pick('flat','Classic 2D',viewStyle)+'</select></label>'+
   '<label>Distance fog <select name="distanceFog">'+pick('standard','Standard',fogPreference)+pick('low','Low-power (closer fog)',fogPreference)+pick('off','Off',fogPreference)+'</select></label>'+
   '<label>Render resolution <select name="resolution">'+pick('auto','Match display (Auto)',d.resolution)+pick('custom','Custom',d.resolution)+'</select></label>'+
   '<div class="display-dimensions"'+(d.resolution==='auto'?' hidden':'')+'><label>Width <input name="width" type="number" min="320" max="4096" step="1" required'+(d.resolution==='auto'?' disabled':'')+' value="'+d.width+'"></label>'+
   '<label>Height <input name="height" type="number" min="180" max="4096" step="1" required'+(d.resolution==='auto'?' disabled':'')+' value="'+d.height+'"></label></div>'+
   '<p class="dim">Custom sizes keep their aspect ratio. '+
   (status?'Current render: '+status.join(' × ')+'. ':'')+'</p>'+
   '<button class="prim" type="submit">Apply display settings</button><p id="displayResult" role="status"></p></form>';
 }
 if(which==='help')out='<div class="control-guide"><details open><summary>Move and look</summary><p><kbd>WASD</kbd> or drag to walk. Hold <kbd>Shift</kbd> while walking to sprint; standing still restores stamina twice as fast as walking. On touch, toggle <b>Sprint</b> to start at 25 stamina or more. Point the mouse to face a direction. Middle-drag pans. Use <kbd>↑</kbd> / <kbd>↓</kbd>, the wheel, or the zoom buttons.</p></details><details><summary>Interact and build</summary><p>Tap or click a target. Use <kbd>E</kbd> for nearby people and doors. <kbd>Shift</kbd>-click inspects the ground, <kbd>Alt</kbd>-click selects an object, and <kbd>B</kbd> opens Build. Raise a claim flag, then build shelter and storage.</p></details><details><summary>Combat and companies</summary><p>Primary click or <kbd>Space</kbd> attacks. On touch, double-tap the map to attack in that direction; a single tap still interacts. While carrying a body, Attack puts it down instead. Hold right-click, <kbd>Q</kbd>, or Block to guard. <kbd>X</kbd> opens the Spellbook; <kbd>H</kbd> heals and <kbd>R</kbd> shields. Use the action bar or <kbd>Shift</kbd> + <kbd>1–7</kbd> for unlocked SPECIAL moves. Select a company with <kbd>1–3</kbd>; <kbd>Shift</kbd>+<kbd>C</kbd> charges, <kbd>G</kbd> holds, <kbd>F</kbd> follows.</p></details><details><summary>Performance</summary><p id="performanceReadout" class="dim"></p></details></div>';

 if(which==='room')out=SELF&&mode==='live'?'<p>Seed '+s.seed+' · Hosted by a player’s PC. This game uses preset conversations and doesn’t require a GPT account.</p>'+
  (party.host?button('Export hero transfer',{act:'localExport',kind:'player'})+' '+button('Export charted world transfer',{act:'localExport',kind:'world'})+' <p class="dim">Export only if you trust the receiving host. The other host stages your signed file and sends back a transfer code.</p>':'')+
  button(party.host?'Players, invites and developer options':'Party and developer options',{act:'partyOpen'})+' '+button('Return to lobby',{act:'lobby'}):mode==='live'?
  '<p>Seed '+s.seed+' · Conversations use preset choices.</p>'+button(party.host?'Players & developer options':'Party information',{act:'partyOpen'})+'<p>The world stops advancing when nobody is playing.</p>'+button('Return to lobby',{act:'lobby'}):
  '<p>'+(mode==='solo'?'Seed '+s.seed+' · Local game. No account, connection, or free-text chat needed. Your realm is stored in this browser.':'Choose a new game or continue from the lobby.')+'</p>'+(mode==='solo'?button('Developer options',{act:'partyOpen'}):'')+(mode?button('Return to lobby',{act:'lobby'}):'');
 if(which==='sound')out='<form class="display-settings" id="soundForm"><label><input name="muted" type="checkbox"'+(audioPref.muted?' checked':'')+'> Mute sound effects</label><label>Sound volume <input name="volume" type="range" min="0" max="100" value="'+audioPref.volume+'"></label><button class="prim" type="submit">Save sound settings</button><p class="dim">Applies to this browser, not the realm or other players.</p></form>';
 if(which==='settings'){
  const options=[['Display','World view, render size and distance fog','displayOptions'],['Sound','Effects and volume','soundOptions'],
   ['Game rules','Difficulty, simulation and world options','gameOptions'],...((SELF||OFFLINE)?[['Connections & saves','Backups and saved realms','connections']]:[])];
  out='<div class="rpg-setting-list">'+options.map(([label,description,act])=>'<button type="button" data-act="'+act+'"><span><b>'+esc(label)+'</b><small>'+esc(description)+'</small></span><span aria-hidden="true">›</span></button>').join('')+'</div>';
 }
 if(which==='gameOptions')out=gameOptionsPanel();
 if(which==='connections')out=connectionsPanel();
 if(which==='talk')out='<form id="talkForm" class="talk-compose" autocomplete="off"><input id="talkInput" name="message" maxlength="360" enterkeyhint="send" aria-label="Message" placeholder="Say something…" required><button class="prim" type="submit">Send</button></form>'+
  '<p id="talkStatus" class="talk-status dim" role="status"></p>'+
  '<section class="heard-nearby" aria-labelledby="heardNearbyTitle"><h3 id="heardNearbyTitle">Recently heard</h3><p id="heardNearbyEmpty" class="dim">Nothing heard nearby yet.</p><ol id="heardNearby" tabindex="0" aria-label="Recent nearby speech"></ol></section>';
 if(which==='chronicle')out=s.log.length?'<ol class="chronicle-list">'+s.log.slice(-20).reverse().map(v=>'<li>'+esc(v.text)+'</li>').join('')+'</ol>':'<p>No events yet.</p>';
 if(which==='party')out=partyPanel(party,s,role,mode==='solo',false,true)+(SELF&&mode&&role===2?hubSettings():'')+(createdPartyLink?'<p>Invite link: <input aria-label="Generated invite" id="createdPartyLink" readonly value="'+esc(createdPartyLink)+'"></p>':'');
 if(which==='lockedDoor'){
  const lock=b?.door,call=lock?.knock,ready=call?.role===p.role&&call.ready&&call.expires>s.time&&s.people[call.resident];
  dialogContext.knockMark=JSON.stringify([lock?.locked,lock?.hp,call?.resident,call?.ready,call?.expires]);
  out=!lock?.locked||lock.hp<=0?'<p>This door is no longer locked.</p>':
   '<p>'+esc(display(b.type))+' · Door health '+lock.hp+'</p>'+
   (ready?'<p>'+esc(ready.name)+' has come to the door.</p>'+button('Talk to '+ready.name,{act:'converse',id:ready.id})+' ':
    button('Knock',{act:'doorChoice',id:b.id,mode:'knock'})+' ')+
   ((p.pack.lockpick??0)>0?button('Pick lock · uses one lockpick',{act:'doorChoice',id:b.id,mode:'pick'})+' ':
    '<button type="button" disabled>Pick lock · no lockpicks</button> ')+
   button('Break down door',{act:'doorChoice',id:b.id,mode:'strike'});
 }
 if(which==='bed'&&!canUseBed(s,p))out='<p>This bed is not available. Use an unassigned bed you own or a public bed.</p>';
 else if(which==='bed')out='<p>Rest here to pass time. In co-op the clock speeds up only when everyone is asleep. Choose Wake or press Escape to get up early. Walking and sprinting cannot wake you.</p>'+
  button('Sleep until dawn',{act:'sleep',mode:'dawn'})+' '+button('Nap one hour',{act:'sleep',mode:'hour'})+
  (familyEligibleBed(s,p)?(s.socialView?.spouse?
   '<p>Both of you must choose this at the same bed at night to try for a child.</p>'+button('Try for a child together',{act:'sleep',mode:'family'}):
   '<p>When your spouse agrees to try for a child, wait for them at the bed and join them for the night.</p>'+button('Join your spouse',{act:'sleep',mode:'family'})):'');
 if(which==='construction'){
  const q=s.retribution?workSite(s,context):s.construction?.[context];
  if(s.retribution){
   const owner=q?.kind==='building'?s.construction[context]?.role:s.buildings[q?.flag]?.generated?0:s.buildings[q?.flag]?.owner??2;
   out=q?'<p><b>'+esc(q.label)+'</b> · '+(q.kind==='building'&&q.work>=q.labor?'Labor complete · ':Math.floor(q.work/q.labor*100)+'% labor · ')+esc(q.state)+'</p>'+
    (q.kind==='road'?'<p>Segment '+(q.index+1)+' of '+q.total+'</p>':'')+
    '<p>Required: '+esc(showQty(q.required??q.materials))+'<br>Delivered: '+esc(showQty(q.materials))+'</p>'+
    (q.autonomous?'<p>The town crew brings these supplies and builds on site.'+(q.need?' '+esc(q.need)+'.':'')+'</p>':
     '<p>Unload only from your pack. When the site is supplied, stay beside it to work, or let a Builder do it.</p>')+
    (canBuildSite(s,p,context)&&Object.keys(q.required??q.materials).length?button('Unload from my pack',{act:'deliverConstruction',id:context})+' ':'')+
    (canBuildSite(s,p,context)?button(q.kind==='road'?'Cancel remaining segments':'Cancel site',{act:q.kind==='road'?'cancelRoad':'cancelConstruction',id:context}):''):
    '<p>No pending work remains at this site.</p>';
  }else out=q?'<p><b>'+esc(display(q.type))+'</b> · '+(q.work>=q.labor?'Labor complete · ':Math.floor(q.work/q.labor*100)+'% labor · ')+esc(q.state)+'</p><p>Materials on site: '+esc(showQty(q.materials))+'. Stand within reach to work, or leave the site to an available resident.</p>'+
   (canBuildSite(s,p,q.id)?button('Cancel and drop materials',{act:'cancelConstruction',id:q.id}):''):'<p>No pending work remains at this site.</p>';
 }
 if(which==='foundFaction'){
  const mark=factionVisuals(s),color=mark.color(playerFactionKey(role));
  out='<form id="factionFoundingForm" class="connection-form"><p class="dim">Your faction’s banner, uniforms and territory share this color. Your identity is saved when the first flag is built.</p>'+
   '<label>Faction name <input name="factionName" type="text" maxlength="36" required placeholder="e.g. The Lantern Pact"></label>'+
   '<label>Faction color <input name="factionColor" type="color" value="'+color+'"></label>'+
   '<button type="submit" class="primary">Choose flag site</button></form>';
 }
 if(which==='build'){
  const groups={settlement:'Settlement',housing:'Housing',workshops:'Workshops',defense:'Defense'};
  const listGroup=k=>HOUSING.includes(k)?'housing':['barracks','range','university','tower'].includes(k)?'defense':k==='smith'||industryStation(k)?'workshops':'settlement';
  const tab=dialogContext.buildTab??'settlement',entries=Object.entries(BUILD).filter(([k])=>listGroup(k)===tab).map(([k,v])=>
   ({id:k,name:v[0],icon:'build',label:groups[tab],
     info:[['Materials',showQty(realmCost(s,v[1],'constructionCost'))],...(usesConstruction(s)?[['Labor',structureLabor(k)+' s']]:[])],
     desc:'Choose a green footprint after selecting this structure.',actions:[rpgButton('Place structure','placement',{type:k},true)]}));
  out=rpgTabs(groups,tab,'buildTab','Construction categories')+
   renderRpgDossier(entries,dialogContext.rpgFocus?.build,{section:'build',name:'Structures'})+
   '<details><summary>Placement and materials</summary><p>Level the footprint first. Stake the site, then supply it from your pack or assign Builders. Red ground is blocked or uneven. Dirt roads need labor; timber and stone roads also need materials.</p></details>';
 }
 if(which==='saves')out=((get(LIVE+'-guest')??[]).map((r,i)=>'<div class="row"><span>Guest of realm '+esc(r.seed)+'</span>'+button('Rejoin',{act:'rejoinGuest',index:i})+'</div>').join('')+(get(ARCHIVE)??[]).map((r,i)=>'<div class="row"><span>'+esc(r.seed?'Realm '+r.seed:'Earlier cloud realm')+(r.gen>=3?' · Continental frontier':r.gen===2?' · Wide frontier':' · Original geography')+'</span>'+button('Continue',{act:'loadEarlier',index:i})+'</div>').join(''))||'<p>No earlier cloud worlds are stored in this browser.</p>';
 if(which==='pack'){
  const held=corpseOnActor(s,p);
  out=(held?'<p>Carrying '+esc(held.corpse.name)+'. '+button('Put down body',{act:'dropCorpse'})+'</p>':'')+inventory(p);
 }
 if(which==='spellbook')out=realmSpellbook(p);
 if(which==='special')out=renderSpecialTree(p,dialogContext.specialTab);
 if(which==='quests'){
  const quests=Object.values(p.quests),view=dialogContext.questTab??'journal';
  const entries=view==='leads'?nearSites(s,p.x,p.y,s.settlementGen>=3?190:28,s.settlementGen).slice(0,4).map((q,i)=>({
   id:'lead-'+i,icon:'journal',name:q.name,label:display(q.kind),info:[['Distance',Math.round(distance(p,q))+' tiles']],
   desc:'Follow a road or set a walking goal. Fog clears as you travel.',actions:[rpgButton('Walk there','goto',{x:q.x,y:q.y},true)]
  })):quests.map(q=>({id:q.id,icon:'journal',name:q.name,label:display(q.state),
   desc:q.hubWaiting?'Awaiting a successor at the original settlement.':q.hubOutcome??q.description??
    (q.kind==='supplies'?'Bring '+q.qty+' '+display(q.item)+'.':q.kind==='hunt'?'Defeat the foe near the marked objective.':'Visit the marked survey point.'),
   actions:q.state==='active'&&q.kind!=='supplies'&&q.target?[rpgButton('Go to objective','goto',{x:q.target.x,y:q.target.y},true)]:[]}));
  out=((s.frontier||s.settlementGen>=2)?rpgTabs({journal:'Journal',leads:'Travel leads'},view,'questTab','Quest sections'):'')+
   renderRpgDossier(entries,dialogContext.rpgFocus?.quests,{section:'quests',name:'Quests',
    empty:view==='leads'?'No nearby settlements are marked.':'Visit a farm, village, town, or city and speak to a resident to find a quest.'});
 }
 if(which==='ledger')out=summary()+worldLedger()+(s.directed?'<hr><p class="dim">'+esc(catalogLine)+'</p>'+button('Export campaign journal',{act:'exportJournal'}):'');
 if(which==='building'){
  const inside=p.inside&&p.inside===b?.id&&b.hp>0;
  const people=inside?Object.values(s.people).filter(n=>n.inside===b.id&&n.hp>0&&matchingHouseFloor(p,n)):[];
  out=(inside?'<h3>Inside '+esc(display(b.type))+'</h3>'+
   people.map(n=>button('Talk to '+n.name,{act:'converse',id:n.id})).join(' ')+
   (s.retribution&&heroBed(s,p)?' '+button('Rest in bed',{act:'openBed'}):'')+'<hr>':'')+buildingPane(b)+(canBuildProperty(s,p,b)&&b.type!=='flag'?'<p>'+button('Demolish building',{act:'demolish',id:b.id})+'</p>':'');
 }
 if(which==='terrain'){
  const x=Math.floor(context.x),y=Math.floor(context.y),tier=roadTier(s,x,y),material=voxelType(s,x,y),water=waterAt(s,x,y);
  const snow=s.snowWater?.[cellKey(x,y)]??0,deposit=industryEarthMaterial(s,x,y);
  out='<p>Tile '+x+', '+y+' · height '+groundHeight(s,x+.5,y+.5).toFixed(2)+' · '+esc(display(material))+' · water '+water+(snow?' · snow '+snow:'')+'</p>'+
    '<p class="dim">Terrain work has a short cooldown. Flatten rounds this tile to the nearest tenth without a full layer of dirt. Water runs downhill through open channels. Earthquakes and plate movement can slump banks or fracture stone into rubble.</p>'+
    (tier?'<p>'+esc(tier==='foot'?'Worn footpath · '+(s.footpaths[cellKey(x,y)]/100).toFixed(2)+' lower':display(tier)+' road')+'</p>':'')+
    button('Dig (1 '+(material==='dirt'?'dirt':'stone')+')',{act:'earth',mode:'dig',x,y})+' '+button('Add dirt (+0.1 height)',{act:'earth',mode:'fill',x,y})+' '+
    button('Place stone',{act:'earth',mode:'stone',x,y})+' '+button('Pour water',{act:'earth',mode:'pour',x,y})+' '+button('Flatten ground',{act:'earth',mode:'flatten',x,y})+(deposit?' '+button('Dig '+display(deposit).toLowerCase(),{act:'earth',mode:'collectMaterial',item:deposit,x,y}):'');
 }
 if(which==='site')out=sitePane(context);
 if(which==='parley'){
  const t=Object.values(s.director?.towns??{}).find(x=>x.flag===context);
  out=localTown(context,t);
 }
 if(which==='resident'){
  const n=s.people[context],qs=Object.values(p.quests).filter(q=>q.person===context);
  out=localResident(n,qs,p);
 }
 if(which==='node'){
  const x=Math.floor(context.x),y=Math.floor(context.y),kind=nodeAt(s,x,y),stock=resourceNodeAt(s,x,y);
  const name=kind&&kind!=='clear'?kind:context.kind;
  const stagedBush=s.settlementGen>=3&&kind==='bush'&&stock?.food!==undefined&&stock?.fiber!==undefined;
  const quantity=stagedBush?' · '+stock.amount+' / '+stock.cap+' available ('+stock.food+' food, '+stock.fiber+' fiber)':
   ['tree','bush','stone','grass'].includes(name)&&stock?' · '+stock.amount+' / '+stock.cap+' available':
   ['water','spring'].includes(name)?' · '+waterAt(s,x,y)+(stock?.kind==='spring'&&stock.cap>0?' / '+stock.cap:'')+' available':'';
  const plant=REALM_FLORA[stock?.species],region=REALM_BIOMES[realmBiomeAt(s,x,y)];
  out='<p>'+esc((plant?.name??display(name))+quantity)+'. '+(kind==='stump'?
   'Leave the stump to let the tree grow back, or left-click it to uproot it.':
   kind==='sapling'?'A young tree. Leave it to grow, or left-click it to clear the tile.':
   kind==='grass'?'Gather 1 fiber by hand. Taking the last fiber clears the clump.':
   stagedBush?'Left-click for food first, then fiber. The bush disappears when stripped.':
   'Walk within reach and left-click this tile to gather one unit.')+'</p>'+
   (region?'<p class="dim">'+esc(region.name+(plant?.fruit?' · Forage: '+display(plant.fruit):''))+'</p>':'')+
   (!stagedBush&&kind==='bush'&&stock?.amount>0?button('Gather 1 fiber',{act:'gather',target:context.id,mode:'fiber'})+' '+
    button('Gather 1 seed',{act:'gather',target:context.id,mode:'seed'}):'');
 }
 if(which==='ballista')out='<p>Stand beside it, face the target, toggle aim, and press Space. Uses bolts.</p>'+button('Toggle aim',{act:'ballista',id:context})+' '+button('Pack up',{act:'ballista',id:context,mode:'pack'});
 if(which==='radio')out=realmGameplayGuide(!!mode);
 html(h,out+(dialogContext.line?'<p class="dialog-result'+(dialogContext.error?' error':'')+'" role="status">'+esc(dialogContext.line)+'</p>':''));
 if(which==='help')updatePerformanceReadout();
 if(which==='gameOptions'&&dialogContext.ruleFilter)filterGameOptions();
}
$('body').addEventListener('toggle',e=>{
 const cargo=e.target.dataset?.cartSection;
 if(cargo&&dialogContext?.which==='bodyCart'&&e.target.isConnected)(dialogContext.cargoDetails??={})[cargo]=e.target.open;
 const member=e.target.dataset?.factionMember;
 if(member&&dialogContext?.which==='social'&&e.target.isConnected)(dialogContext.factionMemberTabs??={})[member]=e.target.open;
 const group=e.target.dataset?.familyGroup;
 if(group!==undefined&&['familyTree','fallen'].includes(dialogContext?.which)){
  (dialogContext.familyGroups??={})[group]=e.target.open;
 }
},true);
$('body').addEventListener('change',async e=>{
 const box=e.target.closest('input[data-faction-seat][data-faction-permission]');
 if(!box||dialogContext?.which!=='social'||dialogContext.factionBusy)return;
 const here=dialogContext;
 (here.factionMemberTabs??={})[box.dataset.factionSeat]=true;
 const controls=[...$('body').querySelectorAll('input[data-faction-permission]')],enabled=box.checked;
 for(const c of controls)c.disabled=true;here.factionBusy=true;
 try{const ok=await action({action:'socialFactionPermission',target:Number(box.dataset.factionSeat),permission:box.dataset.factionPermission,enabled});
  if(!ok&&box.isConnected)box.checked=!enabled;
 }finally{here.factionBusy=false;for(const c of controls)if(c.isConnected)c.disabled=false;if(dialogContext===here)body();}
});
installRealmShop($('body'),{getSession:()=>dialogContext?.shop,redraw:body,checkout:a=>action(a)});
$('body').addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,...a}=b.dataset;
 if(dialogContext?.which==='social'&&['socialOffer','socialReply','socialKick','socialLeave'].includes(act)){
  const held=dialogContext;if(held.socialBusy)return;held.socialBusy=true;b.disabled=true;
  try{await action({action:act,kind:a.kind,id:a.id,...(a.target?{target:Number(a.target)}:{}),...(act==='socialReply'?{accept:a.accept==='yes'}:{})});}
  finally{held.socialBusy=false;if(b.isConnected)b.disabled=false;if(held===dialogContext)body();}
  return;
 }
 if(dialogContext?.which==='special'&&['specialTab','specialLearn','specialSlot','stat','specialMove'].includes(act)){
  const context=dialogContext,surface=b.closest('#body'),scroll=surface?.scrollTop??0;
  if(act==='specialTab')context.specialTab=a.stat;
  else{
   if(context.specialBusy)return;
   context.specialBusy=true;b.disabled=true;
   try{
    const payload={action:act,...a};
    if(act==='specialSlot'){
     payload.slot=Number(a.slot);
     if(equippedSpecial(me())[payload.slot]===a.id)payload.id=null;
    }
    if(!await action(payload))return;
    if(act==='specialMove'&&dialogContext===context){$('dialog').close();return;}
   }finally{context.specialBusy=false;b.disabled=false;}
  }
  if(dialogContext!==context)return;
  body();if(surface)surface.scrollTop=scroll;
  Array.from($('body').querySelectorAll('[data-act="'+act+'"]')).find(el=>el.dataset.id===a.id&&el.dataset.stat===a.stat&&el.dataset.slot===a.slot)?.focus({preventScroll:true});
  return;
 }

 if(dialogContext?.which==='radio'){
  if(act==='guideControls')return open('help');
  if(mode&&act==='guideQuests')return open('quests');
  if(mode&&act==='guideLedger')return open('ledger');
 }
 if(act==='fallExport'&&mode==='solo'&&dialogContext?.which==='fallen'){
  b.disabled=true;const context=dialogContext;
  try{
   if(await exportSoloFall(s,role)===false)throw Error('Export unavailable');
   context.line='Final snapshot downloaded.';context.error=false;
  }catch{context.line='The snapshot could not be downloaded from this browser.';context.error=true;}
  finally{b.disabled=false;if(context===dialogContext)body();}
  return;
 }
 if(act==='endRun'&&dialogContext?.which==='fallen'&&!dialogContext.successionBusy){
  const context=dialogContext;context.successionBusy=true;b.disabled=true;
  try{
   if(!await action({action:'endRun'}))return;
   if(mode==='solo')put(KEY,s);else await action({action:'leave'},true);
   showRealmLobby('This run has ended. Start a new realm when you’re ready.');
  }finally{context.successionBusy=false;b.disabled=false;}
  return;
 }
 if(act==='succession'&&dialogContext?.which==='fallen'&&!dialogContext.successionBusy){
  const context=dialogContext;context.successionBusy=true;b.disabled=true;
  try{if(await action({action:'succession',choice:a.choice,id:a.id}))$('dialog').close();}
  finally{context.successionBusy=false;b.disabled=false;}
  return;
 }
 if(act==='rpgFocus'&&['inventory','spellbook','build','quests','forgeParts','storage'].includes(a.section)){
  const list=b.closest('.rpg-list'),scroll=list?.scrollTop??0;
  (dialogContext.rpgFocus??={})[a.section]=a.id;body();
  const current=[...$('body').querySelectorAll('[data-act=rpgFocus]')].find(n=>n.dataset.section===a.section&&n.dataset.id===a.id);
  const nextList=current?.closest('.rpg-list');if(nextList)nextList.scrollTop=scroll;
  current?.focus({preventScroll:true});
  if(e.detail&&matchMedia('(max-width: 620px)').matches)current?.closest('.rpg-dossier')?.querySelector('.rpg-detail')?.scrollIntoView({block:'nearest'});
  return;
 }
 if(['buildTab','questTab','packFilter'].includes(act)){
  dialogContext[act]=a.kind;body();
  [...$('body').querySelectorAll('[aria-pressed=true]')].find(n=>n.dataset.act===act&&n.dataset.kind===a.kind)?.focus({preventScroll:true});
  return;
 }
 if(act==='localExport'){
  try{
   const r=await fetch('/api/local-transfer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,kind:a.kind})});
   if(!r.ok)throw Error('The transfer could not be exported.');
   const blob=await r.blob(),v=JSON.parse(await blob.text());
   const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='Ashen-'+a.kind+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
   dialogContext.line='Downloaded. Share this fingerprint separately with the receiving host: '+v.sender;dialogContext.error=false;body();
  }catch{dialogContext.line='Could not export. Check that you still own this realm in the same browser.';dialogContext.error=true;body();}
  return;
 }
 if(act==='gameOptions')return open('gameOptions');
 if(act==='connections')return open('connections');
 if(act==='displayOptions')return open('display');
 if(act==='soundOptions')return open('sound');
 if(act==='backupRefresh')return refreshBackupStatus();
 if(act==='backupSync')return localSettings('/api/local-settings',{action:'sync'});
 if(act==='backupDisconnect'){
  if(confirm('Stop future GitHub backups? Existing checkpoints and local saves will stay intact.'))await localSettings('/api/local-settings',{action:'disconnect'});
  return;
 }
 if(act==='realmOptionsReset'){if(confirm('Restore the default game rules? This will not reset your world or progress.'))await saveGameOptions(null);return;}
 if(act==='hubSetting'){await hubPreference(a.enabled==='yes');return;}
 if(act==='hubSync'){await fetchHub(true);return;}
 if(act==='hubPage'){dialogContext.hubPage=Number(a.page);body();return;}
 if(act==='hubOffer'){
  const previous=dialogContext;
  if(await action({action:'hubOffer',id:a.id,quest:a.quest})&&dialogContext===previous){previous.line='Quest added as an offer. Accept it below to begin.';previous.error=false;body();}
  return;
 }
 if(act==='demolish'){
  if(!confirm('Demolish this building? Its stock will be left outside for the faction owner. This cannot be undone.'))return;
  const here=dialogContext;
  if(await action({action:'demolish',id:a.id})&&here===dialogContext)$('dialog').close();
  return;
 }
 if(act==='reserveHome'){await action({action:'reserveHome',id:a.id,reserve:a.reserve==='yes'});return;}
 if(act==='commissionRegiment'){await action({action:'commissionRegiment',id:a.id});return;}
 if(act==='residentGift'){await action({action:'dialogue',id:a.id,choice:'gift',item:a.item});return;}
 if(act==='doorChoice'){
  const prior=dialogContext;
  if(await action({action:'door',id:a.id,mode:a.mode})&&dialogContext===prior&&!s.buildings[a.id]?.door?.locked)$('dialog').close();
  return;
 }
 if(act==='localReply'){
  if(a.choice==='declareWar'&&!confirm('Declare war? This faction may send an army against your settlement.'))return;
  const here=dialogContext,ok=await action({action:'dialogue',id:a.id,banner:a.banner==='yes',choice:a.choice,job:a.job});
  if(ok&&here===dialogContext&&a.choice==='tryChild')$('dialog').close();
  return;
 }
 if(act==='talkPage'){dialogContext.page=a.kind;dialogContext.line='';body();return;}
 if(act==='residentService'){
  const n=s.people[a.person],work=s.buildings[a.id];
  if(n&&work&&work.hp>0&&distance(n,me())<=2.2&&n.inside===work.id&&me().inside===work.id)return open('building',work.id);
  dialogContext.line=!work||work.hp<=0?'That workplace is no longer available.':
   n?.civicStall?.phase==='open'&&!n.civicStall.counter?'This merchant is selling from their outdoor stall. Select an item above.':
   n?.inside!==work.id?'They’re away from their post. Try again when they return to the '+display(work.type).toLowerCase()+'.':
   'Meet them inside the '+display(work.type).toLowerCase()+' to use that service.';
  dialogContext.error=false;body();return;
 }
 if(act==='gearPackTab'||act==='gearForgeTab'){
  dialogContext[act==='gearPackTab'?'packTab':'gearTab']=a.kind;dialogContext.line='';body();
  [...$('body').querySelectorAll('[aria-pressed=true]')].find(n=>n.dataset.act===act&&n.dataset.kind===a.kind)?.focus({preventScroll:true});return;
 }
 if(act==='gearSocket')a.socket=Number(a.socket);
 if(act==='gearSalvage'&&!confirm('Salvage this item for one material? Its parts and fitted runes are lost.'))return;
 if(['forgeCategory','counterTab','orderTab'].includes(act)){
  dialogContext[{forgeCategory:'category',counterTab:'tradeTab',orderTab:'orderTab'}[act]]=a.kind;
  dialogContext.line='';body();return;
 }
 if(act==='orderAmount'){
  const orders=dialogContext.orderDraft??={sell:{},buy:{}},side=orders[dialogContext.orderTab??'sell'];
  side[a.item]=Math.max(0,Math.min(500,(side[a.item]??0)+Number(a.qty)));body();return;
 }
 if(act==='localOrder'){
  const {sell,buy}=dialogContext.orderDraft??{sell:{},buy:{}};
  if(await action({action:'market',id:a.id,sell,buy})){dialogContext.orderDraft=null;dialogContext.line='The market crew is loading your order.';body();}return;
 }
 if(act==='partyOpen')return open('party');
 if(act==='resumeCopy'){try{await navigator.clipboard.writeText(key);hint('Private resume code copied. Never share it.');}catch{hint('Clipboard access was blocked.');}return;}
 if(act==='rejoinGuest'){const row=(get(LIVE+'-guest')??[])[Number(a.index)];if(!mode&&row?.room){$('dialog').close();await live(null,false,{action:'status',room:row.room});}return;}
 if(act.startsWith('party')&&act!=='party'){
  const kind=act==='partyLinkWorld'?'world':act==='partyLinkPlayer'?'player':null;
  if(kind){
   const v=await net?.send({action:'partyInvite',kind},true);
   if(!v?.result?.ok){hint(v?.result?.message??'Invite could not be created.');return;}
   const q=v.result;
   createdPartyLink=location.origin+'/#party='+q.room+'.'+q.token+'.'+q.kind;body();
   try{await navigator.clipboard.writeText(createdPartyLink);hint(q.message);}catch{$('createdPartyLink')?.select();}
   return;
  }
  if(act==='partyApprove'&&!confirm('Add the charted region of this source world to your campaign? The original source world stays unchanged.'))return;
  if(act==='partyBan'&&!confirm('Ban this player from your realm?'))return;
  if(act==='partyRevoke'){createdPartyLink='';}
  const annex=['partyApprove','partyDecline'].includes(act);
  if(await action({action:annex?'partyAnnex':act,targetRole:Number(a.targetRole)||undefined,...(annex?{approve:act==='partyApprove'}:{})}))body();
  return;
 }
 if(act==='lobby'){
  if(mode==='solo')put(KEY,s);else await action({action:'leave'},true);
  showRealmLobby();return;
 }
 if(act==='loadEarlier'){const row=(get(ARCHIVE)??[])[Number(a.index)];if(!mode&&row?.key){$('dialog').close();await live(row.key);}return;}
 if(act==='copy'){try{await navigator.clipboard.writeText(invite);hint('Invite copied.');}catch{$('invite').select();}return;}
 if(act==='view')return open('building',a.id);
 if(act==='clearSpell'){if(await action({action:'readySpell',spell:null}))body();return;}
 if(act==='marchAll'){
  if(await action({action:'order',kind:'all',order:'follow'})){$('dialog').close();hint('Your companies are forming up behind the banner.');}
  return;
 }
 if(act==='viewConstruction')return open('construction',a.id);
 if(act==='openBed')return open('bed');
 if(act==='sleep'){
  if(await action({action:'sleep',mode:a.mode})){stopMotion();$('dialog').close();hud(true);if(a.mode!=='family'||!s.socialView?.spouse)hint('Resting. Choose Wake or press Escape to get up.');}
  return;
 }
 if(act==='converse'){await talkTo(a.id);return;}
 if(act==='exportJournal'){
  const report={schema:1,seed:s.seed,gameTime:Math.floor(s.time),entries:s.director?.journal??[]};
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  const download=document.createElement('a');download.href=url;download.download='ashen-realm-campaign.json';download.click();setTimeout(()=>URL.revokeObjectURL(url),5000);return;
 }
 if(act==='placement'&&a.type==='flag'&&!playerFactionStyle(s,role))return open('foundFaction');
 if(['placement','roadmode','wallmode','zoning'].includes(act)){
  cursor=null;placementPreview=null;
  if(act==='zoning')blockInput('mouse',false);
  placing=act==='placement'?a:act==='zoning'?{id:a.id,type:'marketZone',points:[]}:{...a,type:act==='wallmode'?'wall':'road'};
  $('dialog').close();hint(act==='placement'?'Click a green site.':act==='zoning'?'Left-click adds a corner. Right-click removes it. E finalizes. Esc cancels.':'Click the '+placing.type+' start, then the endpoint.');return;
 }
 if(act==='goto'){action({action:'move',x:Number(a.x),y:Number(a.y)});$('dialog').close();pan=false;return;}
 if(act==='drawWell'){const here=dialogContext;if(await action({action:act,id:a.id})&&dialogContext===here)body();return;}
 if(['cartStore','cartTake'].includes(act)){
  const here=dialogContext,b=e.target.closest('button');
  if(!b||b.disabled)return;b.disabled=true;
  try{if(await action({action:act,id:a.id,item:a.item,qty:Number(a.qty)})&&dialogContext===here)body();}
  finally{if(b.isConnected)b.disabled=false;}
  return;
 }
 if(['carryCorpse','dropCorpse','hitchBodyCart','loadBodyCart','unloadBodyCart'].includes(act)){
  const here=dialogContext;
  if(await action({action:act,id:a.id,body:a.body})&&dialogContext===here){
   if(act==='carryCorpse'||act==='hitchBodyCart'||act==='loadBodyCart'&&here.which==='corpse'){$('dialog').close();selected=null;}
   else body();
  }
  return;
 }
 if(act==='corpseLoot'||act==='harvestCorpse'){
  const here=dialogContext,ok=await action({action:act,id:a.id,item:a.item,qty:Number(a.qty)||1,all:a.all==='yes',stack:a.stack==='yes'});
  if(ok&&dialogContext===here)body();return;
 }
 if(a.qty)a.qty=Number(a.qty);if(a.self)a.self=true;
 if(act==='ability')a.target=selected?.sel==='enemy'?selected.id:null;
 if(act==='plant'){a.x=me().x;a.y=me().y;}
 if(await action({action:act,...a})){

  if(act==='gather'){
   $('dialog').close();selected=null;hint('Resource gathered.');return;
  }
  if(act==='muster')hint('Troops are marching to their formation positions.');
  if(act==='attack')hint('Attack landed.');
  if(act==='ballista'&&a.mode==='pack'){$('dialog').close();selected=null;return;}
  body();
 }
});
$('body').addEventListener('input',e=>{
 if(e.target.id==='ruleFilter'&&dialogContext?.which==='gameOptions'){dialogContext.ruleFilter=e.target.value;filterGameOptions();}
});
$('body').addEventListener('invalid',e=>{
 if(e.target.form?.id==='realmOptionsForm')e.target.closest('details').open=true;
},true);
$('body').addEventListener('toggle',e=>{
 if(dialogContext?.which!=='gameOptions'||!e.target.dataset.optionGroup||!e.target.isConnected)return;
 dialogContext.optionGroups=new Set([...$('body').querySelectorAll('[data-option-group][open]')].map(d=>d.dataset.optionGroup));
},true);
$('body').addEventListener('change',e=>{
 const gearField=e.target.dataset.gearChange;
 if(dialogContext&&['gearPartFilter','gearKind','gearFocus'].includes(gearField)){
  dialogContext[gearField]=e.target.value;if(gearField==='gearKind')dialogContext.gearParts={};body();return;
 }
 if(dialogContext&&e.target.dataset.gearPart!==undefined){
  (dialogContext.gearParts??={})[e.target.dataset.gearPart]=e.target.value;return;
 }
 if(e.target.form?.id==='displayForm'&&e.target.name==='resolution'){
  const show=e.target.value==='custom';
  const dimensions=e.target.form.querySelector('.display-dimensions');
  dimensions.hidden=!show;
  for(const input of dimensions.querySelectorAll('input'))input.disabled=!show;
 }
});
$('body').addEventListener('submit',async e=>{
 e.preventDefault();
 if(e.target.id==='factionFoundingForm'){
  const f=new FormData(e.target),factionName=cleanFactionName(f.get('factionName')),factionColor=cleanFactionColor(f.get('factionColor'));
  if(!factionName||!factionColor){dialogContext.line='Choose a faction name and color.';dialogContext.error=true;body();return;}
  cursor=null;placementPreview=null;placing={type:'flag',factionName,factionColor};
  $('dialog').close();hint('Click a green site for your banner.');return;
 }

 if(e.target.id==='githubBackupForm'){
  if(connectionBusy||!e.target.reportValidity())return;
  const f=new FormData(e.target);e.target.elements.token.value='';
  await localSettings('/api/local-settings',{action:'connect',repository:f.get('repository'),token:f.get('token')});return;
 }
 if(e.target.id==='transferStageForm'){
  if(connectionBusy||!e.target.reportValidity())return;
  const pane=dialogContext,f=new FormData(e.target),file=f.get('file');
  try{
   if(file.size>2100000)throw Error('Choose a signed transfer file under 2.1 MB.');
   const raw=await file.text();
   if(dialogContext===pane)await localSettings('/api/local-stage',{file:raw,fingerprint:f.get('fingerprint').toLowerCase()});
  }catch(err){if(dialogContext===pane){pane.line=err.message;pane.error=true;body();}}
  return;
 }
 if(e.target.id==='gearAssembleForm'){
  if(!e.target.reportValidity())return;
  const d=dialogContext,parts=new FormData(e.target).getAll('part');
  if(await action({action:'gearAssemble',id:e.target.dataset.id,kind:e.target.dataset.kind,parts})&&dialogContext===d){d.gearParts={};body();}
  return;
 }
 if(e.target.id==='realmOptionsForm'){
  if(!e.target.reportValidity())return;
  const source=mode?s:{calendar:{version:1,anchor:30,pace:5},options:get(OPTIONS_KEY)??{}};
  const changes={};for(const [k,v] of new FormData(e.target))if(Object.hasOwn(REALM_OPTIONS,k)&&Number(v)!==realmOption(source,k))changes[k]=Number(v);
  if(!Object.keys(changes).length){dialogContext.line='No changes to save.';dialogContext.error=false;body();return;}
  await saveGameOptions(changes);return;
 }
 if(e.target.id==='displayForm'){
  const f=new FormData(e.target),prev=screenSettings.current();
  const submit=e.target.querySelector('button[type=submit]');submit.disabled=true;
  try{
   const resolution=f.get('resolution'),result=await screenSettings.apply({mode:document.fullscreenElement?'fullscreen':f.get('mode'),resolution,
    width:resolution==='custom'?Number(f.get('width')):prev.width,height:resolution==='custom'?Number(f.get('height')):prev.height});
   if(result.ok){
    fogPreference=chooseFog(f.get('distanceFog'));put(FOG_PREF,fogPreference);
    viewStyle=f.get('worldView')==='flat'?'flat':'relief';if(viewStyle==='flat')changePerspective(false);put(VIEW_PREF,viewStyle);
    screenSettings.resize(cam);if(dialogContext?.which==='display')body();
   }
   if($('displayResult'))$('displayResult').textContent=result.message;
  }finally{submit.disabled=false;}
  return;
 }
 if(e.target.matches('.party-perms')){
  const f=new FormData(e.target);await action({action:'partyPerms',targetRole:Number(e.target.dataset.role),permissions:f.getAll('permissions'),aiAllowed:f.has('ai')});body();return;
 }
 if(e.target.id==='partyEvent'||e.target.id==='partyStock'){
  const f=Object.fromEntries(new FormData(e.target));
  if(e.target.id==='partyEvent'&&!confirm('Start this event in the current world?'))return;
  await action({action:e.target.id==='partyEvent'?'partyEvent':'partyStock',...f,mode:'direct'});body();return;
 }
 if(e.target.id==='tradeform'){
  const sell={},buy={};
  for(const [k,n] of new FormData(e.target)){const v=Number(n);if(v>0)(k[0]==='s'?sell:buy)[k.slice(2)]=v;}
  if(await action({action:'market',id:e.target.dataset.id,sell,buy})){
   $('dialog').close();hint('Order finalized. The market crew is loading your trade.');
  }
 }
});
$('body').addEventListener('submit',e=>{
 if(e.target.id!=='soundForm')return;
 e.preventDefault();const data=new FormData(e.target);
 audioPref=impactSettings({muted:data.has('muted'),volume:Number(data.get('volume'))});
 put(AUDIO_PREF,audioPref);impactAudio.settings(audioPref);impactAudio.unlock();
 dialogContext.line='Sound settings saved.';body();
});
$('body').addEventListener('submit',async e=>{
 if(e.target.id!=='talkForm')return;
 e.preventDefault();
 const form=e.target,input=form.elements.message,button=form.querySelector('button'),status=$('talkStatus');
 if(button.disabled||!mode)return;
 const submitted=input.value,message=cleanRealmSpeech(submitted);
 if(!message){status.textContent='Enter a message of up to '+SPEECH_LIMIT+' characters.';return;}
 const current=mode,scope=dialogContext;
 button.disabled=true;status.textContent='';
 try{
  let result;
  if(current==='solo'){
   const now=performance.now();
   result=soloSpeech.say(soloSpeechRoom,me().id,message,now);
   overheadSpeech.receive(soloSpeech.view(soloSpeechRoom,now),now);
  }else{
   const v=await net?.send({action:'realmSay',text:message},true);
   result=v?.result??{ok:false,message:'Could not send. Try again.'};
  }
  if(dialogContext!==scope||!form.isConnected)return;
  if(result.ok){
   // Acknowledgement belongs to this draft, not any text typed while waiting.
   if(input.value===submitted)input.value='';
   status.textContent='Sent.';
   input.focus({preventScroll:true});
  }else status.textContent=result.message;
 }catch{if(form.isConnected)status.textContent='Could not send. Try again.';}
 finally{button.disabled=false;}
});
function useSpecial(stat){
 if(layoutEditor.active())return;
 const move=unlockedMoves(me(),s.time).find(o=>o.id===stat);
 if(!mode||!move||move.seconds||me().hp<=0)return;
 const target=selected?.sel==='enemy'?selected.id:null;
 void action(move.tree?{action:'specialMove',id:move.id}:{action:'ability',stat,target}).then(ok=>{if(ok)hint(move.name);});
}
$('abilityBar').addEventListener('click',e=>{const b=e.target.closest('[data-special]');if(b)useSpecial(b.dataset.special);});
function keydown(e){
 if(e.isComposing||e.keyCode===229)return;
 if(layoutEditor.key(e))return;
 if(e.key==='Enter'&&!e.repeat&&mode&&$('gameMenu').hidden&&!$('dialog').open&&
    !['INPUT','SELECT','TEXTAREA','BUTTON','A','SUMMARY'].includes(e.target.tagName)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  e.preventDefault();openTalk();return;
 }
 if(e.key==='Escape'&&!$('gameMenu').hidden){e.preventDefault();interactiveMenu(false,true);return;}
 if(!$('gameMenu').hidden&&!e.synthetic)return;
 const panel=['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||$('dialog').open;
 if(!mode||panel){revealFirst.reset();return;}
 if(revealFirst.key(e,true)){e.preventDefault();return;}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(k==='shift'){sample(performance.now());shiftKeys.add(e.code||'Shift');return;}
 if(e.shiftKey&&/^Digit[0-9]$/.test(e.code??'')){
  e.preventDefault();if(!e.repeat){const key=Number(e.code.at(-1));useSpecial(key>=1&&key<=7?Object.keys(STATS)[key-1]:equippedSpecial(me())[key===0?2:key-8]);}return;
 }
 if(k==='i'&&!e.repeat){e.preventDefault();open('pack');return;}
 if(k==='v'&&firstUnlocked&&viewStyle==='relief'&&!e.repeat){e.preventDefault();changePerspective(!cam.fp);return;}
 if(k==='escape'&&!me().rest&&cam.fp&&document.pointerLockElement===canvas){document.exitPointerLock?.();return;}
 if(['arrowup','arrowdown','w','a','s','d','e','b','q','h','r',' ','1','2','3','c','g','f','escape'].includes(k))e.preventDefault();
 if(k==='arrowup'||k==='arrowdown')zoom(k==='arrowup'?1:-1);
 if('wasd'.includes(k)&&k.length===1){if(!movingInput()){walkFrames=0;walkMoved=0;walkPeak=0;}sample(performance.now());if(!e.synthetic&&!touchX&&!touchY)releaseTouchFacing();keys.add(k);}
 if(e.repeat)return;
 if(k==='e')interact();if(k===' '&&!placing)attack();if(k==='b')open('build');
 if(s.combatRules===2){
  if(k==='q')blockInput('key',true);
  if(k==='h')action({action:'spell',spell:'heal',...(selected?.sel==='person'?{target:selected.id}:{})});
  if(k==='r')action({action:'spell',spell:'shield'});
 }
 if(k==='escape'){if(me().rest){void action({action:'wake'},true);return;}if(placing?.type==='marketZone'&&placing.pending)return;placing=null;army=null;selected=null;pan=false;}
 if(/^[123]$/.test(k))chooseArmy({1:'melee',2:'ranged',3:'magic'}[k]);
 if(k==='x'&&!placing&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();open('spellbook');return;}
 if(k==='c'&&e.shiftKey){order('charge');return;}
 if(k==='g'||k==='f')order(k==='g'?'hold':'follow');
}
const touchControls=attachTouchControls({
 canvas,canPlay:()=>!!mode&&!layoutEditor.active()&&$('gameMenu').hidden&&!$('dialog').open&&!cam.fp&&me().hp>0,
 canDouble:()=>!placing&&!touchInspect,
 pinchZoom(logRatio){
  // cam.f is logarithmic: match the scale change to the distance between fingers.
  const range=zoomRange();
  if(range>0)cam.f=Math.max(0,Math.min(1,cam.f+logRatio/range));
 },
 panCamera:panByScreen,
 sprintButton:$('touchSprint'),
 canSprint:()=>!!mode&&!layoutEditor.active()&&$('gameMenu').hidden&&!$('dialog').open&&!cam.fp&&me().hp>0&&(mode==='solo'||s.autoSprintVersion===1),
 toggleSprint(){sample(performance.now());setTouchSprint(!touchSprint);},
 move(x,y){
  const held=touchX!==0||touchY!==0;
  sample(performance.now());touchX=x;touchY=y;
  if(x||y){touchOwnsFacing=true;pointer=null;}
  if(held&&!movingInput()){if(mode==='live')travel.stop();else if(mode==='solo')stopRealmStride(me());}
 },
 tap(e){touchOwnsFacing=true;pointer=null;drag={button:0,directTap:true};mapRelease(e);},
 doubleTap(e){
  if(placing||touchInspect)return;
  if(dropBodyWithAttack()||guardKey)return;
  sample(performance.now());touchOwnsFacing=true;pointer=null;
  const p=me(),eye=mode==='live'&&localPose?{...p,...localPose}:p;
  const point=canvasPoint({x:e.clientX,y:e.clientY});
  // Use the player's plane, not the distant terrain behind the touch.
  const aim=pointerWorldAim(cam,eye,drawingRelief?realmVisualHeight(s,eye,.56):0,point.x,point.y,drawingRelief);
  if(!aim)return;
  pointer=null;localAim=aim;
  if(s.combatRules===2)void primaryCombat(aim);
  else{
   const foe=frontActor(eye,aim);
   if(foe)void action({action:'attack',target:foe.id,aim});
  }
 },
 });
 document.querySelectorAll('[data-touch-action]').forEach(button=>{
  button.onclick=()=>{
   const key=button.dataset.touchAction;interactiveMenu();
   if(key==='inspect'){if(!placing){touchInspect=true;hint('Tap or click a terrain tile to inspect it.');}return;}
   if(key==='undoFlag'){if(placing?.type==='marketZone'&&!placing.pending&&placing.points.length){placing.points.pop();hud();}return;}
   if(key==='escape')touchInspect=false;
   keydown({key,target:canvas,synthetic:true,preventDefault(){}});hud();
  };
 });
 resetTouch=()=>touchControls.reset();
 window.addEventListener('keydown',keydown);
window.addEventListener('keyup',e=>{
 if(revealFirst.key(e,false)){e.preventDefault();return;}
 const k=e.key.toLowerCase();
 if(k==='shift'){sample(performance.now());shiftKeys.delete(e.code||'Shift');return;}
 if(k==='q')blockInput('key',false);
 if(!keys.has(k))return;
 sample(performance.now());keys.delete(k);
 if(!movingInput()){if(mode==='live')travel.stop();else if(mode==='solo')stopRealmStride(me());}
});
window.addEventListener('blur',()=>{revealFirst.reset();if(movingInput()||shiftKeys.size||guardKey||drag)stopMotion();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(movingInput()||shiftKeys.size||guardKey||drag))stopMotion();});
window.addEventListener('pagehide',()=>{if(mode==='solo')put(KEY,s);});
// Feed gamepad through the same motion buffer, actions and targeting as PC/touch.
function setPadMovement(x,y){
 const was=padX!==0||padY!==0;padX=x;padY=y;
 if(was&&!movingInput()){if(mode==='live')travel.stop();else if(mode==='solo')stopRealmStride(me());}
}
function clearPadInput(now,announce=false){
 if(padX||padY)sample(now);
 setPadMovement(0,0);if(guardInputs.has('gamepad'))blockInput('gamepad',false);
 if(announce){padOwnsCursor=false;padSprint=false;padCursorMode=false;padCursor=null;padMenus.closeTyping();reticle.hidden=true;}
}
function pointForPad(){
 const b=canvas.getBoundingClientRect(),aim=padCursor??[.5,.5];
 return {clientX:b.left+b.width*aim[0],clientY:b.top+b.height*aim[1],button:0};
}
function padClick(){
 if(cam.fp?!placing:!padCursor)return void interact();
 drag={button:0,directTap:true,gamepad:true};mapRelease(pointForPad());pointer=null;
}
function pollRealmGamepad(now){
 const dt=Math.min(.06,Math.max(0,(now-padAt)/1000));padAt=now;
 const creator=$('characterCreator');
 const root=creator?.open?creator:$('dialog').open?$('dialog'):!$('gameMenu').hidden?$('gameMenu'):!mode?$('lobby'):null;
 if(root!==padScope){padScope=root;padMovementNeedsCenter=true;padGuardNeedsRelease=true;}
 const state=realmPad.poll(now,!document.hidden&&document.hasFocus());
 const ready=!!state?.ready;
 const padState=ready?'ready':state?'neutral':'inactive';
 if(canvas.dataset.gamepad!==padState)canvas.dataset.gamepad=padState;
 if(!ready){clearPadInput(now,!state&&padReady);padReady=!!state;reticle.hidden=true;return;}
 padReady=true;
 if(layoutEditor.pad(state,dt,PAD)){clearPadInput(now);reticle.hidden=true;return;}
 if(state.look.some(x=>x!==0)||state.navigate&&root||padActivityButtons.some(state.pushed))padOwnsCursor=true;
 if(!root&&!touchX&&!touchY&&(state.look.some(Boolean)||state.move.some(Boolean)||state.pushed(PAD.attack)))releaseTouchFacing();
 if(state.move[0]===0&&state.move[1]===0)padMovementNeedsCenter=false;
 if(!state.down(PAD.guard))padGuardNeedsRelease=false;
 if(root){
  clearPadInput(now);
  reticle.hidden=true;
  if(padMenus.update(state,null))return;
  if(state.pushed(PAD.back)||state.pushed(PAD.menu)){
   if(root===creator){$('characterCreatorBack').click();return;}
   if(root===$('dialog')){
    if(dialogContext?.which==='fallen')return;
    if(!$('menuBack').hidden)$('menuBack').click();else $('dialog').close();
    return;
   }
   if(root===$('gameMenu')){interactiveMenu(false,true);return;}
   if(state.pushed(PAD.menu)){interactiveMenu(true);return;}
  }
  padMenus.update(state,root);
  return;
 }
 if(!mode||me().hp<=0){clearPadInput(now);return;}
 if(state.pushed(PAD.menu)){interactiveMenu(true);return;}
 if(state.pushed(PAD.back)){
  keydown({key:'Escape',target:canvas,synthetic:true,preventDefault(){}});
  padCursorMode=false;padCursor=null;reticle.hidden=true;
 }
 if(state.pushed(PAD.sprint)){
  if(mode==='solo'||s.autoSprintVersion===1){padSprint=!padSprint;hint(padSprint?'Controller sprint on · starts at 25 stamina.':'Controller sprint off.');}
 }
 if(state.pushed(PAD.cursor)&&!cam.fp){
  padCursorMode=!padCursorMode;padCursor=null;
 }
 if(state.pushed(PAD.zoomOut))zoom(-1);
 if(state.pushed(PAD.zoomIn))zoom(1);
 if(state.pushed(PAD.inventory)){
  if(placing?.type==='marketZone'){if(!placing.pending&&placing.points.length){placing.points.pop();hud(true);}}
  else if(!placing){open('pack');return;}
 }
 if(state.pushed(PAD.spells)){
  if(placing?.type==='marketZone')void interact();
  else if(!placing){open('spellbook');return;}
 }
 // First-person remains behind the existing unlock. Where already enabled,
 // the pad can drive it without a mouse pointer lock.
 const [lx,ly]=state.look,look=Math.hypot(lx,ly)>.001;
 if(cam.fp&&look){
  cam.fp.yaw=(cam.fp.yaw+lx*2.8*dt)%(2*Math.PI);
  cam.fp.pitch=Math.max(-1.42,Math.min(1.42,cam.fp.pitch-ly*2.15*dt));pointer=null;
  localAim=[Math.cos(cam.fp.yaw),Math.sin(cam.fp.yaw)];
 }else if(!cam.fp&&padOwnsCursor&&(padCursorMode||placing)){
  if(!padCursor||!!placing!==padWasPlacing)padCursor=[.5,.5];
  padCursor=[Math.max(.025,Math.min(.975,padCursor[0]+lx*.72*dt)),Math.max(.04,Math.min(.96,padCursor[1]+ly*.88*dt))];
  const e=pointForPad();pointer={x:e.clientX,y:e.clientY};
  if(placing)cursor=screen(e);
  reticle.style.left=(canvas.offsetLeft+canvas.clientWidth*padCursor[0])+'px';
  reticle.style.top=(canvas.offsetTop+canvas.clientHeight*padCursor[1])+'px';reticle.hidden=false;
 }else{
  reticle.hidden=true;padCursor=null;
  if(look){
   pointer=null;
   const q=drawingRelief?screenShift3d(cam,lx,ly):{x:lx,y:ly};localAim=realmMotionVector(q.x,q.y);
  }else if((state.move[0]||state.move[1])&&!localAim){
   pointer=null;
   const [u,v]=state.move,q=drawingRelief?screenShift3d(cam,u,v):{x:u,y:v};localAim=realmMotionVector(q.x,q.y);
  }
 }
 padWasPlacing=!!placing;
 sample(now);setPadMovement(...(padMovementNeedsCenter?[0,0]:state.move));
 const guarding=!placing&&!padGuardNeedsRelease&&state.down(PAD.guard);
 if(guarding!==guardInputs.has('gamepad'))blockInput('gamepad',guarding);
 if(state.pushed(PAD.accept))padClick();
 else if(state.pushed(PAD.attack)&&!placing&&!dropBodyWithAttack())void primaryAction(padCursor?targetAt(screen(pointForPad())):null);
}
window.addEventListener('blur',()=>{realmPad.reset();clearPadInput(performance.now());reticle.hidden=true;});
document.addEventListener('keydown',e=>{
 // Some console browsers expose gamepad buttons as navigation keys too.
 // Do not suppress actual keyboard, mouse or touch events.
 if(padReady&&typeof e.key==='string'&&e.key.startsWith('Gamepad'))e.preventDefault();
},true);
function zoomMinimum(){return s.settlementGen>=3?Math.min(1.05,cam.w/800):Math.min(2.0,cam.w/270);}
function zoomRange(){return Math.log(Math.max(36,Math.min(cam.w/5.3,cam.h/3.5))/zoomMinimum());}
function zoomScale(){return zoomMinimum()*Math.exp(zoomRange()*cam.f);
}
function updatePerformanceReadout(){
 const el=$('performanceReadout');if(el)el.textContent='This browser: '+Math.round(fps)+' FPS · '+frameMs.toFixed(1)+' ms drawing · peak '+maxFrameMs.toFixed(0)+' ms'+(mode==='solo'?' · '+simMs.toFixed(1)+' ms world step (peak '+maxSimMs.toFixed(0)+' ms)':'')+(mode==='live'?' · '+Math.round(rtt)+' ms game reply (not network ping) · '+Math.round(replyTransfer)+' ms reading body · '+replyDecode.toFixed(1)+' ms parsing'+
  (Number.isFinite(serverWork.realm)?' · '+Math.round(serverWork.realm)+' ms host work'+
   (Number.isFinite(serverWork.save)?', including '+Math.round(serverWork.save)+' ms saving':'')+
   (Number.isFinite(serverWork.frame)?' and '+Math.round(serverWork.frame)+' ms preparing state':''):''):'')+(walkFrames?' · last walk '+walkMoved+'/'+walkFrames+' frames moved, largest step '+walkPeak.toFixed(2)+' tiles':'');
}
let prev=performance.now(),spill=0;
const previewPalette={ok:['#54ce7024','#7fe99591'],bad:['#e8535625','#f37a7a94'],okHover:['#57ed7050','#b6f9b0'],badHover:['#ed4b4f50','#ffb0a3']};
let placementPreview=null;
function roadChoice(plan,pt){
 return {flag:plan.id,kind:plan.kind,tier:plan.tier,sx:plan.start?.x,sy:plan.start?.y,x:pt.x,y:pt.y};
}
function inspectPlacement(plan,pt){
 const p=me(),x=Math.floor(pt.x),y=Math.floor(pt.y);
 if(plan.type==='road'){
  if(plan.start)return inspectRoadPlacement(s,p,roadChoice(plan,pt));
  return inspectRoadTile(s,p,roadChoice(plan,pt),x,y);
 }
 return inspectStructurePlacement(s,p,plan.type,x+.5,y+.5);
}
function placementCandidates(plan){
 // Keep both render modes readable at a distance. The seven-tile building
 // range fits in this viewport; longer routes retain a full traced preview.
 const p=me(),r=plan.type==='road'?14:9,u=Math.floor(plan.heightOnly?p.x:cam.x),v=Math.floor(plan.heightOnly?p.y:cam.y);
 const key=[s.mapRevision,p.fogRevision,Math.floor(s.time*3),Math.round(p.x*4),Math.round(p.y*4),u,v,Math.floor(cam.x),Math.floor(cam.y),Math.round(cam.scale),Number(drawingRelief)].join('/');
 if(placementPreview?.world===s&&placementPreview.plan===plan&&placementPreview.key===key)return placementPreview;
 const visible=[];
 const span=Math.min(r,Math.ceil(Math.max(cam.w,cam.h)/Math.max(1,cam.scale)*.71)+2);
 for(let y=v-span;y<=v+span;y++)for(let x=u-span;x<=u+span;x++){
  if(!explored(p,x,y)||plan.heightOnly&&!fogShown(cam.mist,x+.5,y+.5,1))continue;
  const q=mapPoint(x+.5,y+.5);
  if(q.behind||q.x<-cam.scale||q.y<-cam.scale||q.x>cam.w+cam.scale||q.y>cam.h+cam.scale)continue;
  // Road cells classify local ground even after setting a start. The
  // highlighted trace below additionally validates the complete route.
  const info=plan.heightOnly?null:plan.type==='road'?inspectRoadTile(s,p,roadChoice(plan,{x,y}),x,y):inspectStructurePlacement(s,p,plan.type,x+.5,y+.5);
  visible.push({x,y,ok:info?.ok,height:groundHeight(s,x+.5,y+.5)});
 }
 placementPreview={world:s,plan,key,visible,targetKey:null,info:null};
 return placementPreview;
}
function drawPlacement(plan,pt){
 const z=cam.scale,xy=mapPoint,p=me();
 const paint=(x,y,palette,outlineOnly=false)=>{
  const corners=drawingRelief?reliefDiamond(s,x,y).slice(0,4).map(([a,b,h])=>reliefProject(cam,a,b,h+.055)):
   [[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(([a,b])=>xy(a,b));
  ctx.fillStyle=palette[0];ctx.strokeStyle=palette[1];ctx.beginPath();
  if(cam.fp&&corners.some(q=>q.behind))return;
  corners.forEach((q,i)=>{if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});
  ctx.closePath();if(!outlineOnly)ctx.fill();ctx.stroke();
 };
 const marker=(p,opacity=1)=>{
  const q=xy(p.x,p.y,.11);if(q.behind)return;
  ctx.globalAlpha=opacity;ctx.strokeStyle='#f0c471';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x,q.y-19);ctx.stroke();
  ctx.fillStyle='#efb95b';ctx.beginPath();ctx.moveTo(q.x,q.y-19);ctx.lineTo(q.x+11,q.y-16);ctx.lineTo(q.x,q.y-11);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
 };
 const drawHeightLabels=area=>{
  if(z>=12){
   ctx.font=Math.min(12,Math.max(8,z*.39))+'px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle='#fff9df8a';
   for(const t of area){const q=xy(t.x+.5,t.y+.5,.13);if(!q.behind)ctx.fillText(t.height.toFixed(2),q.x,q.y);}
  }
 };
 ctx.save();
 if(plan.heightOnly){
  if(z>=12){
   const {visible}=placementCandidates(plan);ctx.lineWidth=.6;
   for(const t of visible)paint(t.x,t.y,['#0000','#fff9df35'],true);
   drawHeightLabels(visible);
  }
 }else if(plan.type==='marketZone'){
  const points=plan.points;
  if(points.length){
   ctx.strokeStyle='#f2cb81';ctx.fillStyle='#ebaf5038';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();
   points.forEach((p,i)=>{const q=xy(p.x,p.y);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);});
   if(points.length>=3){ctx.closePath();ctx.fill();}
   ctx.stroke();ctx.setLineDash([]);
   points.forEach(p=>marker(p));
   if(pt){const q=xy(points.at(-1).x,points.at(-1).y),v=xy(Math.floor(pt.x)+.5,Math.floor(pt.y)+.5);ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(v.x,v.y);ctx.stroke();ctx.setLineDash([]);}
  }
  if(pt)marker({x:Math.floor(pt.x)+.5,y:Math.floor(pt.y)+.5},.58);
 }else if(plan.type==='wall'){
  const a=plan.start??pt??p;
  ctx.strokeStyle='#ffd28b';ctx.fillStyle='#ffd28b60';ctx.setLineDash([6,5]);ctx.lineWidth=2;
  if(pt&&plan.start&&distance(a,pt)<160){
   for(const w of wallRun(a,pt)){
    const A=xy(w.a.x,w.a.y),B=xy(w.b.x,w.b.y);
    ctx.lineWidth=Math.max(3,z*.22);ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();
    ctx.fillRect(A.x-3,A.y-3,6,6);ctx.fillRect(B.x-3,B.y-3,6,6);
   }
  }else {const q=xy(Math.round(a.x/2)*2,Math.round(a.y/2)*2);ctx.strokeRect(q.x-5,q.y-5,10,10);}
 }else{
  const grid=placementCandidates(plan),area=grid.visible;
  ctx.lineWidth=.6;
  for(const t of area)paint(t.x,t.y,previewPalette[t.ok?'ok':'bad']);
  const target=pt??p,x=Math.floor(target.x),y=Math.floor(target.y),key=cellKey(x,y);
  if(grid.targetKey!==key){grid.targetKey=key;grid.info=inspectPlacement(plan,target);}
  const info=grid.info,palette=previewPalette[info.ok?'okHover':'badHover'];
  plan.previewReason=info.reason;
  ctx.lineWidth=1.25;
  if(plan.type==='road'){
   if(plan.start)for(const t of info.cells??[])if(explored(p,t.x,t.y))paint(t.x,t.y,previewPalette[t.ok?'okHover':'badHover']);
   if(explored(p,x,y))paint(x,y,palette,true);
   if(plan.start&&info.route?.length&&info.route.every(t=>explored(p,t.x,t.y))){
    const a=xy(Math.floor(plan.start.x)+.5,Math.floor(plan.start.y)+.5),b=xy(x+.5,y+.5);
    ctx.strokeStyle=info.ok?'#c2f6bb':'#ff98a0';ctx.lineWidth=2.1;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
   }
  }else{
   const r=BUILD[plan.type][2],foot=foundationFootprint(s,x+.5,y+.5,r);
   for(const t of foot.tiles)if(explored(p,t.x,t.y))paint(t.x,t.y,palette,true);
  }
  drawHeightLabels(area);
 }
 ctx.restore();
}

function nearbyResidentReport(){
 const p=me();
 return s.director?.reports?.findLast(r=>{
    if(seenLetters.has(r.id)||r.privateTo!=null&&r.privateTo!==role)return false;
    const n=s.people[r.person];
    if(!n||n.hp<=0||n.bed||distance(n,p)>2.05||(n.inside??null)!==(p.inside??null)||!matchingHouseFloor(n,p))return false;
    if(r.kind==='message')return !p.inside&&s.director.messengers?.[r.mission]?.phase==='waiting';
    if(r.privateTo!==role||s.time-r.t>120)return false;
    return r.kind==='counsel'&&!!n.advisor||r.kind==='favor'&&n.royalFavor?.offered&&n.royalFavor.role===role&&n.royalFavor.expiry>s.time;
   });
}
let heardRefreshAt=0;
function frame(t){
 if(dialogContext?.which==='talk'&&t>=heardRefreshAt){heardRefreshAt=t+1000;renderHeardNearby(t);}
 const real=Math.max(0,t-prev),dt=Math.min(.05,real*.001);prev=t;
 if(talkSession&&$('dialog').open&&!document.hidden&&t>=talkPingAfter){
  talkPingAfter=t+12000;void action({action:'keepSpeak',id:talkSession},true);
 }
 if(!document.hidden&&real>1&&real<400)fps+=.045*(1000/real-fps);
 if(mode==='solo'&&!document.hidden&&me().hp>0){
  // Aim is input to the contact step, not only a renderer update afterwards.
  const hero=me();
  setRealmFacing(hero,aimHero(interpolated.get(hero.id)??hero));
  if(!movingInput())predictRealmGoal(s,hero,dt);
  spill=Math.min(.6,spill+Math.min(.25,real*.001));
  if(spill>=.075){
   const started=performance.now(),slice=Math.min(.13,spill);
   advanceRestingRealm(s,slice,[2],true);spill-=slice;
   const cost=performance.now()-started;simMs+=.1*(cost-simMs);maxSimMs=Math.max(cost,maxSimMs*.992);
  }
  if(t-lastSave>4500){if(!put(KEY,s))hint('This browser is out of space for the solo save.');lastSave=t;}
 }
 if(mode&&me().hp<=0&&dialogContext?.which!=='fallen'){
  if(mode==='solo')put(KEY,s);
  pageTrail.length=0;open('fallen',null,true);
 }
 pollRealmGamepad(t);
 sample(t);
 if(t-renderAt>=1000/72){
  if(document.hidden){requestAnimationFrame(frame);return;}
  const frameStart=performance.now();
  const renderDt=Math.min(.06,Math.max(0,(t-renderAt)/1000));renderAt=t;
  screenSettings.resize(cam);
  cam.scale=zoomScale();
  const p=me(),seen=new Set();
  cam.mist=mode?distanceFog(fogPreference,localPose&&mode==='live'?localPose.x:p.x,localPose&&mode==='live'?localPose.y:p.y,cam.scale,!!cam.fp):null;
  const fight=mode==='live'&&(combatPresentation.busy()||combatIsHot(s,role));
  const delay=realmPeerDelay(averageArrival,SELF,fight);
  const renderTime=mode==='live'?worldPlayback.read(t,s.time,delay):s.time;
  let prevSample=history[0],nextSample=history.at(-1);
  for(let i=1;i<history.length;i++)if(history[i].time>=renderTime){prevSample=history[i-1];nextSample=history[i];break;}
  const w=prevSample&&nextSample&&nextSample!==prevSample?
   Math.max(0,Math.min(1,(renderTime-prevSample.time)/(nextSample.time-prevSample.time))):1;
  let liveLocal=localPose??p;
  if(mode==='live'&&clickPrediction&&!movingInput()){
   if(clickPrediction.confirmed&&!p.goal){
    correction=realmTravelOffset(clickPrediction,null,p);
    localPose={...p};liveLocal=localPose;clickPrediction=null;
   }else{
    predictRealmGoal(s,clickPrediction,renderDt);
    const dist=distance(p,clickPrediction);
    if(clickPrediction.confirmed&&dist>1.4){
     const fraction=Math.min(1,(dist-1.4)*renderDt*1.25/dist);
     clickPrediction.x+=(p.x-clickPrediction.x)*fraction;clickPrediction.y+=(p.y-clickPrediction.y)*fraction;
    }
    liveLocal=clickPrediction;
   }
  }
  if(mode==='live'&&!clickPrediction&&correction&&localPose){
   const step=Math.hypot(strideX,strideY);
   const stride=movingInput()?(step>1e-6?{x:strideX/step,y:strideY/step,distance:step}:
    lastVisualStride&&t-lastVisualStride.at<180?lastVisualStride:null):null;
   correction=realmTravelFrame(correction,renderDt,stride);
   if(correction)liveLocal={...localPose,x:localPose.x+correction.x,y:localPose.y+correction.y};
  }
  strideX=strideY=0;
  for(const o of [...Object.values(s.players),...Object.values(s.foes),...Object.values(s.people)]){
   if(o.id!==p.id&&!fogShown(cam.mist,o.x,o.y,4))continue;
   seen.add(o.id);
   const prev=interpolated.get(o.id);
   const target=mode==='live'&&o.id===p.id?liveLocal:mode==='live'?realmActorAtPair(o.id,prevSample,nextSample,history,w,o):o;
   if(!prev||prev.clearanceMove!==o.clearanceMove)interpolated.set(o.id,{x:target.x,y:target.y,clearanceMove:o.clearanceMove,houseHeight:target.houseHeight??0,inside:target.inside??null,gait:0,aimX:o.aimX,aimY:o.aimY,face:o.face});
   else{
    const blend=o.id===p.id?1:1-Math.exp(-renderDt*(mode==='solo'?22:o.role?(SELF?39:29):16));
    const x=(target.x-prev.x)*blend,y=(target.y-prev.y)*blend;
    prev.x+=x;prev.y+=y;prev.houseHeight=target.houseHeight??0;prev.houseRamp=target.houseRamp;prev.inside=target.inside??null;
    if(o.id===p.id){prev.bodyCartX=target.bodyCartX;prev.bodyCartY=target.bodyCartY;}
    if(o.id===p.id){prev.face=(mode==='live'?liveLocal.face:o.face)??o.face;prev.aimX=(mode==='live'?liveLocal.aimX:o.aimX)??o.aimX;prev.aimY=(mode==='live'?liveLocal.aimY:o.aimY)??o.aimY;prev.marchX=(mode==='live'?liveLocal.marchX:o.marchX)??o.marchX;prev.marchY=(mode==='live'?liveLocal.marchY:o.marchY)??o.marchY;if(movingInput()){walkFrames++;const size=Math.hypot(x,y);if(size>.0005)walkMoved++;walkPeak=Math.max(walkPeak,size);}}
    else if(o.role&&o.mouseFacing||o.combatCue?.end>renderTime||o.marchFacing){
     prev.aimX=o.aimX??prev.aimX;prev.aimY=o.aimY??prev.aimY;prev.face=o.face??prev.face;
    }else{
     const length=Math.hypot(x,y);
     if(length>.0025){prev.aimX=x/length;prev.aimY=y/length;if(Math.abs(x)>.002)prev.face=Math.sign(x);}
     else if(!Number.isFinite(prev.aimX)||!Number.isFinite(prev.aimY)){prev.aimX=o.aimX;prev.aimY=o.aimY;prev.face=o.face;}
    }
    prev.stride=Math.min(1,Math.hypot(x,y)/Math.max(.03,renderDt*2));prev.gait+=Math.hypot(x,y)*8;
   }
  }
  for(const id of interpolated.keys())if(!seen.has(id))interpolated.delete(id);
  const v=interpolated.get(p.id)??p;
  canvas.dataset.distanceFog=cam.mist?.mode??'off';
  canvas.dataset.nearbyActors=String(seen.size);
  if(mode==='live'){
   v.presentation=combatPresentation.frame(t,p.combatCue,renderTime);
   v.guardHeld=guardKey&&p.hp>0&&p.stamina>0;
  }
  if(cam.fp){cam.x=v.x;cam.y=v.y;cam.h3=realmVisualHeight(s,{...p,...v},.80);}
  else if(!pan){const ease=1-Math.exp(-renderDt*18);cam.x+=(v.x-cam.x)*ease;cam.y+=(v.y-cam.y)*ease;}
  const combatClock=mode==='live'?renderTime:s.time;
  const visualTime=t/1000*REALM_PLAY_RATE;
  const facing=Math.atan2(v.aimY??0,v.aimX??1);
  for(const o of impacts.read(s.fx,s.impactSerial,combatClock,{...p,...v},(x,y)=>explored(p,x,y))){
   if(!document.hidden)impactAudio.play(o.kind,(1-o.distance/14)**1.35,(o.x*Math.sin(facing)-o.y*Math.cos(facing))/7);
   if(cam.fp&&(o.kind==='hit'||o.kind==='wood'||o.kind==='block'||o.kind==='magic')&&o.distance<3.1&&
      (o.distance<.45||o.x*Math.cos(facing)+o.y*Math.sin(facing)>o.distance*.62)){
    contactUntil=t+128;contactTone=o.kind==='magic'?'#ffd98e':o.kind==='block'?'#cdf5ff':'#f3ddbb';
   }
  }
  // The input above samples the view already on screen. Switch every
  // inverse transform together before drawing the next projection, so
  // a held key starts its next sample in screen axes of that new view.
  if(viewStyle==='flat'&&cam.fp)changePerspective(false);
  const wantRelief=viewStyle==='relief'&&(!!cam.fp||cam.scale>=11)&&landscape3d.available();
  drawingRelief=wantRelief;
  if(drawingRelief&&!cam.fp)cam.h3=reliefCenter(s,cam,v);
  const applyAim=()=>{
   const aim=aimHero(v);
   if(!aim||p.hp<=0)return;
   if(mode==='solo')setRealmFacing(p,aim);
   else if(localPose)setRealmFacing(localPose,aim);
   // Match the held attack direction to the presented swing, even while
   // hosted combat is a few frames behind authoritative simulation time.
   const shown=touchOwnsFacing&&mode==='live'?touchFacingBearing(touchHeading,touchStrike?.aim,
    v.presentation?v.presentation.cue:p.combatCue,v.presentation?.time??renderTime,aim):aim;
   v.aimX=shown[0];v.aimY=shown[1];if(Math.abs(shown[0])>.02)v.face=Math.sign(shown[0]);
  };
  applyAim();
  const footsteps=footSplashes.frame(s,s.players,interpolated,t/1000,mode&&(cam.scale>=8||cam.fp)?v:null,
   (a,q)=>a.id===p.id?(movingInput()||!!p.goal||!!clickPrediction):fogShown(cam.mist,q.x,q.y,2)&&explored(p,q.x,q.y));
  const cleanFrame=screenshots.pending(),worldSelection=cleanFrame?null:targetNow();
  if(drawingRelief&&!landscape3d.draw(ctx,s,p,cam,worldSelection,interpolated,visualTime,combatClock,cleanFrame,footsteps)){
   if(cam.fp)changePerspective(false);drawingRelief=false;applyAim(); // A lost graphics context falls back to flat controls too.
  }
  if(!drawingRelief)drawRealm(canvas,ctx,s,p,cam,worldSelection,interpolated,visualTime,combatClock,cleanFrame,footsteps);
  if(cleanFrame)screenshots.capture();
  drawPlayerSpeech(t);
  const displayView=cam.fp?'first-person':drawingRelief?'3d':'2d';if(canvas.dataset.renderer!==displayView)canvas.dataset.renderer=displayView;
  if(cam.fp&&placing)cursor=screen({});
  if(placing)drawPlacement(placing,cursor);
  else if(mode&&p.hp>0&&terrainHeightsOn&&!cleanFrame)drawPlacement(terrainHeightPlan,null);
  if(cam.fp&&document.pointerLockElement===canvas){
   ctx.fillStyle='#ffe8ba';ctx.fillRect(cam.w*.5-1,cam.h*.5-1,3,3);
   if(contactUntil>t){
    const x=cam.w*.5,y=cam.h*.5,r=9+(128-(contactUntil-t))*.027;
    ctx.globalAlpha=(contactUntil-t)/128;ctx.strokeStyle=contactTone;ctx.lineWidth=1.6;
    ctx.beginPath();for(const i of [-1,1])for(const j of [-1,1]){ctx.moveTo(x+i*r,y+j*r);ctx.lineTo(x+i*(r-4),y+j*(r-4));}
    ctx.stroke();ctx.globalAlpha=1;
   }
  }
  frameMs+=.08*((performance.now()-frameStart)-frameMs);
  maxFrameMs=Math.max(frameMs,maxFrameMs*.997,performance.now()-frameStart);
 }
 if(t-lastHud>230){
  if(mode&&!placing&&!$('dialog').open){
   const r=nearbyResidentReport();
   if(r){seenLetters.add(r.id);open('resident',r.person);}
  }
  hud();lastHud=t;updatePerformanceReadout();
  if(dialogContext&&dialogContext.which!=='talk'&&!$('body').contains(document.activeElement))body();
  if(t>noticeUntil)$('notice').textContent='';
  if(dialogContext?.which==='lockedDoor'){
   const lock=s.buildings[dialogContext.context]?.door,call=lock?.knock;
   const mark=JSON.stringify([lock?.locked,lock?.hp,call?.resident,call?.ready,call?.expires]);
   if(mark!==dialogContext.knockMark||call?.ready&&call.expires<=s.time&&$('body').querySelector('[data-act=converse]'))body();
  }
  if(dialogContext&&['radio','room'].includes(dialogContext.which)&&!$('dialog').contains(document.activeElement))body();
  if(dialogContext?.which==='building'&&s.buildings[dialogContext.context]?.type==='market'&&document.activeElement?.tagName!=='INPUT'){
   const status=s.markets[dialogContext.context]?.phase;
   if(['loading','outbound','returning','cancelling'].includes(status)||(!scripted()&&! $('tradeform')&&status))body();
  }
 }
 requestAnimationFrame(frame);
}
screenSettings.resize(cam);requestAnimationFrame(frame);
