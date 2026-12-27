const types={casual:'Дружеский',rank:'Рейтинговый',grammar:'Грамматика',words:'Слова',sound:'На слух',build:'Собери предложение',phonetics:'Фонетика'}
const modeText={
 casual:['Смешанный','Разные задания','Переводи слова, вставляй пропуски и собирай фразы.'],
 words:['Слова','EN ↔ RU','Выбирай перевод с английского на русский и обратно.'],
 grammar:['Грамматика','По теме урока','В первом уроке вставляй буквы, со второго — слова. После ответа увидишь разбор.'],
 build:['Собери предложение','Порядок слов','В первом уроке собирай слова из букв, со второго — фразы по переводу.'],
 sound:['На слух','Слово → перевод','Прослушай запись и выбери перевод. Можно включить её повторно.'],
 phonetics:['Фонетика','Различить звуки','Сравни похожие по звучанию слова из первого урока.'],
 rank:['Рейтинг','±16 RP','Одинаковые вопросы на общем уровне. Рейтинг меняется после трёх и более ходов.']
}
const modePaths={
 casual:'M4 5h4c4 0 4 14 8 14h4m-3-3 3 3-3 3M4 19h4c2 0 3-3 4-6m1-5q1-3 3-3h4m-3-3 3 3-3 3',
 words:'M3 5h18M8 3v2m6 0C13 12 9 16 3 18M6 9q2 5 6 6m1 6 4-10 4 10m-6-4h5',
 grammar:'M2 5q6-2 10 1 4-3 10-1v15q-6-2-10 1-4-3-10-1zM12 6v15M5 9h4m6 0h4m-14 4h3m7 0h3',
 build:'M2 4h7v6H2zm11 0h9v6h-9zM2 14h12v6H2zm16 0h4v6h-4z',
 sound:'M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v7H5a2 2 0 0 1-2-2zM21 13h-4v7h2a2 2 0 0 0 2-2z',
 phonetics:'M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4',
 rank:'M6 3h12v5q0 7-6 7T6 8zM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v5m-5 1h10'
}
function modeCards(select,locked=false){
 const wrap=document.createElement('div')
 wrap.className='mode-picker'
 const modes=Object.keys(modeText).filter(k=>Array.from(select.options).some(o=>o.value===k))
 wrap.innerHTML='<small>Что тренируем</small><div class="modes-grid" role="group" aria-label="Что тренируем">'+modes.map(k=>'<button type="button" data-mode="'+k+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+modePaths[k]+'"/></svg><span>'+modeText[k][0]+'<small>'+modeText[k][1]+'</small></span></button>').join('')+'</div><p class="mode-note" aria-live="polite"></p>'
 const label=select.closest('label')
 label.classList.add('mode-source')
 select.tabIndex=-1
 select.setAttribute('aria-hidden','true')
 label.after(wrap)
 const paint=()=>{
  const mode=select.value
  for(const b of wrap.querySelectorAll('button')){
   b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
   b.disabled=locked
  }
  const quest=select.id==='quest-mode'
  const reading=quest&&current===1
  if(reading){
   wrap.querySelector('[data-mode=grammar] span').innerHTML='Вставь букву<small>Чтение</small>'
   wrap.querySelector('[data-mode=build] span').innerHTML='Собери слово<small>Из букв</small>'
  }
  wrap.querySelector('.mode-note').textContent=quest?engine.topicPractice(current,mode,recentlyShown(current)):modeText[mode][2]
 }
 wrap.onclick=e=>{
  const b=e.target.closest('button[data-mode]')
  if(!b||locked)return
  select.value=b.dataset.mode
  select.dispatchEvent(new Event('change'))
 }
 select.addEventListener('change',paint)
 paint()
}
const places=['Двор стражи','Королевский турнир','Мост крепости','Деревня','Лесная дорога','Ночная стража','После битвы','Тронный зал']
let code='',timer,serial=0,scene='',homeData=null,level=1,last=null,posting=false
try{level=Number(JSON.parse(localStorage.fullCoursePoint).lesson)||1}catch{}
const picker=()=>'<label>Мой урок<input id="level" type="number" min="1" max="70" value="'+level+'"></label>'
const selected=()=>level=Math.max(1,Math.min(70,Math.trunc(+$('#level')?.value||level)))
const person=p=>p?'<span class="fighter">'+shield(p.crest)+esc(p.nick)+'</span>':'Ждём соперника'
const opts=map=>Object.entries(map).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')
function backdrop(n){
 arena.dataset.place=n
 arena.dispatchEvent(new CustomEvent('place',{detail:n}))
 $('#banner').textContent=places[n]
}
function stop(){
 $('#inbox').hidden=true
 solo=null;clearTimeout(autoTimer)
 clearTimeout(timer);sound?.pause();serial++;scene='';last=null
}
function resetBoard(){
 animated='';delete arena.dataset.technique;delete arena.dataset.fallen;delete arena.dataset.ending;arena.dataset.pose='idle'
 arena.querySelectorAll('.hit-number').forEach(x=>x.remove())
 document.body.classList.remove('live')
 $('#brand').textContent=''
 $('#round').textContent='Англия'
 $('#banner').textContent='Тренировочный двор'
 $('#combo').textContent='XV век'
 $('.vitals').hidden=true
 arena.dispatchEvent(new CustomEvent('rival',{detail:0}))
}
function enter(){
 const h=location.hash.slice(1)
 if(h==='solo')return soloSetup()
 if(h==='campaign')return routeHome()
 if(h==='classic')return campaign()
 if(document.body.classList.contains('solo'))return location.reload()
 if(/^[a-f0-9]{20}$/.test(h))return openRoom(h)
 if(h.startsWith('cup-'))return openCup(h.slice(4))
 return hall()
}
function hash(v){history.replaceState(null,'',location.pathname+(v?'#'+v:''))}
addEventListener('hashchange',()=>{if(me||['#solo','#campaign','#classic'].includes(location.hash)||document.body.classList.contains('solo'))Promise.resolve(enter()).catch(err=>say(err.message))})
function inviteStrip(items){
 const strip=$('#inbox')
 strip.hidden=!items.length
 if(!items.length)return
 const text='<small>Тебя вызывают</small>'+items.map(x=>btn('open:'+x.code,x.nick+' · '+types[x.mode]+' ↗')).join('')
 if(strip.innerHTML!==text)strip.innerHTML=text
}
let checking=false
async function inbox(){
 if(!me||checking||code||location.hash||document.hidden||!homeData)return
 checking=true
 const id=serial
 try{
  const h=await api('inbox')
  if(id===serial&&h.items)inviteStrip(h.items)
 }catch{}finally{checking=false}
}
setInterval(inbox,15000)
document.addEventListener('visibilitychange',inbox)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&code&&last?.phase==='live'&&!posting)refresh()})
async function hall(){
 stop();const n=serial;code='';hash('');resetBoard()
 const h=await api('home')
 if(n!==serial)return
 homeData=h
 const myself=h.board.find(p=>p.id===me.id)
 $('#brand').innerHTML='<b>'+rank(myself?.rp??1000)+' · '+Number(myself?.rp??1000)+' RP</b>'
 $('#user').onclick=()=>actions.board()
 $('h1').textContent='Арена'
 panel.innerHTML=soloEntry()+title('01　/　ПОЕДИНОК','Вызови друга')+
 '<label>Формат<select id="mode">'+opts(types)+'</select></label><p id="explain"></p>'+
 '<div class="settings">'+picker()+'<label>Место<select id="place">'+opts(places)+'</select></label></div>'+
   btn('create','Создать поединок','primary')+
   ('vibrate' in navigator?'<label><input id="buzz" type="checkbox" '+(localStorage.arenaBuzz==='on'?'checked':'')+'> Вибрация при ударе</label>':'')+
 '<div class="actions">'+btn('board','Соперники')+btn('recap','История')+btn('cup','Турнир')+btn('study','Ошибки')+'</div>'
 const describe=()=>$('#explain').textContent=({casual:'Каждому свой уровень. Выигрывает тот, кто отвечает точнее.',rank:'Одинаковые вопросы из общего курса. Победа даёт 16 RP, поражение снимает 16 RP.',grammar:'Вставляй слова в предложения. У каждого свой уровень.',words:'Два направления перевода. У каждого свой уровень.',sound:'Слушай слово и выбирай перевод. Подготовь наушники. Бонуса за скорость нет.'})[$('#mode').value]
 $('#mode').onchange=()=>{
  const m=$('#mode').value
  if(m==='phonetics')$('#explain').textContent='Различай близкие звуки по записям урока 1. В этом режиме нет бонуса за скорость.'
  else if(m==='build')$('#explain').textContent='Собери английское предложение по русскому переводу. На ход — 32 секунды.'
  else describe()
 }
 describe()
 modeCards($('#mode'))
 panel.insertAdjacentHTML('beforeend',btn('armour','Оружейная · '+solved.size*10+' XP')+
 '<details><summary>Есть приглашение?</summary><label>Ссылка или код комнаты<input id="joinCode" autocomplete="off"></label>'+btn('fromCode','Открыть приглашение')+'</details>')
 arena.dispatchEvent(new CustomEvent('livery',{detail:[me.crest,me.crest===1?0:1]}));suit()
 if($('#buzz'))$('#buzz').onchange=e=>localStorage.arenaBuzz=e.target.checked?'on':'off'
 $('#place').value=localStorage.arenaPlace||'1'
 $('#place').onchange=()=>{
  const v=+$('#place').value
  localStorage.arenaPlace=v
  backdrop(v)
  $('#placeName').textContent=places[v]
  $('#placeNum').textContent='0'+(v+1)+' / 08'
 }
 const open=h.list.filter(a=>a.phase!=='done')
 inviteStrip(open.filter(a=>a.b===me.id&&a.phase==='wait').map(a=>({...a,nick:h.board.find(k=>k.id===a.a)?.nick||'Соперник'})))
 under.innerHTML='<div class="scene-select">'+btn('land:-1','‹')+'<div><small id="placeNum"></small><b id="placeName"></b></div>'+btn('land:1','›')+'</div>'+
 (open.length?'<div class="tray"><small>Незаконченные бои</small>'+open.map(a=>btn('open:'+a.code,types[a.mode]+' · '+(h.board.find(p=>p.id===(a.a===me.id?a.b:a.a))?.nick||'Ожидание'))).join('')+'</div>':'')+
 '<div class="tray"><small>Как победить</small><p>У каждого 100 HP. Ошибка раскрывает защиту. Если верно ответил только один, второй теряет 20 HP. При двух верных ответах или двух ошибках здоровье не меняется. Скорость ответа не даёт бонуса. Через 10 обменов побеждает игрок с большим запасом здоровья.</p></div>'
 $('#place').onchange()
 $('#banner').textContent='Выбор арены'
}
actions.land=d=>{
 const sel=$('#place')
 const v=(Number(localStorage.arenaPlace||1)+Number(d)+8)%8
 if(sel){sel.value=v;sel.onchange()}else{
  localStorage.arenaPlace=v;backdrop(v)
  $('#placeName').textContent=places[v];$('#placeNum').textContent='0'+(v+1)+' / 08'
 }
 $('#banner').textContent='Выбор арены'
}
actions.home=()=>last?.quest?.path?routeHome():last?.quest?campaign():last?.solo?soloSetup():hall()
actions.fromCode=()=>{
 const ref=$('#joinCode').value.trim().split('#').pop()
 if(!/^(cup-)?[a-f0-9]{20}$/.test(ref))return say('Вставь ссылку от друга целиком.')
 hash(ref);return enter()
}
actions.armour=()=>{
 panel.innerHTML=title(completed+' / 70 уроков · '+solved.size*10+' XP','Оружейная')+'<p>За каждое выполненное задание курса — 10 XP один раз. В уроке 24 задания. Экипировка меняет внешний вид, урон у всех равный.</p>'+
  '<p>Знаков за повторение — '+homeData.marks+'. На щите видно до восьми. Каждый знак даётся за три повтора по расписанию.</p>'+
  gear.map((name,i)=>'<div class="line">'+name+(i>unlocked?' · '+levels[i]+' ур.':btn('dress:'+i,i===equipped?'Надето':'Надеть'))+'</div>').join('')+btn('home','В зал')
}
actions.dress=j=>{if(+j<=unlocked){equipped=+j;localStorage.arenaKit=j;suit();actions.armour()}}
const rank=rp=>['Оруженосец','Стражник','Воин','Рыцарь','Барон','Граф','Герцог','Король'][Math.max(0,Math.min(7,Math.floor(rp/200)-3))]
actions.board=()=>{
 if(code||location.hash)return
 const selectedMode=$('#mode')?.value||'casual'
 if($('#level'))selected()
 panel.innerHTML=title('Личный круг','Таблица лидеров')+'<label>Задания для дуэли<select id="friend-mode">'+opts(types)+'</select></label>'+homeData.board.map((k,j)=>{
  const stats=homeData.rivals[k.id]
  const fmt=f=>[0,1].map(f).join(' / ')
  const detail=stats?'<details><summary>Очные бои · '+stats.results.slice(0,5).join(' ')+'</summary>'+
   '<p>Ты / соперник · последние 25 боёв в истории</p><p>Победы　'+stats.results.filter(r=>r==='+').length+' / '+stats.results.filter(r=>r==='−').length+
   '<br>Точность　'+fmt(i=>Math.round(100*stats.hits[i]/Math.max(1,stats.total))+'%')+
   '<br>Верный ответ　'+fmt(i=>stats.hits[i]?(stats.time[i]/stats.hits[i]/1000).toFixed(1)+' с':'—')+
   '<br>Лучшая серия　'+stats.best.join(' / ')+'</p></details>':''
  return '<div class="line">'+(j+1)+'. '+person(k)+'<b>'+k.rp+' RP</b></div><small>'+rank(k.rp)+'</small><p>Победы '+k.wins+' · ничьи '+k.draws+' · поражения '+(k.games-k.wins-k.draws)+'</p>'+detail+(k.id===me.id?'':btn('challenge:'+k.id,homeData.now-k.seen<60000?'Вызвать · в сети':'Вызвать'))
 }).join('')+'<p>После боя друг остаётся здесь. Вызов появится у него при открытии зала. RP начисляются за рейтинговые бои от трёх ходов.</p>'+btn('home','В зал')
 $('#friend-mode').value=selectedMode
}
actions.challenge=async id=>openRoom((await api('create',{mode:$('#friend-mode').value,invite:id,level,place:+localStorage.arenaPlace||0})).code)
actions.create=async()=>openRoom((await api('create',{level:selected(),mode:$('#mode').value,place:+$('#place').value})).code)
actions.open=id=>openRoom(id)
async function openRoom(id){
 stop();code=id;hash(id);resetBoard();under.innerHTML=''
 $('#user').onclick=null
 $('h1').textContent='Поединок'
 panel.innerHTML='<p>Входим на арену…</p>'
 return refresh()
}
async function refresh(op='view',args={}){
 if(!code)return
 clearTimeout(timer)
 const n=++serial
 let wait=1150
 try{
  const s=solo?engine.playSolo(solo,{op,...args},performance.now()):await api(op,{...args,code})
  if(n!==serial)return
  if(s.goto)return openRoom(s.goto)
  last=s
  if(s.solo&&!s.quest?.path)rememberExercise(s)
  if(s.quest?.path)recordPath(s)
  else if(s.quest)checkpoint(s)
  if(s.phase==='wait'||s.phase==='closed')wait=waiting(s)
  else wait=await fight(s,n)
 }catch(err){
  if(n!==serial)return
  if(solo){wait=0;panel.innerHTML=title('Тренировка',err.message)+btn('solo','К выбору соперника');return}
  if([403,404,410,401].includes(err.status)){
   panel.innerHTML=title('Поединок',err.message)+btn('home','В зал');return
  }
  say(err.status?err.message:'Связь прервалась. Восстанавливаем бой…')
  if(!scene)panel.innerHTML=btn('retry','Обновить')+btn('home','В зал')
  wait=1900
 }finally{if(n===serial&&wait)timer=setTimeout(()=>refresh(),wait)}
}
actions.retry=()=>refresh()
function waiting(s){
 backdrop(s.place)
 if(s.phase==='closed'){panel.innerHTML=title('Комната закрыта','Вызов отменён')+btn('home','В зал');return 0}
 const k='wait'+s.players.length+JSON.stringify(s.ready)+s.i
 if(scene===k)return 2200
 scene=k
 arena.dispatchEvent(new CustomEvent('livery',{detail:[s.players[s.i||0].crest,s.players[s.i?0:1]?.crest??1]}))
 const link=location.href
 panel.innerHTML=title(types[s.mode]+'　/　'+places[s.place],s.guest?'Тебя вызывают':'Перед боем')+
 s.players.map((p,i)=>'<div class="line">'+person(p)+(s.ready?.[i]?'Готов':'В зале')+'</div>').join('')+
 (s.guest?picker()+btn('join','Принять вызов','primary'):(
 (s.players.length<2?'<label>Закрытая ссылка · 30 минут<input id="invite" readonly></label>'+btn('copy','Скопировать ссылку'):'')+
 (s.ready[s.i]?'<p>Ты готов. Ждём второго игрока…</p>':picker()+btn('ready','Я готов','primary'))+(s.cup?btn('cupView:'+s.cup,'В турнир'):btn('leave','Отменить вызов'))))+btn('home','В зал')
 if($('#invite'))$('#invite').value=link
 if(s.guest)panel.insertAdjacentHTML('beforeend','<p>Уровень и режим установлены до начала боя. В рейтинговом бою результат влияет на RP обоих игроков.</p>')
 return s.guest?0:2200
}
actions.copy=async()=>{const el=$('#invite');el.select();try{await navigator.clipboard.writeText(el.value);say('Ссылка скопирована')}catch{say('Скопируй выделенную ссылку')}}
for(const op of ['ready','join','leave'])actions[op]=()=>refresh(op,{level:selected()})
