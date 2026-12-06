import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyEnvelope} from './host-launch.mjs';
const [mode,workspace,temp]=process.argv.slice(2);
const root=resolve(workspace);
const base=join(root,'on-going work','host-release-v2');
const c=JSON.parse(readFileSync(join(base,'release.json'),'utf8'));
if(!Number.isSafeInteger(c.sequence)||c.sequence<27||c.sequence>999999||
   !/^on-going work\/[0-9a-z-]+\/[0-9A-Za-z -]+\.zip$/.test(c.archive)||
   !/^[0-9A-Za-z -]+\/app$/.test(c.app)||!/^[a-f0-9]{64}$/.test(c.sha256)){
  throw Error('Invalid pinned release input.');
}
const notesSequence=c.notesSequence??c.sequence;
if(!Number.isSafeInteger(notesSequence)||notesSequence<1||notesSequence>c.sequence||c.quiet===true&&notesSequence>=c.sequence)throw Error('Invalid listed release sequence.');
const app=join(temp,c.app),out=join(base,'feed');
const existing=join(out,'latest.json');
if(mode==='test'){
 const zip=join(root,c.archive);
 const sum=createHash('sha256').update(readFileSync(zip)).digest('hex');
 if(sum!==c.sha256)throw Error('Source archive checksum does not match.');
 execFileSync('unzip',['-q',zip,'-d',temp],{stdio:'inherit'});
 execFileSync(process.execPath,[join(app,'worker','local-host.mjs'),'--validate-release'],{cwd:app,stdio:'inherit',timeout:15000});
 if(c.sequence>=100){
  const test=join(root,'on-going work','099-sight-rule-permissions','test-sight-rule.mjs');
  execFileSync(process.execPath,[test,join(root,'docs','realms'),join(app,'public','realms')],{cwd:app,stdio:'inherit',timeout:15000});
 }
 if(c.sequence>=99){
  // The signed host serves an explicit asset manifest, not every public file.
  // Do not sign a build whose lobby imports an unserved render dependency.
  const bundle=readFileSync(join(app,'dist','server','index.js'),'utf8');
  if(!bundle.includes('"/realms/foot-splash.mjs":{"content":'))throw Error('The host does not serve the footstep effects module.');
  const test=join(root,'on-going work','098-wading-splashes','test-foot-splashes.mjs');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,realm],{cwd:app,stdio:'inherit',timeout:20000});
 }
 if(c.sequence>=98){
  const dir=join(root,'on-going work','097-construction-sites');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const test of ['test-construction-sites.mjs','test-forager-morale.mjs'])
    execFileSync(process.execPath,[join(dir,test),realm],{cwd:app,stdio:'inherit',timeout:20000});
  execFileSync(process.execPath,[join(dir,'test-hosted-sites.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=97){
  const dir=join(root,'on-going work','096-cargo-capacities');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[join(dir,'test-cargo-capacity.mjs'),realm],{cwd:app,stdio:'inherit',timeout:20000});
  execFileSync(process.execPath,[join(dir,'test-hosted-cargo.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=96){
  const dir=join(root,'on-going work','095-recently-heard');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[join(dir,'test-hearing.mjs'),realm],{cwd:app,stdio:'inherit',timeout:20000});
  execFileSync(process.execPath,[join(dir,'test-hosted-hearing.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=95){
  const dir=join(root,'on-going work','094-grass-and-terrain-height');
  execFileSync(process.execPath,[join(dir,'test-height-overlay.mjs'),join(root,'docs'),join(app,'public')],{cwd:app,stdio:'inherit',timeout:15000});
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[join(dir,'test-ground-work.mjs'),realm],{cwd:app,stdio:'inherit',timeout:20000});
 }
 if(c.sequence>=94){
  const dir=join(root,'on-going work','093-rest-and-body-controls');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-rest-controls.mjs','test-double-water.mjs'])
    execFileSync(process.execPath,[join(dir,name),realm],{cwd:app,stdio:'inherit',timeout:30000});
  execFileSync(process.execPath,[join(dir,'test-hosted-rest.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=93){
  const fixture=join(root,'on-going work','092-faction-permissions','test-faction-access.mjs');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[fixture,realm],{cwd:app,stdio:'inherit',timeout:30000});
 }
 if(c.sequence>=92){
  const fixture=join(root,'on-going work','091-clear-construction','test-clear-construction.mjs');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[fixture,realm],{cwd:app,stdio:'inherit',timeout:30000});
 }
 if(c.sequence>=91){
  const dir=join(root,'on-going work','090-living-bonds-and-hauling');
  execFileSync(process.execPath,[join(dir,'test-bonds-menu.mjs'),join(root,'docs'),join(app,'public')],{cwd:app,stdio:'inherit',timeout:20000});
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-social-engine.mjs','test-body-hauling.mjs'])
    execFileSync(process.execPath,[join(dir,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(dir,'test-hosted-bonds.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=90){
  execFileSync(process.execPath,[join(root,'on-going work','089-movable-interface','test-layout.mjs'),join(root,'docs'),join(app,'public')],{cwd:app,stdio:'inherit',timeout:15000});
 }
 if(c.sequence>=89){
  const fixture=join(root,'on-going work','088-river-intakes','test-river-intake.mjs');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[fixture,realm],{cwd:app,stdio:'inherit',timeout:30000});
  execFileSync(process.execPath,[join(root,'on-going work','088-river-intakes','test-hosted-intake.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=88){
  const fixture=join(root,'on-going work','087-deeper-special','test-expanded-special.mjs');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[fixture,realm],{cwd:app,stdio:'inherit',timeout:30000});
 }
 if(c.sequence>=87){
  const dir=join(root,'on-going work','086-special-mastery');
  for(const realm of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[join(dir,'test-special.mjs'),realm],{cwd:app,stdio:'inherit',timeout:25000});
  execFileSync(process.execPath,[join(dir,'test-hosted-special.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
 }

 if(c.sequence>=27)for(const test of ['test-overhead-speech.mjs','test-hosted-talk.mjs']){
  const target=join(app,test);
  writeFileSync(target,readFileSync(join(root,'on-going work','027-overhead-player-chat',test)));
  execFileSync(process.execPath,[target],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=28){
  const fixture=join(root,'on-going work','028-staff-at-work','test-workplace.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=29){
  const fixture=join(root,'on-going work','029-wayfarer-interface','test-rpg-ui.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=30){
  const fixture=join(root,'on-going work','030-talk-reset','test-talk-composer.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=31){
  const fixture=join(root,'on-going work','031-invite-code','test-invite-code.mjs');
  execFileSync(process.execPath,[fixture,join(app,'public','realms')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=32){
  const testDir=join(root,'on-going work','032-slower-realm');
  const fixture=join(testDir,'test-realm-pace.mjs'),rate=c.sequence>=33?'0.3':'0.6';
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms,rate],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(testDir,'test-hosted-pace.mjs'),rate],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=34){
  const fixture=join(root,'on-going work','034-steady-nearby-detail','test-scenery-detail.mjs');
  execFileSync(process.execPath,[fixture,join(app,'public','realms')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=35){
  const fixture=join(root,'on-going work','035-faster-attack-poses','test-attack-animation.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=36){
  const fixture=join(root,'on-going work','036-mid-swing-hits','test-mid-swing.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=37){
  const fixture=join(root,'on-going work','037-immediate-swing','test-swing-onset.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=38){
  const fixture=join(root,'on-going work','038-smoother-terrain','test-ground-cache.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=39){
  const tests=join(root,'on-going work','039-quick-melee');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[join(tests,'test-melee-speed.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-melee.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=40){
  const tests=join(root,'on-going work','040-living-hostiles');
  for(const test of ['test-band-ecology.mjs','test-oozes.mjs','test-orc-frontier.mjs','test-succession.mjs'])
   for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
    execFileSync(process.execPath,[join(tests,test),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  // 070 replaces the live advisor/new-character rules. Earlier engine
  // fixtures still check the legacy format; the new hosted test checks the actual migration.
  if(c.sequence<70)execFileSync(process.execPath,[join(tests,'test-hosted-succession.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=41){
  const tests=join(root,'on-going work','041-sprint');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[join(tests,'test-sprint.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-sprint.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=42){
  const tests=join(root,'on-going work','042-chieftain-wars');
  for(const test of ['test-orc-campaign.mjs','test-patrol.mjs'])
   for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
    execFileSync(process.execPath,[join(tests,test),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-war-chronicle.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=43){
  const tests=join(root,'on-going work','043-touch-sprint');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[join(tests,'test-touch-sprint.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-touch-sprint.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=44){
  const tests=join(root,'on-going work','044-steady-world');
  for(const test of ['test-local-playback.mjs','test-weather-anchor.mjs','test-orc-motion.mjs'])
   for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
    execFileSync(process.execPath,[join(tests,test),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-host-large-frame.mjs'),app,'60','24','--verify'],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=45){
  const fixture=join(root,'on-going work','045-weather-that-matches','test-weather-phase.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=46){
  const tests=join(root,'on-going work','046-steerable-melee');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[join(tests,'test-steerable-melee.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-steering.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=47){
  const tests=join(root,'on-going work','047-deep-groves-and-warbands');
  for(const fixture of ['test-warband-response.mjs','test-rally-feedback.mjs'])
   for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
    execFileSync(process.execPath,[join(tests,fixture),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-bountiful-resources.mjs'),join(app,'public','realms')],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-warband-view.mjs')],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-pages-bountiful-resources.mjs'),join(root,'docs','realms')],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-bountiful-resources.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=48){
  const tests=join(root,'on-going work','048-watch-and-banners');
  for(const test of ['test-heraldry.mjs','test-town-growth.mjs','test-wider-settlements.mjs','test-settlement-security.mjs'])
   for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
    execFileSync(process.execPath,[join(tests,test),rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=49){
  const fixture=join(root,'on-going work','049-battle-lines','test-battle-lines.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[fixture,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=50){
  const tests=join(root,'on-going work','050-meadow-fiber');
  for(const fixture of ['test-meadow-fiber.mjs','test-chieftain-warbands.mjs'])
   for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
    execFileSync(process.execPath,[join(tests,fixture),rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=51){
  const tests=join(root,'on-going work','051-field-guide');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[join(tests,'test-field-guide.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  const test=join(app,'test-double-lod.mjs');
  writeFileSync(test,readFileSync(join(tests,'test-double-lod.mjs')));
  execFileSync(process.execPath,[test],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=52){
  const tests=join(root,'on-going work','052-roaming-founders');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')]){
   for(const fixture of ['test-classic-streaming.mjs','test-orc-expedition.mjs'])
    execFileSync(process.execPath,[join(tests,fixture),rooms],{cwd:app,stdio:'inherit',timeout:45000});
   execFileSync(process.execPath,[join(tests,'test-relief-stream.mjs')],{cwd:app,stdio:'inherit',timeout:45000,
    env:{...process.env,RELIEF_EDITION:pathToFileURL(rooms).href}});
  }
 }
 if(c.sequence>=53){
  const test=join(root,'on-going work','053-touch-zoom','test-touch-zoom.mjs');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=54){
  const test=join(root,'on-going work','054-camp-to-citizen','test-companion-settlement.mjs');
  execFileSync(process.execPath,[test,join(root,'docs','realms')],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[test,join(app,'public','realms'),'--hosted'],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=55){
  const tests=join(root,'on-going work','055-steady-sprint');
  for(const rooms of [join(app,'public','realms'),join(root,'docs','realms')])
   execFileSync(process.execPath,[join(tests,'test-sprint-reconcile.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-screenshot-host.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=56){
  const test=join(root,'on-going work','056-field-guide-handbook','test-gameplay-guide.mjs');
  for(const [rooms,html] of [[join(root,'docs','realms'),join(root,'docs','index.html')],[join(app,'public','realms'),join(app,'public','realms','index.html')]])
   execFileSync(process.execPath,[test,rooms,html,String(c.sequence)],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=57){
  const test=join(root,'on-going work','057-gamepad','test-gamepad.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=59){
  const tests=join(root,'on-going work','059-lived-in-roads');
  execFileSync(process.execPath,[join(tests,'test-road-surfaces.mjs'),join(root,'docs'),join(app,'public')],{cwd:app,stdio:'inherit',timeout:45000});
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[join(tests,'test-yard-clutter.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=60){
  const test=join(root,'on-going work','060-goblin-morale','test-goblin-morale.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=61){
  const test=join(root,'on-going work','061-banner-reputation','test-banner-reputation.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=62){
  const tests=join(root,'on-going work','062-roadbook');
  execFileSync(process.execPath,[join(tests,'test-lobby-history.mjs'),join(root,'docs'),join(app,'public')],{cwd:app,stdio:'inherit',timeout:45000});
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[join(tests,'test-touch-facing.mjs'),rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=63){
  const test=join(root,'on-going work','063-touch-pan','test-touch-pan.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=64){
  const test=join(root,'on-going work','064-release-notices','test-release-notices.mjs');
  execFileSync(process.execPath,[test,join(root,'docs'),join(app,'public'),String(notesSequence)],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=65){
  const test=join(root,'on-going work','065-mobile-controls','test-mobile-controls.mjs');
  execFileSync(process.execPath,[test,join(root,'docs'),join(app,'public')],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=66){
  const test=join(root,'on-going work','066-timber-camps','test-timber-camps.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=67){
  const tests=join(root,'on-going work','067-elite-hostiles');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-hostile-ranks.mjs','test-hostile-remains.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=68){
  const tests=join(root,'on-going work','068-wells-and-rivers');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-water-harvest.mjs','test-wells.mjs','test-river-current.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-water-host.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=69){
  const tests=join(root,'on-going work','069-heirs-and-households');
  const test=join(tests,'test-households.mjs');
  execFileSync(process.execPath,[join(tests,'test-household-host.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=70){
  const tests=join(root,'on-going work','070-dynasties-and-schools');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-dynasty.mjs','test-schools.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-dynasty.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=71){
  const test=join(root,'on-going work','071-river-bank-overflow','test-river-overflow.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=72){
  const tests=join(root,'on-going work','072-downstream-spillways');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-basin-flow.mjs','test-physical-surf.mjs','test-water-waves.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=73){
  const tests=join(root,'on-going work','073-goblin-warbands');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-goblin-warbands.mjs','test-goblins-orc-workforce.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=74){
  const test=join(root,'on-going work','074-quarter-water-voxels','test-water-voxels.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:15000});
 }
 if(c.sequence>=75){
  const tests=join(root,'on-going work','075-steady-water-flow');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-steady-water.mjs','test-active-spillways.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:15000});
 }
 if(c.sequence>=76){
  const test=join(root,'on-going work','076-smooth-fast-water','test-water-motion.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:15000});
 }
 if(c.sequence>=77){
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')]){
   for(const name of ['test-smooth-water.mjs','test-deep-rivers.mjs'])
    execFileSync(process.execPath,[join(root,'on-going work','077-deep-rivers',name),rooms,String(c.sequence)],{cwd:app,stdio:'inherit',timeout:45000});
   for(const name of [...(c.sequence<86?['test-feedback.mjs']:[]),'test-connected-river-mouth.mjs'])
    execFileSync(process.execPath,[join(root,'on-going work','076-smooth-fast-water',name),rooms],{cwd:app,stdio:'inherit',timeout:20000});
  }
 }
 if(c.sequence>=78){
  const tests=join(root,'on-going work','078-character-creation');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-appearance.mjs','test-appearance-render.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:30000});
  execFileSync(process.execPath,[join(tests,'test-hosted-appearance.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=79){
  const tests=join(root,'on-going work','079-soft-riverbanks');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-compact-water.mjs','test-soft-water-render.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-riverbanks.mjs'),app,String(Math.min(c.sequence,84)),String(c.sequence)],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=80){
  const test=join(root,'on-going work','080-lower-water','test-lower-water.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=81){
  const tests=join(root,'on-going work','081-royal-campaigns');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-civic-ranks.mjs','test-royal-regiments.mjs','test-royal-campaigns.mjs','test-succession.mjs','test-native-crown.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-crown.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=82){
  const test=join(root,'on-going work','082-finer-water','test-finer-water.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=83){
  const test=join(root,'on-going work','083-water-crossings','test-water-crossings.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=84){
  const test=join(root,'on-going work','083-bridge-routes','test-bridge-routes.mjs');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   execFileSync(process.execPath,[test,rooms],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=85){
  const tests=join(root,'on-going work','084-guarded-camps');
  for(const rooms of [join(root,'docs','realms'),join(app,'public','realms')])
   for(const name of ['test-guarded-camps.mjs','test-fuller-water.mjs'])
    execFileSync(process.execPath,[join(tests,name),rooms],{cwd:app,stdio:'inherit',timeout:45000});
  execFileSync(process.execPath,[join(tests,'test-hosted-fuller.mjs'),app],{cwd:app,stdio:'inherit',timeout:45000});
 }
 if(c.sequence>=86){
  const test=join(root,'on-going work','085-feedback-paused','test-feedback-paused.mjs');
  for(const [html,rooms] of [[join(root,'docs','index.html'),join(root,'docs','realms')],[join(app,'public','realms','index.html'),join(app,'public','realms')]])
   execFileSync(process.execPath,[test,html,rooms],{cwd:app,stdio:'inherit',timeout:20000});
 }
}else if(mode==='sign'){
 if(existsSync(existing)&&verifyEnvelope(readFileSync(existing)).sequence>=c.sequence){
  throw Error('Release already exists. Increment the sequence, or inspect the branch before retrying.');
 }
 if(existsSync(join(out,'releases',c.sequence+'.json.gz')))throw Error('Numbered release already exists.');
 const key=process.env.HOST_RELEASE_SIGNING_KEY;
 if(!key)throw Error('HOST_RELEASE_SIGNING_KEY is missing from the host-release environment.');
 const keyPath=join(temp,'publisher.key');
 writeFileSync(keyPath,key.trim()+'\n',{mode:0o600,flag:'wx'});
 try{
  const env={...process.env};delete env.HOST_RELEASE_SIGNING_KEY;
  execFileSync(process.execPath,[join(base,'pack-release.mjs'),app,out,String(c.sequence),keyPath],{stdio:'inherit',env});
 }finally{const {unlinkSync}=await import('node:fs');unlinkSync(keyPath);}
}else throw Error('Expected test or sign mode.');
