const types={casual:'Дружеский',rank:'Рейтинговый',grammar:'Грамматика',words:'Словарь',sound:'На слух',build:'Собрать фразу',phonetics:'Фонетика'}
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
 if(h==='campaign')return campaign()
 if(document.body.classList.contains('solo'))return location.reload()
 if(/^[a-f0-9]{20}$/.test(h))return openRoom(h)
 if(h.startsWith('cup-'))return openCup(h.slice(4))
 return hall()
}
function hash(v){history.replaceState(null,'',location.pathname+(v?'#'+v:''))}
addEventListener('hashchange',()=>{if(me||['#solo','#campaign'].includes(location.hash)||document.body.classList.contains('solo'))Promise.resolve(enter()).catch(err=>say(err.message))})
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
 const describe=()=>$('#explain').textContent=({casual:'Каждому свой уровень. Побеждай за счёт точности, комбо меняет только приём.',rank:'Одинаковые вопросы из общего курса. Победа даёт 16 RP, поражение снимает 16 RP.',grammar:'Вставляй слова в предложения. У каждого свой уровень.',words:'Два направления перевода. У каждого свой уровень.',sound:'Слушай слово и выбирай перевод. Подготовь наушники. Бонуса за скорость нет.'})[$('#mode').value]
 $('#mode').onchange=()=>{
  const m=$('#mode').value
  if(m==='phonetics')$('#explain').textContent='Различай близкие звуки по записям урока 1. В этом режиме нет бонуса за скорость.'
  else if(m==='build')$('#explain').textContent='Собери английское предложение по русскому переводу. На ход — 20 секунд.'
  else describe()
 }
 describe()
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
 '<div class="tray"><small>Как победить</small><p>У каждого 100 HP. Один верный ответ против ошибки снимает 20 HP. Если оба правы, преимущество от секунды даёт 5 HP урона. Равный темп — блок. Через 10 обменов побеждает игрок с большим запасом здоровья.</p></div>'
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
actions.home=()=>last?.quest?campaign():last?.solo?soloSetup():hall()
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
 panel.innerHTML=title('Личный круг','Таблица лидеров')+homeData.board.map((k,j)=>{
  const stats=homeData.rivals[k.id]
  const fmt=f=>[0,1].map(f).join(' / ')
  const detail=stats?'<details><summary>Очные бои · '+stats.results.slice(0,5).join(' ')+'</summary>'+
   '<p>Ты / соперник · последние 25 боёв в истории</p><p>Победы　'+stats.results.filter(r=>r==='+').length+' / '+stats.results.filter(r=>r==='−').length+
   '<br>Точность　'+fmt(i=>Math.round(100*stats.hits[i]/Math.max(1,stats.total))+'%')+
   '<br>Верный ответ　'+fmt(i=>stats.hits[i]?(stats.time[i]/stats.hits[i]/1000).toFixed(1)+' с':'—')+
   '<br>Лучшая серия　'+stats.best.join(' / ')+'</p></details>':''
  return '<div class="line">'+(j+1)+'. '+person(k)+'<b>'+k.rp+' RP</b></div><small>'+rank(k.rp)+'</small><p>Победы '+k.wins+' · ничьи '+k.draws+' · поражения '+(k.games-k.wins-k.draws)+'</p>'+detail+(k.id===me.id?'':btn('challenge:'+k.id,homeData.now-k.seen<60000?'Вызвать · в сети':'Вызвать'))
 }).join('')+'<p>После боя друг остаётся здесь. Вызов появится у него при открытии зала. RP начисляются за рейтинговые бои от трёх ходов.</p>'+btn('home','В зал')
}
actions.challenge=async id=>openRoom((await api('create',{mode:'casual',invite:id,level})).code)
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
  if(s.quest)checkpoint(s)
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
