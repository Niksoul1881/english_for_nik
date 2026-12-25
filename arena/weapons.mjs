// Only bundled with the three reviewed original recordings.
export function withCombatAudio(animate,fx){
 return (arena,action,onHit)=>{
  let landed=false
  fx.play('swing')
  return animate(arena,action,()=>{
   if(landed)return
   landed=true
   fx.play(action.kind==='block'?'shield':'plate')
   onHit()
  })
 }
}
export function armCombatAudio(){
 const toggle=document.createElement('button')
 toggle.id='combatAudio'
 const names=['swing','shield','plate']
 const tracks=new Map(),playing=new Set()
 let ctx,enabled=localStorage.arenaAudio==='on',loading
 const label=()=>{
  toggle.setAttribute('aria-pressed',String(enabled))
  toggle.textContent=enabled?'Удары · вкл':'Удары · выкл'
 }
 label()
 document.querySelector('#under').after(toggle)
 function silence(){
  for(const s of playing)s.stop()
  playing.clear()
 }
 function unlock(){
  if(!enabled)return
  try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)()
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
   if(loading)return
   loading=Promise.all(names.map(async name=>{
    const response=await fetch('./contact-'+name+'.mp3')
    if(!response.ok)throw Error('Missing recording')
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
    tracks.set(name,buffer)
   })).catch(()=>{
    enabled=false;loading=null;label()
    toggle.textContent='Удары · звук недоступен'
   })
  }catch{enabled=false;label();toggle.disabled=true}
 }
 toggle.onclick=()=>{
  enabled=!enabled;label()
  localStorage.arenaAudio=enabled?'on':'off'
  if(enabled)unlock()
  else silence()
 }
 document.addEventListener('pointerdown',unlock,{passive:true})
 document.addEventListener('keydown',unlock)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
 return {play(name){
  if(!enabled||document.hidden||ctx?.state!=='running'||!tracks.has(name))return
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  gain.gain.value=name==='swing'?.24:.36
  src.buffer=tracks.get(name)
  src.connect(gain);gain.connect(ctx.destination)
  playing.add(src)
  src.onended=()=>{playing.delete(src);src.disconnect();gain.disconnect()}
  src.start()
 }}
}
