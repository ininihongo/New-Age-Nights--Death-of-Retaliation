const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
(async()=>{
 const repo=resolve(process.argv[2]??'docs'),base=resolve(repo,'realms');
 const module=k=>import(pathToFileURL(resolve(base,k+'.mjs')));
 const {createRealm,enableDirector,reveal}=await module('sim');
 const {groundHeight,cellKey,setRealmOptions}=await module('world');
 const s=createRealm(123,5);const d=enableDirector(s,{combat:true});
 s.waterPacking=80;s.voxelWater={};s.people={};s.foes={};s.buildings={};s.waterBodyVolume=2;
 for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution','nextStrategy'])d[k]=1e6;
 assert(setRealmOptions(s,{visitorRate:0,hazards:0,worldEvents:0,voxelDynamics:0,weatherIntensity:0}).ok);
 const edits={};
 for(let x=-25;x<=25;x++)for(let y=-25;y<=25;y++){
  const k=cellKey(x,y);edits[k]=-10*groundHeight(s,x+.5,y+.5);s.nodes[k]={kind:'clear'};
  if(x>=2&&x<=12)s.voxelWater[k]=28;
 }
 s.tileEarth=edits;s.mapRevision++;
 const p=s.players[2];Object.assign(p,{x:1.25,y:.5,goal:null});reveal(s,p,12);
 const srv=createServer(async(q,r)=>{
  try{
   const path=new URL(q.url,'http://127.0.0.1').pathname, file=resolve(repo,'.'+(path==='/'?'/index.html':path));
   if(!file.startsWith(repo+'/'))return r.writeHead(403).end();
   const mime=path==='/'||file.endsWith('.html')?'text/html':/\.[m]?js$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':'application/octet-stream';
   let bytes=await readFile(file);
   // Instrument the shared callbacks without replacing either renderer.
   if(file.endsWith('foot-splash.mjs'))bytes=bytes.toString().replace('if(a&&b)ring(a,b,fade*q.strength);',
    'if(a&&b){window.__wadingRings++;ring(a,b,fade*q.strength);}')
    .replace('if(h>reliefHeight(s,x,y)+.016)drop(', 'if(h>reliefHeight(s,x,y)+.016){window.__wadingDrops++;drop(')
    .replace('wave(q.serial,i,8));','wave(q.serial,i,8));}');
   r.writeHead(200,{'Content-Type':mime}).end(bytes);
  }catch{r.writeHead(404).end();}
 });await new Promise(r=>srv.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const mode of ['2d','3d']){
   const page=await browser.newPage({viewport:{width:1000,height:660}});const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({world,mode})=>{
    const key='nan-browser-preview:ember-realms-v1';
    localStorage.setItem(key,JSON.stringify(world));localStorage.setItem(key+'-view-style',JSON.stringify(mode==='2d'?'flat':'relief'));
    window.__wadingRings=window.__wadingDrops=0;
   },{world:s,mode});
   await page.goto('http://127.0.0.1:'+srv.address().port);
   await page.locator('#resume').click();await page.waitForSelector('body[data-playing=true]');
   await page.locator('#map').focus();
   for(let i=0;i<8;i++)await page.keyboard.press('ArrowUp');
   await page.waitForSelector('#map[data-renderer="'+mode+'"]');
   await page.waitForTimeout(200);
   assert.equal(await page.evaluate(()=>window.__wadingRings),0,'stationary and dry');
   await page.keyboard.down('d');
   try{await page.waitForFunction(()=>window.__wadingRings>10&&window.__wadingDrops>6,null,{timeout:17000});}finally{await page.keyboard.up('d');}
   await page.waitForTimeout(1200);
   const after=await page.evaluate(()=>window.__wadingRings);await page.waitForTimeout(700);
   assert.equal(await page.evaluate(()=>window.__wadingRings),after,'all spray drains from the render queue when stopped');
   assert.deepEqual(errors,[]);
   console.log('PASS Chromium '+mode+' renderer: keyboard wading paints rings and droplets; idle and dry are quiet.');
   await page.close();
  }
 }finally{await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
