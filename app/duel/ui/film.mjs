// Transparent frames rendered from the same Three.js skeleton in arena/bake-motion.py.
// Only downloaded if the live WebGL rig is unavailable (or by explicit offline save).
const host=document.querySelector('.arena-scene'),arena=host.closest('.arena')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
canvas.width=672;canvas.height=384;canvas.className='keep film';canvas.hidden=true
canvas.setAttribute('aria-hidden','true')
host.after(canvas)
let epoch=0,active=false,rest,frame=0,last=0,loaded=false
function place(n){
 const url=new URL(n?'../../arena/place-'+n+'.png':'yard.png',import.meta.url)
 canvas.style.backgroundImage='url("'+url.href+'")'
}
place(+arena.dataset.place||0)
arena.addEventListener('place',e=>place(e.detail))
async function load(id){
 const image=new Image()
 image.src=new URL('motions/'+id+'.webp',import.meta.url)
 await image.decode()
 return image
}
function draw(image,i){
 ctx.clearRect(0,0,672,384)
 ctx.drawImage(image,672*(i%6),384*Math.floor(i/6),672,384,0,0,672,384)
 if(!loaded){host.style.display='none';canvas.hidden=false;loaded=true}
}
function idle(now){
 requestAnimationFrame(idle)
 if(!rest||active||document.hidden||arena.dataset.fallen||now-last<90)return
 const i=reduced.matches?0:Math.abs(frame++%22-11)
 draw(rest,i);last=now
}
async function end(){
 if(active||!arena.dataset.fallen)return
 const seq=++epoch,blue=arena.dataset.fallen==='enemy'
 const ko=arena.dataset.ending==='knockout'
 try{
  const sheet=await load(ko?blue?'win':'loss':blue?'bow0':'bow1')
  if(epoch===seq)draw(sheet,ko?47:0)
 }catch{if(epoch===seq){canvas.hidden=true;host.style.display='block';loaded=false}}
}
arena.addEventListener('victor',end)
arena.addEventListener('rival',()=>{
 epoch++;active=false
 if(rest)draw(rest,0)
})
arena.addEventListener('exchange',async e=>{
 const spec=e.detail
 if(reduced.matches||spec.claimed||!rest)return
 spec.claimed=true
 const seq=++epoch
 active=true
 const blue=spec.kind==='attack'
 const id=spec.lethal?blue?'win':'loss':spec.kind==='block'?'defend':(blue?'blue':'red')+spec.style
 let timer
 try{
  const sheet=await Promise.race([load(id),new Promise((_,no)=>timer=setTimeout(no,1750))])
  clearTimeout(timer)
  if(seq!==epoch)return
  const length=spec.lethal?48:30
  let start,hit=false
  function step(now){
   if(seq!==epoch)return
   if(start==null)start=now
   const frame=Math.min(length-1,Math.floor((now-start)/(spec.lethal?53:43)))
   if(!hit&&frame>=10){hit=true;draw(sheet,10);spec.impact()}
   else draw(sheet,frame)
   if(frame<length-1)requestAnimationFrame(step)
   else {active=false;spec.finish()}
  }
  requestAnimationFrame(step)
 }catch{
  clearTimeout(timer)
  if(epoch===seq){active=false;spec.finish()}
 }
})
load('rest').then(img=>{
 rest=img
 if(!active&&!arena.dataset.fallen)draw(rest,0)
 requestAnimationFrame(idle)
}).catch(()=>{})
if(arena.dataset.fallen)end()
