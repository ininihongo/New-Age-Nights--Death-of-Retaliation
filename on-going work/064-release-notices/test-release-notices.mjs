import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [pages,host,seq]=process.argv.slice(2);
const browserFile=join(pages,'realms','release-notices.mjs');
const hostFile=join(host,'realms','release-notices.mjs');
const read=file=>readFileSync(file,'utf8');
assert.equal(read(browserFile),read(hostFile),'host and Pages use the same announcement frontend');
const {validateReleaseNotice,relayEventsURL,releaseRowState,NOTICE_MS}=await import(pathToFileURL(browserFile));
assert.equal(NOTICE_MS,5000);
const history=JSON.parse(read(join(pages,'patch-history.json')));
assert.equal(history.version,Number(seq),'publish the patch history for the exact release, not a previous one');
assert.deepEqual(validateReleaseNotice(history),history);
assert(!validateReleaseNotice({version:history.version+1,patches:history.patches}),'must supply the latest release notes');
assert(!validateReleaseNotice({...history,patches:[history.patches[0],...history.patches]}),'no duplicate versions');
assert(!validateReleaseNotice({...history,patches:[{version:history.version,title:'z'.repeat(200),bullets:['ok']}]}),'bounds text size');
assert.equal(releaseRowState(64,64,65),'outdated');
assert.equal(releaseRowState(65,64,65),'available');
assert.equal(releaseRowState(64,64,64),'current');
assert.equal(releaseRowState(63,64,65),'');
assert.equal(relayEventsURL({url:'https://patches.example.net'}),'https://patches.example.net/events');
for(const url of ['', 'http://patches.example.net','javascript:alert(1)','https://user:password@example.net','https://example.net/path','https://example.net/?token=example'])
 assert.equal(relayEventsURL({url}),null,'no non-HTTPS, credential-bearing or malformed relay config');
const stream=JSON.parse(read(join(pages,'patch-stream.json')));
assert(stream.url===''||relayEventsURL(stream),'empty until configured or a usable HTTPS relay origin');
for(const f of [join(pages,'index.html'),join(host,'realms','index.html')]){
 const source=read(f);
 for(const id of ['patchNotice','patchNoticeStatus','recentChanges'])assert(source.includes('id="'+id+'"'));
 let count=0;
 const decode=s=>s.replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>');
 for(const row of source.matchAll(/<details class="lobby-patch"(?: open)?><summary><span class="lobby-patch-version" aria-label="Preview (\d+)">\1<\/span><span>([^<]+)<\/span><\/summary>\s*<ul>(.*?)<\/ul><\/details>/gs)){
  assert.deepEqual(history.patches[count++],{version:Number(row[1]),title:decode(row[2]),bullets:[...row[3].matchAll(/<li>([^<]+)<\/li>/g)].map(b=>decode(b[1]))});
 }
 assert.equal(count,history.patches.length,'history and runtime lobby have the same ordered notes');
}
const sw=read(join(pages,'sw.js'));
for(const asset of ['realms/release-notices.mjs','patch-history.json'])assert(sw.includes('["'+asset+'",'));
assert.match(read(browserFile),/new win\.EventSource\(url\)/);
assert.doesNotMatch(read(browserFile),/setInterval|api\.github\.com|raw\.githubusercontent\.com/);
console.log('PASS release notices: five-second duration, synchronized history, safe URL/payload validation, colors, cache, and one SSE connection without a GitHub polling loop.');
