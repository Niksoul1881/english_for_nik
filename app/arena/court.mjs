import {exchange} from '../duel/ui/combat.mjs?v=42'
import('../duel/ui/keep.mjs?v=42').catch(()=>import('../duel/ui/film.mjs?v=42')).catch(()=>{})
const $=s=>document.querySelector(s), panel=$('#panel'),under=$('#under'),arena=$('.arena')
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const btn=(action,text,style='')=>'<button class="'+style+'" data-act="'+action+'">'+esc(text)+'</button>'
const title=(label,t)=>'<small>'+esc(label)+'</small><h2>'+esc(t)+'</h2>'
const emblems=['M10 9H4v4h6v9h4v-9h6V9h-6V4h-4Z','M3 16l9-10 9 10v4l-9-9-9 9Z','M4 8l5 4 3-7 3 7 5-4-2 10H6Z','M12 4L5 13l7 8 7-8Z','M4 6l16 11v5L4 11Z','M5 8h4V5h6v3h4v9H5Z']
function shield(i=0){
 return '<svg class="shield" viewBox="0 0 24 28" aria-hidden="true"><path fill="'+['#205861','#954531','#545584','#536329','#772945','#395680'][i]+'" stroke="#daaf70" d="M1 2h22v10Q23 22 12 27 1 22 1 12Z"/><path fill="#ffe2a0" d="'+emblems[i]+'"/></svg>'
}
const endpoint=location.origin==='https://niksoul1881.github.io'?'https://polevoy-angliyskiy.vocalcress1.chatgpt.site/api/arena':'/api/arena'
const linked=localStorage.linkCode
const levels=[0,5,10,15,20,30,40,50,70]
const gear=['Оруженосец','Кольчуга','Отделка шлема','Щит с латунной кромкой','Гравировка кирасы','Меч с навершиями','Плюмаж','Солнечный щит','Цепь мастера']
const solved=new Set()
try{
 for(const a of JSON.parse(localStorage.fullAttempts||'[]'))if((a.correct===true||a.correct===null)&&/^l\d{2}-e\d{2}$/.test(a.id))solved.add(a.id)
}catch{}
const completed=Array.from({length:70},(_,n)=>n+1).filter(n=>Array.from({length:24},(_,j)=>'l'+String(n).padStart(2,'0')+'-e'+String(j+1).padStart(2,'0')).every(id=>solved.has(id))).length
const unlocked=levels.filter(v=>v<=completed).length-1
let equipped=Math.max(0,Math.min(unlocked,Number(localStorage.arenaKit??unlocked)||0))
function suit(own=equipped,enemy=0,marks=homeData?.marks||0,other=0){
 arena.dispatchEvent(new CustomEvent('kit',{detail:[own,enemy]}))
 arena.dispatchEvent(new CustomEvent('honours',{detail:[marks,other]}))
}
arena.addEventListener('ready3d',()=>{
 suit()
 if(!last&&$('#rivals'))paintRival()
 if(!last&&$('#trail'))paintQuest()
 if(!last&&$('#route-board'))dressPath()
 if(last?.players){
  const i=last.i||0
  suit(last.players[i]?.kit,last.players[1-i]?.kit,last.players[i]?.marks,last.players[1-i]?.marks)
  arena.dispatchEvent(new CustomEvent('livery',{detail:[last.players[i]?.crest||0,last.players[1-i]?.crest??1]}))
 }
})
const seed=linked||(localStorage.arenaDevice ||=crypto.randomUUID())
const credential=crypto.subtle.digest('SHA-256',new TextEncoder().encode('arena/v1/'+seed)).then(b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''))
async function api(op,args={}){
 if(localStorage.linkCode!==linked)throw Error('Профиль изменился. Обнови страницу.')
 const r=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+await credential,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(10000),body:JSON.stringify({op,kit:equipped,...args})})
 const v=await r.json().catch(()=>({error:'Нет ответа сервера'}))
 if(!r.ok||v.error)throw Object.assign(Error(v.error||'Ошибка соединения'),{status:r.status})
 return v
}
let me,note
const actions={}
function say(t){
 const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(note)
 note=setTimeout(()=>el.hidden=true,4500)
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled)return
 const [action,value]=b.dataset.act.split(':')
 b.disabled=true
 try{await actions[action](value,b)}catch(err){say(err.message)}finally{b.disabled=false}
})
function login(){
 panel.innerHTML=soloEntry()+title('01　/　ДЛЯ БОЯ С ДРУГОМ','Твой герб')+
 '<form id="signup"><label>Игровой ник<input id="nickname" minlength="2" maxlength="18" required autocomplete="nickname" placeholder="Например, Сокол"></label><div class="crests">'+emblems.map((_,i)=>'<label><input type="radio" name="crest" value="'+i+'" '+(!i?'checked':'')+'>'+shield(i)+'</label>').join('')+
 '</div><p>Ник, герб и результаты увидят другие игроки. Не указывай полное имя.</p>'+
 (linked?'<p>Профиль привязан к твоему коду курса.</p>':'<p>Гостевой профиль останется в этом браузере. Для игры на разных устройствах сначала <a href="../?account=1">войди в курс</a>, затем вернись по приглашению.</p>')+
 '<button class="primary">Войти на арену</button></form>'
 $('#signup').onsubmit=async e=>{
  e.preventDefault();const button=$('#signup button');button.disabled=true
  try{await boot('register',{nick:$('#nickname').value,crest:Number($('[name=crest]:checked').value)})}catch(err){say(err.message);button.disabled=false}
 }
}
async function boot(op='me',params={}){
 me=(await api(op,params)).me
 if(['#solo','#campaign','#classic'].includes(location.hash))return
 if(!me)return login()
 $('#user').innerHTML=shield(me.crest)+esc(me.nick)
 await enter()
}
actions.reload=()=>location.reload()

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

// Score the English answers first. Only the choreography depends on distance,
// the previous action and the rival's style. Ignore legacy clients' move fields.
function footing(s){
 // Keep the old fields for clients reconnecting from version 42.
 return s.field??={range:1,breath:[6,6],shield:[2,2]}
}
function exchangeResult(s){
 const [a,b]=s.answers.map(v=>v.ok)
 const solo=!!s.cpu
 const win=solo?(a?0:1):a===b?2:a?0:1
 // In a ten-question course fight everyone plays through the final turn.
 const courseCost=s.training?(a?10:(s.quest.step%6===5?24:16)):0
 const payable=s.training&&s.seq<10?Math.max(0,s.hp[1-win]-1):s.hp[1-win]
 const damage=win===2?0:Math.min(payable,courseCost||(a===b?10:20))
 const from=footing(s).range,round=s.history.length
 const actor=win===2?round%2:win
 const previous=s.history.at(-1)?.beat
 const chain=previous?.actor===actor?1:0
 const k=(round+(s.tier||0)*2)%8
 const [art,other,reason,to,contact='plate']=win===2
  ?(!a?['step','step','hesitate',2,'miss']:round%2?['thrust','guard','block',1,'shield']:['bind','bind','bind',1,'bind'])
  :[
   ['feint','guard','flank',0],
   from===0?['bash','guard','bash',1]:['thrust','press','intercept',0],
   ['riposte','thrust','parry',1],
   ['press','riposte','crush',0],
   ['riposte','press','evade',2],
   ['thrust','step','chase',1],
   ['feint','riposte','deceive',0],
   ['press','thrust','crowd',1]
  ][k]
 const variant=reason==='chase'?3:reason==='parry'?0:reason==='evade'?1:(round+from+chain)%4
 const beat={actor,other,chain,variant,art,contact,reason,from,to}
 s.field.range=to
 return {win,damage,beat}
}

function stance(detail){
 arena.reading=detail
 arena.dispatchEvent(new CustomEvent('stance',{detail}))
}
function waitingPose(s){
 stance({range:s.field?.range??1,choices:['neutral','neutral'],tier:s.tier||0})
}
function accountBeat(l,i){
 if(!l)return ''
 const msg=!l.damage?(l.ok[i]?'Оба ответили верно':'Оба ошиблись'):(l.win===i?'врагу':'тебе')+' −'+l.damage+' HP'
 return '<div class="dispatch">'+msg+'</div>'
}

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

actions.flag=async j=>{
 await api('flag',{code,seq:+j})
 say('Вопрос отправлен на проверку. Спасибо!')
}
actions.recap=()=>{
 const games=homeData.list.filter(g=>g.phase==='done')
 panel.innerHTML=title('Последние бои','История')+(games.length?games.map(g=>{
  const i=Number(g.b===me.id),other=homeData.board.find(x=>x.id===(i?g.a:g.b))
  return '<div class="line">'+person(other)+btn('open:'+g.code,(g.outcome===2?'Ничья':i===g.outcome?'Победа':'Поражение')+' · '+new Date(g.updated).toLocaleDateString('ru-RU'))+'</div>'
 }).join(''):'<p>Здесь появятся завершённые поединки.</p>')+btn('home','В зал')
}
let card
let redo=[]
const replayOK=(q,v)=>q.skill?engine.routeCorrect(q,v):[q.target,...(q.variants||[])].some(a=>a.toLowerCase()===v?.toLowerCase())
actions.fix=()=>{
 redo=last.log.filter(l=>!l.ok[last.i])
 actions.revise()
}
actions.revise=()=>{
 if(!redo.length){
  if(last.quest?.path){pathResult(last,true);return}
  panel.innerHTML=title('Повтор закончен','Все ошибки исправлены')+(last.solo?btn('again','Реванш','primary'):'<p>Следующее повторение появится завтра в разделе «Ошибки».</p>')+btn('home','В зал')
  return
 }
 const q=redo[0].question
 panel.innerHTML='<small>Осталось · '+redo.length+'</small>'+exerciseHeading(q)+(q.audio?'<audio controls src="../audio/'+encodeURIComponent(q.audio)+'.mp3"></audio>':'')+
 answers(q,'redo')+btn('home',last.quest?.path?'К занятиям':'В зал')
 if(q.type==='b')tiles(q,v=>actions.redo(-1,v))
}
actions.redo=(j,input)=>{
 const item=redo.shift(),value=j===-1?input:item.question.choices[j],ok=replayOK(item.question,value)
 if(!ok)redo.push(item)
 const flags=item.ok.slice();flags[last.i]=ok
 panel.innerHTML=explanation({...item,mine:value,ok:flags})+btn('revise','Дальше','primary')+btn('home',last.quest?.path?'К занятиям':'В зал')
}
actions.study=async(after='')=>{
 stop();code='';hash('');resetBoard();under.innerHTML=''
 const n=serial,data=await api('drill',{after})
 if(n!==serial)return
 card=data
 panel.innerHTML=title('Отметки на щите · '+card.stars,card.count?'Возврат ошибок':'Нет ошибок на повтор')+
 (card.count?'<p>Осталось тем — '+card.count+'. '+(card.due?'Повтор '+(card.stage+1)+' из 3':'Ближайший повтор '+new Date(card.date).toLocaleString('ru-RU')+'. Сейчас можно поупражняться без изменения расписания.')+'</p>'+exerciseHeading(card)+answers(card,'learn'):'')+'<p>Вернись к ошибке через день, на третий и седьмой день. Три успешных повтора дают отметку на щите.</p>'+btn('home','В зал')
}
actions.learn=async j=>{
 if(posting)return
 posting=true
 try{
  const n=serial,a=await api('learn',{problem:card.problem,stage:card.stage,revision:card.revision,value:card.choices[j]})
  if(n!==serial)return
  const label=!a.due?'Разминка · расписание сохранено':!a.ok?'Повтор завтра':card.stage===2?'Новая отметка на щите':'Повтор '+(card.stage+1)+' из 3 засчитан'
  panel.innerHTML=explanation({question:a.question||{...card,target:a.target,why:a.why},mine:card.choices[j],ok:[a.ok]},0)+'<p>'+label+'</p>'+btn('study:'+card.problem,'Следующая карточка')+btn('home','В зал')
 }finally{posting=false}
}
let ghost
actions.ghost=()=>{
 const s=last
 stop();code='';hash('');resetBoard();under.innerHTML=''
 $('h1').textContent='Призрак'
 ghost={history:[],field:footing({}),log:s.log,i:s.i,hp:[100,100],players:s.players,combo:[0,0],index:0,source:s.cup?null:s.code}
 backdrop(s.place);suit(s.players[s.i].kit,s.players[1-s.i].kit,s.players[s.i].marks,s.players[1-s.i].marks)
 arena.dispatchEvent(new CustomEvent('livery',{detail:[s.players[s.i].crest,s.players[1-s.i].crest]}))
 ghostTurn()
}
function ghostTurn(){
 const g=ghost,h=g.log[g.index]
 if(!h||g.hp.includes(0)){
  const a=g.hp[g.i]-g.hp[1-g.i]
  panel.innerHTML=title('Тренировка · без RP',a>0?'Победа над записью':a<0?'Победила запись':'Ничья')+
   (g.source?btn('returnFight','Вызвать на реванш · '+g.players[1-g.i].nick,'primary'):'')+btn('recapEnd','К истории')+btn('home','В зал')
  return
 }
 const q=h.question
 g.sealed=false
 vitals({...g,seq:g.index+1})
 $('#round').textContent=(g.index+1)+' / '+g.log.length
 $('#banner').textContent='Запись соперника'
 panel.innerHTML=exerciseHeading(q)+
 (q.audio?'<audio controls autoplay src="../audio/'+encodeURIComponent(q.audio)+'.mp3"></audio>':'')+
 answers(q,'echo')+'<p>У тебя исходное задание. У записи сохранены точность и время соперника.</p>'+btn('home','Закончить')
 waitingPose(g)
 if(q.type==='b')tiles(q,v=>actions.echo(-2,v))
 g.at=performance.now()
 timer=setTimeout(()=>actions.echo(-1),['s','b','f'].includes(q.type)?32000:26000)
}
actions.recapEnd=async()=>{await hall();actions.recap()}
actions.echo=async(j,v)=>{
 const g=ghost,i=g.i,b=1-i,h=g.log[g.index],q=h.question
 if(g.sealed)return
 g.sealed=true;clearTimeout(timer)
 const mine=j===-2?v:q.choices[j],ok=replayOK(q,mine),other=h.ok[b]
 g.answers=[]
 g.answers[i]={ok}
 g.answers[b]={ok:other}
 const {win,damage,beat}=exchangeResult(g)
 g.history.push({beat})
 if(damage)g.hp[1-win]=Math.max(0,g.hp[1-win]-damage)
 g.index++;g.combo[i]=ok?g.combo[i]+1:0
 const n=serial
 panel.innerHTML=title('Запись · '+(h.ms[b]/1000).toFixed(1)+' с',other?'Соперник ответил верно':'Соперник ошибся')
 await exchange(arena,{round:g.index,beat:{...beat,blue:beat.actor===i},lethal:g.hp.includes(0),tech:beat.art,kind:win===2?'block':win===i?'attack':'counter',damage},()=>vitals({...g,seq:g.index}))
 if(n!==serial)return
 const result={beat,win,damage,ok:g.answers.map(x=>x.ok),mine,question:q}
 panel.innerHTML=explanation(result,i)+btn('ghostNext','Дальше','primary')+accountBeat(result,i)
}
actions.ghostNext=ghostTurn
actions.returnFight=async()=>openRoom((await api('again',{code:ghost.source})).goto)

actions.cup=async()=>{
 const {list}=await api('cupList')
 panel.innerHTML=title('Четыре участника','Кубок короны')+
 '<p>Два полуфинала до победы. Финал до двух побед. При ничьей играете ещё раз. У каждого свои темы, рейтинг сохраняется.</p>'+
 btn('weekly','Мой кубок недели','primary')+
 '<p>По понедельникам открывается новый кубок. Выберите одного ведущего, он отправит ссылку остальным. Старый турнир можно доиграть.</p>'+
 btn('cupCreate','Отдельный турнир')+
 '<h3>Мои турниры</h3>'+list.map(c=>btn('cupView:'+c.id,(c.week?'Кубок недели · ':'')+new Date(c.opened).toLocaleDateString('ru-RU')+' · '+(c.winner?'Чемпион — '+c.winner:c.n+' / 4'))).join('')+btn('home','В зал')
}
actions.weekly=async()=>openCup((await api('weekly')).id)
actions.cupCreate=async()=>openCup((await api('cupCreate')).id)
actions.cupView=id=>openCup(id)
actions.cupJoin=id=>openCup(id,'cupJoin')
async function openCup(id,op='cupView'){
 stop();code='';hash('cup-'+id);resetBoard();backdrop(1)
 $('#user').onclick=null
 $('h1').textContent='Кубок короны'
 const n=serial
 async function poll(){
  try{
   const c=await api(op,{id})
   op='cupView'
   if(n!==serial)return
   const key=JSON.stringify(c)
   if(key!==scene){
    scene=key
    const ix=c.members.findIndex(x=>x.id===me.id)
    under.innerHTML=title('Участники · '+c.members.length+' из 4','Состав')+c.members.map(person).join(' ')
    panel.innerHTML=title(c.week?'Кубок недели':'Турнир друзей',c.winner?(c.week?'Обладатель короны недели · ':'Чемпион — ')+c.winner.nick:c.ties.length?'Турнирная сетка':'Собери четвёрку')+
    (!c.joined?btn('cupJoin:'+id,'Занять место','primary'):c.members.length<4?'<label>Ссылка для друзей<input readonly id="invite"></label>'+btn('copy','Скопировать ссылку'):'')+
    c.ties.map((t,j)=>{
     const stat=c.stats[j]
     return '<section class="result"><small>'+(j===2?'Финал до двух побед':'Полуфинал '+(j+1))+'</small><p>'+t.pair.map(k=>esc(c.members[k].nick)).join(' — ')+'</p><strong>'+t.score.join(' : ')+'</strong>'+
     (stat?'<p>Ход '+stat.seq+' · '+stat.hp.join(' / ')+' HP</p>':'')+
     (t.current?(t.pair.includes(ix)?btn('open:'+t.current,'В бой','primary'):btn('watch:'+t.current,'Смотреть бой')):'')+
     (t.winner!=null?'<p>Победитель — '+esc(c.members[t.winner].nick)+'</p>':'')+'</section>'
    }).join('')+btn('home','В зал')
    if($('#invite'))$('#invite').value=location.href
   }
   if(!c.winner&&c.joined)timer=setTimeout(poll,3500)
  }catch(e){if(n===serial)panel.innerHTML=title('Турнир',e.message)+btn('cupView:'+id,'Обновить')+btn('home','В зал')}
 }
 await poll()
}
actions.watch=async roomCode=>{
 const id=location.hash.slice(5)
 stop();resetBoard();under.innerHTML=''
 const n=serial
 let seen=null
 $('h1').textContent='Трибуны'
 panel.innerHTML=title('Наблюдение','Подключаемся к бою')
 async function watch(){
  try{
   const s=await api('cupWatch',{id,code:roomCode})
   if(n!==serial)return
   backdrop(s.place);suit(s.players[0].kit,s.players[1].kit,s.players[0].marks,s.players[1].marks)
   arena.dispatchEvent(new CustomEvent('livery',{detail:s.players.map(x=>x.crest)}))
   const end=s.phase==='done'||s.phase==='closed'
   if(seen===null)seen=s.log.length
   while(seen<s.log.length){
    const h=s.log[seen++]
    await exchange(arena,{round:seen,kind:!h.damage?'block':h.win===0?'attack':'counter',tech:h.moves[h.win],damage:h.damage,lethal:end&&seen===s.log.length},()=>{if(n===serial)vitals({...s,...h,i:0})})
    if(n!==serial)return
   }
   vitals({...s,i:0})
   $('#combo').textContent='Серии '+s.combo.join(' / ')
   $('#banner').textContent=end?'Завершён':'В эфире'
   const label=s.phase==='closed'?'Бой отменён':s.outcome===2?'Ничья':end?'Победа · '+s.players[s.outcome].nick:s.phase==='wait'?'Ждём участников':s.phase==='save'?'Последний шанс':'Ход '+s.seq
   const key=s.phase+'/'+s.seq
   if(key!==scene){
    scene=key
    panel.innerHTML=title('Турнир · наблюдение',label)+s.players.map((m,i)=>'<div class="line">'+person(m)+'<b>'+s.hp[i]+' HP</b></div>').join('')+
    '<p>Видны удары и здоровье. Вопросы видят только бойцы.</p>'+btn('cupView:'+id,'Вернуться в турнир','primary')
   }
   if(end&&s.outcome<2)arena.dispatchEvent(new CustomEvent('victor',{detail:s.outcome===0}))
   if(!end)timer=setTimeout(watch,1500)
  }catch(e){if(n===serial)panel.innerHTML=title('Турнир',e.message)+btn('watch:'+roomCode,'Переподключиться')+btn('cupView:'+id,'В турнир')}
 }
 return watch()
}

let book={},current=1,journeyKey='',autoTimer,pathOptions={},suspended=null
const pad=v=>String(v).padStart(2,'0')
const campaignEntry=()=>'<button class="ai-entry journey" data-act="route">'+shield(1)+'<span><b>Английский · Прохождение</b><span>70 уроков · 350 занятий · 2 100 боёв</span></span><i>›</i></button>'
function writeJourney(){
 try{localStorage.setItem(journeyKey,JSON.stringify({book,options:pathOptions,suspended}))}
 catch{say('Браузер не сохранил поход. Проверь доступ к хранилищу.')}
}
function checkpoint(s){
 // Commit once, before the hit animation. Reloading during the animation must not replay a score.
 if(s.phase==='done'){
  if(!solo.reward){
   solo.reward=engine.prize(book,s.quest.level,s)
   suspended=null
   writeJourney()
  }
  s.reward=solo.reward
 }else if(suspended!==solo||solo.stamp!==s.phase+s.seq){
  solo.stamp=s.phase+s.seq
  suspended=solo
  writeJourney()
 }
}
const stars=n=>'<span class="stars" aria-label="Звёзд '+n+' из 3">'+'★'.repeat(n)+'<em>'+'★'.repeat(3-n)+'</em></span>'
function paintQuest(){
 const quest=engine.mission(current),bot=engine.rivals[quest.tier],r=engine.report(book)
 const own=me?.crest||0
 backdrop(quest.place)
 $('#round').textContent='Бой '+pad(current)
 $('#combo').textContent=bot.nick
 suit(Math.max(equipped,r.kit),Math.min(8,bot.kit+(quest.boss?2:0)),Math.floor(r.wins/5))
 arena.dispatchEvent(new CustomEvent('livery',{detail:[own,bot.crest===own?4:bot.crest]}))
}
function ladder(r){
 const name=r.next?gear[r.kit+1]:'Все доспехи получены'
 return '<div class="ladder"><div>'+shield(me?.crest||0)+'<span><b>'+gear[r.kit]+'</b><span>Снаряжение · '+r.kit+' из 8</span></span><strong>'+r.xp+' XP</strong></div>'+
 '<progress max="'+(r.next||r.xp)+'" value="'+r.xp+'"></progress><p>'+esc(name)+(r.next?' · ещё '+(r.next-r.xp)+' XP':'')+'</p></div>'
}
async function campaign(j){
 if(!await loadSolo('classic'))return
 journeyKey='arenaQuest1.'+recordKey.split('.').at(-1)
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(journeyKey))||{}}catch{}
 book=saved.book||{}
 pathOptions=saved.options||{}
 suspended=saved.suspended||null
 const r=engine.report(book)
 const pending=suspended?.quest?.level
 current=pending||Math.max(1,Math.min(r.front,Number(j)||r.front))
 const q=engine.mission(current),bot=engine.rivals[q.tier],start=5*q.chapter+1
 const nodes=Array.from({length:5},(_,i)=>{
  const at=start+i,won=book[at]?.stars||0,locked=at>r.front||!!pending&&pending!==at
  return '<button data-act="stage:'+at+'" '+(locked?'disabled':'')+(at===current?' aria-current="step"':'')+' aria-label="Бой '+at+' · '+esc(engine.mission(at).topic)+'"><b>'+pad(at)+'</b>'+stars(won)+'</button>'
 }).join('')
 $('h1').textContent=q.title
 $('#brand').innerHTML='<b>'+r.wins+' / 70</b>'
 const heading=pending?'Продолжить · ход '+suspended.seq:book[current]?.stars?'Улучшить результат':'Начать бой'
 const prev=start>1&&!pending,next=start+5<=r.front&&!pending
 panel.innerHTML='<div class="chapter"><small>Глава '+pad(q.chapter+1)+' из 14</small><span>★ '+r.stars+' / 210</span></div>'+
 '<div id="trail">'+nodes+'</div>'+
 '<small>Урок '+pad(current)+' из 70 · '+q.band+'</small><h2>'+esc(q.topic)+'</h2><p class="plot">'+esc(q.goal)+'.</p>'+
 '<div class="challenger">'+shield(bot.crest===me?.crest?4:bot.crest)+'<div><b>'+bot.rank+' '+bot.nick+'</b><span>'+places[q.place]+' · '+(q.boss?'командир':'до 10 ходов')+'</span></div></div>'+
 '<label>Формат<select id="quest-mode">'+opts({casual:'Смешанный',words:'Слова',grammar:'Грамматика',build:'Предложения',sound:'На слух'})+'</select></label>'+
 btn('march',heading,'primary')+
 (pending?btn('giveUpJourney','Сдаться и вернуться на карту'):'')+
 '<div class="path-options"><label><input id="flow" type="checkbox" '+(pathOptions.auto===true?'checked':'')+'> Автоход после верного ответа</label>'+
 (!pending?'<label id="audio-option"><input id="speech" type="checkbox" '+(pathOptions.audio===false?'':'checked')+'> Задания на слух</label>':'')+'</div>'+
 '<p class="tip">Отвечай на вопросы по английскому. За верный ответ атакует твой герой, за ошибку — соперник. Разобрать ответ можно без таймера.</p>'+
 (prev||next?'<div class="chapter">'+(prev?btn('stage:'+(start-5),'‹ Глава '+q.chapter):'')+(next?btn('stage:'+(start+5),'Глава '+(q.chapter+2)+' ›'):'')+btn('campaign','К текущему')+'</div>':'')
 under.innerHTML=ladder(r)+
 '<details class="tray"><summary>Опыт и награды</summary><p>За верный ответ — 5 XP, за прохождение боя — ещё 100. Вторая звезда даётся за точность от 80%, третья — за бой без ошибок. Каждая дополнительная звезда даёт 25 XP.</p><p>Засчитывается лучший результат боя. Повтори его, чтобы получить недостающий опыт. Снаряжение надевается само и меняет внешний вид. Каждая глава добавляет знак на щит, до восьми знаков.</p><p>Бои сохраняются на этом устройстве отдельно от оценок курса и рейтинга друзей.</p></details>'+
 (canSave()?'<div class="tray">'+btn('download','Сохранить бой без сети')+'<p id="offlineInfo" role="status">Карта, задания и озвучка этого урока.</p></div>':'')+btn('solo','Быстрый бой · выбрать условия')
 $('#flow').onchange=e=>{pathOptions.auto=e.target.checked;writeJourney()}
 if($('#speech'))$('#speech').onchange=e=>{pathOptions.audio=e.target.checked;writeJourney()}
 const selector=$('#quest-mode')
 selector.value=suspended?.mode||pathOptions.mode||'casual'
 selector.disabled=!!pending
 selector.onchange=()=>{
  if(pending)return
  pathOptions.mode=selector.value
  $('#audio-option').hidden=selector.value!=='casual'
  writeJourney()
 }
 modeCards(selector,!!pending)
 if(!pending)$('#audio-option').hidden=selector.value!=='casual'
 paintQuest()
 window.scrollTo(0,0)
}
actions.campaign=()=>campaign()
actions.stage=j=>campaign(+j)
actions.giveUpJourney=()=>{if(confirm('Завершить текущую попытку без награды?')){suspended=null;writeJourney();return campaign()}}
async function march(level=current){
 const r=engine.report(book)
 if(level<1||level>r.front||suspended&&suspended.quest.level!==level)return
 const q=engine.mission(level),n=serial
 const mode=suspended?.mode||pathOptions.mode||'casual'
 let audio=mode==='sound'||mode==='casual'&&pathOptions.audio!==false
 if(!navigator.onLine&&audio){
  try{audio=canSave()&&!(await missing(await caches.open(cacheKey),engine.clips(level))).length}catch{audio=false}
  if(!audio&&mode==='sound'&&!suspended){say('Для этого боя нужна озвучка. Сохрани её с интернетом или выбери задания без звука.');return}
  if(!audio)say('Озвучка не сохранена. Этот бой пройдёт с текстом.')
 }
 if(n!==serial)return
 stop();resetBoard()
 current=level
 code='npc-'+serial
 if(suspended){
  solo=suspended;solo.code=code
  if(solo.phase==='live'){
   solo.recent=[recentlyShown(level)]
   engine.refreshWord(solo)
  }
  solo.start=performance.now()+500;solo.end=Infinity;solo.until=Infinity
  if(!audio&&solo.deck)solo.deck=engine.itinerary(level,false,mode)
  if(solo.phase==='live'&&solo.qs[0].audio&&!audio)engine.silentQuestion(solo)
 }else{
  const player={nick:me?.nick||'Ты',crest:me?.crest||0,kit:Math.max(equipped,r.kit),marks:Math.floor(r.wins/5)}
  solo=engine.soloGame({code,level,recent:recentlyShown(level),player,tier:q.tier,place:q.place,mode,campaign:true,audio},performance.now())
 }
 window.scrollTo(0,0)
 return refresh()
}
actions.march=()=>march()
actions.advance=()=>march(current+1)
actions.suspend=()=>campaign()
actions.textInstead=()=>{
 if(!solo?.quest||!last.q?.audio)return
 if(solo.quest.path)engine.replaceSound(solo)
 else engine.silentQuestion(solo)
 scene='';solo.stamp=''
 return refresh()
}
function rewards(s){
 const {before,after,clear,earned,stars:n}=s.reward
 const final=after.wins===70&&current===70&&clear
 const unlock=clear&&!final&&after.wins>before.wins
 const upgrade=after.kit>before.kit
 const line=final?'Все 70 боёв пройдены':unlock?'Открыт бой '+pad(current+1)+' · '+engine.mission(current+1).topic:clear?'Бой пройден':'Попробуй ещё раз'
 return '<div class="spoils"><div class="chapter">'+stars(n)+'<b>+'+earned+' XP</b></div><strong>'+esc(line)+'</strong>'+
 (upgrade?'<p>Получено · '+gear[after.kit]+'</p>':'')+'</div>'+
 (clear&&!final?btn('advance','Следующий бой →','primary'):'')+
 btn('again',clear?'Повторить бой':'Реванш',clear?'':'primary')+btn('campaign','Карта похода')
}
function autoNext(s,n,l){
 if(!s.quest||pathOptions.auto!==true||s.rescue!=null||!l.ok[0]||document.hidden)return
 panel.insertAdjacentHTML('beforeend',btn('read','Остановить автоход','read-more'))
 autoTimer=setTimeout(()=>{if(n===serial&&!document.hidden)actions.next()},2600)
}
actions.read=()=>{clearTimeout(autoTimer);$('.read-more')?.remove()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)actions.read()})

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

let engine,solo=null,selection=0,recordKey='',records=[],prefs={}
const soloEntry=()=>campaignEntry()+'<button class="ai-entry" data-act="solo">'+shield(2)+'<span><b>Быстрый бой</b><span>С компьютером · свои настройки</span></span><i>›</i></button>'
function saveSolo(){
 try{localStorage.setItem(recordKey,JSON.stringify({records,prefs}))}catch{say('Не удалось сохранить результат в браузере')}
}
function recordSolo(s){
 if(solo.recorded)return
 solo.recorded=true
 const rec=records[s.tier]
 rec.games++
 if(s.outcome===0)rec.wins++
 saveSolo()
}
function soloScore(i){
 const rec=records[i]
 return rec.games?'Победы · '+rec.wins+' из '+rec.games:'Первый поединок'
}
function paintRival(){
 const rival=engine.rivals[selection],own=me?.crest||0
 for(const [i,b] of [...$('#rivals').children].entries())b.setAttribute('aria-pressed',String(i===selection))
 $('#style').textContent=rival.style
 $('#score').textContent=rival.rank+' · '+soloScore(selection)
 $('#round').textContent='Ты'
 $('#combo').textContent=rival.nick
 suit(equipped,rival.kit)
 arena.dispatchEvent(new CustomEvent('livery',{detail:[own,own===rival.crest?4:rival.crest]}))
}
actions.rival=n=>{selection=+n;paintRival()}
const soloModes={casual:'Смешанный бой',words:types.words,grammar:types.grammar,build:types.build,sound:types.sound,phonetics:types.phonetics}
function soloSettings(){
 const mode=$('#mode').value,timed=$('#pace').value==='timed'
 const el=$('#level')
 el.disabled=mode==='phonetics'
 if(el.disabled){el.value=1}else el.value=level
 $('#tip').textContent=({
  casual:'Переводи слова, заполняй пропуски и собирай предложения.',
  words:'Переводи слова урока с английского на русский и обратно.',
  grammar:'Вставляй пропущенные слова. Слова и конструкции выбранного урока. В уроке 01 вставляй буквы.',
  build:'По переводу собери английскую фразу из слов.',
  sound:'Слушай слово и выбирай перевод. Запись можно повторить.',
  phonetics:'Различай близкие звуки на слух. Здесь используются записи первого урока.'
 })[mode]
 $('#rule').textContent=timed?'На ответ 26 секунд, на слух и сборку фразы 32. Скорость не увеличивает урон.':'Без таймера. Отвечай в своём темпе. За верный ответ твой герой атакует сам.'
}
async function loadSolo(route){
 stop();const n=serial;code='';hash(route);resetBoard();under.innerHTML=''
 document.body.classList.add('solo')
 $('#switch').href='./';$('#switch').textContent='С другом'
 $('#user').hidden=true
 $('h1').textContent='С компьютером'
 $('#brand').innerHTML='<b>Без рейтинга</b>'
 panel.innerHTML='<p>Готовим тренировку…</p>'
 try{
  engine=await import('./opponent.mjs?v=45')
  recordKey='arenaSolo1.'+(await credential).slice(0,20)
 }catch{
  if(n===serial)panel.innerHTML=title('Тренировка','Не удалось загрузить задания')+btn('reload','Повторить','primary')
  return
 }
 if(n!==serial)return
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(recordKey))||{}}catch{}
 prefs=saved.prefs||{}
 records=engine.rivals.map((_,j)=>({games:Number(saved.records?.[j]?.games)||0,wins:Number(saved.records?.[j]?.wins)||0}))
 selection=Number.isInteger(prefs.tier)&&engine.rivals[prefs.tier]?prefs.tier:0
 level=Math.max(1,Math.min(70,Math.trunc(+prefs.level||level)))
 return true
}
async function soloSetup(){
 if(!await loadSolo('solo'))return
 panel.innerHTML=campaignEntry()+title('Свободный бой　/　до 10 ходов','Выбери соперника')+
 '<div id="rivals">'+engine.rivals.map((bot,i)=>'<button data-act="rival:'+i+'">'+shield(bot.crest===me?.crest?4:bot.crest)+'<span><b>'+bot.nick+'</b><span>'+['Легко','Средне','Сложно','Мастер'][i]+'</span></span></button>').join('')+'</div>'+
 '<p id="style" aria-live="polite"></p>'+
 '<div class="settings">'+picker()+'<label>Формат<select id="mode">'+opts(soloModes)+'</select></label></div>'+
 '<div class="settings pair"><label>Темп<select id="pace"><option value="calm">Без таймера</option><option value="timed">На время</option></select></label><label>Арена<select id="place">'+opts(places)+'</select></label></div>'+
 btn('beginSolo','Начать бой','primary')+'<p id="tip"></p><p id="rule"></p>'
 under.innerHTML='<div class="solo-score"><b id="score"></b><span>На этом устройстве</span></div>'+
 '<details class="tray"><summary>Как победить</summary><p>У тебя и соперника по 100 HP. Ответь верно, и твой герой ударит соперника. Ошибёшься — удар получишь ты. Если оба ответили верно или оба ошиблись, удар снимет 10 HP. В остальных случаях — 20 HP.</p><p>Если ты уже ошибался, при нуле HP есть один шанс вернуть 5 HP. Напечатай ответ на одно из заданий, в которых ошибся. После десятого хода побеждает тот, у кого больше здоровья.</p><p>Разбор ждёт тебя после каждого хода. Результат сохраняется в этом браузере и не меняет рейтинг боёв с друзьями.</p></details>'+
  (canSave()?'<div class="tray">'+btn('download','Сохранить для игры без сети')+'<p id="offlineInfo" role="status">Все текстовые задания, выбранная арена и звук для текущего урока. Открывай эту страницу в том же браузере.</p></div>':'')+
  '<a href="../duel/">Классическая тренировка · уроки 1–2</a>'
 $('#mode').value=Object.hasOwn(soloModes,prefs.mode)?prefs.mode:'casual'
 $('#pace').value=prefs.untimed===false?'timed':'calm'
 $('#place').value=String(prefs.place??localStorage.arenaPlace??1)
 $('#place').onchange=()=>backdrop(+$('#place').value)
 $('#level').onchange=()=>{$('#level').value=selected()}
 $('#mode').onchange=$('#pace').onchange=soloSettings
 modeCards($('#mode'))
 $('#place').onchange();soloSettings();paintRival()
 window.scrollTo(0,0)
}
actions.solo=soloSetup
function remember(){
 if(!$('#level').disabled)selected()
 prefs={tier:selection,level,untimed:$('#pace').value==='calm',mode:$('#mode').value,place:+$('#place').value}
 saveSolo()
}
const canSave=()=>window.isSecureContext&&'serviceWorker' in navigator&&'caches' in window
const cacheKey='solo-v45-'+new URL('./',location.href).pathname
async function missing(cache,files){
 const result=[]
 for(const path of files)if(!await cache.match(path))result.push(path)
 return result
}
actions.download=async()=>{
 const stage=$('#trail,#route-board')?engine.mission(current):null
 if(!stage)remember()
 const info=$('#offlineInfo'),chosen=stage?.level??(prefs.mode==='phonetics'?1:prefs.level),place=stage?.place??prefs.place
 info.textContent='Сохраняю арену и записи урока '+chosen+'…'
 try{
  await navigator.serviceWorker.register('./offline.js',{scope:'./'})
  await navigator.serviceWorker.ready
  const cache=await caches.open(cacheKey)
  const core=['./','court.css?v=45','court.mjs?v=45','opponent.mjs?v=45',
   ...['arena.css','citadel.css?v=42','combat.mjs?v=42','keep.mjs?v=42','steel.mjs?v=42','hill.png','armour.png','stone.png','merge.mjs','three.mjs','yard.png'].map(x=>'../duel/ui/'+x)]
  if($('.film'))core.push('../duel/ui/film.mjs?v=42','../duel/ui/motions/timing.mjs?v=42',...['rest','defend','win','loss','bow0','bow1',...['blue','red'].flatMap(side=>Array.from({length:14},(_,j)=>side+j))].map(x=>'../duel/ui/motions/'+x+'.webp?v=42'))
  if(place)core.push('place-'+place+'.png')
  const files=await missing(cache,core.slice(1).concat($('#route-board')?engine.routeClips(chosen):engine.clips(chosen)))
  await cache.addAll([new Request(new URL('./',location.href),{cache:'reload'}),...files])
  info.textContent='Сохранено · '+places[place]+' и звук урока '+chosen+'. Добавь эту страницу в закладки. Текстовые режимы работают без сети для всех уроков.'
 }catch{info.textContent='Сохранить не удалось. Проверь интернет, свободное место и доступ к хранилищу браузера.'}
}
actions.beginSolo=async()=>{
 remember()
 if(!navigator.onLine&&['sound','phonetics'].includes(prefs.mode)){
  const j=prefs.mode==='phonetics'?1:prefs.level
  if(!canSave()||(await missing(await caches.open(cacheKey),engine.clips(j))).length)
   return say('Звук урока '+j+' не скачан. Выбери текстовый формат или подключись к сети.')
 }
 return rematch()
}
// A small per-profile list of surfaced IDs; no answers or account data.
function recentlyShown(level){
 try{
  const ids=JSON.parse(localStorage.getItem('lessonDraw.'+recordKey+'.'+level))
  if(Array.isArray(ids))return ids.filter(k=>typeof k==='string').slice(-60)
 }catch{}
 return []
}
function rememberExercise(s){
 if(s.phase!=='live'||!s.q)return
 const level=s.levels[0],key=solo.qs[0].key
 const list=recentlyShown(level).filter(k=>k!==key)
 try{localStorage.setItem('lessonDraw.'+recordKey+'.'+level,JSON.stringify([...list,key].slice(-60)))}catch{}
}
function rematch(){
 stop();resetBoard()
 code='npc-'+serial
 const player={nick:me?.nick||'Ты',crest:me?.crest||0,kit:equipped,marks:homeData?.marks||0}
 solo=engine.soloGame({...prefs,recent:recentlyShown(prefs.mode==='phonetics'?1:prefs.level),level:prefs.mode==='phonetics'?1:prefs.level,player,code},performance.now())
 window.scrollTo(0,0)
 return refresh()
}
if(location.hash==='#classic')campaign()
else if(location.hash==='#campaign'||(!navigator.onLine&&!location.hash))routeHome()
else if(location.hash==='#solo')soloSetup()
else boot().catch(err=>{
 if(!['#solo','#campaign','#classic'].includes(location.hash))panel.innerHTML=soloEntry()+title('Связь с ареной',err.message)+btn('reload','Повторить','primary')
})

