(()=>{
const L=schoolLedger,{db,save,read,sum,format,tracks,day,week,add,plan}=L,S=stages
const el=document.createElement('section')
el.id='school';document.querySelector('main').append(el)
const head=document.querySelector('main>header'),sosBtn=document.querySelector('#sos-open')
head.insertBefore(sosBtn,document.querySelector('#theme'))
const accountOpen=document.createElement('button')
accountOpen.id='account-open';accountOpen.type='button'
accountOpen.textContent=localStorage.linkCode?'Профиль':'Войти'
accountOpen.onclick=()=>devices()
head.insertBefore(accountOpen,sosBtn)
const nav=[...document.querySelectorAll('body>nav button')]
const titles=['Сегодня','Курс','Практика','Прогресс']
let active=0,cleanup=()=>{},actions=[],screen=null
const h=x=>String(x??'').replace(/[<>"'&]/g,c=>'&#'+c.charCodeAt(0)+';')
const dt=t=>new Date(t).toLocaleDateString('ru-RU')
const nowWeek=()=>week(Date.now())
const q=s=>el.querySelector(s)
const btn=(label,fn,main=false)=>`<button type="button" class="${main?'go':''}" data-action="${actions.push(fn)-1}">${h(label)}</button>`
const panel=(title,body)=>`<section class="sheet"><h3>${h(title)}</h3>${body}</section>`
const options=(items,selected)=>items.map(x=>`<option ${x===selected?'selected':''}>${h(x)}</option>`).join('')
const pick=(label,id,items,current)=>`<label>${h(label)}<select id="${id}">${options(items,current)}</select></label>`
const input=(label,id,value='',type='text',props='')=>`<label>${h(label)}<input type="${type}" id="${id}" value="${h(value)}" ${props}></label>`
const area=(label,id,value='')=>`<label>${h(label)}<textarea id="${id}" rows="3">${h(value)}</textarea></label>`
const audio=id=>`<audio controls preload="none" src="./audio/${id}.mp3"></audio>`
function info(msg){q('#notice').textContent=msg;q('#notice').scrollIntoView({block:'nearest'})}
function reset(){
 cleanup();cleanup=()=>{};actions=[];S.release();stopAudio();escapeRecording();routeBar('',null)
 document.querySelectorAll('main>section').forEach(x=>x.hidden=true)
 document.querySelectorAll('audio').forEach(a=>a.pause())
 nav.forEach((b,i)=>i===active?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
 L.scope(null);window.scrollTo(0,0)
}
function render(title,body,track=null){
 reset();screen=title;el.hidden=false
 el.innerHTML=`<div class="kicker">${h(titles[active])}　·　${db.stage?'Этап '+db.stage:'Свободный доступ'}</div><h1>${h(title)}</h1>${body()}<p id="notice" role="status"></p>`
 L.scope(track,title)
}
el.onclick=async e=>{const b=e.target.closest('[data-action]');if(!b)return;try{await actions[b.dataset.action]()}catch(err){info(err.message)}}
const taskNames=['Заказ в кафе','Звонок по записи','Продиктовать данные','Объяснить проблему врачу','Спросить дорогу']
const diagTexts=['EF SET · 50 мин','Чтение · 15 мин','Письмо · 15 мин','Слух · 20 мин','Речь · 20 мин']
function diagnostic(i=0){
 if(db.stage!==0)return progressView()
 let d=db.diagnostic
 const fields=['ef','reading','writing','ear','speech'],k=fields[i],skill=S.skills[i-1]
 render('Диагностика',()=>panel(diagTexts[i],[
 '<p>Заложи два часа на пять шагов. Выбери тест на 50 минут. Затем вернись сюда и введи результат.</p><a href="https://www.efset.org/ef-set-50/" target="_blank" rel="noopener">Открыть EF SET</a>',
 '<p lang="en">My name is Sam. I work with reports. I study English at home.</p><p>Прочитай вслух. Что изучает человек и где?</p>',
 '<p>Напиши по-английски одну фразу о своём занятии. Если пока не получается, так и напиши по-русски.</p>',
 '<p>Дослушай запись. Сколько минут назвали? Введи число.</p>'+audio('05-listen-1'),
 '<p>Представься и скажи, чем занимаешься. Не называй личных данных. Сохрани короткую запись для сравнения через месяц.</p>'+S.widget+(d.voice?'<small>Запись уже есть</small>':'')
 ][i]+(i===4?'':input(['Результат EF SET','Ответ по-русски','Моя фраза','Минуты'][i],k,d[k]))+
 (skill?pick('Самооценка · '+skill,'level',['','Пока не получается','С подсказкой','Самостоятельно'],d[skill]):'')+
 btn(i===4?'Сохранить стартовый уровень':'Дальше',()=>{
 if(i!==4)d[k]=q('#'+k).value.trim()
 if(skill)d[skill]=q('#level').value
 if(i===3&&(!d.listened||!d[k]))return info('Дослушай запись и напиши ответ.')
 if(i!==4&&!d[k]||skill&&!d[skill])return info('Заполни ответ и самооценку.')
 if(i===4&&!d.voice)return info('Добавь голосовую запись.')
 if(i===3&&!d.checked){d.checked=true;save();return info('Thirteen minutes — тринадцать минут. На конце thirteen слышно «н». Проверь самооценку и нажми «Дальше».')}
 d.step=Math.min(i+1,4);save()
 if(i<4)diagnostic(i+1);else if(S.diagnostic(d))progressView();else info('Проверь ответы предыдущих шагов.')
 },true)+(i?btn('Предыдущий шаг',()=>diagnostic(i-1)):'')),[7,5,6,1,2][i])
 if(i===3)q('audio').onended=()=>{d.listened=true;save()}
 if(i===4)S.connect(el,id=>{d.voice=id;save()})
}
function checkpoint(){
 const n=db.stage
 if(!n)return diagnostic(db.diagnostic.step||0)
 if(db.complete)return progressView()
 let voice='',criteria=S.criteria[n],fails=db.tests.filter(x=>x.stage===n&&!x.pass)
 render('Проверка этапа '+n,()=>panel(S.names[n],[
 '', 'Проверь пять задач в реальной ситуации. Затем прослушай разговор, назови подтверждённое время встречи и запиши голосом свой ответ.',
 'Запиши рассказ о своей неделе на три минуты. Посмотри знакомое видео без субтитров 2–3 минуты, запиши суть и письмо другу на 5–6 предложений.',
 'Проведи тренировочное интервью о работе на английском с партнёром. Прослушай рабочий созвон, прочитай фрагмент документации и запиши пересказ без личных данных.'
 ][n]+(n===1?audio('06-listen-8'):'')+criteria.map((x,i)=>`<label class="tick"><input type="checkbox" ${n===1&&i<5?'disabled '+(db.tasks[i]?.status==='Получилось'?'checked':''):''}>${h(x)}</label>`).join('')+S.widget+
 area('Ответ и комментарий','notes')+pick('Слабое место','weak',tracks)+
 btn('Завершить проверку',async()=>{
 const checks=[...el.querySelectorAll('.tick input')].map(x=>x.checked),note=q('#notes').value.trim()
 if(!note||!voice)return info('Для проверки нужны ответ и запись голоса.')
 if(n===1&&!heard)return info('Сначала дослушай диалог.')
 if(n>1){let rec=await fieldVoice.read(voice);if(rec.ms<(n===2?180:1200)*1000)return info('Запиши ответ нужной длительности через микрофон.')}
 if(n===2&&!/[.!?]/.test(note))return info('Добавь письмо в поле ответа.')
 const passed=S.finish(n,checks,voice,note,q('#weak').value)
 progressView();info((passed?'Пройдено. ':'Пока не пройдено. ')+(n===1?'Встреча во вторник в три. Отчёт к понедельнику.':'Результат по самооценке сохранён.'))
 },true)+(n===1?btn('К пяти задачам',missions):'')),7)
 let heard=false;if(n===1)q('audio').onended=()=>heard=true
 S.connect(el,id=>voice=id)
}
function history(){
 const fails=db.tests.filter(t=>t.stage===db.stage&&!t.pass)
 return panel('Проверки', (fails.length>=2&&!db.complete?`<p>Перед новой попыткой выдели 10–15 ч на трек «${h(fails.at(-1).weak)}». Вернись к проверке позже.</p>`:'')+db.tests.slice(-6).reverse().map(t=>`<p>${dt(t.at)} · этап ${t.stage} · ${t.pass?'Пройдено':'Повторить'}<br>${h(t.note)}</p>`).join('')+(!db.complete?btn('Пройти проверку',checkpoint):'Все этапы пройдены'))
}
const topics=[
 ['Врач и аптека',12,13,'Запишись на приём, повтори предложенный час и спроси, где клиника.','В роли покупателя попроси объяснить слово на упаковке, затем попроси написать его.'],
 ['Жильё',14,15,'На просмотре уточни цену, оплату отопления и день въезда.','Сообщи владельцу о протечке и согласуй визит мастера.'],
 ['Банк и документы',16,17,'В отделении объясни, что не работает карта. Спроси о замене без настоящих реквизитов.','Уточни, какие поля обязательны, и попроси показать место подписи.'],
 ['Школа и садик',18,19,'Узнай про место для ребёнка и время занятий.','Сообщи об отсутствии без личных подробностей. Договорись о следующем звонке.'],
 ['Соседи и общение',20,20,'Познакомься у лифта и задай встречный вопрос.','Обсуди погоду, выходные и попрощайся.'],
 ['Транспорт',11,11,'Попроси билет и узнай платформу.','Уточни задержку и место пересадки.']
]
const basic=[
 [8,'Сделай заказ, уточни размер и скажи, где будешь есть.'],
 [12,'Позвони по поводу записи. Уточни день и час, затем повтори их собеседнику.'],
 [7,'Назови имя по буквам, продиктуй учебный адрес team@example.com и три цифры. Сверь запись с партнёром.'],
 [13,'Объясни простую проблему собеседнику в роли фармацевта. Попроси пояснить надпись.'],
 [10,'Спроси путь к станции. Проверь один поворот и конечный ориентир.']
]
function cards(i){
 if(i<5)return lifeBank[basic[i][0]]
 const [,a,b]=topics[i-5]
 return [...lifeBank[a].slice(0,5),...lifeBank[b].slice(a===b?5:0,a===b?10:5)]
}
const taskTitle=i=>i<5?taskNames[i]:topics[i-5][0]
function missions(){
 render('Боевые задачи',()=>panel('Этап 1 · '+S.tasksDone()+' из 5',basic.map((_,i)=>btn(taskTitle(i)+' · '+(db.tasks[i]?.status||'Попробовать'),()=>mission(i))).join(''))+lifeLinks())
}
function lifeLinks(){return panel('Жизнь в стране',topics.map(([title],i)=>btn(title,()=>mission(i+5))).join(''))}
function mission(i){
 const t=db.tasks[i]||{},phrases=cards(i)
 const scenario=i<5?basic[i][1]:topics[i-5][3]
 let voice=t.voice
 render(taskTitle(i),()=>panel('Подготовка',`<p>${h(scenario)}</p>`+btn('Добавить 10 фраз в карточки',()=>{
 phrases.forEach(x=>fieldReview.enqueue(x));info('Фразы добавлены. Открой «Практика» и выбери карточки.')
 })+phrases.map(x=>`<div class="phrase"><b lang="en">${h(x.word)}</b><br>${h(x.ru)}${audio(x.audio)}</div>`).join(''))+
 panel('Попробуй вслух',`<p>1. ${h(scenario)}</p><p>2. ${h(i<5?'Поменяйтесь ролями. Пусть партнёр изменит одну деталь. Переспроси и повтори исправление.':topics[i-5][4])}</p>`)+
 panel('Задача вне приложения','<p>Сделай первую сцену с собеседником без открытого текста. Отметь результат. Записывай только свою речь.</p>'+pick('Как получилось','status',['Ещё не пробовал','Получилось','С помощью','Не получилось'],t.status)+area('Что было трудно','note',t.note)+S.widget+
 btn('Сохранить результат',()=>{
 const entry={id:i,topic:taskTitle(i),status:q('#status').value,note:q('#note').value,voice,at:Date.now()}
 db.tasks[i]=entry;(db.fieldHistory??=[]).push(entry);save();missions();info('Результат сохранён.')
 },true)),2)
 S.connect(el,id=>voice=id)
}
const extraSOS=[['90-help','Please help me.','Помогите мне, пожалуйста.'],['90-ambulance','Please call an ambulance.','Вызовите скорую помощь, пожалуйста.'],['90-emergency','This is an emergency.','Это экстренная ситуация.'],['90-address','Can you tell me the address?','Можете назвать адрес?'],...[lifeBank[12][0],lifeBank[12][5],lifeBank[13][1],lifeBank[13][9]].map(x=>[x.audio,x.word,x.ru])]
extraSOS.forEach(([id,en,ru],i)=>{
 const num=window.fieldSOS.length+1
 window.fieldSOS.push([i<4?'Срочная помощь':i<6?'Врач':'Аптека',en,ru])
 files.add('sos-'+num)
})
Object.values(lifeBank).flat().forEach(x=>files.add(x.audio))
function repeatCount(){
 const r=fieldReview.get()
 return fieldReview.queue(r,fieldReview.catalog(r)).length
}
const attempts=()=>read('fullAttempts',[])
const errors=()=>fieldErrors.report(read('field-journal-v1',[])).errors.filter(e=>e.time>=nowWeek())
function tutorText(){
 const r=fieldReview.get()
 return ['# Личный журнал английского','## Продолжить отсюда','Следующий вопрос: '+db.next,'Этап: '+S.names[db.stage],'## Входная диагностика',db.diagnostic.ef||'Нет результата','## Дневник',...tracks.map((t,i)=>t+' · '+format(sum(nowWeek(),Infinity,i))), 'Последние попытки:',...attempts().slice(-5).map(a=>dt(a.at)+' '+a.id+' '+(a.correct===null?'самопроверка':a.correct?'верно':'ошибка')),'Ошибки недели: '+errors().slice(0,8).map(e=>e.typeName+' '+(e.payload.id||'')).join(', '),'## Повторения',...db.reminders.map(x=>'Повторить: '+x),...fieldReview.queue(r,fieldReview.catalog(r)).slice(0,6).map(x=>'Повторить: '+x.word)].join('\n')
}
function tutor(){
 render('Репетитор',()=>panel('Перед занятием',area('Проверь перед отправкой','out',tutorText())+btn('Скопировать для репетитора',async()=>{
 try{await navigator.clipboard.writeText(q('#out').value);info('Скопировано. Вставь текст в чат.')}catch{q('#out').select();document.execCommand('copy');info('Текст выделен для копирования.')}
 },true))+panel('После занятия',area('Вставь строки «Следующий вопрос: …» и «Повторить: …». Для карточки используй «Повторить: слово — перевод».','in')+btn('Вставить итог репетитора',()=>{
 const rows=q('#in').value.split(/\n/).map(x=>x.replace(/^[-*\s]+/,'').trim())
 const next=rows.find(x=>/^Следующий вопрос:\s*\S/i.test(x)),rep=rows.filter(x=>/^Повторить:\s*\S/i.test(x)).map(x=>x.split(':').slice(1).join(':').trim())
 if(!next&&!rep.length)return info('Не нашёл указанных полей. Проверь названия строк.')
 if(next)db.next=next.slice(next.indexOf(':')+1).trim()
 if(rep.length){db.reminders=rep;rep.forEach(x=>{const [w,r]=x.split(/\s+—\s+/);if(w&&r)newCard(w,r)})}
 save();tutor();info('Итог сохранён.')
 })))
}
function newCard(word,ru){
 const ref=fieldReview.catalog().find(x=>x.word?.toLowerCase()===word.toLowerCase())
 fieldReview.enqueue(ref||{id:'custom-'+word.toLowerCase(),word,ru,audio:''})
}
function weekNumber(){return Math.max(1,1+Math.round((nowWeek()-week(db.created))/604800000))}
const dayIndex=()=>new Date().getDay()
function blocks(){
 const m=db.settings.minutes
 if(dayIndex()===6)return [['A','Разговор',60],['B','Боевая задача',30]]
 if(dayIndex()===0)return [['A','Итоги недели',30]]
 return [['A','Урок и речь',Math.round(m/2)],['B','Слова и повтор',Math.round(m/6)],['C','Слух',m-Math.round(m/2)-Math.round(m/6)]]
}
const point=()=>read('fullCoursePoint',{lesson:1,block:0})
const position=()=>Math.max(1,Math.min(70,Number(point().lesson)||1))
const elapsed=b=>sum(day(),add(day(),1),null,b.id)
function startBlock(id,mins,short=false){
 L.flush();const name=short?'N'+Date.now():id
 db.active={id:name,kind:id,date:day(),target:mins*60000,short}
 save()
 if(!short&&dayIndex()===0)return weekly()
 if(!short&&dayIndex()===6)return id==='A'?meeting():mission((weekNumber()-1)%5)
 if(id==='B')return review()
 lesson(position(),id==='C'?4:short?3:point().block)
}
const timer=document.createElement('div')
timer.id='block-clock';head.after(timer)
function clock(){
 const b=db.active
 timer.hidden=!b||b.date!==day()
 if(timer.hidden)return
 L.flush()
 const ms=elapsed(b),seconds=Math.ceil(Math.max(0,b.target-ms)/1000)
 if(timer.querySelector('b')){timer.querySelector('b').textContent=(b.short?'Мини':b.kind)+' · '+(seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Время вышло');return}
 timer.innerHTML=`<b>${b.short?'Мини':b.kind} · ${seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Время вышло'}</b><button id="block-pause">Пауза</button><button id="block-end">Завершить</button>`
 timer.querySelector('#block-pause').onclick=()=>{L.flush();db.active=null;save();go(0)}
 timer.querySelector('#block-end').onclick=()=>{L.flush();db.done[day()+'-'+b.id]=true;db.active=null;save();go(0)}
}
setInterval(clock,1000)
function home(){
 if(desk.wide.matches)return desk.home()
 let list=blocks(),first=list.find(([id])=>!db.done[day()+'-'+id]),lessonName=syllabus[position()-1][1],i=(weekNumber()-1)%5
 render('Сегодня',()=>`<p class="statusline">Неделя ${weekNumber()} · сегодня ${format(sum(day()))} из ${list.reduce((v,t)=>v+t[2],0)} мин<br>За неделю ${format(sum(nowWeek()))} из 12 ч</p>`+
 '<section class="focus">'+(first?`<small>БЛОК ${first[0]} · ${first[1]}</small><h2>${h(dayIndex()%6===0?first[1]:first[0]==='B'?'Вспомни слова':lessonName)}</h2>`+btn('Начать · '+first[2]+' мин',()=>startBlock(first[0],first[2]),true):'<h2>План выполнен</h2>'+btn('Посмотреть итоги',weekly,true))+'</section>'+
 panel('Мой день',list.map(([id,name,m])=>btn(id+' · '+name+'　'+Math.floor(sum(day(),Infinity,null,id)/60000)+' / '+m+' мин'+(db.done[day()+'-'+id]?' ✓':''),()=>startBlock(id,m))).join('')+btn('Есть несколько минут',shortBlock))+
 panel((dayIndex()===6?'Сегодня · ':'')+'Боевая задача',btn(taskTitle(i)+' · '+(db.tasks[i]?.status||'Попробовать'),()=>mission(i)))+
 panel('Повторения',btn('Карточки · '+repeatCount(),review)+db.reminders.map(h).join(' · '))+
 btn('Фонетика · 44 звука',()=>phonics(()=>go(0)))+btn('Открыть урок '+position()+' · '+lessonName,()=>lesson(position(),point().block)))
}
function shortBlock(){render('Есть N минут',()=>panel('Один блок',input('Сколько минут?','mins',10,'number','min="1" max="120"')+pick('Занятие','kind',['Теория','Карточки','Слух'])+btn('Начать',()=>{
 const m=+q('#mins').value;if(!Number.isInteger(m)||m<1||m>120)return info('Введи от 1 до 120 минут.')
 startBlock('ABC'[q('#kind').selectedIndex],m,true)
},true)))}
function lesson(num,block=0){
 render('Урок '+String(num).padStart(2,'0'),()=>'<div class="reader-nav">'+btn('Назад',()=>go(active))+btn('Фонетика',()=>{
  const p=point(),origin=active
  phonics(()=>{active=origin;desk.select([0,1,2,6][origin]);lesson(p.lesson,p.block)})
 })+btn(localStorage.linkCode?'Аккаунт · '+(localStorage.accountLabel||'Ученик'):'Войти',devices)+'</div><iframe title="Урок"></iframe>')
 el.classList.add('reader');clock()
 const f=q('iframe')
 f.onload=()=>{desk.reader(f);L.bind(f.contentDocument);f.contentWindow.addEventListener('pagehide',()=>L.flush())}
 f.srcdoc="<!doctype html><html lang=\"ru\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Полевой английский · 01–70</title>\n<style>\n*{box-sizing:border-box}body{margin:0;background:#f6f2e8;color:#183631;font:17px/1.55 system-ui}main,header{max-width:780px;padding:18px;margin:auto}header{background:#113831;color:white;border-radius:0 0 24px 24px}h1,h2,h3{line-height:1.18}h1{font-size:clamp(28px,6vw,42px)}button,select,input,textarea{font:inherit;border:1px solid #bac9bf;border-radius:12px;padding:12px;max-width:100%;margin:4px 0;color:inherit;background:white}select,input,textarea{width:100%;color:#183631}button{cursor:pointer;background:#ffca56;border:none;color:#183631;font-weight:650}article,details{padding:16px;background:#fffdf7;margin:12px 0;border-radius:18px;border:1px solid #dedacc}summary{cursor:pointer}audio{display:block;width:100%;margin:10px 0}article p:first-child{margin-top:0}table{display:block;overflow:auto;background:white;border-radius:12px}td,th{padding:8px;min-width:100px;border-bottom:1px solid #ddd}td audio{width:245px}main{overflow-wrap:anywhere}nav{display:flex;justify-content:space-between;gap:6px;margin-top:24px}small{color:#547069}aside{background:#e5efdf;padding:14px;border-radius:14px}a{color:#155751}header select{background:#eff4ed}button:disabled{background:#ddd}\npre{padding:14px;border-radius:12px;background:#13352f;color:#faf3de;max-width:100%;overflow:auto;line-height:1.55;font-size:15px}pre code{font:inherit}</style>\n<header><b>ПОЛЕВОЙ АНГЛИЙСКИЙ　 /　01–70</b><h1></h1><select aria-label=\"Урок\" id=\"lesson\"></select><select aria-label=\"Блок\" id=\"section\"></select></header><main></main><footer style=\"text-align:center;padding:16px\"><small>Британская озвучка · с 07 · Piper Alba · <a href=\"https://datashare.ed.ac.uk/handle/10283/3270\">University of Edinburgh</a> · CC BY 4.0 · синтез и изменение темпа</small></footer>\n<script>\nconst data=[{\"week\":1,\"titleRu\":\"Звуки и чтение\"},{\"week\":2,\"titleRu\":\"Как представиться\"},{\"week\":3,\"titleRu\":\"Что я делаю\"},{\"week\":4,\"titleRu\":\"Как задавать вопросы\"},{\"week\":5,\"titleRu\":\"Числа и время\"},{\"week\":6,\"titleRu\":\"Дни и сроки\"},{\"week\":7,\"titleRu\":\"Продиктовать данные\"},{\"week\":8,\"titleRu\":\"Магазин и кафе\"},{\"week\":9,\"titleRu\":\"Оплата и возврат\"},{\"week\":10,\"titleRu\":\"Дорога\"},{\"week\":11,\"titleRu\":\"Транспорт\"},{\"week\":12,\"titleRu\":\"Врач: запись и симптомы\"},{\"week\":13,\"titleRu\":\"Аптека\"},{\"week\":14,\"titleRu\":\"Жильё: поиск\"},{\"week\":15,\"titleRu\":\"Жильё: поломки\"},{\"week\":16,\"titleRu\":\"Банк: счёт и карта\"},{\"week\":17,\"titleRu\":\"Документы и анкеты\"},{\"week\":18,\"titleRu\":\"Школа и садик: запись\"},{\"week\":19,\"titleRu\":\"Школа и садик: болезнь\"},{\"week\":20,\"titleRu\":\"Соседи и small talk\"},{\"week\":21,\"titleRu\":\"Семья и дом\"},{\"week\":22,\"titleRu\":\"Игры с дочкой\"},{\"week\":23,\"titleRu\":\"Прошлое: что случилось\"},{\"week\":24,\"titleRu\":\"Прошлое: неправильные глаголы\"},{\"week\":25,\"titleRu\":\"Планы\"},{\"week\":26,\"titleRu\":\"Просьбы и вежливость\"},{\"week\":27,\"titleRu\":\"Звонок и сообщения. Контрольная этапа 1\"},{\"week\":28,\"titleRu\":\"О себе и работе\"},{\"week\":29,\"titleRu\":\"Рабочий день и привычки\"},{\"week\":30,\"titleRu\":\"Что делаю сейчас\"},{\"week\":31,\"titleRu\":\"Вчерашний апдейт\"},{\"week\":32,\"titleRu\":\"Планы на неделю\"},{\"week\":33,\"titleRu\":\"Сравнения\"},{\"week\":34,\"titleRu\":\"Числа и проценты\"},{\"week\":35,\"titleRu\":\"Описание графика\"},{\"week\":36,\"titleRu\":\"Стендап и блокеры\"},{\"week\":37,\"titleRu\":\"Вопросы в разговоре\"},{\"week\":38,\"titleRu\":\"Переспросить и перефразировать\"},{\"week\":39,\"titleRu\":\"Мнение и согласие\"},{\"week\":40,\"titleRu\":\"Просьбы и поручения\"},{\"week\":41,\"titleRu\":\"Рабочее письмо\"},{\"week\":42,\"titleRu\":\"Личное письмо и заявление\"},{\"week\":43,\"titleRu\":\"Опыт\"},{\"week\":44,\"titleRu\":\"Уже и ещё нет\"},{\"week\":45,\"titleRu\":\"Условия\"},{\"week\":46,\"titleRu\":\"Советы и обязанности\"},{\"week\":47,\"titleRu\":\"Проблема и причина\"},{\"week\":48,\"titleRu\":\"Рассказ по картинке\"},{\"week\":49,\"titleRu\":\"Поездка\"},{\"week\":50,\"titleRu\":\"Видео: понять суть\"},{\"week\":51,\"titleRu\":\"Чтение: статья и документация\"},{\"week\":52,\"titleRu\":\"Контрольная этапа 2\"},{\"week\":53,\"titleRu\":\"Python на английском\"},{\"week\":54,\"titleRu\":\"SQL и данные\"},{\"week\":55,\"titleRu\":\"Описать баг\"},{\"week\":56,\"titleRu\":\"Читать документацию\"},{\"week\":57,\"titleRu\":\"Объяснить модель и метрики\"},{\"week\":58,\"titleRu\":\"Пайплайн и данные\"},{\"week\":59,\"titleRu\":\"Презентация результатов\"},{\"week\":60,\"titleRu\":\"Вопросы к докладу\"},{\"week\":61,\"titleRu\":\"Интервью: о себе\"},{\"week\":62,\"titleRu\":\"Интервью: кейс\"},{\"week\":63,\"titleRu\":\"Интервью: ошибка\"},{\"week\":64,\"titleRu\":\"Интервью: вопросы работодателю\"},{\"week\":65,\"titleRu\":\"Созвон\"},{\"week\":66,\"titleRu\":\"Приоритеты и сроки\"},{\"week\":67,\"titleRu\":\"Мягкое несогласие\"},{\"week\":68,\"titleRu\":\"Резюме и сопроводительное\"},{\"week\":69,\"titleRu\":\"ML-статья\"},{\"week\":70,\"titleRu\":\"Контрольная этапа 3\"}];\nconst $=q=>document.querySelector(q),L=$('#lesson'),S=$('#section'),M=$('main')\nconst labels=['Коротко','Зачем','Слова урока','Теория','Слух','Практика','Письмо и речь','Ошибки и итог']\ndata.forEach((c,i)=>L.add(new Option(String(c.week).padStart(2,'0')+' · '+c.titleRu,i)))\nlabels.forEach((t,i)=>S.add(new Option((i+1)+' из 8 · '+t,i)))\nfunction sound(k){return '<audio controls preload=\"none\" src=\"./audio/'+k+'.mp3\"></audio>'}\nfunction norm(a){a=a.trim().toLowerCase().replaceAll('ё','е').replaceAll('’',\"'\");return a.includes('@')?a:a.replace(/[.,!?—–;]+/g,' ').replace(/\\s+/g,' ').trim()}\nlet requestId=0\nasync function show(i,j){\nconst id=++requestId\nL.value=i;S.value=j\nif(!data[i].parts){\n $('h1').textContent=data[i].titleRu\n M.innerHTML='<p role=\"status\">Загружаем урок…</p>'\n const controller=new AbortController()\n const timer=setTimeout(()=>controller.abort(),15000)\n try{\n  const res=await fetch('./units/'+data[i].week+'.json',{signal:controller.signal})\n  if(!res.ok)throw Error()\n  const unit=await res.json()\n  if(unit.week!==data[i].week||unit.parts?.length!==8)throw Error()\n  data[i]=unit\n }catch{\n  if(id===requestId){\n   M.innerHTML='<p>Не удалось загрузить урок. Проверь подключение.</p><button>Повторить загрузку</button>'\n   M.querySelector('button').onclick=()=>show(i,j)\n  }\n  return\n }finally{clearTimeout(timer)}\n if(id!==requestId)return\n}\n\nif(parent!==window)parent.postMessage({lesson:data[i].week,block:j},location.origin==='null'?'*':location.origin)\n\nlocalStorage.setItem('fullCoursePoint',JSON.stringify({lesson:data[i].week,block:j}));L.value=i;S.value=j;const c=data[i];$('h1').textContent=c.titleRu\nM.innerHTML=c.parts[j]||'<h2>'+labels[j]+'</h2>'\nif(j===2){M.querySelector('table').remove();M.querySelector('h2').insertAdjacentHTML('afterend',c.phrases.map(w=>'<article><b>'+w.en+'</b>　/'+w.ipa+'/<br>'+w.ru+sound(w.audioId)+'<small>'+w.example+'</small></article>').join(''))}\nif(j===3&&c.week>1&&c.week<=5)M.insertAdjacentHTML('beforeend','<details><summary>Послушай примеры</summary>'+c.audio.filter(a=>a.id.includes('-example-')).map(a=>a.scriptEn+sound(a.id)).join('')+'</details>')\nconst tasks=j===4?c.exercises.slice(0,8):j===5?c.exercises.slice(8,20):j===6?c.exercises.slice(20):[]\nif(j===4)M.insertAdjacentHTML('beforeend','<p>Три прохода за 10 минут. Сначала ответь на слух, затем проверь по тексту и повтори с паузами. В конце перескажи диалог без подсказок.</p>')\ntasks.forEach((e,k)=>{\nlet a=document.createElement('article'),listen=j===4,oral=e.type==='speak',played=false\na.addEventListener('pointerdown',()=>{if(parent!==window)parent.postMessage({lesson:c.week,block:j,oral},location.origin==='null'?'*':location.origin)})\nif(j===5&&k%4===0)M.insertAdjacentHTML('beforeend','<h3>'+['Базовые','Средние','Продвинутые'][k/4]+'</h3>')\na.innerHTML='<small>Задание '+(k+1)+'</small>'+e.question+(listen?sound(e.audioId):'')+(oral?'<p>Запиши голосом в диктофон телефона. Затем сравни с образцом.</p>':'<textarea aria-label=\"Ответ\" placeholder=\"Твой ответ\"></textarea>')+'<button>'+(oral?'Я произнёс · к разбору':e.accepted.length?'Проверить':'Сравнить с образцом')+'</button><p role=\"status\"></p><details><summary>Ошибка в задании</summary>Укажи код '+e.id+' и опиши ошибку. Заметка сохранится на этом устройстве.<textarea aria-label=\"Ошибка\"></textarea></details>'\nM.append(a)\nconst answerKey='answer:'+e.id\nif(!oral){const input=a.querySelector('textarea');input.value=localStorage.getItem(answerKey)||'';input.oninput=()=>localStorage.setItem(answerKey,input.value)}\nconst issue=a.querySelector('details textarea');issue.value=localStorage[e.id+'issue']||'';issue.oninput=()=>localStorage[e.id+'issue']=issue.value\nif(listen)a.querySelector('audio').onended=()=>played=true\na.querySelector('button').onclick=()=>{\nlet value=oral?'':norm(a.querySelector('textarea').value),r=a.querySelector('[role]')\nif(listen&&!played){r.textContent='Дослушай запись до конца.';return}\nif(!oral&&!value){r.textContent='Сначала напиши свой вариант.';return}\nlet log=JSON.parse(localStorage.getItem('fullAttempts')||'[]')\nlog.push({id:e.id,at:Date.now(),correct:e.accepted.length?e.accepted.some(x=>norm(x)===value):null})\nlocalStorage.setItem('fullAttempts',JSON.stringify(log.slice(-2000)))\nif(c.week<=2){\n const solved=new Set(JSON.parse(localStorage.getItem('field-intro-solved')||'[]'))\n for(const item of log)if(/^l0[12]-e[0-9]{2}$/.test(item.id)&&item.correct!==false)solved.add(item.id)\n localStorage.setItem('field-intro-solved',JSON.stringify([...solved]))\n}\nif(parent!==window)parent.postMessage({lesson:c.week,block:j,oral,attempt:log.at(-1)},location.origin==='null'?'*':location.origin)\nr.innerHTML='<aside>'+(e.accepted.length?(e.accepted.some(x=>norm(x)===value)?'Верно.':'Сверь смысл с ключом.'):'')+e.solution+(!listen&&e.audioId?sound(e.audioId):'')+'</aside>'\n}\n})\nif(j===7){M.insertAdjacentHTML('beforeend','<select aria-label=\"Результат\"><option>Ещё не пробовал</option><option>Получилось</option><option>С помощью</option><option>Не получилось</option></select><textarea placeholder=\"Что получилось, где возникла трудность\"></textarea>');M.querySelectorAll('select,textarea').forEach(el=>{let key=c.id+el.tagName;el.value=localStorage[key]||el.value;el.oninput=()=>localStorage[key]=el.value})}\nM.insertAdjacentHTML('beforeend','<nav><button>← Назад</button><button>'+(j===7?(i+1<data.length?'Следующий урок →':'К началу урока'):'Дальше →')+'</button></nav>')\n$('nav button').disabled=!j&&!i;$('nav button').onclick=()=>show(j?i:i-1,j?j-1:7);$('nav button:last-child').onclick=()=>show(j===7&&i+1<data.length?i+1:i,(j+1)%8);scrollTo(0,0)\n}\nL.onchange=()=>show(+L.value,0);S.onchange=()=>show(+L.value,+S.value);const point=JSON.parse(localStorage.getItem('fullCoursePoint')||'{}');\nconst params=new URLSearchParams('__PARAMS__')\nif(params.has('lesson')){point.lesson=+params.get('lesson');point.block=+params.get('block')||0}\nif(!Number.isInteger(point.block)||point.block<0||point.block>7)point.block=0\nconst current=data.findIndex(x=>x.week===point.lesson);\nshow(current<0?0:current,current<0?0:point.block)\ndocument.addEventListener('click',event=>{\n if(event.target.id!=='reveal50')return\n let video=document.querySelector('main video'),entry=video.nextElementSibling\n if(!video.ended||!entry.value.trim()){event.target.textContent='Досмотри видео и напиши пересказ';return}\n document.querySelector('#script50').hidden=false\n event.target.hidden=true\n})\n</script></html>\n\n".replace('__PARAMS__',new URLSearchParams({lesson:num,block}).toString())
 cleanup=()=>{el.classList.remove('reader');f.remove()}
}
window.addEventListener('message',e=>{
 if(e.source!==q('iframe')?.contentWindow||!e.source)return
 let {lesson,block,attempt,oral}=e.data||{}
 if(Number.isInteger(block)&&block>=0&&block<=7){
 if(!attempt&&!oral)desk.update(q('iframe'),lesson,block)
 L.scope(oral?2:[5,5,3,lesson===1?0:4,1,7,6,7][block],'Урок '+lesson+' · '+block)
 }
 if(attempt?.correct===false)window.fieldLogAttempt({id:attempt.id,correct:false,errorType:block===4?'listen':lesson===1?'sound':'grammar',track:'course'},lesson)
})
function course(){
 render('Курс',()=>btn('Продолжить · урок '+position(),()=>lesson(position(),point().block),true)+
 S.names.map((name,n)=>{
 const selected=position()<=27?1:position()<=52?2:3
 return `<details class="sheet" ${n===selected?'open':''}><summary>${n===0?'Диагностика · по желанию':n+' · '+name}</summary>`+(n===0?(db.stage?'Диагностика пройдена':btn('Пройти диагностику',checkpoint)):'<div class="map-grid">'+syllabus.slice(n===1?0:n===2?27:52,n===1?27:n===2?52:70).map(([id,title,goal])=>Number(id)<=70?btn(id+'　'+title,()=>lesson(+id)):`<p>${id}. ${h(title)} · в подготовке</p>`).join('')+'</div>')+'</details>'
 }).join('')+panel('Библиотека 01–70','<p>Все уроки доступны для самостоятельной практики.</p>'+btn('Открыть уроки',()=>lesson(position(),point().block)))+lifeLinks()+btn('Дуэль слов',()=>location.assign('./arena/?v=34'))+btn('Карта грамматики',grammar)+btn('Все боевые задачи',missions)+btn('Дополнительные занятия по неделям',()=>legacy('year',5)))
}
function legacy(id,track,fn){
 reset();tab(id);if(fn)fn()
 L.scope(track,fn?.name||id)
}
function phonics(leave=()=>go(2)){
 active=2;desk.select(3)
 render('Фонетика',()=>'<div id="ph-studio"></div>',0)
 el.classList.add('phonetic')
 const release=window.mountPronunciation(q('#ph-studio'),leave,kind=>{
  const back=()=>phonics(leave)
  bankSection=1
  legacy('sounds',0,()=>{
   if(kind==='images')imageCards(0)
   if(kind==='game')openSoundGame(back)
   routeBar('Фонетика',back)
  })
 })
 cleanup=()=>{release();el.replaceChildren();el.classList.remove('phonetic')}
}
function review(){legacy('sounds',3,()=>openReview(()=>go(2)))}
function practiceHub(){
 render('Практика',()=>panel('Выбери занятие',btn('Фонетика · 44 звука',()=>phonics(),true)+btn('Карточки · '+repeatCount(),review)+btn('Слова и разговорники',()=>{bankSection=0;legacy('sounds',3)})+btn('Аудирование',()=>lesson(position(),4))+btn('Письмо и речь',()=>lesson(position(),6))+btn('Видео и субтитры',video)+btn('Живой разговор',meeting)+btn('Архив записей',()=>legacy('sounds',2,()=>openVoiceArchive(()=>go(2))))+btn('Дуэль слов',()=>location.assign('./arena/?v=34'))+btn('SOS-фразы',()=>sosBtn.click()))+btn('Грамматика',grammar)+btn('Боевые задачи',missions))
}
function hours(){
 const from=nowWeek()
 return panel('Часы · '+format(sum())+' из 375 ч',tracks.map((t,i)=>{
 const total=sum(0,Infinity,i),pct=Math.round(total/36000/plan[i])
 return `<p><b>${h(t)} · ${pct}%</b><br>${format(total)} из ${plan[i]} ч　·　неделя ${format(sum(from,Infinity,i))}<progress max="100" value="${pct}"></progress></p>`
 }).join('')+(sum(0,Infinity,-1)?'<p>Старое время без трека · '+format(sum(0,Infinity,-1))+'</p>':'')+'<p>Прогноз по темпу за последние 4 недели или с начала учёта. Это оценка по часам, не обещание уровня.</p>'+L.forecast().map(r=>r.join(' · ')).join('<br>'))
}
function weekly(){
 render('Итоги недели',()=>panel('Факт · '+format(sum(nowWeek()))+' из 12 ч',Array.from({length:4},(_,i)=>`<p>С ${dt(add(nowWeek(),-7*i))} · ${format(sum(add(nowWeek(),-7*i),add(nowWeek(),7-7*i)))}</p>`).join(''))+panel('Задачи за неделю',(db.fieldHistory||[]).filter(t=>t.at>=nowWeek()).map(t=>`<p>${h(t.topic)} · ${h(t.status)} · ${h(t.note)}</p>`).join('')||btn('Выбрать первую задачу',missions))+hours()+backupPanel()+btn('К репетитору',tutor),7)
}
function soundProgress(){
 const table=phoneticState()
 const complete=window.fieldSounds.filter(([sym])=>{const x=table[sym];return x?.spoken&&x.total&&x.correct===x.total}).length
 const studied=(id,items)=>items.filter((_,i)=>table[id+i]?.studied).length
 return panel('Фонетика',"<p>Звуки · "+complete+" из 44<br>Мини-проверки · "+studied('guide',window.pronunciationGuides)+" из 18<br>Диалоги · "+studied('story',window.pronunciationStories)+" из 4</p>"+btn('К фонетике',()=>phonics(()=>go(3))))
}
function progressView(){
 const d=db.diagnostic
 const graded=attempts().filter(a=>typeof a.correct==='boolean'),success=graded.filter(a=>a.correct).length
 const totals='<div class="scoreline">'+[[graded.length,'Проверено ответов'],[success,'Верных'],[graded.length-success,'Ошибок'],[graded.length?Math.round(success*100/graded.length)+'%':'—','Точность']].map(([n,t])=>'<div><strong>'+n+'</strong>'+t+'</div>').join('')+'</div>'
 render('Прогресс',()=>totals+btn('Личный аккаунт и устройства',devices)+soundProgress()+panel('Этап '+db.stage+' · '+S.names[db.stage],(d.at?`<p>Старт ${dt(d.at)} · EF SET ${h(d.ef)}</p>`+S.skills.map(k=>h(k)+' · '+h(d[k])).join('<br>'):'Проверь четыре навыка, чтобы увидеть стартовый уровень.')+'<p>Боевые задачи · '+S.tasksDone()+' из 5</p>'+btn('Итоги недели',weekly)+btn('Мои задачи',missions)+btn('Ошибки недели · '+errors().length,()=>legacy('sounds',7,()=>openErrorLog(()=>go(3))))+btn('Обмен с репетитором',tutor)+btn('Настройки',settings))+history()+backupPanel()+hours())
}
function backupPanel(){
 return panel('Резервная копия',`<p>${Date.now()-db.backup>604800000?'Сохрани копию на этой неделе.':'Последняя выгрузка '+dt(db.backup)} Включает записи и ответы. При очистке браузера восстановить данные можно только из файла.</p>`+
 btn('Сохранить файл',async()=>{
 const data=await L.backup(),blob=new Blob([data],{type:'application/json'}),name='english-'+day()+'.json'
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 db.backup=Date.now();save();info('Проверь файл в загрузках. Если загрузка недоступна, попробуй «Поделиться копией».')
 })+btn('Поделиться копией',async()=>{
 const file=new File([await L.backup()],'english.json',{type:'application/json'})
 if(!navigator.canShare?.({files:[file]}))return info('В этом браузере доступна только загрузка.')
 await navigator.share({files:[file]});db.backup=Date.now();save()
 })+'<label>Восстановить из файла<input id="restore" type="file" accept=".json"></label>'+btn('Восстановить данные',async()=>{
 const file=q('#restore').files[0];if(!file)return info('Выбери файл.')
 if(confirm('Заменить текущие данные и записи данными из этой копии?'))await L.restore(await file.text())
 }))
}
const grammarTopics=['Порядок слов','I am и you are','Вопросы с be','A и an','The','Множественное число','Местоимения','Чей предмет','Настоящее время','Do и does','Отрицания','Вопросительные слова','Время и даты','Место и направление','There is и there are','Can и could','Просьбы','Сколько и сколько стоит','Исчисляемые слова','Прилагательные','Сравнение','Команды','Действие сейчас','Обычно или сейчас','Was и were','Прошлое с ed','Неправильные глаголы','Вопросы с did','Will','Going to','Наречия частоты','Длительность','Советы и необходимость','Связки мысли','Present Perfect','Прошлое и результат','Условия','Страдательный залог','Косвенные вопросы','Описание данных']
function grammar(){
 render('Грамматика',()=>panel('Где изучать грамматику','<p>Начни с урока 2. В разделе «Теория» посмотри на примеры с переводом. Затем открой «Практику» и проверь ответы. Отметки в списке ниже ты ставишь сам.</p>'+
 [[2,'Как представиться · I am, you are, a и an'],[3,'Действия и отрицания'],[4,'Вопросы с Do you']].map(([n,title])=>'<div class="grammar-route"><b>'+n+' · '+title+'</b>'+btn('Теория',()=>lesson(n,3))+btn('Практика',()=>lesson(n,5))+'</div>').join(''))+
 panel('40 тем · самооценка','<p>Выбери пробел. Посмотри до 15 минут объяснения и составь пять своих предложений.</p><a href="https://www.youtube.com/@englishplaylists" target="_blank" rel="noopener">English Galaxy</a>')+grammarTopics.map((t,i)=>pick((i+1)+'. '+t,'g'+i,['Не начата','Пробел','Закрыта'],db.grammar[i])).join('')+btn('К практике',()=>lesson(position(),5)),4)
 el.querySelectorAll('select').forEach((s,i)=>s.onchange=()=>{db.grammar[i]=s.value;db.grammarAt=db.grammarAt||{};db.grammarAt[i]=Date.now();save();window.dispatchEvent(new Event('grammar-progress'))})
}
function dated(){
 const d=new Date();return input('Дата','date',[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),'date')+input('Минуты вне приложения','duration',20,'number','min="1" max="1440"')+input('Тема','topic')
}
function formEntry(){
 const at=+new Date(q('#date').value+'T00:00:00'),minutes=Number(q('#duration').value),topic=q('#topic').value.trim()
 if(!topic||!(at<=day())||!Number.isInteger(minutes)||minutes<=0||minutes>1440)throw Error('Проверь тему, дату и минуты.')
 return {at,minutes,topic}
}
function video(){
 render('Лестница слуха',()=>panel('Мультик или видео',dated()+pick('Субтитры','subs',['Русские','Английские','Без субтитров'])+[1,2,3].map(i=>input('Слово '+i+' — перевод','word'+i)).join('')+btn('Добавить время и три карточки',()=>{
 const entry=formEntry(),words=[1,2,3].map(i=>q('#word'+i).value.trim().split(/\s*[-—–]\s*/))
 if(words.some(x=>!x[0]||!x[1]))return info('Нужны три пары, например cat — кошка.')
 words.forEach(([w,r])=>newCard(w,r));db.videos.push({...entry,words,subs:q('#subs').value})
 L.session(1,entry.minutes*60000,'Видео',entry.at);save();video();info('Карточки добавлены.')
 },true))+panel('История',db.videos.map(x=>`<p>${dt(x.at)} · ${h(x.topic)} · ${x.minutes} мин · ${h(x.subs)}</p>`).join('')||'Добавь первое видео выше.'))
}
function meeting(){
 render('Живой разговор',()=>panel('Встреча с партнёром',dated()+input('Одна важная ошибка','mistake')+btn('Записать встречу',()=>{
 const entry=formEntry(),mistake=q('#mistake').value.trim()
 if(!mistake)return info('Напиши, что хочешь улучшить.')
 db.meetings.push({...entry,mistake});const b=db.active
 const sat=b&&b.kind==='A'&&!b.short&&dayIndex()===6&&b.date===day(entry.at)
 L.session(2,entry.minutes*60000,'Живой разговор',entry.at,sat?b.id:'')
 if(sat&&elapsed(b)>=b.target){db.done[b.date+'-'+b.id]=true;db.active=null;clock()}
 save();meeting();info('Разговор учтён в треке «Речь».')
 },true))+panel('Встречи',db.meetings.map(x=>`<p>${dt(x.at)} · ${x.minutes} мин · ${h(x.topic)}<br>${h(x.mistake)}</p>`).join('')||'После разговора заполни форму.'))
}
function preferences(){
 return input('Страна · можно пропустить','country',db.settings.country)+pick('Акцент','accent',['UK','US'],db.settings.accent)+'<p>Записи и транскрипции пока британские. При выборе US сохраним предпочтение до появления второй озвучки.</p>'
}
function persistPrefs(){db.settings.country=q('#country').value.trim();db.settings.accent=q('#accent').value;save()}
function settings(){render('Настройки',()=>panel('Мой план',preferences()+input('Минут в будни','minutes',db.settings.minutes,'number')+btn('Сохранить',()=>{const n=Number(q('#minutes').value);if(!Number.isInteger(n)||n<15||n>600)return info('Укажи от 15 до 600 минут.');db.settings.minutes=n;persistPrefs();go(0)},true)))}
function welcome(i=0){
 render(['Твоя цель','Где ты учишься','Твой день'][i],()=>panel('Шаг '+(i+1)+' из 3',[
 pick('Что важнее сейчас?','goal',['Быт и разговоры','Работа и аналитика','Семья и поездки'],db.settings.goal),
 preferences(),
 input('Минут в будни','minutes',db.settings.minutes,'number')+'<p>120 минут по будням и два часа за выходные дают 12 часов в неделю.</p>'
 ][i]+btn(i===2?'Открыть курс':'Продолжить',async()=>{
 if(!i){db.settings.goal=q('#goal').value;navigator.storage?.persist?.().catch(()=>{})}
 if(i===1)persistPrefs()
 if(i===2){let m=+q('#minutes').value;if(!Number.isInteger(m)||m<15||m>600)return info('Укажи от 15 до 600 минут.');db.settings.minutes=m;db.ready=true}
 db.welcome=i+1;save();i===2?go(1):welcome(i+1)
 },true)+btn('Фонетика · 44 звука',()=>phonics(()=>welcome(0)))+btn('Начать с уроков',()=>{db.ready=true;save();go(1)})))
}
function devices(){
 active=3;desk.select(7)
 render('Аккаунт',()=>panel('Личный прогресс','<div id="pair"></div>')+backupPanel())
 if(window.mountPair)mountPair(q('#pair'))
}
const desk=fieldDesktop({pos:position,point,blocks,render,button:btn,lesson,settings,start:startBlock,short:shortBlock,repeat:repeatCount,review,mission:()=>mission((weekNumber()-1)%5),route(i){
 if(i<3)return go(i)
 if(i===6)return go(3)
 active=i===7?3:2
 if(i===3)return phonics()
 if(i===4)review()
 if(i===5)location.assign('./arena/?v=34')
 if(i===7)devices()
}})
function go(i){active=i;desk.select([0,1,2,6][i]);[home,course,practiceHub,progressView][i]();clock()}
nav.forEach((b,i)=>{b.querySelector('span').textContent=titles[i];b.onclick=()=>go(i)})
document.addEventListener('play',e=>{if(e.target.closest?.('#school')&&screen!=='Фонетика'&&screen!=='Диагностика'&&!screen.startsWith('Проверка'))L.scope(1,'Слух')},true)
document.addEventListener('ended',e=>{if(e.target.closest?.('#school')&&screen!=='Фонетика'&&screen!=='Диагностика'&&!screen.startsWith('Проверка'))L.scope(2,'Сцена')},true)
document.querySelector('#route-exit').removeAttribute('autofocus')
window.schoolGo=go
const query=new URLSearchParams(location.search)
if(query.has('account'))devices();else if(query.has('phonetics'))phonics();else if(db.ready||desk.wide.matches||localStorage.linkCode)go(0);else welcome(db.welcome||0)
clock()
})()
