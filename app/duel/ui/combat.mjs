// Animation owns the contact instant. One exchange can debit HP only once.
const labels=['Удар наотмашь','Удар сверху','Выпад под щит','Подсечка клинком']
function conclude(arena,blue,knockout){
 arena.dataset.fallen=blue?'enemy':'player'
 arena.dataset.ending=knockout?'knockout':'yield'
 arena.dispatchEvent(new CustomEvent('victor',{detail:blue}))
}
export function exchange(arena,action,onHit){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const {kind,damage,heavy,lethal,decider}=action
 const block=kind==='block',blue=action.beat?.blue??(kind==='attack')
 const style=action.beat?({thrust:2,press:1,feint:3,riposte:0,bash:0,guard:0})[action.tech]||0:lethal?(action.round%2?1:0):({press:1,feint:3,riposte:2})[action.tech]??(action.round+(blue?2:0))%4
 const move=action.beat?({press:'Замах сверху',bash:'Удар щитом',feint:'Обманный замах',thrust:'Прямой выпад',riposte:'Перехват'})[action.tech]||'Защита':labels[style]
 const caption=action.beat?.contact==='miss'?'Разрыв дистанции':action.beat?.contact==='bind'?'Клинок в клинок':block?'Отбив щитом':lethal?'Решающий удар':({press:'Натиск',feint:'Финт и подсечка',riposte:'Контратака'})[action.tech]||move
 const meter=arena.querySelector(blue?'#enemy-hp':'#player-hp')
 const side=blue?'enemy':'player'
 const tag=document.createElement('span')
 tag.className='hit-number '+(block?'parry':side)+(lethal?' final-hit':'')
 tag.textContent=block?(action.beat?.contact==='miss'?'УХОД':action.beat?.contact==='bind'?'ОТБИВ':'БЛОК'):decider?'ФИНАЛ':'−'+damage+' HP'
 const banner=arena.querySelector('#banner')
 const ready=lethal?'Решающий удар':kind==='counter'?'Соперник контратакует':blue?move:block?'Щит вверх':'Атака соперника'
 banner.textContent=ready
 arena.dataset.pose='windup'
 arena.dataset.move=style
 arena.dataset.offence=blue?'player':'enemy'
 if(innerWidth<1000&&arena.getBoundingClientRect().top<-48)arena.scrollIntoView({block:'start',behavior:'instant'})
 return new Promise(resolve=>{
  let landed=false,done=false,fail
  function impact(){
   if(landed||done)return
   landed=true
   arena.dataset.pose=blue?'attack':block?'block':'hit'
   onHit()
   banner.textContent=action.beat&&!block&&!reduced&&!decider&&arena.dataset.technique||caption
   tag.setAttribute('aria-hidden','true')
   arena.append(tag)
   meter.closest('.vital').animate?.([{filter:'brightness(2)'},{filter:'none'}],{duration:reduced?0:450})
   if(lethal)conclude(arena,blue,true)
   arena.dispatchEvent(new CustomEvent('contact',{detail:{kind,style,lethal,damage}}))
  }
  function finish(){
   if(done)return
   clearTimeout(fail);impact();done=true
   arena.removeEventListener('rival',cancel)
   arena.dataset.pose=lethal?'fallen':'idle'
   setTimeout(()=>tag.remove(),530)
   resolve()
  }
  function cancel(){
   if(done)return
   done=true;clearTimeout(fail);tag.remove()
   resolve()
  }
  arena.addEventListener('rival',cancel,{once:true})
  const motion={...action,style,impact,finish,claimed:false}
  if(!reduced)arena.dispatchEvent(new CustomEvent('exchange',{detail:motion}))
  if(!motion.claimed){
   // The illustrated scene should still tell the whole story without WebGL.
   const striker=arena.querySelector(blue?'#player-art':'#enemy-art')
   const victim=arena.querySelector(blue?'#enemy-art':'#player-art')
   const direction=blue?1:-1
   if(!reduced&&striker&&victim){
    const speed=lethal?1210:890
    for(const el of [striker,victim])el.style.transformBox='fill-box'
    striker.animate([{translate:'0px'},{translate:-13*direction+'px',rotate:-direction*12+'deg',offset:.27},{translate:direction*85+'px',rotate:direction*18+'deg',offset:.51},{translate:direction*75+'px',offset:.61},{translate:'0px'}],{duration:speed})
    victim.animate([{translate:'0px'},{translate:'0px',offset:.45},{translate:-direction*39+'px',offset:.53},{translate:direction*14+'px',rotate:direction*(block?3:19)+'deg',offset:.72},{translate:'0px'}],{duration:speed})
   }
   setTimeout(impact,reduced?60:lethal?615:448)
   fail=setTimeout(finish,reduced?240:lethal?1940:910)
  }else fail=setTimeout(finish,lethal?8500:6500)
 })
}
