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
