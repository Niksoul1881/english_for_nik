// The action owns the timeline. Slow devices must render the contact pose before recovery.
export function exchange(arena,action,onHit){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const {kind,damage,heavy,lethal}=action
 const block=kind==='block',blue=kind==='attack'
 const style=({press:1,feint:0,riposte:2})[action.tech]??(heavy||lethal?1:kind==='counter'?2:(action.round+(blue?2:0))%3)
 const move=['Боковой с разворота','Удар сверху','Прямой выпад'][style]
 const caption=block?'Отбив щитом':kind==='counter'?'Отбив и выпад':blue?move:'Враг · '+move
 const meter=arena.querySelector(blue?'#enemy-hp':'#player-hp')
 const side=blue?'enemy':'player'
 const tag=document.createElement('span')
 tag.className='hit-number '+(block?'parry':side)
 tag.textContent=block?'БЛОК':'−'+damage+' HP'
 const banner=arena.querySelector('#banner')
 const ready=kind==='counter'?'Соперник контратакует':blue?'Твой выпад':block?'Щит вверх':'Атака соперника'
 banner.textContent=ready
 arena.dataset.pose='windup'
 if(innerWidth<1000&&arena.getBoundingClientRect().top<-48)arena.scrollIntoView({block:'start',behavior:'instant'})
 return new Promise(resolve=>{
  let landed=false,done=false,fail
  function impact(){
   if(landed)return
   landed=true
   arena.dataset.pose=blue?'attack':block?'block':'hit'
   onHit()
   banner.textContent=({press:'Натиск',guard:'Заслон щитом',feint:'Обманный замах',riposte:'Контратака'})[action.tech]||caption+(lethal?' · Бой решён':'')
   arena.append(tag)
   meter.closest('.vital').animate?.([{filter:'brightness(2)'},{filter:'none'}],{duration:reduced?0:450})
  }
  function finish(){
   if(done)return
   done=true;clearTimeout(fail);impact()
   arena.dataset.pose='idle'
   setTimeout(()=>tag.remove(),530)
   resolve()
  }
  const motion={...action,style,impact,finish,claimed:false}
  if(!reduced)arena.dispatchEvent(new CustomEvent('exchange',{detail:motion}))
  if(!motion.claimed){
   const el=arena.querySelector(blue?'#player-art':'#enemy-art')
   if(!reduced&&el)el.animate([{translate:'0px'},{translate:(blue?-12:12)+'px'},{translate:(blue?58:-58)+'px'},{translate:'0px'}],{duration:900})
   setTimeout(impact,reduced?60:485)
   fail=setTimeout(finish,reduced?240:910)
  }else fail=setTimeout(finish,4200)
 })
}
