import {timing} from './motions/timing.mjs?v=42'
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
 const url=new URL(n===3?'hill.png':n?'../../arena/place-'+n+'.png':'yard.png',import.meta.url)
 canvas.style.backgroundImage='url("'+url.href+'")'
}
place(+arena.dataset.place||0)
arena.addEventListener('place',e=>place(e.detail))
async function load(id){
 const image=new Image()
 image.src=new URL('motions/'+id+'.webp?v=42',import.meta.url)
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
  if(epoch!==seq)return
  if(ko&&!reduced.matches){
   const start=performance.now()
   function collapse(now){
    if(seq!==epoch||active)return
    const index=Math.min(47,13+Math.floor((now-start)/43))
    draw(sheet,index)
    if(index<47)requestAnimationFrame(collapse)
   }
   requestAnimationFrame(collapse)
  }else draw(sheet,ko?47:0)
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
 const b=spec.beat,blue=b?.blue??(spec.kind==='attack'),side=blue?'blue':'red'
 const n=!b?spec.kind==='block'?6:spec.style:b.contact==='shield'?(b.art==='press'?5:6):
  b.contact==='bind'?7:b.contact==='miss'?9:b.art==='bash'?4:b.art==='thrust'?(b.variant===3?2:10):
  b.art==='press'?(b.variant%2?11:1):b.art==='feint'?(b.variant%2?3:12):0
 const id=spec.lethal?blue?'win':'loss':side+n
 const lead=b?.reason==='evade'?8:b?.reason==='parry'?13:null
 const before=lead!=null&&!spec.decider?(blue?'red':'blue')+lead:null
 let timer
 try{
  const ids=before?[before,id]:[id]
  for(const name of ids){
   const sheet=await Promise.race([load(name),new Promise((_,no)=>timer=setTimeout(no,1750))])
   clearTimeout(timer)
   if(seq!==epoch)return
   const {hit,size}=timing[name]
   const pre=name!==id
   let start,landed=false
   await new Promise(resolve=>{
    function step(now){
     if(seq!==epoch)return resolve()
     if(start==null)start=now
     const f=Math.min(size-1,Math.floor((now-start)/(pre?35:spec.lethal?55:48)))
     if(!landed&&f>=hit){
      landed=true;draw(sheet,hit)
      if(!pre)spec.impact()
      else arena.dispatchEvent(new CustomEvent('precontact',{detail:{parry:lead===13}}))
     }else draw(sheet,f)
     if(f<size-1)requestAnimationFrame(step)
     else resolve()
    }
    requestAnimationFrame(step)
   })
  }
  if(epoch===seq){active=false;spec.finish()}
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
