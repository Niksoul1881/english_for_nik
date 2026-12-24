const fieldErrors=(()=>{
  const categories={
    sound:{label:'Звуки',tip:'Слушай один отличающийся звук, затем повторяй пару вслух.'},
    reading:{label:'Чтение и транскрипция',tip:'Сверяй написание со звуком, а не с названием буквы.'},
    grammar:{label:'Грамматика',tip:'Собери короткую фразу и проверь порядок слов.'},
    listen:{label:'Слух',tip:'Сначала поймай нужное слово, потом сверяй текст.'},
    spelling:{label:'Орфография',tip:'После записи проверь каждую букву и знаки.'},
    words:{label:'Лексика',tip:'Вспомни значение слова внутри короткой фразы.'}
  };
  function classify(e){
    const p=e.payload||{};
    if(p.correct!==false)return null;
    if(categories[p.errorType])return p.errorType;
    if(e.type==='listen')return 'listen';
    const t=p.track;
    if(t==='grammar')return 'grammar';
    if(t==='foundation')return e.week===1?(p.chapter===2||p.chapter===3?'sound':'reading'):'grammar';
    if(t==='core-drill')return ({listen:'listen',write:'grammar',read:'reading'})[p.kind]||null;
    if(t==='month')return p.kind==='listen'?'listen':null;
    if(t==='sound-drill')return p.id===19?'spelling':p.id>=3&&p.id<=9?'sound':'reading';
    return null;
  }
  function weekBounds(now=new Date()){
    const d=new Date(now);d.setHours(0,0,0,0);
    d.setDate(d.getDate()-((d.getDay()+6)%7));
    const end=new Date(d);end.setDate(end.getDate()+7);
    return [+d,+end];
  }
  function report(events,now=new Date()){
    const [start,end]=weekBounds(now), count={};
    const errors=events.flatMap(e=>{
      const type=classify(e),time=Date.parse(e.at);
      if(!type||!Number.isFinite(time))return [];
      if(time>=start&&time<end)count[type]=(count[type]||0)+1;
      return [{...e,typeName:type,time}];
    }).sort((a,b)=>b.time-a.time);
    const top=Object.entries(count).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3);
    return {start,end,errors,top};
  }
  const plans={
    sound:[
      ['Какое слово обозначает корабль?', ['ship','sheep'],'ship','В ship короткий /ɪ/. В sheep — /iː/.','bank-1-1-all','Sheep. Ship.'],
      ['После записи выбери слово, в котором зубы касаются нижней губы.', ['west','vest'],'vest','Звук /v/ требует касания губы, /w/ — округления.','bank-1-5-all','West. Vest.'],
      ['После записи выбери слово, которое начинается с более резкого звука.', ['shop','chop'],'chop','В /tʃ/ перед шумом есть короткая смычка.','bank-1-6-all','Ship. Chip. Shop. Chop. Share. Chair.']
    ],
    reading:[
      ['Какое сочетание букв даёт /f/ в photo («фото»)?', ['p','ph','to'],'ph','Сочетание ph читается как один /f/.'],
      ['В каком из слов буква i меняет звучание из-за последней e?', ['sit','site','ship'],'site','В site последняя e молчит, а i звучит /aɪ/.'],
      ['Какая буква в начале knife («нож») не произносится?', ['k','n','i'],'k','Начальное kn обычно звучит как /n/.']
    ],
    grammar:[
      ['Собери «Я не изучаю Python».', ['I not study Python.','I don’t study Python.'],'I don’t study Python.','С I ставим don’t перед глаголом.'],
      ['Как спросить «Ты читаешь отчёты»?', ['Do you read reports?','Are you read reports?'],'Do you read reports?','Для вопроса о действии read нужен do.'],
      ['Собери «Меня зовут Ли».', ['My name am Lee.','My name is Lee.'],'My name is Lee.','Подлежащее my name требует is.']
    ],
    listen:[
      ['Послушай. Что называют в начале записи?', ['название буквы','число','день недели'],'название буквы','В начале диктор называет букву A.','letter-0','The letter A.'],
      ['Какую часть слова about диктор выделяет голосом?', ['первую','вторую'],'вторую','Ударение на втором слоге.','bank-1-8-0','About.'],
      ['Послушай и выбери, что озвучено: код целиком или просьба уточнить фамилию?', ['код','просьба уточнить фамилию'],'код','Диктор называет три буквы подряд.','mission-3','Your code is B P T.']
    ],
    words:[
      ['Что значит chair на карточке с предметом?', ['стул','шкаф','стол'],'стул','Chair — стул. Table — стол.'],
      ['Что обозначает gate в аэропорту?', ['ручная кладь','выход на посадку','билет'],'выход на посадку','Gate в этом контексте — выход на посадку.'],
      ['Что означает revenue в отчёте?', ['выручка','маржа','возврат'],'выручка','Revenue — выручка; margin — маржа.']
    ]
  };
  function variant(type,index){
    if(type==='spelling'){
      const stem=['lee','maya','sam','nora','alex','ben'][index%6]+Math.floor(index/6+7);
      const family=['fox','park','lee','hill'][Math.floor(index/6)%4];
      return {id:type+'-'+index,prompt:'Напиши учебный адрес: '+stem+' dot '+family+' at example dot com.',answer:stem+'.'+family+'@example.com',why:'Dot — точка, at — @. Сохрани знаки внутри адреса.'};
    }
    const rows=plans[type], n=index%rows.length, [prompt,options,answer,why,audio,script]=rows[n];
    return {id:type+'-'+n,prompt,options,answer,why,audio,script};
  }
  return {categories,classify,report,variant,weekBounds};
})();

function openErrorLog(back=()=>tab('progress')){
  stopAudio();escapeRecording();routeBar('Журнал ошибок',back);
  const host=$('#sounds'), events=window.fieldJournalEntries?.()||[], r=fieldErrors.report(events);
  const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function home(){
    host.innerHTML=`<div class="eyebrow">РАЗБОР ОШИБОК</div><h2>Слабые места недели</h2><p class="muted">С ${new Date(r.start).toLocaleDateString('ru-RU')} · до трёх частых типов</p>${r.top.map(([type,count])=>`<section class="panel"><h3>${e(fieldErrors.categories[type].label)}</h3><p>${count} · ${e(fieldErrors.categories[type].tip)}</p><button class="utility" data-error-practice="${type}">Новое упражнение</button></section>`).join('')||'<section class="panel"><p>Учтённых ошибок на этой неделе пока нет.</p></section>'}<details class="panel"><summary>Последние ошибки · ${r.errors.length}</summary><ol>${r.errors.slice(0,30).map(x=>`<li>${e(new Date(x.time).toLocaleDateString('ru-RU'))} · ${e(fieldErrors.categories[x.typeName].label)} · урок ${e(x.week)}${x.payload?.answer?' · '+e(x.payload.answer):''}</li>`).join('')}</ol></details>`;
    host.querySelectorAll('[data-error-practice]').forEach(b=>b.onclick=()=>exercise(b.dataset.errorPractice));
  }
  function exercise(type){
    const tried=(window.fieldJournalEntries?.()||[]).filter(x=>x.payload?.track==='weak-spot'&&x.payload?.errorType===type).length;
    const q=fieldErrors.variant(type,tried);
    host.innerHTML=`<div class="eyebrow">НОВОЕ УПРАЖНЕНИЕ</div><h2>${e(fieldErrors.categories[type].label)}</h2><section class="panel"><p>${e(q.prompt)}</p>${q.audio?'<button class="utility" id="error-audio">▶ Слушать</button>':''}${q.options?`<div class="review-grades">${q.options.map((o,i)=>`<button class="utility" data-error-answer="${i}" ${q.audio?'disabled':''}>${e(o)}</button>`).join('')}</div>`:'<form id="error-form"><label for="error-input">Ответ</label><input id="error-input" maxlength="160" required><button class="primary">Проверить</button></form>'}<p class="feedback" aria-live="polite"></p><button class="utility" id="error-next" hidden>Другой вариант</button></section><button class="utility" id="error-return">К журналу</button>`;
    let answered=false;
    const f=host.querySelector('.feedback');
    const submit=value=>{
      if(answered||!value.trim())return;
      answered=true;
      const correct=value.trim().toLowerCase()===q.answer.toLowerCase();
      window.fieldLogAttempt?.({track:'weak-spot',errorType:type,correct,answer:value,variant:q.id});
      f.textContent=(correct?'Верно. ':'Пока не совпало. Ответ: '+q.answer+'. ')+q.why;
      host.querySelectorAll('[data-error-answer], #error-form button').forEach(b=>b.disabled=true);
      $('#error-next').hidden=false;
    };
    if(q.audio)$('#error-audio').onclick=()=>playClip(q.audio,q.script,.86,f,1,()=>{if(!answered)host.querySelectorAll('[data-error-answer]').forEach(b=>b.disabled=false);});
    host.querySelectorAll('[data-error-answer]').forEach(b=>b.onclick=()=>submit(q.options[Number(b.dataset.errorAnswer)]));
    if($('#error-form'))$('#error-form').onsubmit=event=>{event.preventDefault();submit($('#error-input').value);};
    $('#error-next').onclick=()=>{stopAudio();exercise(type);};
    $('#error-return').onclick=()=>openErrorLog(back);
  }
  home();window.scrollTo(0,0);
}
