let sound,animated='',received=0
function tiles(q,submit){
 const pool=$('#tokens'),order=[]
 const redraw=()=>{
  const word=(idx,selected)=>'<button data-idx="'+idx+'" type="button" class="'+(selected?'chosen':'')+'">'+esc(q.choices[idx])+'</button>'
  pool.innerHTML='<div class="arrange">'+(order.map(n=>word(n,true)).join('')||'Нажимай слова по порядку')+'</div><div class="loose">'+q.choices.map((_,n)=>order.includes(n)?'':word(n,false)).join('')+'</div><button class="primary" '+(order.length===q.choices.length?'':'disabled')+'>Ответить</button>'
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
const answers=(q,action)=>q.type==='b'?'<div id="tokens"></div>':'<div class="answers">'+q.choices.map((x,j)=>btn(action+':'+j,x)).join('')+'</div>'
const moves={press:'Натиск',guard:'Щит',feint:'Финт',riposte:'Контратака'}
function tactics(s){
 if(s.energy[s.i]<2)return '<p>Инициатива　'+(s.energy[s.i]?'◆ ◇':'◇ ◇')+'　Два верных ответа откроют приём.</p>'
 return '<label>Приём · соперник видит после удара<select id="move"><option value="">Сберечь инициативу</option><option value="press">Натиск · +5 урона</option><option value="guard">Щит · защита на 10 HP</option><option value="feint">Финт · пробить щит и +5</option><option value="riposte">Контратака · +15 против натиска, риск 5</option></select></label>'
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
function explanation(l){
 const q=l.question,wrong=!l.ok[last.i]
 const fixed=q.type==='g'?q.prompt.replace('___',q.target):q.target
 const why=wrong&&l.mine&&q.type==='g'?
  ({'is':'Форма is подходит для одного человека или предмета, например She is Lena — «Она Лена».',
    'are':'Форма are подходит к you, we, they — «ты или вы», «мы», «они».',
    'am':'Форма am используется только с I — «я».',
    'a':'Артикль a ставят перед согласным звуком, например a student — «студент».',
    'an':'Артикль an ставят перед гласным звуком, например an engineer — «инженер».'})[l.mine]:''
 return '<div class="result"><small>'+(wrong?'Где ошибка':'Верно')+'</small>'+
 (wrong?'<p class="bad">'+esc(!l.mine?'Время вышло':q.type==='g'?q.prompt.replace('___',l.mine):'Твой выбор — '+l.mine)+'</p>':'')+
 '<strong>'+esc(fixed)+'</strong><p>'+esc(q.why)+'</p>'+(why?'<p>'+esc(why)+'</p>':'')+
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
 $('h1').textContent=s.quest?'Бой '+pad(s.quest.level)+' · '+modeText[s.mode][0]:s.solo?soloModes[s.mode]:types[s.mode]
 $('#banner').textContent=places[s.place]
 under.innerHTML=phase==='done'?'':(s.solo?'<small>Компьютер · '+esc(s.players[enemy].nick)+' · Урок '+s.levels[0]+'</small>':'')+btn('giveup','Сдаться')
 if(s.quest&&phase!=='done')under.innerHTML=btn('suspend','‹ Сохранить и выйти')+btn('giveup','Сдаться')
 const l=s.log?.at(-1)
 const ko=phase==='done'&&s.outcome!==2&&s.hp[1-s.outcome]===0
 const key=code+':'+seq
 const decider=ko&&animated===key
 if(l&&(animated!==key||decider)){
  animated=decider?key+':end':key
  const won=ko?s.outcome===i:l.win===i,draw=!ko&&l.damage===0
  panel.innerHTML=title('Обмен '+seq,draw?'Клинки скрестились':won?'Твой удар':'Удар соперника')
  if(!decider)vitals({...s,hp:s.hp.map((x,j)=>l.win===1-j?Math.min(100,x+l.damage):x)})
  else vitals(s)
  const tech=draw?'guard':l.moves[l.win]||(['','','feint','riposte','press'][s.combo[l.win]%5])
  const combo=draw?0:s.combo[l.win]
  const heavy=ko||!draw&&(tech==='press'||combo>=3&&combo%3===0)
  const kind=draw?'block':won?'attack':l.ok[i]||ko?'hit':'counter'
  if(ko)panel.innerHTML=title(decider?'Последний шанс исчерпан':'Решающий удар',won?'Пробиваешь защиту':'Удар соперника')
  await exchange(arena,{round:seq,tech,kind,damage:decider?0:l.damage,heavy,lethal:ko,decider},()=>{
   if(n!==serial)return
   vitals(s)
   if(localStorage.arenaBuzz==='on'&&!draw)try{navigator.vibrate?.(won?18:[28,28,45])}catch{}
  })
  if(n!==serial)return 0
 }
 vitals(s)
 if(phase==='done'){
  const draw=s.outcome===2,won=s.outcome===i
  if(!draw){
   arena.dataset.fallen=won?'enemy':'player'
   arena.dataset.ending=ko?'knockout':'yield'
   arena.dispatchEvent(new CustomEvent('victor',{detail:won}))
  }
  $('#banner').textContent=draw?'Ничья':ko?(won?'Соперник повержен':'Ты повержен'):(won?'Соперник сложил оружие':'Ты уступил бой')
  $('#round').textContent='Итог · '+s.seq+' из 10'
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
   '<h3>Разбор по ходам</h3>'+s.log.map((x,j)=>'<details'+(s.solo&&j===s.log.length-1?' open':'')+'><summary>'+(j+1)+'　'+esc(x.question.prompt)+'　'+(x.ok[i]?'✓':'×')+'</summary>'+explanation(x)+(s.solo?rivalResult(s,x):btn('flag:'+j,'Вопрос неправильный'))+'</details>').join('')
  return 0
 }
 if(phase==='break'){
  panel.innerHTML=title(!l.damage?'Без урона':l.win===i?'Соперник −'+l.damage+' HP':'Ты −'+l.damage+' HP',s.rescue!=null?'Последний шанс':l.ok[i]?'Верно':'Разбор')+
   (s.rescue!=null?'<p>Сейчас '+(s.rescue===i?'тебе':'сопернику')+' нужно напечатать слово, чтобы остаться в бою.</p>':'')+
   (l.moves.some(Boolean)?'<p>Ты · '+(moves[l.moves[i]]||'обычный ход')+'<br>Соперник · '+(moves[l.moves[enemy]]||'обычный ход')+'</p>':'')+
   (s.solo?explanation(l)+rivalResult(s,l)+btn('next','Дальше','primary'):
    (s.ready[i]?'<p>Ждём соперника…</p>':btn('next','Дальше','primary'))+explanation(l)+btn('flag:'+(seq-1),'Вопрос неправильный'))
  autoNext(s,n,l)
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
 panel.innerHTML=title(({g:'Заполни пропуск',w:'Выбери перевод',r:'Выбери слово',text:'Последний шанс · введи ответ',s:'Слух',b:'Собери предложение',f:'Фонетика'})[q.type],q.prompt)+
 (q.audio?btn('listen','▶ Слушать'):'')+
 (q.type==='text'?'<form id="rescue"><input id="typed" required maxlength="120" spellcheck="false" autocomplete="off" autocorrect="off" placeholder="Ответ по-английски"><button class="primary">Отбить удар</button></form>':
 answers(q,'pick'))
 if(q.type==='b')tiles(q,send)
 if(q.type!=='text')panel.insertAdjacentHTML('beforeend',tactics(s))
 if(q.audio){sound=new Audio('../audio/'+encodeURIComponent(q.audio)+'.mp3');sound.play().catch(()=>{})}
 if(s.quest&&q.audio)panel.insertAdjacentHTML('beforeend',btn('textInstead','Без звука · показать слово'))
 if($('#rescue'))$('#rescue').onsubmit=e=>{e.preventDefault();send($('#typed').value)}
 if(s.untimed)return 0
 return Math.min(1600,Math.max(250,s.end-s.now+60))
}
async function send(value){
 if(posting||!last?.q)return
 const seqAtSend=last.seq
 posting=true
 panel.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{await refresh('answer',{seq:last.seq,phase:last.phase,value,move:$('#move')?.value})}
 finally{posting=false;if(last?.q&&last.seq===seqAtSend)panel.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
actions.listen=()=>sound.play()
actions.pick=j=>send(last.q.choices[j])
actions.next=()=>{clearTimeout(autoTimer);return refresh('next',{seq:last.seq})}
actions.giveup=()=>{if(confirm('Засчитать поражение и завершить бой?'))return refresh('giveup')}
actions.again=()=>last?.quest?march():solo?rematch():refresh('again')
