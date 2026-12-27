const CACHE='field-combat-40'; // account sync 48, network-first shell
const SHELL=['./account.js','./pronunciation.css','./phonetic-course.js','./phonetic-guides.js','./pronunciation.js','./desk.css','./desk.js','./pair.js','./ledger.js','./school.css','./school.js','./life.js','./stages.js','./','./index.html','./style.css','./app.js','./audio-bank.js','./audio-manifest.js','./year-data.js','./year.js','./review.js','./error-log.js','./voice-archive.js','./study-player.js','./word-tools.js','./caught-word.js','./sound-game.js','./weekly-report.js','./lesson-packs.js'];
const SOS=Array.from({length:38},(_,i)=>'./audio/sos-'+(i+1)+'.mp3');
const DUEL=['./duel/ui/guide.mjs','./duel/ui/feedback.mjs','./duel/ui/combat.mjs','./duel/ui/yard.png','./duel/ui/citadel.css','./duel/ui/keep.mjs','./duel/ui/three.mjs','./duel/ui/merge.mjs','./duel/','./duel/config.json','./duel/content/questions.json','./duel/content/enemies.json','./duel/engine/state.mjs','./duel/engine/rules.mjs','./duel/engine/checker.mjs','./duel/engine/selector.mjs','./duel/ui/main.mjs','./duel/ui/task.mjs','./duel/ui/effects.mjs','./duel/ui/arena.css','./duel/adapter/progress.mjs','./duel/adapter/storage.mjs','./audio/lesson01-v3-word-ship.mp3','./audio/lesson01-v3-word-cake.mp3','./audio/02-listen-1.mp3','./audio/02-listen-3.mp3',...Array.from({length:18},(_,i)=>'./audio/02-word-'+String(i+1).padStart(2,'0')+'.mp3')];
const STATIC=[...SHELL,...SOS,...DUEL];
const files=new Set(STATIC.map(p=>new URL(p,self.registration.scope).href));
async function media(saved,request){
  const range=request.headers.get('range');
  if(!range)return saved;
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match||(!match[1]&&!match[2]))return saved;
  const full=await saved.arrayBuffer(), length=full.byteLength;
  const start=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));
  const end=match[1]&&match[2]?Math.min(Number(match[2]),length-1):length-1;
  if(start>=length||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
  return new Response(full.slice(start,end+1),{status:206,headers:{
    'Content-Type':saved.headers.get('content-type')||'audio/mpeg',
    'Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${length}`,'Accept-Ranges':'bytes'
  }});
}
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('field-sos-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==location.origin)return;
  url.search='';
  const clip=url.origin===location.origin&&url.pathname.includes('/audio/')&&url.pathname.endsWith('.mp3');
  if((clip&&/\/(?:lesson01-v3-(?:letter-|word-|chapter-1-1)|letter-|\d{2}-word-|usage-|model-)/.test(url.pathname))||url.pathname.includes('/units/'))url.search='?v=46';
  if(!files.has(url.href)&&!clip&&!url.pathname.startsWith(new URL('./units/',self.registration.scope).pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(url.pathname.includes('/audio/')){
      const saved=await cache.match(url.href);if(saved)return media(saved,event.request);
    }
    try{
      const live=await fetch(clip?url.href:event.request);
      if(live.ok&&live.type==='basic'&&!live.redirected){
        try{await cache.put(url.href,live.clone());}catch{}
        return clip?media(live,event.request):live;
      }
      return await cache.match(url.href)||live;
    }catch{
      return await cache.match(url.href)||Response.error();
    }
  })());
});
