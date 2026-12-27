// Start of guided grammar practice
const foundation46=__FOUNDATION__
const shelves46=[
 [1,'Настоящее время'],[10,'Прошедшее время'],[15,'Прошлое и результат сейчас'],[21,'Пассивный залог'],[23,'Формы глагола'],[25,'Будущее'],[29,'Возможность, просьба и обязанность'],[37,'Наличие, время и погода'],[40,'Ответы и отрицание'],[44,'Вопросы'],[50,'Пересказ'],[51,'Как соединять действия'],[55,'Частые глаголы'],[59,'Люди и принадлежность'],[65,'Артикли и существительные'],[74,'Указание и количество'],[85,'Признаки и сравнения'],[93,'Порядок слов'],[97,'Связи между мыслями'],[103,'Предлоги'],[114,'Глаголы с частицами']
]
const basePoint46=()=>Math.min(foundation46.length,Math.max(1,Number(localStorage['field-base46-point'])||1))
const baseMenu46=()=>btn('Повторить тему '+basePoint46(),()=>foundationLesson46(basePoint46()))
const safeStore46=(key,value)=>{try{localStorage.setItem(key,value);window.dispatchEvent(new Event('course-review-change'))}catch{info('Не удалось сохранить результат в браузере.')}}
function foundationMenu46(){
 const done=read('field-base46-check',{})
 render('Основы грамматики',()=>panel('От смысла к своей фразе','<p>115 коротких разборов. Сначала узнай, зачем нужна форма. Сравни два примера и реши задание. Затем напиши фразу по памяти. Исправляй одну трудность за раз.</p>'+baseMenu46()+
 '<p>Воспроизведено по образцу на этом устройстве · '+Object.values(done).filter(x=>x===true).length+' из 115</p>')+
 shelves46.map(([start,name],s)=>{
  const end=(shelves46[s+1]?.[0]||116)-1
  const rows=foundation46.slice(start-1,end)
  return '<details '+(start<=basePoint46()&&basePoint46()<=end?'open':'')+'><summary>'+start+'–'+end+' · '+h(name)+'</summary><div class="recap46">'+
    rows.map((r,j)=>btn((done[start+j]===true?'✓ ':done[start+j]===false?'↻ ':'')+(start+j)+' · '+r[1],()=>foundationLesson46(start+j))).join('')+'</div></details>'
 }).join('')+panel('Практика по уровням','<p>Здесь можно проверить знакомую форму в другой ситуации.</p>'+btn('Упражнения A1–B2.1',()=>guided46()))+
 '<p class="source46">Порядок тем — <a href="https://assets.cambridge.org/97811074/80551/toc/9781107480551_toc.pdf" target="_blank" rel="noopener">Raymond Murphy, Essential Grammar in Use, 4-е издание</a>. Разборы и задания составлены для этого курса. Номера тем и номера основных уроков отличаются.</p>'+btn('К урокам',()=>go(1)),4)
}
function sample46(en,ru,clip){
 return '<div class="language46"><b lang="en">'+h(en)+'</b><span>'+h(ru)+'</span>'+(clip?'<audio aria-label="Послушать пример" preload="none" controls src="./audio/'+clip+'.mp3?v=46"></audio>':'')+'</div>'
}
function foundationLesson46(n){
 if(!Number.isInteger(n)||n<1||n>115)return foundationMenu46()
 safeStore46('field-base46-point',String(n))
 const [link,title,explain,en1,ru1,en2,ru2,stem,meaning,key,miss,reason]=foundation46[n-1]
 const section=shelves46.filter(([start])=>start<=n).at(-1)[1]
 const choices=Math.random()<.5?[key,miss]:[miss,key]
 const recorded=read('field-base46-check',{})
 const done=ok=>{recorded[n]=ok;safeStore46('field-base46-check',JSON.stringify(recorded))}
 const adjacent=()=>n<115?btn('Дальше · '+foundation46[n][1],()=>foundationLesson46(n+1),true):btn('К результатам',foundationMenu46,true)
 const ask=()=>{
  const area=q('.apply46')
  area.innerHTML='<h3>Выбери пропущенную часть</h3>'+sample46(stem,meaning)+
   '<div class="answers46">'+choices.map(x=>btn(x,()=>answer(x))).join('')+'</div><div class="answer46" role="status"></div>'
 }
 function answer(x){
  const area=q('.apply46'),note=q('.answer46')
  if(!area||!note||note.dataset.answered)return
  const ok=x===key
  if(!ok)done(false)
  note.className='answer46 '+(ok?'good46':'wrong46')
  note.innerHTML='<strong>'+(ok?'Верно. Теперь попробуй без образца.':'Пока неверно. Выбери ещё раз.')+'</strong><p>'+h(reason)+'</p>'+(ok?btn('Написать по памяти',recall,true):'')
  if(ok){note.dataset.answered='1';area.querySelectorAll('.answers46 button').forEach(b=>b.disabled=true)}
  note.scrollIntoView({block:'nearest'})
 }
 function recall(){
  el.querySelectorAll('audio').forEach(a=>a.pause())
  q('.explain46').hidden=true
  const area=q('.apply46')
  const target=en1.replace(/ → /g,' ').replace(/ — /g,' ')
  const norm=x=>x.toLowerCase().trim().replace(/[‘’]/g,"'").replace(/[.!?.,…]/g,' ').replace(/\s+/g,' ').trim()
  const words=en1.match(/[a-zA-Z’']+/g)||[]
  area.innerHTML='<h3>Восстанови первый пример</h3><p>Напиши по памяти именно первую английскую строку, которую ты видел. В этом упражнении проверяем совпадение с образцом. Если в нём было две фразы, напиши обе по порядку.</p><div class="language46">'+h(n===1?'Я дома.':ru1)+'</div><label>Твой ответ · '+words.length+' сл.<textarea rows="2" lang="en" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></label>'+
    '<div class="checkrow46">'+btn('Проверить',check,true)+btn('Вернуть объяснение',()=>foundationLesson46(n))+'</div><div class="answer46" role="status"></div>'
  const field=area.querySelector('textarea'),note=area.querySelector('.answer46')
  function check(){
    const typed=norm(field.value)
    if(!typed){note.textContent='Сначала напиши фразу.';return}
    const ok=typed===norm(target)
    done(ok)
    const expected=norm(target).split(' '),given=typed.split(' ')
    const pos=expected.findIndex((w,k)=>w!==given[k])
    note.className='answer46 '+(ok?'good46':'wrong46')
    note.innerHTML=ok?'<strong>Совпало с образцом</strong>'+sample46(en1,ru1)+'<p>Теперь замени одну деталь и произнеси собственный вариант. Эта часть для самопроверки.</p>'+adjacent():
      '<strong>Пока не совпало с образцом</strong><p>'+(pos===-1?'В конце есть лишние слова.':'Сверь слово № '+(pos+1)+'.')+' Другой перевод может быть верным по смыслу.</p><details><summary>Посмотреть образец</summary>'+sample46(en1,ru1)+'</details>'
    note.scrollIntoView({block:'nearest'})
  }
  field.oninput=()=>{note.replaceChildren();note.className='answer46'}
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();check()}}
  field.focus()
 }
 render(title,()=>'<div class="levelnav46">'+btn('‹ Все темы',foundationMenu46)+'<b>'+n+' из 115</b></div>'+
  '<div class="explain46">'+panel(section,(n===1?'<p>'+h(explain.split(' С I ')[0])+'</p><div class="forms-grid46"><b>I</b><span>я</span><strong>am</strong><b>he, she, it</b><span>он, она, оно или одно имя</span><strong>is</strong><b>you, we, they</b><span>ты, вы, мы, они</span><strong>are</strong></div><p>При переводе сама связка обычно исчезает. В английском предложении она остаётся.</p>':'<p>'+h(explain)+'</p>')+sample46(en1,ru1,'base-'+n+'-0')+sample46(en2,ru2,'base-'+n+'-1'))+'</div>'+
  '<section class="sheet apply46"></section><div class="levelnav46">'+(n>1?btn('‹ Назад',()=>foundationLesson46(n-1)):'')+(n<115?btn('Пропустить',()=>foundationLesson46(n+1)):'')+'</div>'+
  '<details><summary>Связанный урок и источник</summary><p>В основном курсе этот разбор входит в раздел «Основа и слова» урока '+link+'.</p>'+btn('Открыть урок '+link,()=>lesson(+link,2))+'<p>Тема '+n+' по оглавлению Essential Grammar in Use, четвёртое издание. Примеры и упражнения курса авторские. Озвучка Piper Cori.</p></details>',4)
 ask()
}
el.addEventListener('play',e=>{if(e.target.closest('.language46'))el.querySelectorAll('audio').forEach(a=>{if(a!==e.target)a.pause()})},true)
