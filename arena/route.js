// The course campaign and the original single-bout itinerary have separate saves.
const pathLayout=matchMedia('(max-width: 940px)')
let routeKey='',routeState,legacyProgress,pathSyncing=false,syncNote=''
const readSave=key=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function savePath(){
 try{
  const saved=readSave(routeKey)
  for(const [j,h] of Object.entries(saved.scores||{}))routeState.scores[j]=Math.max(routeState.scores[j]??0,h)
  localStorage.setItem(routeKey,JSON.stringify(routeState))
 }catch{say('Не удалось сохранить бой. Проверь свободное место в браузере.')}
}
function syncText(t){
 syncNote=t
 for(const el of document.querySelectorAll('.path-sync'))el.textContent=t
}
async function syncPath(){
 if(!linked||pathSyncing||!routeState)return
 if(!navigator.onLine)return syncText('Без сети · результаты сохранены здесь')
 pathSyncing=true
 try{
  syncText('Сверяю результаты…')
  do{
   const changes=Object.entries(routeState.pending).slice(0,50).map(([k,v])=>[+k,v])
   const {scores}=await api('courseProgress',{changes})
   let refreshMap=false
   const local=routeState.scores,empty=!Object.keys(local).length
   for(const [j,h] of Object.entries(scores)){
    if(h>(local[j]??-1)){local[j]=h;refreshMap=true}
    if(h>=routeState.pending[j])delete routeState.pending[j]
   }
   if(empty&&refreshMap&&!routeState.selected&&!routeState.paused&&!code){
    const high=Math.max(...Object.keys(local).map(Number))
    routeState.level=engine.routeInfo(Math.min(2099,high+(high%30===29&&local[high]>=8?1:0))).level
   }
   savePath()
   syncText('Лучшие баллы синхронизированы')
   if(refreshMap&&$('#route-board')&&!code)paintPath()
  }while(Object.keys(routeState.pending).length)
 }catch{syncText('Сохранено здесь · повторим синхронизацию при входе')}
 finally{pathSyncing=false}
}
addEventListener('online',syncPath)
const wonStep=step=>routeState.scores[step]>=engine.routeInfo(step).limit
const pathKit=()=>Math.max(equipped,legacyProgress.kit,Math.min(8,Math.floor(engine.routeStats(routeState.scores).sessions/40)))
function dressPath(){
 const q=engine.mission(current),r=engine.rivals[q.tier],p=engine.routeStats(routeState.scores)
 backdrop(q.place)
 suit(pathKit(),r.kit,Math.floor(p.lessons/5))
 arena.dispatchEvent(new CustomEvent('livery',{detail:[me?.crest||0,r.crest===me?.crest?4:r.crest]}))
 $('#round').textContent='Урок '+pad(current)
 $('#combo').textContent=q.band
}
async function routeHome(){
 if(!await loadSolo('campaign'))return
 const id=recordKey.split('.').at(-1)
 if(routeKey!=='arenaPath1.'+id){
  routeKey='arenaPath1.'+id
  const old=readSave('arenaQuest1.'+id)
  legacyProgress=engine.report(old.book||{})
  legacyProgress.resume=old.suspended?.quest?.level
  routeState={turn:0,errors:{},scores:{},level:legacyProgress.resume||legacyProgress.front||1,paused:null,pending:{},...readSave(routeKey)}
 }
 paintPath()
 window.scrollTo(0,0)
 syncPath()
}
function paintPath(){
 const {paused,scores,errors}=routeState
 current=paused?.quest.level||routeState.level
 const q=engine.mission(current),stats=engine.routeStats(scores)
 const start=(current-1)*30,step=paused?.quest.step??engine.firstFight(scores,current)
 const info=engine.routeInfo(step)
 const finished=wonStep(start+29),remaining=Object.keys(errors).filter(id=>+id.split(':')[0]<=current).length
 const goal=finished&&!paused?'Тема пройдена':paused?.quest.review?'Работа над ошибками':info.title
 const number=stats.sessions,completion=stats.count===engine.totalFights
 const selectedTopic=n=>'<option value="'+n+'"'+(n===current?' selected':'')+'>'+(wonStep(n*30-1)?'✓ ':'')+pad(n)+' · '+esc(engine.mission(n).topic)+'</option>'
 const selector=[[1,27],[28,52],[53,70]].map(([lo,hi])=>'<optgroup label="'+engine.mission(lo).band+'">'+Array.from({length:hi-lo+1},(_,i)=>selectedTopic(lo+i)).join('')+'</optgroup>').join('')
 const track=Array.from({length:5},(_,i)=>{
  const at=start+i*6,group=engine.routeInfo(at),done=wonStep(at+5)
  const dots=Array.from({length:6},(_,j)=>'<i class="'+(wonStep(at+j)?'passed':at+j===step?'present':'')+'" title="'+esc(engine.routeInfo(at+j).title)+'"></i>').join('')
  return '<li'+(i===info.unit?' aria-current="step"':'')+'><span>'+pad(group.session+1)+'</span><b>'+esc(group.sessionTitle)+'</b><span class="beads" aria-label="'+(done?'Пройдено':'Пройдено боёв '+Array.from({length:6},(_,j)=>wonStep(at+j)).filter(Boolean).length)+'">'+dots+'</span></li>'
 }).join('')
 $('h1').textContent='Английский в боях'
 $('#brand').innerHTML='<b>'+number+' / 350 занятий</b>'
 const resume=paused?'Продолжить · ход '+paused.seq+' из 10':scores[step]!=null?'Ещё попытка':'Начать бой'
 const next=finished&&!paused&&current<70?btn('nextTopic','Перейти к уроку '+pad(current+1),'primary'):''
 panel.innerHTML='<section id="route-board"><label>Тема урока<select id="path-lesson"'+(paused?' disabled':'')+'>'+selector+'</select></label>'+
 '<p class="objective">'+esc(q.goal)+'.</p><div class="next-bout">'+
 title(paused?.quest.review?'Повторение':finished&&!paused?'Урок '+pad(current)+' · 30 из 30':'Занятие '+(info.session+1)+' · Бой '+(info.round+1)+' из 6',goal)+
 '<p>'+(finished&&!paused?(completion?'Все 350 занятий пройдены.':'Все пять занятий пройдены.'):(paused?.quest.review?'10 заданий без оценки':'10 заданий · нужно '+info.limit+' верных ответов'))+'</p>'+
 (next||btn('takePath',finished&&!paused?'Повторить проверку':resume,'primary'))+
 (paused?btn('leavePath','Завершить попытку без оценки'):'')+'</div>'+
 '<ol id="path-track">'+track+'</ol>'+
 (!paused?btn('practicePath',remaining?'Повторить ошибки · '+remaining:'Дополнительная тренировка'):'')+
 '<details><summary>Что входит в занятие</summary><p>Пять боёв на навык и проверка. В обычном бою нужно 7 верных ответов из 10, в проверке — 8. Без таймера. После ошибки открой разбор и попробуй снова.</p><ol>'+
 Array.from({length:6},(_,j)=>{const at=step-info.round+j;return '<li>'+esc(engine.routeInfo(at).title)+(scores[at]!=null?' · '+scores[at]+'/10':'')+'</li>'}).join('')+
 '</ol><p>Ошибки возвращаются на повтор. После трёх успешных повторов по расписанию вопрос уходит из списка. Повторить вне расписания можно в этом уроке.</p></details></section>'
 under.innerHTML='<section id="path-meter"><div><b>'+stats.count+' из 2 100 боёв</b><span>'+stats.xp+' XP</span></div><progress value="'+stats.count+'" max="2100"></progress>'+
 '<p>'+stats.lessons+' из 70 тем · '+(completion?'Весь маршрут пройден':(350-number)+' занятий осталось')+'</p>'+
 '<span class="path-sync">'+esc(linked?syncNote||'Сохранено на устройстве':'Гость · прогресс хранится на этом устройстве')+'</span></section>'+
 '<details class="tray"><summary>Сохранение и другие режимы</summary><p>За каждое улучшение лучшего результата начисляется разница в XP. Войди в один аккаунт курса на телефоне и компьютере, чтобы перенести лучшие баллы. Текущий ход и очередь ошибок остаются здесь.</p>'+
 btn('campaign','По одному бою на урок · '+legacyProgress.wins+' из 70'+(legacyProgress.resume?' · продолжить':''))+btn('solo','Быстрый бой')+
 (canSave()?btn('download','Скачать урок для игры без сети')+'<p id="offlineInfo" role="status">Арена и аудио выбранного урока.</p>':'')+'</details>'
 const mobile=document.createElement('div')
 mobile.id='route-mobile'
 panel.append(mobile)
 const mobileLayout=pathLayout
 const align=()=>{if($('#route-board'))(mobileLayout.matches?mobile:under).append(...(mobileLayout.matches?under:mobile).children)}
 align()
 mobileLayout.onchange=align
 $('#path-lesson').onchange=e=>selectPath(+e.target.value)
 dressPath()
}
function selectPath(n){
 if(!routeState.paused&&n>=1&&n<=70){routeState.level=n;routeState.selected=true;savePath();paintPath()}
}
actions.route=routeHome
actions.nextTopic=()=>selectPath(current+1)
actions.takePath=()=>startPath(engine.firstFight(routeState.scores,current))
actions.practicePath=()=>startPath(engine.firstFight(routeState.scores,current),true)
actions.leavePath=()=>{
 if(!confirm('Сбросить текущую попытку? Пройденные бои и очередь ошибок сохранятся.'))return
 routeState.paused=null;savePath();paintPath()
}
function startPath(step,review=false){
 stop();resetBoard()
 code='npc-'+serial
 if(routeState.paused){
  solo=routeState.paused
  solo.code=code;solo.start=performance.now()+250;solo.end=solo.until=Infinity
  if(solo.phase==='break')animated=code+':'+solo.seq
 }else{
  current=engine.routeInfo(step).level
  routeState.level=current
  const player={nick:me?.nick||'Ты',crest:me?.crest||0,kit:pathKit(),marks:homeData?.marks||0}
  solo=engine.courseFight({step,player,state:routeState,code,review},performance.now())
 }
 window.scrollTo(0,0)
 return refresh()
}
function recordPath(s){
 if(solo.stamp!==s.phase+s.seq){
  solo.stamp=s.phase+s.seq
  for(const item of solo.history.slice(solo.processed||0)){
   const q=item.qs[0]
   engine.retain(routeState.errors,q.skippedAudio||q.key,!q.skippedAudio&&item.answers[0].ok,routeState.turn,Date.now())
  }
  solo.processed=solo.history.length
  if(s.phase==='done'&&!solo.reward){
   solo.reward=engine.finishPath(routeState,solo)
   const {step,clear,slot,level}=solo.reward
   if(!s.quest.review){
    if(linked)routeState.pending[step]=routeState.scores[step]
    if(slot===29&&clear&&level<70)routeState.level=level+1
   }
   routeState.paused=null
  }else if(!solo.reward)routeState.paused=solo
  savePath()
  if(solo.reward&&linked)syncPath()
 }
 s.reward=solo.reward
}
function outputPractice(spoken){
 if(!spoken)return '<label>Твой текст<textarea rows="4" placeholder="Напиши по-английски…"></textarea></label><p>Черновик останется до выхода из разбора.</p>'
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return '<p>Произнеси вслух и сравни с образцом. В этом браузере микрофон недоступен.</p>'
 return '<div id="path-voice">'+btn('recordPractice','Записать голосом')+'<p role="status">До двух минут. Запись только здесь, до выхода из разбора.</p></div>'
}
let recording
actions.recordPractice=async(_,button)=>{
 if(recording){recording.stop();return}
 const box=button.parentElement,note=box.querySelector('p')
 const release=stream=>stream?.getTracks().forEach(t=>t.stop())
 let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(!box.isConnected||document.hidden){release(stream);return}
  box.querySelector('audio')?.remove()
  const recorder=new MediaRecorder(stream),chunks=[]
  const stop=()=>{if(recorder.state!=='inactive')recorder.stop()}
  const watcher=new MutationObserver(()=>{if(!box.isConnected)stop()})
  recorder.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data)}
  recorder.onstop=()=>{
   recording=null
   clearTimeout(deadline);watcher.disconnect()
   document.removeEventListener('visibilitychange',stop)
   release(stream)
   if(!box.isConnected)return
   button.textContent='Записать ещё раз'
   if(!chunks.length){note.textContent='Запись пустая. Проверь микрофон.';return}
   const file=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}))
   const player=new Audio(file)
   player.controls=true;box.append(player)
   note.textContent='Послушай себя и сравни с образцом ниже.'
   const clean=new MutationObserver(()=>{if(!player.isConnected){player.pause();URL.revokeObjectURL(file);clean.disconnect()}})
   clean.observe(panel,{subtree:true,childList:true})
  }
  recorder.start()
  const deadline=setTimeout(stop,120000)
  recording={stop}
  watcher.observe(panel,{subtree:true,childList:true})
  document.addEventListener('visibilitychange',stop)
  note.textContent='Идёт запись…'
  button.textContent='Остановить запись'
 }catch{release(stream);note.textContent='Не удалось включить микрофон. Скажи фразу вслух и сравни с образцом.'}
}
function pathResult(s,fixed=false){
 const r=s.reward,review=s.quest.review
 const mistakes=s.log.filter(h=>!h.ok[0])
 const skip=s.log.filter(h=>h.question.skippedAudio).length
 const more=r.step<engine.totalFights-1
 const next=engine.routeInfo(more?r.step+1:r.step)
 const label=review?'Повторение':!r.clear?'Ещё раз':r.slot===29?'Тема пройдена':r.round===5?'Занятие пройдено':'Бой пройден'
 let prompt=''
 if(!review&&r.clear&&r.round===5){
  const task=engine.afterSession(r.step)
  prompt='<section class="path-task"><small>Примени сам · без оценки</small><p>'+esc(task.instruction)+'</p>'+outputPractice(task.spoken)+'<details><summary>Сравнить с образцом</summary><p>'+esc(task.example)+'</p>'+(task.audio?'<audio controls preload="none" src="../audio/'+encodeURIComponent(task.audio)+'.mp3"></audio>':'')+'</details></section>'
 }
 panel.innerHTML=title(label+(r.gain?' · +'+r.gain+' XP':''),r.hits+' из 10 верно')+
 (fixed?'<p>Ошибки разобраны. Проверим ещё раз позже.</p>':'')+
 (!review&&!r.clear?'<p>Для перехода нужно '+r.limit+' верных ответов. Разбери ошибки и попробуй ещё раз.</p>':'')+
 (skip?'<p>Пропущенные записи вернутся на повтор · '+skip+'</p>':'')+
 '<details open><summary>Последний ответ</summary>'+explanation(s.log.at(-1),0)+'</details>'+
 (mistakes.length&&!fixed?btn('fix','Разобрать ошибки · '+mistakes.length):'')+prompt+
 (review||r.clear&&!more?btn('route','К занятиям','primary'):r.clear?btn('continuePath',(r.round===5?'Занятие '+(next.session+1):'Бой '+(next.round+1))+' · '+next.title,'primary'):btn('again','Повторить бой','primary'))+
 (review||r.clear&&!more?'':btn('route','К занятиям'))+
 '<details><summary>Все десять ответов</summary>'+s.log.map((x,j)=>'<details><summary>'+(j+1)+' · '+esc(x.question.skill)+' '+(x.ok[0]?'✓':'×')+'</summary>'+explanation(x,0)+'</details>').join('')+'</details>'
}
actions.continuePath=()=>startPath(last.quest.step+1)
function submitPath(value){
 return $('#path-entry').dataset.mode==='redo'?actions.redo(-1,value):send(value)
}
actions.showKey=()=>submitPath('')
document.addEventListener('submit',e=>{
 if(e.target.id!=='path-entry')return
 e.preventDefault()
 const value=e.target.elements.answer.value.trim()
 if(value)submitPath(value)
})
