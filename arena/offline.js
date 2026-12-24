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
// Scoped to /arena/ only and installed on an explicit download. No API responses.
const root=self.registration.scope
const home=new URL(root).pathname
const cacheName='solo-v38-'+home
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin)return
 const page=[home,home+'index.html'].includes(u.pathname)
 const audio=u.href.startsWith(new URL('../audio/',root).href)&&u.pathname.endsWith('.mp3')
 if(!page&&!audio&&!u.href.startsWith(root)&&!u.href.startsWith(new URL('../duel/ui/',root).href))return
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const saved=await cache.match(page?root:r.url)
  if(saved&&audio)return media(saved,r)
  if(saved&&!navigator.onLine)return saved
  try{return await fetch(r)}catch{
   if(saved)return saved
   if(u.pathname.startsWith(home+'place-'))return await cache.match(new URL('../duel/ui/yard.png',root).href)||Response.error()
   return Response.error()
  }
 })())
})
