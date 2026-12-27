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
function introduction47(){
 const extra=[
 ['Кто говорит?', 'I — «я». You — «ты» или «вы». Одно и то же you подходит и одному человеку, и нескольким. Вместе с человеком меняется и связка.',
  'You are Ben.','Ты Бен.', 'You ___ a student.','Ты студент.','are','am','После you нужна форма are. Am подходит только после I.'],
 ['Как назвать имя?', 'Если начинаешь с My name («моё имя»), говори is. Мы говорим об одном имени, даже когда представляем себя.',
  'My name is Ana.','Меня зовут Ана.', 'My name ___ Kim.','Меня зовут Ким.','is','am','Начало My name говорит об одном имени. Сравни с I am Kim — «Я Ким».'],
 ['Как назвать профессию?', 'Перед названием профессии одного человека ставим артикль — короткое слово a или an. Перед согласным звуком нужно a, перед гласным — an. Перед именем в этих примерах артикля нет.',
  'I am an analyst.','Я аналитик.', 'I am ___ engineer.','Я инженер.','an','a','В начале engineer слышен гласный звук. Перед ним нужно an.'],
 ['Как переспросить?', 'Для вопроса перенеси are перед you. Получится Are you an engineer? — «Вы инженер?» Для отрицания поставь not («не») сразу после are.',
  'You are an engineer.','Вы инженер.', '___ you a teacher?','Вы преподаватель?','Are','Do','Связка are переходит в начало. Сравни с отрицанием You are not a teacher — «Вы не преподаватель».'],
 ['Как сказать короче?', 'В речи I am часто сокращают до I’m, you are — до you’re. Смысл тот же. В сокращении уже есть связка.',
  'I’m a teacher.','Я преподаватель.', 'I’m ___ analyst.','Я аналитик.','an','is an','В I’m уже есть am. Перед профессией остаётся поставить артикль an.']
 ]
 const clips=['usage-02-03','usage-02-05','02-example-10','usage-02-04','usage-02-14']
 return extra.map(([title,rule,en,ru,...test],j)=>({id:'intro-'+j,title,rule,samples:[[en,ru,clips[j]]],test}))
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
 const b=document.createElement('button')
 b.className='sub revisit47'
 b.textContent='Повторить основу урока'
 b.onclick=()=>stepState47(c.week-1,2,wordSteps47(c).length).move(0)
 heading.after(b)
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
 const prev=()=>j===5?revisit47(c,i,j):show(i,j-1),next=()=>show(i,j+1)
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
