function fieldDesktop(api){
const wide=matchMedia('(min-width:1000px)'),L=schoolLedger,db=L.db
const root=document.querySelector('#school')
const rail=document.createElement('aside')
rail.id='rail'
document.body.append(rail)
const paths=['M3 11 12 3l9 8v10h-6v-7H9v7H3Z','M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15','M6 4v16l14-8Z','M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4','M5 5h16v16H5ZM2 17V2h15M9 10h8m-8 5h5','M3 19 18 4l2 2L5 21H3ZM4 4l5 5m6 6 6 6','M4 20v-6m7 6V5m7 15V9','M20 9A8 8 0 0 0 5 7L3 9m0-5v5h5m-4 6a8 8 0 0 0 15 2l2-2m0 5v-5h-5']
const icon=i=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'
const menu=['Сегодня','Все уроки','Практика','Фонетика','Словарь','Дуэль слов','Прогресс','Аккаунт']
rail.innerHTML='<div class="wordmark"><b>↗</b>ПОЛЕВОЙ<br>АНГЛИЙСКИЙ</div>'+menu.map((t,i)=>(i===0?'<small>Обучение</small>':i===3?'<small>Тренажёры</small>':i===6?'<small>Личный раздел</small>':'')+'<button>'+icon(i)+t+'</button>').join('')+'<div class="footmark">FIELD ENGLISH　/　70</div>'
rail.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{api.route(i);select(i)})
function select(i){rail.querySelectorAll('button').forEach((b,n)=>b.classList.toggle('chosen',n===i))}
const names=['Коротко','Зачем','Слова урока','Теория','На слух','Практика','Письмо и речь','Ошибки и итог']
const pic=`<svg class="scenery" viewBox="0 0 460 260" aria-hidden="true">
<defs><pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#ffffec" opacity=".24"/></pattern></defs>
<path fill="url(#dots)" d="M0 0H460V260H0Z"/><circle fill="#ffc354" cx="306" cy="103" r="65"/>
<path fill="#458777" d="M0 225 164 96l35 25 36-24 70 55L457 50l5 220H0Z"/>
<path fill="#a2c6a5" d="m99 147 65-51 35 25-35-9-17 19-9-5Z"/>
<path fill="#246055" d="M0 260 155 150l40 23 51-32 58 16 80-50 80 37v120Z"/>
<path fill="#0c302c" d="m0 260 174-72 60 17 70-32 44 12 112-45v120Z"/>
<path stroke="#ffcf72" stroke-width="3" stroke-dasharray="6 6" fill="none" d="M140 260Q144 232 234 224T302 197T359 164L383 112"/>
<circle cx="383" cy="112" r="6" fill="#ffc354"/><path stroke="#fff4dd" stroke-width="2" d="M383 105V55"/><path fill="#ffbe40" d="M384 55h37l-11 10 11 10h-37Z"/></svg>`
function home(){
const n=api.pos(),j=api.point().block||0,ms=L.sum(L.day()),target=api.blocks().reduce((a,v)=>a+v[2],0)
const pct=Math.min(100,Math.round(ms/600/target))
const stage=n<28?1:n<53?2:3
const rows=api.blocks().map(([id,t,m])=>[id,t,m,db.done[L.day()+'-'+id]])
const chart=Array.from({length:7},(_,i)=>{const a=L.add(L.week(Date.now()),i),min=Math.floor(L.sum(a,L.add(a,1))/60000);return '<div><b style="height:'+Math.max(4,Math.min(100,min*100/Math.max(1,target)))+'%" title="'+min+' мин"></b><span>'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]+'</span></div>'}).join('')
api.render('Сегодня',()=>`<div class="dash"><section class="trail">${pic}<small>ЭТАП 0${stage}　 /　 УРОК ${String(n).padStart(2,'0')} ИЗ 70</small><h2>${syllabus[n-1][1]}</h2><p>${syllabus[n-1][2]}</p>${api.baseMenu46()}${api.button(localStorage.fullCoursePoint?'Продолжить':'Начать урок',()=>api.lesson(n,j),true)}<span>${j+1} из 8 · ${names[j]}</span></section>
<section class="sheet todaygoal"><h3>Цель на сегодня</h3><div class="donut" style="--pct:${pct}%"><strong>${pct}%</strong></div><b>${Math.floor(ms/60000)} из ${target} мин</b>${api.button('Изменить план',api.settings)}</section>
<section class="sheet agenda"><h3>План занятий</h3>${rows.map(([id,t,m,done])=>api.button((done?'✓':id)+'　　 '+t+'　 ·　 '+m+' мин',()=>api.start(id,m))).join('')}${api.button('Есть несколько минут?',api.short)}</section>
<section class="sheet"><h3>Эта неделя</h3><b>${L.format(L.sum(L.week(Date.now())))}</b> из 12 ч<div class="bars">${chart}</div>${api.button('Моя статистика',()=>api.route(6))}</section>
<section class="sheet fast"><h3>Быстрая практика</h3>${api.button('Слова · '+api.repeat(),api.review)}${api.button('Аудирование',()=>api.lesson(n,4))}${api.button('Фонетика · 44 звука',()=>api.route(3))}${api.button('Задача дня',api.mission)}</section></div>`)
}
function reader(frame){
const doc=frame.contentDocument
if(!doc?.querySelector('#lesson'))return
const style=doc.createElement('style')
style.textContent='@media(min-width:560px){body{max-width:100%!important;padding:25px 32px 60px!important;font:18px/1.65 system-ui!important}header{position:static!important}header>b{display:none}header h1{font-size:34px!important;letter-spacing:-1px}h2{font-size:26px}main{max-width:850px;margin:auto}audio{max-width:480px}select,button{cursor:pointer}p,li{max-width:76ch}}'
doc.head.append(style)
}
function update(frame,n,j){
if(!wide.matches)return
let side=root.querySelector('.lessonTools')
if(!side){side=document.createElement('aside');side.className='lessonTools';root.append(side)}
const doc=frame.contentDocument
if(!doc)return
const key='field-note-'+n
side.innerHTML='<small>УРОК '+n+'　/　70</small><h3>Содержание</h3>'+names.map((name,i)=>'<button class="'+(i===j?'here':'')+'">'+(i+1)+'　'+name+'</button>').join('')+'<details><summary>Слова и аудио</summary><div></div></details><label>Мои заметки<textarea rows="4" placeholder="Фраза или вопрос…"></textarea></label><small>Заметки только на этом устройстве</small>'
side.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{const s=doc.querySelector('#section');s.value=i;s.dispatchEvent(new Event('change'))})
const ta=side.querySelector('textarea');ta.value=localStorage.getItem(key)||'';ta.oninput=()=>localStorage.setItem(key,ta.value)
const details=side.querySelector('details')
details.ontoggle=async()=>{if(!details.open||details.querySelector('button'))return
const box=details.querySelector('div')
try{const unit=await (await fetch('./units/'+n+'.json')).json()
for(const x of unit.phrases){const b=document.createElement('button');b.textContent='▷ '+x.en+' · '+x.ru;b.onclick=()=>{let a=box.querySelector('audio');if(!a){a=document.createElement('audio');a.controls=true;box.prepend(a)}a.src='./audio/'+x.audioId+'.mp3';a.play()};box.append(b)}}catch{box.textContent='Нет связи. Закрой и открой список ещё раз.'}}
}
wide.onchange=()=>{if(root.classList.contains('reader')){const p=api.point();update(root.querySelector('iframe'),p.lesson,p.block)}else if(root.querySelector('.dash')||root.querySelector('.statusline'))api.route(0)}
return {wide,home,reader,update,select}
}
