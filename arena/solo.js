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
  grammar:'Вставляй пропущенные слова. Правила из пройденных тем до выбранного урока.',
  build:'По переводу собери английскую фразу из слов.',
  sound:'Слушай слово и выбирай перевод. Запись можно повторить.',
  phonetics:'Различай близкие звуки на слух. Здесь используются записи первого урока.'
 })[mode]
 const speed=timed&&!['sound','phonetics'].includes(mode)
 $('#rule').textContent=timed?'На ответ '+({words:'13,5',grammar:'16',casual:'13,5–20'}[mode]||'20')+' секунд. '+(speed?'Если оба правы, отрыв в секунду даёт 5 урона. Время соперника смоделировано.':'Скорость не даёт бонуса.'):'Без таймера. Если оба правы, ты наносишь 10 урона. Если оба ошиблись, теряешь 10.'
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
  engine=await import('./opponent.mjs?v=41')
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
 '<details class="tray"><summary>Как победить</summary><p>У тебя и соперника по 100 HP. Если один прав, а второй ошибся, базовый урон равен 20. Без таймера при двух верных ответах ты наносишь 10 урона, при двух ошибках получаешь 10. У соперника нет второго шанса при нуле HP. Два верных ответа заряжают приём. Выбери его перед следующим ответом.</p><p>При нуле HP есть один шанс вернуть 5 HP. Напечатай ответ на одно из заданий, в которых ошибся. После десятого хода побеждает тот, у кого больше здоровья.</p><p>Разбор ждёт тебя после каждого хода. Результат сохраняется в этом браузере и не меняет рейтинг боёв с друзьями.</p></details>'+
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
const cacheKey='solo-v41-'+new URL('./',location.href).pathname
async function missing(cache,files){
 const result=[]
 for(const path of files)if(!await cache.match(path))result.push(path)
 return result
}
actions.download=async()=>{
 const stage=$('#trail')?engine.mission(current):null
 if(!stage)remember()
 const info=$('#offlineInfo'),chosen=stage?.level??(prefs.mode==='phonetics'?1:prefs.level),place=stage?.place??prefs.place
 info.textContent='Сохраняю арену и записи урока '+chosen+'…'
 try{
  await navigator.serviceWorker.register('./offline.js',{scope:'./'})
  await navigator.serviceWorker.ready
  const cache=await caches.open(cacheKey)
  const core=['./','court.css?v=41','court.mjs?v=41','opponent.mjs?v=41',
   ...['arena.css','citadel.css?v=41','combat.mjs?v=41','keep.mjs?v=41','merge.mjs','three.mjs','yard.png'].map(x=>'../duel/ui/'+x)]
  if($('.film'))core.push('../duel/ui/film.mjs?v=41',...['rest','defend','win','loss','bow0','bow1','blue0','blue1','blue2','blue3','red0','red1','red2','red3'].map(x=>'../duel/ui/motions/'+x+'.webp'))
  if(place)core.push('place-'+place+'.png')
  const files=await missing(cache,core.slice(1).concat(engine.clips(chosen)))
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
function rematch(){
 stop();resetBoard()
 code='npc-'+serial
 const player={nick:me?.nick||'Ты',crest:me?.crest||0,kit:equipped,marks:homeData?.marks||0}
 solo=engine.soloGame({...prefs,level:prefs.mode==='phonetics'?1:prefs.level,player,code},performance.now())
 window.scrollTo(0,0)
 return refresh()
}
function rivalResult(s,l){
 const [you,them]=l.ms.map(ms=>' · '+(ms/1000).toFixed(1).replace('.',',')+' с')
 const timing=!s.untimed&&!l.question.audio
 const block=l.win===2?'Оба ответили '+(l.ok[0]?'верно':'с ошибкой')+'.':l.damage===0?'Щит поглотил урон.':''
 return '<div class="versus">'+esc(s.players[1].nick)+(l.ok[1]?' ответил верно':' ошибся')+(timing?them+'<br>Ты'+you:'')+(block?'<br>'+block:'')+'</div>'
}
if(location.hash==='#campaign'||(!navigator.onLine&&!location.hash))campaign()
else if(location.hash==='#solo')soloSetup()
else boot().catch(err=>{
 if(!['#solo','#campaign'].includes(location.hash))panel.innerHTML=soloEntry()+title('Связь с ареной',err.message)+btn('reload','Повторить','primary')
})
