// One lesson, one current task. Keep guided practice separate from graded answers.
const syllabus46=__SEQUENCE__
const html46=x=>String(x??'').replace(/[<>&"']/g,ch=>'&#'+ch.charCodeAt(0)+';')
const button46=(label,action,style='sub')=>'<button type="button" class="'+style+'" data-do="'+action+'">'+html46(label)+'</button>'
const at46=(node,sel)=>node.querySelector(sel)
const mix46=(source,scramble=false)=>{
 const pool=source.slice()
 for(let n=pool.length-1;n>0;n--){let j=Math.floor(Math.random()*(n+1));[pool[j],pool[n]]=[pool[n],pool[j]]}
 if(scramble&&pool.length>1&&pool.join(' ')===source.join(' '))pool.push(pool.shift())
 return pool
}
const load46=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function store46(k,x){
 try{localStorage.setItem(k,x)}catch{
  if(!document.getElementById('storage-alert'))M.insertAdjacentHTML('beforebegin','<p id="storage-alert" role="alert">Браузер не смог сохранить ответ. Проверь свободное место.</p>')
 }
}
const key46=x=>String(x).normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[’‘ʼ]/g,"'").trim()
function clean46(value){
 let v=key46(value)
 if(v.includes('@'))return v
 return v.replace(/(\d),(?=\d)/g,'$1.').replace(/([.,!?—–;]+)(?=\s|$)/g,' ').replace(/\s+/g,' ').trim()
}
const match46=(keys,value)=>{
 const x=clean46(value)
 return !!x&&keys.some(k=>clean46(k)===x)
}
const speech46=id=>'./audio/'+encodeURIComponent(id)+'.mp3?v=46'
let cardPlayer,playingButton
function quiet46(){
 if(cardPlayer){cardPlayer.pause();cardPlayer=null}
 if(playingButton){playingButton.setAttribute('aria-pressed','false');playingButton.textContent=playingButton.dataset.label;playingButton=null}
 M.querySelectorAll('audio').forEach(x=>x.pause())
}
addEventListener('pagehide',quiet46)
document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet46()})
function playCard46(b){
 const pause=b===playingButton
 quiet46()
 if(pause)return
 const track=new Audio(speech46(b.dataset.clip))
 cardPlayer=track;playingButton=b
 b.setAttribute('aria-pressed','true');b.textContent='Ⅱ Пауза'
 track.onended=()=>{if(track===cardPlayer)quiet46()}
 track.play().catch(()=>{if(track===cardPlayer){quiet46();b.textContent='↻ Повторить'}})
}
const preview46=(id,title,what)=>'<button type="button" class="hear" aria-pressed="false" aria-label="'+html46(title+' · '+what)+'" data-clip="'+html46(id)+'" data-label="▶ '+title+'">▶ '+title+'</button>'
const example46=(en,ru)=>'<div class="model"><b lang="en">'+html46(en)+'</b><span>'+html46(ru)+'</span></div>'
function bridge46(c){
 const [num,from,title,rule,en,ru,stem,meaning,correct,other,why]=syllabus46[c.week-1]
 const card=document.createElement('section')
 card.className='bridge'
 const intro=c.week===2?'<div class="blueprint">'+
 '<p><b>Кто?</b> I — я. You — ты или вы. В английском слово you подходит и одному человеку, и нескольким.</p>'+
 example46('I am Ben. → You are Ben.','Я Бен. → Ты Бен.')+
 '<p><b>Что меняется?</b> После I говори am, после you — are. Если начинаешь с My name («моё имя»), говори is. Это три формы одного глагола be — «быть».</p>'+
 example46('My name is Ben.','Меня зовут Бен.')+
 '<p><b>А если назвать работу?</b> Перед одной профессией ставим короткое слово a или an. Оно называется артиклем. Выбор зависит от первого звука. Перед согласным — a, перед гласным — an. Перед именем в этих примерах артикля нет.</p>'+
 example46('I am a teacher. → I am an analyst.','Я преподаватель. → Я аналитик.')+
 '<p><b>Как переспросить?</b> Перенеси are перед you. Для отрицания поставь not («не») сразу после are.</p>'+
 example46('You are an engineer. → Are you an engineer?','Вы инженер. → Вы инженер?')+
 example46('You are not an engineer.','Вы не инженер.')+
 '<p>В речи I am часто сокращают до I’m, you are — до you’re. Смысл тот же. Второй глагол после сокращения не нужен.</p></div>':''
 const extra=c.week===2?[
 ['You ___ a student.','Ты студент.','are','am','You требует are. Am подходит только после I.'],
 ['My name ___ Kim.','Меня зовут Ким.','is','am','Начало My name говорит об одном имени, поэтому выбираем is.'],
 ['I am ___ engineer.','Я инженер.','an','a','Слово engineer начинается с гласного звука. Перед ним нужно an.'],
 ['___ you a teacher?','Вы преподаватель?','Are','Do','В этом вопросе о профессии are перемещается перед you.'],
 ['I’m ___ analyst.','Я аналитик.','an','is an','В I’m уже есть am. Перед профессией остаётся поставить артикль an.']
 ]:[]
 const checks=[[stem,meaning,correct,other,why],...extra]
 card.innerHTML='<small>Перед практикой · Урок '+num+'</small><h3>'+html46(title)+'</h3><p>'+html46(rule)+'</p>'+example46(en,ru)+preview46('model-'+String(c.week).padStart(2,'0'),'Образец',en)+intro+
 '<div class="mini"></div>'+(+from?'<button type="button" class="previous sub">Вспомнить урок '+from+' · '+html46(syllabus46[from-1][2])+'</button>':'')
 let index=0
 const play=at46(card,'.hear')
 if(S.value==='3'){
  const cards=syllabus46[c.week-1][13]
  at46(card,'.mini').insertAdjacentHTML('beforebegin',cards.map(([name,summary,e1,r1,e2,r2,e3,r3,tip])=>
    '<details class="forms46" '+(c.week===2?'':'open')+'><summary>'+html46(name)+'</summary><p>'+html46(summary)+'</p>'+
    example46(e1,r1)+example46(e2,r2)+example46(e3,r3)+'<p class="tip46">'+html46(tip)+'</p></details>').join(''))
 }
 play.onclick=()=>playCard46(play)
 const area=at46(card,'.mini')
 function draw(){
  const [sentence,meaning,yes,no,why]=checks[index]
  const choices=Math.random()<.5?[yes,no]:[no,yes]
  area.innerHTML='<small>Попробуй · '+(index+1)+' из '+checks.length+'</small>'+example46(sentence,meaning)+
   '<div class="pair46">'+choices.map((x,j)=>button46(x,j)).join('')+'</div><div role="status"></div>'
  area.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   if(b.dataset.do==='more'){
    if(++index<checks.length)return draw()
    index=0
    return recall46(area,card,en,ru,rule,draw)
   }
   const ok=choices[Number(b.dataset.do)]===yes
   at46(area,'[role]').innerHTML='<div class="notice '+(ok?'good':'wrong')+'"><strong>'+(ok?'Верно':'Пока не получилось')+'</strong><p>'+html46(why)+'</p></div>'+(ok?button46(index+1<checks.length?'Ещё вопрос':'Собрать образец по памяти','more'):'')
  }
 }
 draw()
 if(+from)at46(card,'.previous').onclick=()=>show(from-1,3)
 return card
}
function related46(c){
 if(c.week===1||parent===window)return
 const b=document.createElement('button')
 b.className='sub'
 b.textContent=c.week===2?'Разобрать с нуля · am, is, are':'Основа этой темы · с примерами'
 b.onclick=()=>parent.postMessage({openBase46:c.week},location.origin==='null'?'*':location.origin)
 M.querySelector('h2')?.after(b)
}
function wordCards(c){
 const section=document.createElement('div')
 section.className='word-list'
 section.innerHTML='<p class="quiet46">«Слово» — только название на карточке. «Пример» — английская строка под ним. Нажми ещё раз, чтобы остановить запись.</p>'+
 c.phrases.map((w,k)=>{
  const [en,...rest]=w.example.split(' — ')
  return '<article class="word-card"><div class="word-line"><div><small>'+(k+1)+' / '+c.phrases.length+'</small><h3 lang="en">'+html46(w.en)+' <span>/'+html46(w.ipa)+'/</span></h3><div>'+html46(w.ru)+'</div></div>'+preview46(w.audioId,'Слово',w.en)+'</div>'+
  '<div class="word-line context-line">'+example46(en,rest.join(' — '))+preview46(w.exampleAudioId,'Пример',en)+'</div></article>'
 }).join('')
 section.onclick=ev=>{const b=ev.target.closest('[data-clip]');if(b)playCard46(b)}
 const heading=M.querySelector('h2')
 M.append(section)
 if(c.week<=2)heading.after(bridge46(c))
 else if(c.week>2){
  const [, ,topic,rule,en,ru]=syllabus46[c.week-1]
  heading.insertAdjacentHTML('afterend','<section class="bridge"><small>Как читать примеры</small><h3>'+html46(topic)+'</h3><p>'+html46(rule)+'</p>'+example46(en,ru)+'</section>')
 }
}
function plan46(c,e,j,k){
 const [mode='',hint='',prompt='',target='']=authored[e.id]||[]
 const keys=e.id==='l01-e04'?['nora.hill@example.com']:target?[target]:e.accepted
 let choices=mode?mode.replace(/^\+/,'').split('|'):[]
 let type=mode.startsWith('+')?'build':mode?'pick':keys.length?'type':e.type==='speak'?'voice':'free'
 let question=prompt?'<p>'+html46(prompt)+'</p>':e.question
 if(e.id==='l01-e04')question='<p>Напиши электронный адрес одной строкой. Вместо <b>dot</b> вводи точку, вместо <b>at</b> — знак @.</p>'
 if(!mode&&j===5&&c.week>2){
  // Constrained choices only when the cue identifies a word in this lesson.
  const key=keys[0]||''
  const row=c.phrases.find(w=>w.en.toLowerCase()===key.toLowerCase())
  if(k<4&&row&&/значением|перевод|таблиц|словар|означа|по-английски|на английском/i.test(e.promptRu)&&!/пропуск/.test(e.promptRu)){
   const alternatives=c.phrases.filter(w=>!match46(keys,w.en)&&w.ru!==row.ru)
   if(alternatives.length>=3){
    choices=[row.en,...mix46(alternatives).slice(0,3).map(w=>w.en)]
    type='pick'
    question='<p>Как по-английски «'+html46(row.ru)+'»?</p>'
   }
  }else if(k>=4&&k<=8&&/^[a-zA-Z’' ]+[?.!]?$/u.test(key)&&key.split(' ').length>=3&&key.split(' ').length<=10&&/собери|по порядку|восстанови/i.test(e.promptRu)){
   choices=key.split(' ');type='build'
  }
 }
 return {type,keys,choices,question,hint}
}
function recall46(area,card,en,ru,rule,done){
 const hidden=[...card.children].filter(x=>x!==area&&!x.matches('small,h3,.hear,.previous'))
 const target=en.replace(' · ',' '),parts=target.split(' '),pile=mix46(parts,true),picked=[]
 hidden.forEach(x=>x.hidden=true)
 const finish=()=>{hidden.forEach(x=>x.hidden=false);done()}
 function draw(){
  const item=n=>button46(pile[n],n,'option46')
  area.innerHTML='<small>Скажи вслух и собери фразу из образца</small><p>'+html46(ru)+'</p><div class="ordered">'+(picked.length?picked.map(item).join(''):'Нажимай части по порядку')+'</div><div class="loose46">'+pile.map((x,n)=>picked.includes(n)?'':item(n)).join('')+'</div>'+
    '<div class="action46">'+button46('Проверить','check','primary46')+button46('Вернуть объяснение','return')+'</div><div role="status"></div>'
  area.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   const cmd=b.dataset.do
   if(cmd==='return')return finish()
   if(cmd==='check'){
    const ok=match46([target],picked.map(n=>pile[n]).join(' '))
    const missed=parts.findIndex((x,n)=>clean46(x)!==clean46(pile[picked[n]]??''))
    at46(area,'[role]').innerHTML='<div class="notice '+(ok?'good':'wrong')+'"><strong>'+(ok?'Верно. Теперь замени одну деталь и повтори вслух.':picked.length<pile.length?'Собери все части.':'Проверь место № '+(missed+1)+'. Нажми на лишнюю часть, чтобы вернуть её вниз.')+'</strong><p>'+html46(rule)+'</p></div>'
    return
   }
   const n=+cmd,p=picked.indexOf(n)
   if(p<0)picked.push(n);else picked.splice(p,1)
   draw()
  }
 }
 draw()
}
M.addEventListener('click',ev=>{
 const b=ev.target.closest('.hear')
 if(b&&!b.closest('.word-list')&&!b.onclick)playCard46(b)
})
M.addEventListener('play',ev=>{
 if(ev.target.tagName!=='AUDIO')return
 if(cardPlayer){cardPlayer.pause();cardPlayer=null;playingButton?.setAttribute('aria-pressed','false');if(playingButton)playingButton.textContent=playingButton.dataset.label;playingButton=null}
 M.querySelectorAll('audio').forEach(x=>{if(x!==ev.target)x.pause()})
},true)
function practice(c,i,j,tasks){
 const section='field-quiz46-'+c.week+'-'+j, state=load46(section,{at:0,results:{}})
 const listen=j===4,manual=j===6
 const solved=()=>tasks.filter(x=>['right','self'].includes(state.results[x.id])).length
 let k=Math.min(tasks.length-1,Math.max(0,+state.at||0))
 const save=()=>{state.at=k;store46(section,JSON.stringify(state))}
 function log(e,correct){
  const row={id:e.id,at:Date.now(),correct}
  const entries=load46('fullAttempts',[]);entries.push(row)
  store46('fullAttempts',JSON.stringify(entries.slice(-2000)))
  if(c.week<=2&&correct!==false){
   const done=new Set(load46('field-intro-solved',[]));done.add(e.id)
   store46('field-intro-solved',JSON.stringify([...done]))
  }
  if(parent!==window)parent.postMessage({lesson:c.week,block:j,oral:e.type==='speak',attempt:row},location.origin==='null'?'*':location.origin)
 }
 const prev=()=>show(i,j-1),next=()=>show(i,j+1)
 function finish(){
  quiet46()
  const wrong=tasks.filter(e=>state.results[e.id]==='wrong')
  const rest=tasks.length-solved()
  M.innerHTML='<section class="work"><small>Итог · '+labels[j]+'</small><h2>'+solved()+' из '+tasks.length+(manual?' сверено':' верно')+'</h2><p>'+(rest?'Осталось без зачёта — '+rest+'.':'Все задания пройдены.')+'</p>'+
   (wrong.length?button46('Исправить ошибки · '+wrong.length,'wrong','primary46'):'')+
   (rest>wrong.length?button46('К пропущенным','missing'):'')+
   button46('Повторить раздел','again')+button46('Дальше · '+labels[j+1],'next',rest?'sub':'primary46')+'</section>'
  M.querySelector('.work').onclick=ev=>{
   const op=ev.target.dataset.do
   if(op==='next')return next()
   if(op==='again'){state.results={};k=0}
   else if(op==='wrong')k=tasks.indexOf(wrong[0])
   else if(op==='missing')k=tasks.findIndex(x=>!state.results[x.id])
   else return
   save();draw()
  }
  scrollTo(0,0)
 }
 function draw(){
  quiet46()
  const e=tasks[k],{type,keys,choices,question,hint}=plan46(c,e,j,k)
  const buttons=mix46(choices,type==='build'),tiles=[],build=type==='build',pick=type==='pick',spoken=type==='voice'
  const background=manual?'Сверка с образцом':listen?'На слух':['Основы','Применение','Самостоятельно'][Math.floor(k/4)]
  const field='answer:'+e.id,issueKey=e.id+'issue'
  let selected='',played=!listen,submitted=false,compared=false,helped=false
  const promptHint=hint||(listen?'Прослушай ещё раз. Сначала определи, какая деталь нужна в вопросе.':build?'Начни с того, о ком идёт речь. Нажми собранную часть, чтобы убрать её.':pick?'Сравни значения вариантов.':'Сверь язык, форму и количество слов с условием.')
  M.innerHTML='<section class="work"><div class="topline"><small>'+background+'</small><span class="meter"></span></div><div class="dots46"></div>'+
   '<article class="exercise46" data-id="'+e.id+'"><small>Задание '+(k+1)+' из '+tasks.length+'</small><div class="question">'+question+'</div>'+
   (listen?'<div class="listen46">'+sound(e.audioId)+button46('Медленнее','slow')+'</div><p class="listen-note">Дослушай запись до конца. Затем ответь.</p>':'')+
   '<form class="response46">'+(spoken?'<p>Произнеси свой вариант вслух. Можно записать голос на диктофон и сверить с образцом.</p>':pick||build?'<div class="tiles46"></div>':
    '<label>'+(manual?'Твой текст':'Твой ответ')+'<textarea rows="'+(manual?5:2)+'" aria-label="Ответ" placeholder="'+(e.id==='l01-e04'?'Адрес со знаком @':'Введи ответ')+'" autocapitalize="off" spellcheck="false" autocorrect="off" autocomplete="off"></textarea></label>')+
   '<div class="action46"><button class="primary46" type="submit">'+(spoken?'Я произнёс · к образцу':manual?'Сверить с образцом':'Проверить')+'</button>'+
   (manual?'':button46('Подсказка','hint'))+'</div></form><div class="response-note" role="status" aria-live="polite"></div>'+
   '<nav class="step46">'+button46(k?'Назад':'‹ '+labels[j-1],'previous')+button46('Пропустить','next')+'</nav></article>'+
   '<details class="issues46"><summary>Ошибка в задании</summary><label>Заметка о '+e.id+' на этом устройстве<textarea aria-label="Ошибка"></textarea></label></details>'+
   '<div class="foot46">'+button46('Итог раздела','result')+button46('Перейти к разделу «'+labels[j+1]+'»','section')+'</div></section>'
  const shell=M.querySelector('.work'),find=sel=>shell.querySelector(sel)
  const task=find('article'),form=find('form'),submit=find('[type=submit]'),result=find('[role=status]'),advance=find('[data-do=next]'),input=find('form textarea')
  const update=()=>{
   find('.meter').textContent=(manual?'Сверено ':'Верно ')+solved()+' / '+tasks.length
   find('.dots46').innerHTML=tasks.map((t,r)=>'<button type="button" aria-label="Задание '+(r+1)+'" '+(r===k?'aria-current="step"':'')+' data-go="'+r+'" class="'+(state.results[t.id]||'')+'">'+(r+1)+'</button>').join('')
  }
  update()
  const issue=find('.issues46 textarea')
  issue.value=localStorage.getItem(issueKey)||''
  issue.oninput=()=>store46(issueKey,issue.value)
  task.addEventListener('pointerdown',()=>{if(parent!==window)parent.postMessage({lesson:c.week,block:j,oral:spoken},location.origin==='null'?'*':location.origin)})
  const player=find('audio')
  if(player)player.onended=()=>{played=true;find('.listen-note').textContent='Можно ответить или послушать ещё раз.';if(!submitted)result.textContent=''}
  const reset=()=>{
   result.textContent='';submit.disabled=submitted=compared=false
   advance.className='sub';advance.textContent='Пропустить'
   submit.textContent=manual?'Сверить с образцом':'Проверить'
   if(!manual)find('[data-do=hint]').disabled=false
  }
  if(input){
   input.value=localStorage.getItem(field)||''
   input.oninput=()=>{reset();store46(field,input.value)}
   if(!manual)input.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();if(!submitted)form.requestSubmit()}}
  }
  const renderChoices=()=>{
   const control=(idx,picked)=>'<button type="button" class="option46" data-choice="'+idx+'" aria-pressed="'+picked+'">'+html46(buttons[idx])+'</button>'
   find('.tiles46').innerHTML=(build?'<div class="ordered">'+(tiles.length?tiles.map(r=>control(r,true)).join(''):'Собери ответ по порядку')+'</div>':'')+
   '<div class="'+(pick?'radio46':'loose46')+'">'+buttons.map((x,idx)=>tiles.includes(idx)?'':control(idx,selected===x)).join('')+'</div>'
  }
  if(pick||build)renderChoices()
  function message(text){
   result.innerHTML='<div class="notice neutral">'+html46(text)+'</div>'
  }
  function showModel(){
   compared=true
   result.innerHTML='<div class="notice neutral"><strong>Сравни самостоятельно</strong><p>Автоматической оценки здесь нет.</p>'+e.solution+(e.audioId?sound(e.audioId):'')+
     '<div class="pair46">'+button46('Сверил с образцом','self')+button46('Попробовать ещё','retry')+'</div></div>'
  }
  function reveal(){
   helped=true
   result.innerHTML='<div class="notice neutral"><strong>Разбор · без зачёта</strong><p>'+html46(keys[0])+'</p>'+e.solution+button46('Попробовать ещё','retry')+'</div>'
  }
  function retry(){
   reset();selected='';tiles.length=0
   if(input){input.focus();input.select()}
   if(pick||build)renderChoices()
  }
  function goNext(){
   if(k===tasks.length-1)return finish()
   k++;save();draw()
  }
  shell.onclick=ev=>{
   const b=ev.target.closest('button');if(!b||b.disabled)return
   if(b.hasAttribute('data-go')){k=+b.dataset.go;save();return draw()}
   if(b.hasAttribute('data-choice')){
    const idx=+b.dataset.choice
    reset()
    if(pick)selected=buttons[idx]
    else{const pos=tiles.indexOf(idx);if(pos===-1)tiles.push(idx);else tiles.splice(pos,1)}
    renderChoices();return
   }
   switch(b.dataset.do){
    case 'previous':if(!k)return prev();k--;save();return draw()
    case 'next':return goNext()
    case 'hint':if(played){helped=true;message(promptHint)}else message('Сначала дослушай запись до конца.');break
    case 'slow':player.playbackRate=player.playbackRate===1?.78:1;b.textContent=player.playbackRate===1?'Медленнее':'Обычная скорость';player.play().catch(()=>message('Нажми кнопку воспроизведения.'));break
    case 'result':return finish()
    case 'section':return next()
    case 'reveal':return reveal()
    case 'retry':return retry()
    case 'self':if(compared){log(e,null);state.results[e.id]='self';save();update();message('Сверено самостоятельно. Это не автоматический балл.');advance.textContent='Дальше';advance.className='primary46'}break
   }
  }
  form.onsubmit=ev=>{
   ev.preventDefault()
   if(submitted)return
   if(!played)return message('Сначала дослушай запись до конца.')
   let value=spoken?'':input?input.value.trim():pick?selected:tiles.map(r=>buttons[r]).join(' ')
   if(build&&tiles.length!==buttons.length)return message('Используй все части. Чтобы снять часть, нажми на неё в собранном ответе.')
   if(!spoken&&!value)return message(pick?'Сначала выбери вариант.':'Сначала напиши ответ.')
   submitted=true;submit.disabled=true
   if(manual)return showModel()
   const ok=match46(keys,value)
   const prior=state.results[e.id]
   log(e,ok)

   state.results[e.id]=ok?'right':'wrong'
   save();update();find('[data-do=hint]').disabled=true
   if(ok){
    result.innerHTML='<div class="notice good"><strong>✓ Верно'+(helped||prior==='wrong'?' · после помощи или повтора':'')+'</strong>'+e.solution+'</div>'
    advance.textContent=k<tasks.length-1?'Дальше →':'К итогу';advance.className='primary46'
   }else{
    let why=promptHint
    if(e.id==='l01-e04')why=!value.includes('@')?'В адресе нет знака @. До него укажи имя и фамилию с точкой между ними.':!value.toLowerCase().endsWith('@example.com')?'После @ нужен домен. Вспомни, как записать dot.':'Проверь написание имени и фамилии до @. Послушай ещё раз.'
    if(e.id==='l02-e09')why=key46(value)==='are'?'Are подходит к you («ты, вы»). В примере говоришь о себе.':key46(value)==='is'?'Is подходит, например, после My name («моё имя»). Здесь фраза начинается с I.':promptHint
    result.innerHTML='<div class="notice wrong"><strong>Пока неверно · ответ не засчитан</strong><p>Твой ответ — <b>'+html46(value)+'</b></p><p>'+html46(why)+'</p>'+(listen?'':'<details><summary>Вспомнить правило урока</summary>'+html46(syllabus46[c.week-1][3])+'</details>')+'<div class="pair46">'+button46('Ещё попытка','retry')+button46('Показать разбор','reveal')+'</div></div>'
    advance.textContent='Отложить'
   }
  }
  scrollTo(0,0)
 }
 draw()
}
