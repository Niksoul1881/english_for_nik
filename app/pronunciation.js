// The same view is mounted in the wide cabinet and in the Telegram web view.
window.mountPronunciation=function(host,leave,extras){
 const {ipa,cues,letters,letterIPA}=window.pronunciationCourse
 const sounds=window.fieldSounds,lessons=window.pronunciationGuides,stories=window.pronunciationStories
 const e=phoneticEsc,get=sel=>host.querySelector(sel)
 const read=()=>phoneticState()
 const seen=id=>!!read()[id]?.studied
 const done=i=>{const a=read()[sounds[i][0]];return !!(a?.spoken&&a?.total&&a.correct===a.total)}
 const count=fn=>sounds.reduce((n,x,i)=>n+Number(fn(i)),0)
 const pages=['Звуки','С нуля','Алфавит','Как читать','Ударение','Связная речь','Интонация','Диалоги']
 const groupNames=['Гласные','Дифтонги','Согласные']
 const groupHelp=['Один ровный звук. Выбери слово и послушай его середину.','Гласный меняется внутри одного слога. Обрати внимание на начало и конец движения.','Следи за губами и языком. Можно ли тянуть звук и чувствуется ли голос?']
 let tabIndex=0,group=0,index=0,nav=leave,handlers=[],player,wait,serial=0,disconnected=false
 let quiz=[],round=0,hits=0
 const prevKey='field-pronounce-cursor'
 let cursor
 try{cursor=JSON.parse(localStorage.getItem(prevKey))}catch{}
 const saveCursor=(kind,n,step=0)=>{cursor={kind,n,step,at:Date.now()};try{localStorage.setItem(prevKey,JSON.stringify(cursor));window.dispatchEvent(new Event('phonetic-progress'))}catch{}}
 const update=(id,data)=>{
  phoneticSave(id,{...data,updated:Date.now()})
 }
 const btn=(label,fn,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-ph="'+(handlers.push(fn)-1)+'" '+attrs+'>'+label+'</button>'
 const icon='<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>'
 const right='<span aria-hidden="true">→</span>'
 const cta=(t,fn)=>btn(t+right,fn,'ph-go')
 const small=t=>'<div class="ph-over">'+t+'</div>'
 const slab=(t,b,cls='')=>'<section class="ph-slab '+cls+'">'+(t?'<h3>'+t+'</h3>':'')+b+'</section>'
 const title=(meta,t)=>small(meta)+'<h2>'+e(t)+'</h2>'
 const status=t=>{if(get('.ph-status'))get('.ph-status').textContent=t}
 function stop(){
  serial++;clearTimeout(wait)
  if(player){player.pause();player.onended=null;player.onerror=null;player=null}
  host.querySelectorAll('.playing').forEach(b=>b.classList.remove('playing'))
 }
 function play(ids,b,slow=false,ready){
  stop()
  const run=serial
  if(!window.fieldCanPlay()){status(window.fieldSoundOff);return}
  if(get('.ph-rec')?.classList.contains('on')){status('Сначала останови запись голоса.');return}
  host.querySelectorAll('audio').forEach(el=>el.pause())
  status('')
  b?.classList.add('playing')
  const failed=()=>{if(serial===run){stop();status('Запись не загрузилась. Проверь связь и нажми ещё раз.')}}
  const queue=Array.isArray(ids)?ids:[ids]
  function next(j){
   if(run!==serial||disconnected)return
   if(j===queue.length){stop();if(ready)ready();return}
   player=new Audio('./audio/'+encodeURIComponent(queue[j])+'.mp3')
   player.playbackRate=slow ? .76 : 1
   player.onended=()=>{wait=setTimeout(()=>next(j+1),j+1===queue.length?0:520)}
   player.onerror=failed
   player.play().catch(failed)
  }
  next(0)
 }
 const listen=(id,label='Слушать',slow=false)=>btn(icon+label,b=>play(id,b,slow),'ph-listen')
 function page(back,body){
  stop();escapeRecording();nav=back;handlers=[]
  host.innerHTML='<div class="ph-head">'+btn('‹　'+(back===leave?'Назад':'К разделу'),back,'ph-back')+small('Фонетика　·　UK')+'</div><div class="ph-status" role="status"></div>'+body()
  window.fieldNavigation('Фонетика',()=>nav())
  document.querySelector('#route-bar').hidden=true
  window.scrollTo(0,0)
 }
 host.onclick=ev=>{
  const b=ev.target.closest('[data-ph]')
  if(b&&!b.disabled){ev.preventDefault();handlers[Number(b.dataset.ph)](b)}
 }
 function pause(){if(document.hidden){stop();escapeRecording();if(get('.ph-rec')){get('.ph-rec').classList.remove('on');get('.ph-rec').textContent='Записать голос'}host.querySelectorAll('audio').forEach(el=>el.pause())}}
 document.addEventListener('visibilitychange',pause)
 const labels={vest:'майка в Британии, жилет в США',live:'жить',fine:'хороший, отличный',pat:'слегка похлопать',chip:'чип, щепка',right:'правильно, правый',cot:'детская кроватка, раскладушка'}
 function word(ref){
  const w=phoneticWord(ref)
  return {...w,ru:labels[w.en]||w.ru,ipa:ipa[w.en.toLowerCase()]}
 }
 const pil=(a,i,fn)=>'<div class="ph-tabs">'+a.map((v,j)=>btn(v,()=>fn(j),'','aria-pressed="'+(j===i)+'"')).join('')+'</div>'
 const strip=(x,start)=>{const j=start?x.toLowerCase().indexOf(start):-1;return j<0?e(x):e(x.slice(0,j))+'<mark>'+e(x.slice(j,j+start.length))+'</mark>'+e(x.slice(j+start.length))}
 function wordButton(w,spelling='',symbol=''){
  return btn('<span><b lang="en">'+strip(w.en,spelling)+'</b>'+(w.ipa?'<span class="ph-ipa"> /'+strip(w.ipa,symbol)+'/</span>':'')+'<span class="ph-ru">'+e(w.ru)+'</span></span>'+icon,b=>play(w.id,b),'ph-word')
 }
 const allWords=i=>sounds[i][7].map(word)
 function miniLesson(t,i,fn,progress,key=''){
  return btn('<span class="ph-number">'+(progress?'✓':String(i+1).padStart(2,'0'))+'</span><span>'+t+(key?'<span class="ph-ru">'+key+'</span>':'')+'</span>'+right,fn,'ph-line')
 }
 function resume(){
  if(cursor?.kind==='sound'&&sounds[cursor.n])return openSound(cursor.n,cursor.step)
  if(cursor?.kind==='guide'&&lessons[cursor.n])return guide(cursor.n)
  if(cursor?.kind==='story'&&stories[cursor.n])return story(cursor.n)
  guide(0)
 }
 function nextSound(i){
  const next=Array.from({length:44},(_,n)=>(i+1+n)%44).find(n=>!done(n))
  if(next==null)return hub(0)
  return openSound(next,0)
 }
 function hub(j=tabIndex){
  tabIndex=j
  page(leave,()=>{
   const n=count(done)
   try{cursor=JSON.parse(localStorage.getItem(prevKey))}catch{}
   const resumeName=cursor?.kind==='sound'&&sounds[cursor.n]?'Звук /'+sounds[cursor.n][0]+'/':cursor?.kind==='guide'?lessons[cursor.n]?.[1]:cursor?.kind==='story'?stories[cursor.n]?.[0]:null
   const featured='<section class="ph-feature ph-summary">'+small('Твоя практика')+'<div class="ph-count"><strong>'+n+'</strong> из 44 звуков</div><progress max="44" value="'+n+'"></progress><p>Зачёт за три точных ответа на слух и устный повтор.</p>'+
    cta(resumeName?'Продолжить · '+e(resumeName):'Как начать с нуля',resume)+'</section>'
   let body=''
   if(j===0){
    const pre=btn('<b>Как читать эти значки?</b><span>Сначала послушай букву и два слова</span>'+right,()=>guide(0),'ph-help')
    const cells=sounds.map(([sym,g,w],i)=>{
     if(g!==groupNames[group])return ''
     const a=read()[sym],label=word(sounds[i][7][0]).ru
     return btn('<span class="ph-symbol">/'+sym+'/</span><span class="ph-en" lang="en">'+e(w)+'</span><span class="ph-ru">'+e(label==='о, об'?label:label.split(',')[0])+'</span><i>'+(done(i)?'✓':a?.total?a.correct+'/'+a.total:'↗')+'</i>',()=>openSound(i),'ph-cell'+(done(i)?' mastered':''),'data-sound="'+i+'"')
    }).join('')
    body=(resumeName?pre:pre.replace('ph-help','ph-help ph-intro'))+pil(groupNames.map(g=>g+' · '+sounds.filter(x=>x[1]===g).length),group,v=>{group=v;hub(0)})+'<p class="ph-sub">'+groupHelp[group]+'</p><div class="ph-matrix">'+cells+'</div>'
   }else if(j===2){
    body=slab('Буквы от A до Z','<p>Нажми на букву. В записи сначала может прозвучать <b lang="en">the letter</b> — «буква», затем её название. Русская подсказка приблизительная. В словах буквы могут звучать иначе.</p><div class="ph-alpha">'+letters.map((t,i)=>{
     const l=String.fromCharCode(i+65)
     return btn('<b>'+l+'</b><span>/'+letterIPA[i]+'/</span><span>'+t+'</span>',b=>play('lesson01-v3-letter-'+l.toLowerCase(),b),'','data-letter="'+l+'"')
    }).join('')+'</div>'+listen('lesson01-v3-letter-zee','Z в США · «зи»'))
   }else{
    const list=j===7?stories:lessons
    let pos=0
    body=slab(pages[j],list.map((v,k)=>{
     if(j!==7&&v[0]!==pages[j])return ''
     return miniLesson(e(v[j===7?0:1]),pos++,()=>j===7?story(k):guide(k),seen((j===7?'story':'guide')+k),j===7?'Слух и чтение по ролям':'Примеры и мини-проверка')
    }).join(''))
   }
   return '<div class="ph-layout ph-hub"><aside>'+featured+'<div class="ph-nav">'+pages.map((t,i)=>btn(t,()=>hub(i),'','aria-pressed="'+(j===i)+'" data-section="'+i+'"')).join('')+'</div></aside><div>'+body+
    '<div class="ph-other">'+btn('Игра на слух · 60 сек',()=>extras('game'))+btn('Карточки с картинками',()=>extras('images'))+btn('Ещё упражнения',()=>extras('old'))+'</div>'+
    '<details><summary>Справочники</summary><p>Для самостоятельного чтения · <a href="https://www.native-english.ru/pronounce" target="_blank" rel="noopener noreferrer">Фонетика на Native English ↗</a></p><p><a href="https://dictionary.cambridge.org/pronunciation/english/" target="_blank" rel="noopener noreferrer">Британское произношение в Cambridge ↗</a></p></details></div></div>'
  })
 }
 function mic(){
  return '<div class="ph-record">'+btn('Записать голос',async b=>{
   stop()
   const feedback=get('.ph-status')
   host.querySelectorAll('audio').forEach(el=>el.pause())
   await record(b,feedback)
   if(b.isConnected)b.classList.toggle('on',b.textContent.includes('Остановить'))
  },'ph-rec')+'<audio controls hidden></audio><p class="ph-sub">Можно повторять вслух без микрофона. Запись для самопроверки исчезнет при выходе.</p></div>'
 }
 const correction=(correct,why)=>'<div role="status" class="ph-answer '+(correct?'yes':'no')+'"><b>'+(correct?'Верно':'Разберём ответ')+'</b><p>'+why+'</p></div>'
 function guide(n){
  const [cat,name,intro,examples,rule,question,options,key,why,say,ref]=lessons[n]
  tabIndex=pages.indexOf(cat);saveCursor('guide',n)
  page(()=>hub(),()=>'<div class="ph-layout"><aside>'+slab('',title(cat,name)+'<p>'+intro+'</p>')+btn('Открыть звук /'+sounds[ref][0]+'/',()=>openSound(ref,0,()=>guide(n)),'ph-jump')+'</aside><div>'+
   slab('Послушай и повтори',examples.map(([id,en,ru])=>wordButton({id,en,ru})).join('')+'<p>'+rule+'</p>')+
   slab('Мини-проверка','<p>'+question+'</p><div class="ph-quiz">'+options.map((t,i)=>btn(t,()=>{
    if(i===key)update('guide'+n,{studied:true})
    get('.ph-quiz').innerHTML=correction(i===key,why)+(i!==key?btn('Попробовать ещё раз',()=>guide(n)):'<h3>Скажи сам</h3><p>'+say+'</p>'+mic()+cta(n<lessons.length-1?'Дальше · '+e(lessons[n+1][1]):'К диалогам',()=>n<lessons.length-1?guide(n+1):hub(7)))
   })).join('')+'</div>')+'</div></div>')
 }
 function story(n){
  const [name,id,question,opts,key,lines,why]=stories[n]
  saveCursor('story',n);tabIndex=7
  page(()=>hub(),()=>'<div class="ph-layout"><aside>'+slab('',title('Диалог '+(n+1)+' из 4',name)+'<p>Сначала прослушай разговор. После ответа откроются текст и построчный перевод.</p>'+
   btn(icon+'Слушать',b=>play(id,b,false,()=>host.querySelectorAll('.ph-quiz button').forEach(x=>x.disabled=false)),'ph-listen')+
   btn('Медленнее',b=>play(id,b,true,()=>host.querySelectorAll('.ph-quiz button').forEach(x=>x.disabled=false))))+'</aside>'+
   slab('На слух','<p>'+question+'</p><div class="ph-quiz">'+opts.map((t,i)=>btn(t,()=>{
    if(i===key)update('story'+n,{studied:true})
    get('.ph-quiz').innerHTML=correction(i===key,why)+lines.map(([en,ru])=>'<p class="ph-script"><b lang="en">'+e(en)+'</b><span>'+e(ru)+'</span></p>').join('')+
    '<p>Снова включи диалог. Ставь на паузу после каждой реплики и повтори с той же интонацией.</p><audio class="ph-replay" controls preload="none" src="./audio/'+id+'.mp3"></audio>'+mic()+btn('Ещё раз на слух',()=>story(n))+cta(n<3?'Следующий диалог':'К диалогам',()=>n<3?story(n+1):hub(7))
    get('.ph-replay').onplay=stop
   },'','disabled')).join('')+'</div>')+'</div>')
 }
 let origin=()=>hub(0)
 function comparisons(i){
  if(i===5)return [[word([8,0]),word([8,1])],[word([8,1]),word([8,3])],[word([8,3]),word([8,0])]]
  return sounds[i][8].map(([row,a,b])=>[word([row,a]),word([row,b])])
 }
 function newRound(){
  if(index===5){
   const tasks=[
    ['Первый','Второй','Первый слог слабый. Голос усиливается во второй части слова.'],
    ['Только второй','Первый и третий','В середине слышен сильный слог. С двух сторон от него гласные слабые.'],
    ['Первый','Второй','В начале короткое слабое звучание, затем голос выделяет второй слог.']
   ]
   quiz=allWords(index).map((clip,i)=>{
    const [a,b,why]=tasks[i],answer=i===1?1:0
    return {clip,pair:[{en:a},{en:b}],why,answer}
   }).sort(()=>Math.random()-.5)
   hits=round=0
   return
  }
  const order=comparisons(index).map(pair=>Math.random()<.5?pair:pair.slice().reverse())
  quiz=order.map(pair=>({pair,answer:Math.random()<.5?0:1})).sort(()=>Math.random()-.5)
  hits=round=0
 }
 function listenRound(){
  const item=quiz[round],box=get('.ph-round')
  if(!box)return
  if(!item){
   const symbol=sounds[index][0]
   const old=read()[symbol]
   const best=Math.max(hits,old?.total===quiz.length?Number(old.correct)||0:0)
   update(symbol,{correct:best,total:quiz.length,lastScore:hits})
   box.innerHTML=title('На слух','Верно '+hits+' из '+quiz.length)+'<p>'+(hits===3?'Теперь произнеси эти слова без подсказки.':'Послушай пары снова, затем попробуй ещё раз.')+'</p>'+
    btn('Ещё три попытки',()=>{newRound();listenRound()})+cta('К устной практике',()=>openSound(index,3,origin))
   return
  }
  const {pair,answer}=item,clip=item.clip||pair[answer]
  const attempt=(b,slow)=>play(clip.id,b,slow,()=>box.querySelectorAll('.ph-options button').forEach(x=>x.disabled=false))
  box.innerHTML=title('Попытка '+(round+1)+' из 3',item.clip?'Где слышен слабый звук /ə/?':'Какое слово прозвучало?')+
   (item.clip?'<p>Дослушай слово. Выбери слабые слоги. Текст и перевод откроются после ответа.</p>':'<p>Дослушай запись. Выбери одно из двух слов. Перевод откроется после ответа.</p>')+
   btn(icon+'Слушать',b=>attempt(b,false),'ph-listen')+btn('Медленнее',b=>attempt(b,true))+
   '<div class="ph-options">'+pair.map((w,j)=>btn('<span lang="'+(item.clip?'ru':'en')+'">'+e(w.en)+'</span>',()=>{
    stop()
    const ok=j===answer
    hits+=Number(ok)
    window.fieldLogAttempt?.({track:'phonetic-round',errorType:'sound',correct:ok,answer:w.en,symbol:sounds[index][0],expected:pair[answer].en})
    box.innerHTML=correction(ok,'Прозвучало <b lang="en">'+e(clip.en)+'</b> — '+e(clip.ru)+'. '+e(item.why||cues[sounds[index][0]][2]))+
     (item.clip?wordButton(clip):pair.map(w=>wordButton(w)).join(''))+cta(round===2?'Результат':'Следующий вопрос',()=>{stop();round++;listenRound()})
   },'','disabled')).join('')+'</div>'
 }
 function openSound(i,step=0,back=()=>hub(0)){
  index=i;origin=back;group=groupNames.indexOf(sounds[i][1])
  const [sym,cat,head,,pose,contrast,kind]=sounds[i],examples=allWords(i),hero=examples[0]
  const [spelling,cue,hint]=cues[sym],letters=spelling.split(' ')
  saveCursor('sound',i,step)
  const rows=()=>examples.map((w,j)=>wordButton(w,letters[j],sym)).join('')
  const ids=examples.map(w=>w.id)
  const more=()=>openSound(i,step+1,back)
  const explain=t=>e(t).replace(/\b[a-zA-Z]{2,}\b/g,m=>{
   const note=gloss[m.toLowerCase()]
   return note?'<b lang="en">'+m+'</b> («'+e(note)+'»)':m
  })
  page(back,()=>{
   const face=step===2?'<section class="ph-feature ph-blind">'+small('На слух')+'<div class="ph-wave" aria-hidden="true">'+[9,15,28,44,21,30,18,8,17,35,26,10].map(v=>'<i style="height:'+v+'px"></i>').join('')+'</div><b>Слушай без подсказки</b></section>':'<section class="ph-feature">'+small(cat+'　·　UK')+'<div class="ph-sound">/'+sym+'/</div><div class="ph-model" lang="en">'+strip(head,letters[0])+'</div><p>'+e(hero.ru)+'</p>'+listen(hero.id,'Слушать слово')+'</section>'
   let content
   if(step===0){
    content=slab('',title('Положение рта',cue)+'<div class="ph-pose"><div class="ph-mouth">'+mouthDrawing(kind)+'</div><p>'+explain(pose)+'</p></div><p>'+e(hint)+'</p><details><summary>Частая ошибка</summary><p>'+explain(contrast)+'</p></details>')+
     slab('Как пишется и звучит','<p>Цветом отмечены буквы и нужный звук в этих словах. В других словах чтение может отличаться.</p>'+rows()+listen(ids,'Три слова подряд')+listen(ids,'Медленнее',true))+cta('Сравнить на слух',more)
   }else if(step===1){
    const pairs=comparisons(i)
    content=slab(i===5?'Слабые слоги':'Сравни слова','<p>'+explain(contrast)+'</p><p>Послушай разницу, затем чередуй слова. В некоторых парах отличаются сразу несколько звуков.</p>'+
     pairs.map(([a,b])=>'<div class="ph-pair"><div>'+wordButton(a,'',sym)+wordButton(b)+'</div>'+listen([a.id,b.id],'Вместе')+'</div>').join(''))+cta('Проверить себя',more)
   }else if(step===2){
    newRound();content='<section class="ph-slab ph-round"></section>'
   }else{
    content=slab('Повтори, затем скажи сам','<p>Прослушай образец. Повтори все три слова, затем произнеси их без подсказки.</p>'+rows()+listen(ids,'Включить образец')+mic()+
     '<p><b>Проверь себя.</b> '+e(hint)+'</p><p>Оцени, получилось ли. Запись не оценивается автоматически.</p>'+cta('Я повторил вслух',()=>{
       update(sym,{spoken:true})
       const complete=done(i)
       if(complete){
        let at=Array.from({length:44},(_,n)=>(i+1+n)%44).find(n=>!done(n))
        if(at!=null)saveCursor('sound',at)
       }
       get('.ph-check').innerHTML=correction(true,complete?'Звук пройден. В таблице отмечено '+count(done)+' из 44.':'Устная попытка отмечена. Для зачёта нужны три верных ответа на слух.')+
        (complete?cta(count(done)===44?'К таблице':'Следующий звук',()=>nextSound(i)):cta('Вернуться к проверке слуха',()=>openSound(i,2,back)))
       get('.ph-check').scrollIntoView({block:'nearest'})
     })+'<div class="ph-check"></div>')
   }
   return '<div class="ph-layout"><aside>'+face+btn('Что означают значки?',()=>guide(3),'ph-jump')+'</aside><div>'+pil(['Разбор','Пары','Слух','Речь'],step,v=>openSound(i,v,back))+content+'</div></div>'
  })
  if(step===2)listenRound()
 }
 const gloss=Object.fromEntries(sounds.flatMap((_,i)=>allWords(i).concat(comparisons(i).flat())).map(w=>[w.en.toLowerCase(),w.ru]))
 Object.assign(gloss,{lot:'участок',finger:'палец',yes:'да',job:'работа',take:'брать',day:'день'})
 host.addEventListener('play',ev=>{if(ev.target.tagName==='AUDIO'){stop();host.querySelectorAll('audio').forEach(el=>{if(el!==ev.target)el.pause()})}},true)
 const refresh=()=>{if(get('.ph-nav')){const y=window.scrollY;hub();window.scrollTo(0,y)}}
 window.addEventListener('phonetic-merged',refresh)
 hub(0)
 return ()=>{disconnected=true;window.removeEventListener('phonetic-merged',refresh);stop();escapeRecording();document.removeEventListener('visibilitychange',pause);window.fieldNavigation('',null)}
}
