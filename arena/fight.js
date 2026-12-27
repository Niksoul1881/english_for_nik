let sound,animated='',received=0
function tiles(q,submit){
 const pool=$('#tokens'),order=[]
 const redraw=()=>{
  const word=(idx,selected)=>'<button data-idx="'+idx+'" type="button" class="'+(selected?'chosen':'')+'">'+esc(q.choices[idx])+'</button>'
  pool.innerHTML='<div class="arrange">'+(order.map(n=>word(n,true)).join('')||(q.letters?'Нажимай буквы по порядку':'Нажимай слова по порядку'))+'</div><div class="loose">'+q.choices.map((_,n)=>order.includes(n)?'':word(n,false)).join('')+'</div><button class="primary" '+(order.length===q.choices.length?'':'disabled')+'>Ответить</button>'
 }
 pool.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.classList.contains('primary'))return submit(order.map(n=>q.choices[n]).join(' '))
  const j=Number(b.dataset.idx),k=order.indexOf(j)
  if(k<0)order.push(j);else order.splice(k,1)
  redraw()
 }
 redraw()
}
const signCaption={'@':'собака','.':'точка','-':'дефис','_':'подчёркивание'}
const symbolText=x=>Object.hasOwn(signCaption,x)?x+' ('+signCaption[x]+')':x
function exerciseHeading(q){
 const instruction=q.instruction||({g:'Вставь пропущенное слово',w:'Выбери перевод',r:'Выбери слово на английском',text:'Последний шанс · напиши ответ',s:'Послушай запись',b:'Собери предложение по переводу',f:'Сравни звуки на слух'})[q.type]||'Выбери ответ'
 const label=q.letters?'Звуки и чтение':q.audio?'На слух':({g:'Грамматика',b:'Порядок слов',f:'Произношение',text:'Повторение'})[q.type]||'Словарь'
 return '<div class="exercise"><small>'+esc(q.skill?[q.reason,q.reason?'Урок '+pad(q.source):'',q.skill].filter(Boolean).join(' · '):label)+'</small>'+
  (!q.audio||q.skill&&q.instruction&&q.instruction!==q.skill?'<p class="instruction">'+esc(instruction)+'</p>':'')+
  '<h2'+(q.prompt.length<22?' class="short"':'')+'>'+esc(q.prompt)+'</h2>'+
  (q.context&&(!q.audio||q.type==='input')?'<p class="context">'+esc(q.context)+'</p>':'')+'</div>'
}
function answers(q,action){
 if(q.type==='input')return '<form id="path-entry" data-mode="'+action+'"><label>Твой ответ<input name="answer" required maxlength="240" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="done" placeholder="Напиши ответ"></label><button class="primary">Проверить</button><button type="button" data-act="showKey">Не знаю · разобрать</button></form>'
 if(q.type==='b')return '<div id="tokens"></div>'
 return '<div class="answers'+(q.wide?' long-options':'')+(q.symbols?' signs':'')+'">'+q.choices.map((x,j)=>
  q.symbols?'<button data-act="'+action+':'+j+'" aria-label="'+esc(symbolText(x))+'" data-caption="'+esc(signCaption[x])+'">'+esc(x)+'</button>':btn(action+':'+j,x)).join('')+'</div>'
}
function clockLabel(s){
 const left=(s.phase==='break'?s.until:s.end)-s.now-(performance.now()-received)
 return Math.max(0,Math.ceil(left/1000))
}
setInterval(()=>{
 if(!code||!last||!$('#clock'))return
 const before=Math.ceil((last.start-last.now-performance.now()+received)/1000)
 $('#clock').textContent=last.solo&&last.phase==='break'?'Разбор':before>0?'Старт через '+before:last.untimed?'Без таймера':clockLabel(last)+' с'
},120)
function vitals(s){
 $('.vitals').hidden=false
 for(const [j,id] of ['player','enemy'].entries()){
  const idx=j?1-s.i:s.i
  $('#'+id+'-hp').value=s.hp[idx]
  $('#'+id+'-value').textContent=s.hp[idx]+' / 100'
  $('#'+id+'-hp').previousElementSibling.textContent=s.players[idx].nick
 }
 $('#round').textContent='Ход '+s.seq+' / 10'
 $('#combo').textContent='Серия '+s.combo[s.i]
}
function explanation(l,i=last.i){
 const q=l.question,wrong=!l.ok[i]
 const fixed=q.type==='g'?q.prompt.replace('___',q.target):q.target
 const actual=q.type==='g'?q.prompt.replace('___',l.mine):l.mine
 const mark=actual?.split(' ').map((word,i)=>word===fixed.split(' ')[i]?esc(word):'<mark>'+esc(symbolText(word))+'</mark>').join(' ')
 let answer=q.pair||fixed
 let detail=q.pair?q.note:q.why
 let example=q.example
 if(q.type==='input'){
  answer=fixed;detail=q.why;example=q.pair===fixed?'':q.pair
 }else if(q.letters){
  answer=q.pair;detail=q.note
 }else if(q.type==='g'||q.type==='b'){
  const split=q.note?null:q.why.match(/^(.+?[.!?])\s+(.+)$/)
  if(q.note){detail=q.note;example=q.type==='b'?q.prompt:q.example}
  if(split){example=split[1];detail=split[2]}
  if(!wrong&&q.type==='b'&&l.mine)answer=l.mine
 }
 if(wrong&&l.mine&&q.type==='b'&&!q.letters){
  const parts=fixed.split(' '),j=l.mine.split(' ').findIndex((w,n)=>w!==parts[n])
  if(j>=0)detail='На месте № '+(j+1)+' в образце стоит «'+parts[j]+'». '+detail
 }
 const choice=q.reasonFor?.find(([label])=>label===l.mine)?.[1]
 const different=wrong&&l.mine&&q.type==='g'?
  ({'is':'Is подходит к he («он»), she («она») или it («это»).',
    'are':'Are подходит к you («ты» или «вы»), we («мы»), they («они»).',
    'am':'Am подходит только к I («я»).',
    'a':'A ставят перед согласным звуком, как в a student — «студент».',
    'an':'An ставят перед гласным звуком, как в an engineer — «инженер».'})[l.mine]:''
 return '<div class="result" aria-live="polite">'+
  (wrong?'<p class="bad">'+(!l.mine?(q.type==='input'?'Разберём вместе':'Время вышло'):'Твой ответ · '+mark)+'</p>':'')+
  '<small>'+(wrong?'Как правильно':'Верно')+'</small><strong>'+esc(answer)+'</strong>'+
  (wrong&&choice?'<p>'+esc(choice)+'</p>':'')+
  (detail?'<p>'+esc(detail)+'</p>':'')+(different?'<p>'+esc(different)+'</p>':'')+
  (example?'<div class="example">'+esc(example)+'</div>':'')+
  (q.audio?'<audio controls preload="none" src="../audio/'+encodeURIComponent(q.audio)+'.mp3"></audio>':'')+'</div>'
}
async function fight(s,n){
 received=performance.now()
 const {i,phase,seq}=s,enemy=1-i
 const k=[code,phase,seq,s.sent,!!s.q,s.ready[i]].join('/')
 if(scene===k)return phase==='done'||s.solo&&phase==='break'?0:920
 scene=k
 sound?.pause()
 document.body.classList.add('live')
 backdrop(s.place)
 suit(s.players[i].kit,s.players[enemy].kit,s.players[i].marks,s.players[enemy].marks)
 arena.dispatchEvent(new CustomEvent('livery',{detail:[s.players[i].crest,s.players[enemy].crest]}))
 $('#brand').innerHTML=phase==='done'?'': '<b id="clock"></b>'
 $('h1').textContent=s.quest?.path?'Урок '+pad(s.quest.level)+' · '+(s.quest.review?'Повторение':engine.routeInfo(s.quest.step).title):s.quest?'Бой '+pad(s.quest.level)+' · '+s.quest.topic:s.solo?soloModes[s.mode]:types[s.mode]
 $('#banner').textContent=places[s.place]
 under.innerHTML=phase==='done'?'':(s.solo?'<small>'+esc(engine.rivals[s.tier].rank)+' · '+esc(s.players[enemy].nick)+' · Урок '+s.levels[0]+'</small>':'')+btn('giveup','Сдаться')
 if(s.quest&&phase!=='done')under.innerHTML='<small>'+esc(engine.rivals[s.tier].rank)+'</small> '+btn('suspend','‹ Сохранить и выйти')+btn('giveup','Сдаться')
 if(s.quest?.path&&phase!=='done'){
  const pos=engine.routeInfo(s.quest.step)
  under.innerHTML='<small>'+esc(pos.topic)+' · '+(s.quest.review?'Повторение':'Занятие '+(pos.session+1)+' · Бой '+(pos.round+1)+' из 6')+'</small>'+btn('route','‹ Сохранить и выйти')
 }
 const l=s.log?.at(-1)
 const ko=phase==='done'&&s.outcome!==2&&s.hp[1-s.outcome]===0
 const key=code+':'+seq
 const decider=ko&&animated===key
 if(decider&&l){
  animated=key+':end'
  panel.innerHTML=title('Последний шанс исчерпан','Потеря равновесия')
  arena.dataset.fallen=s.outcome===i?'enemy':'player'
  arena.dataset.ending='knockout'
  arena.dispatchEvent(new CustomEvent('victor',{detail:s.outcome===i}))
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(r=>setTimeout(r,1610))
  if(n!==serial)return 0
 }else if(l&&animated!==key){
  animated=key
  const won=ko?s.outcome===i:l.win===i,draw=!ko&&l.damage===0
  panel.innerHTML=title(l.ok[i]?'Верно':'Проверь ответ',draw?(l.beat?.contact==='shield'?'Удар в щит':l.beat?.contact==='miss'?'Разрыв дистанции':'Клинки скрестились'):won?'Твой удар':'Удар соперника')
  vitals({...s,hp:s.hp.map((x,j)=>l.win===1-j?Math.min(100,x+l.damage):x)})
  const tech=l.beat?.art||(draw?'guard':l.moves[l.win])
  const combo=draw?0:s.combo[l.win]
  const heavy=ko||!draw&&(tech==='press'||combo>=3&&combo%3===0)
  const kind=draw?'block':won?'attack':l.ok[i]||ko?'hit':'counter'
  if(ko)panel.innerHTML=title('Решающий удар',won?'Пробиваешь защиту':'Удар соперника')
  await exchange(arena,{beat:l.beat&&{...l.beat,blue:l.beat.actor===i},stagger:s.rescue!=null&&!ko,round:seq,tech,kind,damage:l.damage,heavy,lethal:ko},()=>{
   if(n!==serial)return
   vitals(s)
   if(localStorage.arenaBuzz==='on'&&!draw)try{navigator.vibrate?.(won?18:[28,28,45])}catch{}
  })
  if(n!==serial)return 0
 }
 vitals(s)
 if(phase==='done'){
  const draw=s.outcome===2,won=s.outcome===i
  if(draw)stance({range:2,draw:true,choices:['step','step']})
  if(!draw&&!arena.dataset.fallen){
   arena.dataset.fallen=won?'enemy':'player'
   arena.dataset.ending=ko?'knockout':'yield'
   arena.dispatchEvent(new CustomEvent('victor',{detail:won}))
  }
  $('#banner').textContent=draw?'Ничья':ko?(won?'Соперник повержен':'Ты повержен'):(won?'Соперник сложил оружие':'Ты уступил бой')
  $('#round').textContent='Итог · '+s.seq+' из 10'
  if(s.quest?.path){pathResult(s);return 0}
  const mistakes=s.log.filter(x=>!x.ok[i])
  const topics={g:'Грамматика',r:'Русский → английский',s:'Слух',w:'Английский → русский',b:'Порядок слов',f:'Фонетика'}
  const loss=Object.entries(topics).map(([k,t])=>{
   const group=mistakes.filter(x=>x.question.type===k)
   return group.length?'<p>'+t+' · ошибок '+group.length+' · −'+group.reduce((v,x)=>v+x.damage,0)+' HP</p>':''
  }).join('')
  if(s.solo&&!s.quest)recordSolo(s)
  panel.innerHTML=title(s.quest?'Поход · Бой '+pad(current):s.solo?'Тренировка · '+soloScore(s.tier):'Итог · '+(s.delta>0?'+':'')+s.delta+' RP',draw?'Ничья':won?'Победа':'Поражение')+
   '<p class="verdict">'+(draw?'Силы равны':ko?'Нокаут · 0 HP':seq===10?'Бой решён по здоровью':'Бой завершён сдачей')+'</p>'+
   '<p>'+esc(s.players[i].nick)+' · '+s.hp[i]+' HP　/　'+esc(s.players[enemy].nick)+' · '+s.hp[enemy]+' HP</p>'+
   '<p>Верных ответов '+s.log.filter(x=>x.ok[i]).length+' из '+s.log.length+'</p>'+
   (s.rescueNote?'<p>Последний шанс · '+(s.rescueNote.correct?'верно, +5 HP':'твой ответ «'+esc(s.rescueNote.attempt)+'». Правильно — '+esc(s.rescueNote.answer))+'</p>':'')+
   (s.quest?rewards(s):(s.cup?btn('cupView:'+s.cup,'В турнир','primary'):btn('again','Реванш','primary'))+
   (s.solo?btn('solo','Сменить соперника'):(s.log.length?btn('ghost','Бой с призраком'):'')+btn('study','Повтор ошибок')+btn('home','В зал')))+
   loss+(mistakes.length?btn('fix','Исправить ошибки этого боя','primary'):'')+
   accountBeat(l,i)+'<h3>Разбор по ходам</h3>'+s.log.map((x,j)=>'<details'+(s.solo&&j===s.log.length-1?' open':'')+'><summary>'+(j+1)+'　'+esc(x.question.prompt)+'　'+(x.ok[i]?'✓':'×')+'</summary>'+accountBeat(x,i)+explanation(x)+(s.solo?'':btn('flag:'+j,'Вопрос неправильный'))+'</details>').join('')
  return 0
 }
 if(phase==='break'){
  panel.innerHTML=explanation(l,i)+
   (s.rescue!=null?'<p>'+(s.rescue===i?'Последний шанс. В следующем задании напиши ответ самостоятельно.':'У соперника последняя попытка.')+'</p>':'')+
   (s.ready[i]?'<p>Ждём соперника…</p>':btn('next','Дальше','primary'))+
   accountBeat(l,i)+(s.solo?'':btn('flag:'+(seq-1),'Вопрос неправильный'))
  if(!s.quest?.path)autoNext(s,n,l)
  return s.solo?0:850
 }
 if(s.sent||phase==='save'&&s.rescue!==i){
  panel.innerHTML=title('Ход '+seq,s.sent?'Ответ принят':'Соперник спасается')+'<p>Ждём завершения хода…</p>'
  return 830
 }
 if(!s.q){
  if(innerWidth<941)window.scrollTo(0,0)
  if(seq===1)arena.dispatchEvent(new Event('salute'))
  panel.innerHTML=title('Оба на арене',phase==='save'?'Последний шанс':s.rescueNote?.seq===seq-1?'Верно · +5 HP':'Приготовься')
  return Math.min(1200,Math.max(120,s.start-s.now+40))
 }
 const q=s.q
 panel.innerHTML=exerciseHeading(q)+
 (q.audio?btn('listen','▶ Слушать'):'')+
 (q.type==='text'?'<form id="rescue"><input id="typed" required maxlength="120" spellcheck="false" autocomplete="off" autocorrect="off" placeholder="Ответ по-английски"><button class="primary">Проверить ответ</button></form>':
 answers(q,'pick'))
 if(q.type==='b')tiles(q,send)
 waitingPose(s)
 if(q.audio){sound=new Audio('../audio/'+encodeURIComponent(q.audio)+'.mp3');sound.play().catch(()=>{})}
 if(s.quest&&q.audio)panel.insertAdjacentHTML('beforeend',btn('textInstead',s.quest.path?'Без звука · заменить задание':'Без звука · показать слово'))
 if($('#rescue'))$('#rescue').onsubmit=e=>{e.preventDefault();send($('#typed').value)}
 if(s.untimed)return 0
 return Math.min(1600,Math.max(250,s.end-s.now+60))
}
async function send(value){
 if(posting||!last?.q)return
 const seqAtSend=last.seq
 posting=true
 panel.querySelectorAll('button:enabled').forEach(b=>{b.dataset.pending=1;b.disabled=true})
 try{await refresh('answer',{seq:last.seq,phase:last.phase,value})}
 finally{posting=false;if(last?.q&&last.seq===seqAtSend)panel.querySelectorAll('button[data-pending]').forEach(b=>{delete b.dataset.pending;b.disabled=false})}
}
actions.listen=()=>sound.play()
actions.pick=j=>send(last.q.choices[j])
actions.next=()=>{clearTimeout(autoTimer);return refresh('next',{seq:last.seq})}
actions.giveup=()=>{if(confirm('Засчитать поражение и завершить бой?'))return refresh('giveup')}
actions.again=()=>last?.quest?.path?startPath(last.quest.step,last.quest.review):last?.quest?march():solo?rematch():refresh('again')
