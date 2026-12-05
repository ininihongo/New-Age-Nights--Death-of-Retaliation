const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const {DatabaseSync}=require('node:sqlite');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const {unwrapLocalState}=await import(pathToFileURL(resolve(process.env.APP,'worker/local-transfer.mjs')));
 const {reveal}=await import(pathToFileURL(resolve(process.env.APP,'public/realms/sim.mjs')));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 let db;
 try{
  const page=await browser.newPage({viewport:{width:1024,height:740}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('ember-realms-v1-view-style',JSON.stringify('flat')));
  await page.goto(process.env.HOST_URL);await page.locator('#live').click();await page.locator('#characterCreator button[type=submit]').click();
  await page.waitForSelector('body[data-playing=true]');
  if(await page.locator('#dialog').evaluate(d=>d.open))await page.locator('#close').click();
  const inv=(await page.evaluate(()=>{
   const key=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith('ember-realms-live-v1')))).key;
   return fetch('/api/realms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,action:'partyInvite',kind:'player'})}).then(r=>r.json());
  })).result;assert(inv.ok,inv.message);
  db=new DatabaseSync(resolve(process.env.DATA,'worlds.sqlite'));
  const read=()=>unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(inv.room).state);
  const q=read(),s=q.world,p=s.players[2];
  s.buildings={};s.people={};s.foes={};s.bodyCarts={cart:{id:'cart',kind:'handcart',x:2.2,y:.5,angle:0,unclaimed:true,bodyIds:[],cargo:{stone:270}}};
  Object.assign(p,{x:1.5,y:.5,inside:null,aimX:1,aimY:0,face:1,goal:null,pack:{wood:65},quality:{}});
  reveal(s,p,10);
  db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),inv.room);
  await page.reload();await page.locator('#resume').click();await page.waitForSelector('body[data-playing=true]');
  if(await page.locator('#dialog').evaluate(d=>d.open))await page.locator('#close').click();
  await page.locator('#map').focus();await page.keyboard.press('e');
  await page.getByRole('heading',{name:'Handcart cargo'}).waitFor({timeout:5000});
  assert.match(await page.locator('#body').textContent(),/270 \/ 300 items/);
  await page.locator('[data-cart-section=cartStore] summary').click();
  await page.locator('[data-cart-section=cartStore] [data-item=wood][data-qty="65"]').click();
  await page.getByText('300 / 300 items',{exact:true}).waitFor({timeout:5000});
  assert.equal(read().world.bodyCarts.cart.cargo.wood,30);assert.equal(read().world.players[2].pack.wood,35);
  await page.locator('[data-cart-section=cartTake] [data-item=wood][data-qty="30"]').click();
  await page.getByText('270 / 300 items',{exact:true}).waitFor({timeout:5000});
  assert.equal(read().world.players[2].pack.wood,65);
  assert.deepEqual(errors,[]);
  console.log('PASS browser: interact with cart, view capacity, load stack up to its limit, and unload through the menu.');
 }finally{db?.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
