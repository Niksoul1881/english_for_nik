(() => {
  const rows = window.fieldYear;
  const root = document.querySelector('#year');
  const key = 'field-journal-v1';
  const phases = ['На связи','Заказы и оплата','Доставка','Английский с дочкой','Записи и переносы','Рабочая речь','Метрики','Решения','Python и ML','Интервью','Переписка','Перенос навыка','Финиш'];
  const art = ['☎','▤','▣','☀','◷','▥','↗','◇','⌘','◉','✉','✈','★'];
  let events = [];
  try { events = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
  const weekEvents = (n,type) => events.filter(e=>e.week===n && (!type || e.type===type));
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uuid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const local = ['127.0.0.1','localhost'].includes(location.hostname) && location.port==='8080';
  const get = s => root.querySelector(s);
  const normalizeAnswer = s => s.trim().toLowerCase().replace(/’/g,"'").replace(/[.!?]+$/,'').replace(/\s+/g,' ');
  function persist(){ try{localStorage.setItem(key,JSON.stringify(events)); return true;}catch{return false;} }
  function merge(newEvents){
    const map=new Map(events.map(e=>[e.id,e]));
    for (const e of newEvents) if(e && typeof e.id==='string' && Number.isInteger(e.week) && e.week>=1 && e.week<=52 &&
      ['listen','card','repeat','homework','reflection'].includes(e.type) && typeof e.at==='string') map.set(e.id,e);
    events=[...map.values()].sort((a,b)=>a.at.localeCompare(b.at));
    persist();
  }
  let pending = Promise.resolve();
  function sync(){
    if(!local)return Promise.resolve(false);
    pending=pending.then(async()=>{
      const request=await fetch('/api/journal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(events)});
      if(!request.ok)throw Error('journal');
      merge(await request.json());return true;
    }).catch(()=>false);
    return pending;
  }
  function add(week,type,payload){
    const classified=fieldErrors.classify({week,type,payload});
    if(classified)payload={...payload,errorType:classified};
    events.push({id:uuid(),week,type,at:new Date().toISOString(),payload});
    const ok=persist();sync();return ok;
  }
  function due(n){
    const tries=weekEvents(n,'card');
    if(!tries.length)return false;
    let streak=0;
    for(const t of tries) streak=t.payload?.known ? streak+1 : 0;
    return Date.now() >= Date.parse(tries.at(-1).at)+86400000*([1,1,3,7,14][Math.min(4,streak)]);
  }
  function summary(){
    return rows.filter((_,i)=>weekEvents(i+1,'listen').some(e=>e.payload?.correct)&&weekEvents(i+1,'repeat').some(e=>e.payload?.track!=='phrase')).length;
  }
  function map(){
    stopAudio();escapeRecording();
    window.fieldNavigation?.('Карта года',()=>tab('home'));
    const review=rows.map((_,i)=>i+1).find(due);
    root.innerHTML=`<div class="eyebrow">52 НЕДЕЛИ / ПОЛЕВОЙ КУРС</div><h1>Карта<br><em>года.</em></h1><p class="muted">Слух, произношение, рабочая речь, технический английский, поездки и фразы с дочкой.</p><div class="panel"><strong>${summary()} / 52</strong> недель с точным ответом и отмеченным повтором${review?'<p><button class="utility" data-week="'+review+'">Карточка на повтор · неделя '+review+'</button></p>':''}</div>
    ${phases.map((label,j)=>`<section class="panel"><h3><span aria-hidden="true">${art[j]}</span> ${label}</h3><div class="year-grid">${rows.slice(j*4,j*4+4).map(([title],i)=>{const n=j*4+i+1;return `<button data-week="${n}"><span>${String(n).padStart(2,'0')}</span> ${esc(title)}${n%4===0?' <small>контрольная</small>':''}</button>`;}).join('')}</div></section>`).join('')}
    <div class="panel"><h3>Журнал занятий</h3><p class="muted">${events.length} записей. ${local?'Этот адрес сохраняет журнал также в SQLite.':'Telegram сохраняет записи на этом устройстве. Файл перенесёт их в приложение на ПК.'}</p><details><summary>Последние ответы и домашки</summary><ul>${events.filter(e=>['listen','homework'].includes(e.type)).slice(-8).reverse().map(e=>`<li>Неделя ${e.week} · ${e.type==='homework'?'домашка':e.payload?.correct?'верно':'на разбор'} · ${esc(e.payload?.text||e.payload?.answer||'')}</li>`).join('') || '<li>Записей пока нет.</li>'}</ul></details><button id="journal-out" class="utility">Выгрузить JSON</button><label class="utility journal-import">Импортировать JSON<input id="journal-in" type="file" accept=".json,application/json"></label><p class="feedback" aria-live="polite"></p></div>`;
    const start=document.createElement('section');start.className='panel core-index';start.innerHTML=`<h3>Основной курс</h3><p class="muted">Уроки с объяснениями и отдельной практикой. Сейчас готовы ${maxCore} из 52.</p><div class="year-grid">${Object.entries(coreLessons).map(([num,c])=>`<button data-core-num="${num}" ${Number(num)>1&&!coreDone(Number(num)-1)?'disabled':''}><span>${String(num).padStart(2,'0')}</span> ${esc(c.title)}${coreDone(Number(num))?' <small>✓</small>':''}</button>`).join('')}</div><button class="primary" data-core-resume>Продолжить с моего места</button><button class="utility" data-year-view="month">Первые 30 дней</button></section>`;
    root.querySelector('h1').after(start);
    const library=document.createElement('section');
    library.className='panel';
    library.innerHTML='<div class="eyebrow">3 ЭТАПА · 70 УРОКОВ</div><h3>Полные уроки 01–70</h3><p>Теория, словарь, аудирование и практика. По четыре занятия на урок.</p><button class="primary" data-full-course>Открыть уроки</button>';
    start.before(library);
    library.querySelector('button').onclick=()=>{
      const dialog=document.createElement('dialog');
      dialog.style.cssText='padding:0;border:0;width:100%;height:100%;max-width:none;max-height:none;background:#f6f2e8';
      dialog.innerHTML='<div style="display:flex;flex-direction:column;height:100%"><button class="utility" style="align-self:flex-start;margin:8px 16px">Закрыть уроки</button><iframe title="Полные уроки" src="./full-course.html" style="width:100%;flex:1;border:none"></iframe></div>';
      dialog.querySelector('button').onclick=()=>dialog.close();
      dialog.onclose=()=>dialog.remove();
      document.body.append(dialog);
      dialog.showModal();
    };

    start.querySelector('[data-core-resume]').onclick=()=>window.fieldYearOpen('resume');
    const duel=document.createElement('a');duel.className='utility';duel.href='./duel/';duel.textContent='Дуэль слов';start.append(duel);
    start.querySelectorAll('[data-core-num]').forEach(b=>b.onclick=()=>openCore(Number(b.dataset.coreNum)));
    wire();
    root.querySelectorAll('[data-week]').forEach(b=>b.onclick=()=>Number(b.dataset.week)===1&&!b.classList.contains('utility')?window.fieldYearOpen('foundation'):lesson(Number(b.dataset.week)));
    get('#journal-out').onclick=()=>{
      const url=URL.createObjectURL(new Blob([JSON.stringify(events,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='field-english-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    };
    get('#journal-in').onchange=async e=>{
      try{const imported=JSON.parse(await e.target.files[0].text());if(!Array.isArray(imported))throw Error();merge(imported);await sync();map();}
      catch{get('.feedback').textContent='Не удалось прочитать файл журнала.';}
    };
  }
  let phraseTopic='С дочкой', phraseLevel='Все', phraseMode='Слушаю', phraseReview=false;
  const modes=['Слушаю','Читаю','Говорю'];
  const selectRow=(attribute,items,selected)=>items.map(x=>`<button data-${attribute}="${esc(x)}" aria-pressed="${x===selected}">${esc(x)}</button>`).join('');
  function phrasebook(){
    stopAudio();
    window.fieldNavigation?.('Разговорник',map);
    const topics=[...new Set(window.fieldPhrases.map(r=>r[0]))];
    const queued=new Map(events.filter(e=>e.payload?.track==='phrase').map(e=>[e.payload.id,e.payload.review===true]));
    const matches=window.fieldPhrases.map((r,i)=>[...r,i+1]).filter(r=>phraseReview?queued.get(r[5]):r[0]===phraseTopic&&(phraseLevel==='Все'||r[1]===phraseLevel));
    root.innerHTML=`<button class="utility" data-year-view="map">К карте года</button><div class="eyebrow">A1 → B2</div><h2>Разговорник</h2><p class="muted">Слушай без текста, читай вслух или подставляй свои детали. Необязательно проходить всё по порядку.</p><div class="bank-tabs" aria-label="Темы">${selectRow('topic',topics,phraseTopic)}</div><div class="bank-tabs" aria-label="Уровень">${selectRow('level',['Все','A1','A2','B1','B2'],phraseLevel)}</div><div class="bank-tabs" aria-label="Тренировка">${selectRow('pmode',modes,phraseMode)}</div><p class="muted">${matches.length} фраз</p>${matches.map(([topic,level,en,ru,say,i])=>`<article class="panel sound-card" data-phrase-id="${i}"><div class="eyebrow">${esc(level)} / ${esc(topic)}</div>${phraseMode==='Читаю'?'<p lang="en"><strong>'+esc(en)+'</strong></p>':''}${phraseMode==='Говорю'?'<p><strong>'+esc(say)+'</strong></p>':''}<button class="utility" data-phrase-play>▶ Слушать</button><button class="utility" data-phrase-slow>Медленно</button><details><summary>${phraseMode==='Читаю'?'Перевод и задание':'Открыть текст и перевод'}</summary>${phraseMode==='Читаю'?'':'<p lang="en">'+esc(en)+'</p>'}<p>${esc(ru)}</p></details>${phraseMode==='Говорю'?'':'<p><strong>Скажи сам.</strong> '+esc(say)+'</p>'}<button class="utility" data-phrase-done>✓ Повторил вслух</button><button class="utility" data-phrase-review>На повтор</button><p class="feedback" aria-live="polite"></p></article>`).join('') || '<p>На этом уровне в теме пока нет фраз. Выбери соседний уровень.</p>'}`;
    const queue=document.createElement('button');queue.className='utility';queue.textContent=phraseReview?'Все темы':'Очередь на повтор';queue.onclick=()=>{phraseReview=!phraseReview;phrasebook();};root.querySelector('h2').after(queue);
    for (const [attribute,update] of [['topic',v=>{phraseTopic=v;phraseReview=false;}],['level',v=>{phraseLevel=v;phraseReview=false;}],['pmode',v=>phraseMode=v]]) {
      root.querySelectorAll('[data-'+attribute+']').forEach(b=>b.onclick=()=>{update(b.dataset[attribute]);phrasebook();root.querySelector('[data-'+attribute+'="'+CSS.escape(b.dataset[attribute])+'"]').focus();});
    }
    root.querySelectorAll('[data-phrase-id]').forEach(card=>{
      const i=Number(card.dataset.phraseId), f=card.querySelector('.feedback'), phrase=window.fieldPhrases[i-1][2];
      card.querySelector('[data-phrase-play]').onclick=()=>playClip('phrase-'+i,phrase,.94,f);
      card.querySelector('[data-phrase-slow]').onclick=()=>playClip('phrase-'+i,phrase,.73,f,.76);
      card.querySelector('[data-phrase-done]').onclick=()=>{add(1,'repeat',{track:'phrase',id:i});f.textContent='Устная попытка записана.';};
      card.querySelector('[data-phrase-review]').onclick=()=>{add(1,'reflection',{track:'phrase',id:i,review:true});f.textContent='Фраза добавлена на повтор.';};
    });
    wire();
  }
  function grammar(focus){
    stopAudio();
    window.fieldNavigation?.('Грамматика',map);
    root.innerHTML=`<button class="utility" data-year-view="map">К карте года</button><div class="eyebrow">ПОНЯТЬ → ПРИМЕНИТЬ</div><h2>Грамматика</h2><p class="muted">Выбери правило. Сначала короткий пример, потом ответ своими руками.</p>${window.fieldGrammar.map(([n,title,rule,prompt,answer,why],i)=>`<details class="panel sound-card" data-rule="${i}" ${String(focus)===n?'open':''}><summary>Неделя ${n} · ${esc(title)}</summary><p>${esc(rule)}</p><form><label for="rule-${i}">${esc(prompt)}</label><input id="rule-${i}" required maxlength="200" autocomplete="off"><button class="primary">Проверить</button></form><p class="feedback" aria-live="polite"></p><details class="rule-answer"><summary>Показать разбор</summary><p>${esc(why)}</p><p lang="en">${esc(answer.split(';')[0])}</p></details></details>`).join('')}`;
    root.querySelectorAll('[data-rule]').forEach(card=>{
      const [n,,,,answers,why]=window.fieldGrammar[Number(card.dataset.rule)];
      const form=card.querySelector('form'), feedback=card.querySelector('.feedback');
      let revealed=false;
      card.querySelector('.rule-answer').ontoggle=e=>{if(e.target.open)revealed=true;};
      form.onsubmit=e=>{
        e.preventDefault();
        const answer=form.querySelector('input').value.trim();
        if(!answer)return;
        const correct=answers.split(';').map(normalizeAnswer).includes(normalizeAnswer(answer));
        add(Number(n),'reflection',{track:'grammar',answer,correct,revealed:revealed||card.querySelector('.rule-answer').open});
        feedback.textContent=correct?'Точно. '+why:'Пока не совпало. Попробуй ещё раз или открой разбор.';
      };
    });
    wire();
    if(focus)root.querySelector('[data-rule][open]')?.scrollIntoView?.({block:'start'});
  }
  function wire(){root.querySelectorAll('[data-year-view]').forEach(b=>b.onclick=()=>window.fieldYearOpen(b.dataset.yearView,b.dataset.focus));}
  const foundation = [
    ['Как звучит буква A','Буква A сама по себе называется примерно «эй». В слове cat («кошка») в середине другой звук. В cake («торт») слышится «эй», как в названии A. Чтобы услышать разницу, включи три записи по очереди.',
      [['Буква A','The letter A.','letter-0'],['cat','cat'],['cake','cake'],['dog','dog']],
      'В каком слове слышишь «эй», как в названии A?', ['cat · кошка','cake · торт'],1,'В cake слышно «эй» в середине. В cat звук другой. Буква A одна, а звучание в двух словах разное.'],
    ['Какая часть слова сильнее','Послушай about («о, об»). В начале короткое слабое «э», дальше отчётливее звучит «баут». Деление для слуха: э-БАУТ. Выделение одной части голосом и называется ударением. Русская подсказка приблизительная — ориентируйся на запись.',
      [['about','about','bank-1-8-0']],
      'Послушай about. Какая часть звучит сильнее?', ['Начало: «э»','Конец: «баут»'],1,'Сильнее конец: «баут». Если видишь /əˈbaʊt/ в словаре, значок ˈ стоит прямо перед сильной частью. Косые черты не произносятся. Значки /ə/ и /aʊ/ сегодня учить наизусть не нужно.'],
    ['Гласные: слышим разницу','Начни с ship («корабль») и sheep («овца»). В ship гласный расслабленнее и обычно короче. В sheep язык выше, гласный обычно дольше. Не пытайся сделать из них одно русское «и». Потом сравни bad и bed: для bad открой рот шире, чем для bed.',
      [['ship /ɪ/','ship','bank-1-1-1'],['sheep /iː/','sheep','bank-1-1-0'],['bad /æ/','bad','bank-1-2-0'],['bed /e/','bed','bank-1-2-1'],['Послушай пару','Sheep. Ship.','bank-1-1-all']],
      'Что означает sheep?', ['Овца','Корабль'],0,'Sheep — овца, ship — корабль. Теперь произнеси их по очереди и сравни с образцом.'],
    ['Согласные: th, w, v и конец слова','Для th мягко подведи кончик языка к зубам. В thin голос выключен, в then включён. Для w округли губы без зубов, для v верхними зубами слегка коснись нижней губы. В конце bad не превращай d в t: bad и bat — разные слова. Tea произноси без привычного русского «ть».',
      [['thin','thin','bank-1-4-0'],['then','then','bank-1-4-1'],['west','west','bank-1-5-0'],['vest','vest','bank-1-5-1'],['bad / bat','Bad. Bat.'],['tea','tea']],
      'Для какого звука верхние зубы касаются нижней губы?', ['w','v'],1,'Для v. Для w губы округлены, зубы не мешают потоку воздуха.'],
    ['Читаем короткие слова и «магическое e»','В простом закрытом слоге согласная закрывает гласную: hat, kit, hop. В me, no, hi открытый слог, гласная часто звучит как название буквы. В hate, kite, hope последнее e обычно не произносится, но меняет предыдущий гласный. Это подсказка, а не закон: have, give, love не читаются по этому шаблону.',
      [['hat → hate','Hat. Hate.'],['kit → kite','Kit. Kite.'],['hop → hope','Hop. Hope.'],['cut → cute','Cut. Cute.'],['have · исключение','have']],
      'В каком слове слышится /aɪ/, как в названии I?', ['kit','kite'],1,'В kite конечная e не слышна. В kit слышится /ɪ/. Прочитай пару сам.'],
    ['Две буквы, один звук','В ship сочетание sh звучит как /ʃ/, в chair ch обычно звучит /tʃ/. В phone ph звучит как f. В know буква k молчит, в write — w, в climb — b. С гласными смотри на сочетание: ee часто как в see, а ea не всегда одинаково: team, bread, great.',
      [['ship','ship','bank-1-6-0'],['chair','chair','bank-1-6-5'],['phone','phone'],['know','know'],['write','write'],['climb','climb'],['team / bread / great','Team. Bread. Great.']],
      'Какая буква не слышна в write?', ['w','r','t'],0,'W в начале wr молчит. Write начинается с того же звука, что right.'],
    ['Ударение и ритм','Слог — часть слова с гласным звуком. Ударный слог выделяется голосом. Сравни TA-ble и be-GIN. Из рабочих слов: A-na-lyst, a-NA-ly-sis, a-na-LY-tics, con-VER-sion. В I want to go to the shop обычно заметнее want, go и shop. Не старайся произнести все слова одинаково громко.',
      [['table','table','bank-1-9-0'],['begin','begin'],['analyst','analyst'],['analysis','analysis','bank-1-9-2'],['analytics','analytics'],['conversion','conversion','bank-1-9-3'],['I want to go to the shop.','I want to go to the shop.']],
      'В analysis какой слог главный?', ['Первый: a','Второй: na','Последний: sis'],1,'В analysis сильнее второй слог. В analyst сильнее первый. Скажи оба слова.'],
    ['Применение: имя и email','Когда просят Can you spell that?, произноси названия букв по одной. @ читаем at, точку dot, подчёркивание underscore, дефис dash. Начни с понятного примера: sam.park@example.com → Sam dot Park at example dot com. Если фамилию не разобрали, уточни: Park. P-A-R-K.',
      [['Can you spell that?','Can you spell that?'],['Учебный адрес','Sam dot Park at example dot com.'],['P-A-R-K','P. A. R. K.'],['Попроси повторить','Could you say that again?']],
      'Как сказать @ в адресе?', ['dot','at','dash'],1,'At — @. Dot — точка. Теперь можно перейти к тренировочному звонку.']
  ];
  const foundationChecks = [
    ['Где буква не слышна: know, phone или chair?','В know не слышно k. В phone ph даёт /f/, в chair ch вместе даёт /tʃ/.'],
    ['Прочитай вслух hat → hate, kit → kite, hop → hope.','Сверь с аудио в главе 5. Конечную e не произноси. Меняется предыдущая гласная.'],
    ['Прочитай sheep, ship, sheet, sit. В каких словах /iː/?','Sheep и sheet. В ship и sit гласный /ɪ/.'],
    ['Произнеси west → vest и thin → then. Проверь губы и голос.','W без зубов, v с касанием губы. Thin без голоса, then с голосом.'],
    ['Произнеси analyst, analysis, analytics. Выдели ударные слоги.','AN-a-lyst, a-NA-ly-sis, a-na-LY-tics.'],
    ['Продиктуй учебный email и попроси повторить его.','Например: Sam dot Park at example dot com. Could you read that back to me?']
  ];
  const identityLesson=[
    ['I am · кто я','I значит «я». В английской фразе «я аналитик» между I и профессией нужен глагол am: I am an analyst. В обычной речи I am часто сокращают до I’m. I всегда пишется с большой буквы.',
      [['I am Alex.','I am Alex.'],['I’m Alex.','I’m Alex.'],['I’m an analyst.','I’m an analyst.']],
      'Как сказать «Я Алекс»?', ['I Alex.','I am Alex.'],1,'I — «я», am связывает I и Alex. В разговоре можно сказать I’m Alex.'],
    ['You are · кто собеседник','You — и «ты», и «вы». После него ставим are, не am. You are и you’re означают одно и то же. Послушай сокращение целиком, не пытайся услышать отдельное are.',
      [['You are Sam.','You are Sam.'],['You’re Sam.','You’re Sam.'],['You’re on the right page.','You’re on the right page.']],
      'Выбери «Ты Сэм».',['You am Sam.','You are Sam.'],1,'С I используем am, с you — are. You’re — короткая форма.'],
    ['My name is · представиться','My — «мой». Во фразе My name is Alex подлежащее — my name, «моё имя». Поэтому ставим is. Сравни: I am Alex и My name is Alex. Обе фразы подходят при знакомстве.',
      [['My name is Alex.','My name is Alex.'],['My name’s Nora.','My name’s Nora.'],['Hi, I’m Alex.','Hi, I’m Alex.']],
      'Что вставить: My name ___ Alex?', ['am','is','are'],1,'My name — одно имя, поэтому is. Am используем только с I.'],
    ['A или an перед профессией','Перед названием одной профессии в I’m … обычно нужен a или an. Смотри на первый звук следующего слова: a developer, an analyst. В имени Alex артикль не нужен.',
      [['I’m a developer.','I’m a developer.'],['I’m an analyst.','I’m an analyst.'],['I’m an e-commerce analyst.','I’m an e-commerce analyst.']],
      'Что подставить: I’m ___ analyst?', ['a','an','ничего'],1,'Analyst начинается с гласного звука, поэтому an. Сравни с a developer.'],
    ['Вопрос: Are you…?','В утверждении You are Sam сначала you. Для вопроса поменяй порядок: Are you Sam? Ответы: Yes, I am. / No, I’m not. В коротком утвердительном ответе говори Yes, I am, не Yes, I’m.',
      [['Are you Sam?','Are you Sam?'],['Yes, I am.','Yes, I am.'],['No, I’m not. I’m Alex.','No, I’m not. I’m Alex.']],
      'Как спросить «Ты аналитик»?', ['Are you an analyst?','Am you an analyst?'],0,'С you выбираем are, а в вопросе ставим его перед you.'],
    ['Собираем свой устный ответ','Сначала назови имя, затем роль: Hi, my name is Alex. I’m an e-commerce analyst. Если хочешь добавить третью фразу, скажи I work with sales data — «Я работаю с данными о продажах». В analyst сильнее первый слог. В e-commerce слово commerce начинается с ударного слога.',
      [['Имя + работа','Hi, my name is Alex. I’m an e-commerce analyst.'],['I work with sales data.','I work with sales data.'],['Are you an e-commerce analyst?','Are you an e-commerce analyst?']],
      'Как начать фразу о себе «Я аналитик»?', ['My name an analyst.','I’m an analyst.'],1,'I’m an analyst — законченное предложение. Скажи две фразы о себе, не подглядывая.']
  ];
  const identityChecks=[
    ['Скажи «Я Алекс» двумя способами.','I’m Alex. My name is Alex.'],
    ['Исправь You am Sam.','You are Sam. Или You’re Sam.'],
    ['Спроси, аналитик ли собеседник, и ответь отрицательно.','Are you an analyst? No, I’m not.'],
    ['Запиши представление в две или три фразы.','Назови имя, роль и по желанию тип данных. Проверь, что не потерял am/is и an перед analyst.']
  ];
  const chapter=(title,rule,examples,prompt,options,solution,why)=>[title,rule,examples.map(x=>[x,x]),prompt,options,solution,why];
  const early = [
    {title:'Что я делаю', rows:[
      chapter('I work · простое действие','В I am Alex глагол am связывает тебя с именем. Когда говоришь, что делаешь, нужен глагол действия: I work. Не добавляй am в обычную фразу о работе. Сначала I, затем глагол, потом деталь.',
        ['I work in e-commerce.','I use Python.','I study machine learning.'],'Как сказать «Я использую Python»?',['I am use Python.','I use Python.'],1,'Use уже глагол. Между I и use не нужно am.'),
      chapter('Work in и work with','In помогает назвать сферу: work in e-commerce. With помогает назвать то, с чем работаешь: work with sales data. Аналогично I work with product data — «Я работаю с данными о товарах».',
        ['I work in e-commerce.','I work with sales data.','I work with product data.'],'Как сказать «Я работаю с данными о продажах»?',['I work in sales data.','I work with sales data.'],1,'With здесь значит «с». In используем для сферы или места.'),
      chapter('Что я не делаю','Чтобы сказать, что обычно не делаешь, ставь don’t перед глаголом: I don’t use R. Don’t — это do not. После него use остаётся в обычной форме.',
        ['I don’t use R.','I don’t work on Sundays.','I don’t write the weekly report.'],'Как сказать «Я не использую R»?',['I not use R.','I don’t use R.'],1,'Перед use тебе нужно don’t. I’m not используется в других фразах, например I’m not a developer.'),
      chapter('Читаем слово по частям','В sales сначала прочитай sale. Последняя e не слышна, a звучит /eɪ/. На конце sales слышно /z/. Теперь прочитай короткую подпись sales data как два слова. Так же начинай читать названия полей на графиках.',
        ['sale','sales','sales data'],'Какой гласный слышен в sale?',['/æ/, как в cat','/eɪ/, как в cake'],1,'Sale читается по знакомому шаблону с конечной e. В sales гласный остаётся тем же.')
    ], checks:[['Расскажи о себе тремя простыми фразами.','I work in e-commerce. I use Python. I study machine learning. Замени любую деталь своей.'],['Прочитай sales data до включения аудио.','В sales слышится /eɪ/, а не /æ/. Затем скажи, с какими данными работаешь.']]},
    {title:'Как задавать вопросы', rows:[
      chapter('Do you…?','В обычной фразе You use Python порядок прямой. Для вопроса поставь впереди Do: Do you use Python? Отвечай Yes, I do. или No, I don’t. Здесь do показывает, что ты задаёшь вопрос.',
        ['Do you use Python?','Yes, I do.','No, I don’t.'],'Как спросить «Ты используешь Python»?',['Are you use Python?','Do you use Python?'],1,'Для действия use нужен Do you. Are you — в вопросе вроде Are you an analyst?'),
      chapter('What и which','What — «что» или «какой», когда выбор открыт: What tools do you use? Which — когда выбираешь из известных вариантов: Which file do you need, A or B?',
        ['What tools do you use?','Which file do you need, A or B?','I need file B.'],'Есть два конкретных файла. Что спросить?',['Which file do you need?','Where do you need?'],0,'Which просит выбрать из вариантов. Where спрашивает о месте.'),
      chapter('Where и how','Where — «где» или «куда»: Where do you save the file? How — «как»: How do you open it? В обоих вопросах после вопросительного слова идёт do you, затем действие.',
        ['Where do you save the file?','How do you open it?','I save it in this folder.'],'Как спросить «Где ты сохраняешь файл»?',['How do you save the file?','Where do you save the file?'],1,'Where спрашивает о месте. How — о способе.'),
      chapter('Не понял — уточни','На слух do you иногда произносят слитно. Не нужно ловить каждый звук: слушай вопросительное слово и действие. Если всё равно неясно, попроси повторить или показать пример.',
        ['Could you say that again?','Could you show me an example?','Sorry, which file?'],'Как попросить показать пример?',['Could you show me an example?','Do you open the file?'],0,'Could you show me… — вежливая просьба показать.')
    ], checks:[['Спроси, пользуюсь ли я Python, и спроси, какой файл нужен.','Do you use Python? Which file do you need?'],['Не расслышал слово file. Попроси повторить вопрос.','Sorry, could you say that again?']]},
    {title:'Числа, коды и метрики', rows:[
      chapter('Цифры и обычные числа','Цифры в коде говори по одной. Код 205 звучит two zero five. Если это количество заказов, скажи two hundred and five или two hundred five. На слух это две разные задачи.',
        ['Two. Zero. Five.','Two hundred and five orders.','Your code is six one four.'],'Как лучше продиктовать код 205?',['Two zero five.','Twenty-five.'],0,'В коде нужно сохранить каждую цифру, включая ноль.'),
      chapter('Thirteen и thirty','У thirteen в отдельном слове обычно сильнее -teen, у thirty — первый слог и более слабое окончание. На плохой связи переспроси: Thirteen or thirty? Для кодов можно назвать обе цифры отдельно.',
        ['Thirteen. Thirty.','Fourteen. Forty.','Did you say thirteen or thirty?'],'Как сказать 40?',['fourteen','forty'],1,'Fourteen — 14. Forty — 40. Прослушай пару ещё раз.'),
      chapter('Десятичные числа','Точка в десятичном числе читается point. После неё удобно назвать цифры по одной: 3.25 — three point two five. В email та же точка читается dot.',
        ['Three point two five.','Zero point eight.','The rate is two point five percent.'],'Как прочитать 2.5?',['two dot five','two point five'],1,'Point используется в числе. Dot — в адресе сайта или email.'),
      chapter('Цена, количество и процент','Ставь единицу после числа: ten dollars, ten orders, ten percent. Не угадывай единицу по цифре. Если видишь 12% на графике, прочитай twelve percent, а не twelve orders.',
        ['Twelve orders.','Twelve dollars.','Twelve percent.'],'Как прочитать 12%?',['twelve percent','twelve orders'],0,'Знак % означает percent. Orders означает заказы.')
    ], checks:[['Прочитай вслух 14 заказов, 40 долларов и 2.7%.','Fourteen orders. Forty dollars. Two point seven percent.'],['Продиктуй код 804 и попроси повторить.','Eight zero four. Could you read that back to me?']]},
    {title:'Время, даты и сроки', rows:[
      chapter('Читаем часы','Начни с безопасного формата: 9:15 — nine fifteen, 9:30 — nine thirty. Для 9:00 можно сказать nine или nine o’clock. A.m. — до полудня, p.m. — после полудня.',
        ['Nine fifteen.','Nine thirty a.m.','The call starts at two p.m.'],'Как сказать 9:30?', ['nine thirteen','nine thirty'],1,'Thirty — 30. Thirteen — 13.'),
      chapter('At, on и in','At — точное время: at nine. On — день: on Friday. In — месяц или часть дня: in May, in the morning. Можно собрать всё вместе: at nine on Friday.',
        ['At nine on Friday.','In the morning.','The update goes live in May.'],'Вставь предлог: ___ Friday.',['at','on','in'],1,'С днём недели используем on.'),
      chapter('By и until','By Friday — не позже пятницы. Until Friday — действие продолжается до пятницы. Send it by Friday: отправь до срока. The site stays open until Friday: сайт остаётся доступен до пятницы.',
        ['Send it by Friday.','The site stays open until Friday.','I’ll finish the report by noon.'],'Файл нужен не позже пятницы. Что сказать?',['Send it until Friday.','Send it by Friday.'],1,'By указывает крайний срок. Until показывает, как долго длится состояние.'),
      chapter('Уточняем время и зону','В поездках и удалённой работе полезно повторить дату и часы: Just to confirm, Friday at nine? Если часовой пояс неясен, спроси Is that local time? В письменном сообщении укажи часовой пояс явно.',
        ['Just to confirm, Friday at nine?','Is that local time?','The release is at nine UTC.'],'Как уточнить, местное ли это время?',['Is that local time?','What is the file name?'],0,'Local time — местное время. Так проверяешь, что поняли одни и те же часы.')
    ], checks:[['Назначь созвон на пятницу в 09:30 и попроси подтвердить часовой пояс.','Friday at nine thirty. Is that local time?'],['Попроси прислать отчёт не позже среды.','Please send me the report by Wednesday.']]},
  ];
  const coreLessons={1:{title:'Звуки и чтение',rows:foundation,checks:foundationChecks,prefix:'foundation'},
    2:{title:'Как представиться',rows:identityLesson,checks:identityChecks,prefix:'identity'},
    ...Object.fromEntries(early.map((x,i)=>[i+3,{...x,prefix:'core-'+(i+3)}]))};
  const coreExampleRu={
    1:[['название буквы A','кошка','торт','собака'],
      ['о, об'],
      ['корабль','овца','плохой','кровать','овца → корабль'],
      ['тонкий','затем','запад','жилет','плохой / летучая мышь','чай'],
      ['шляпа → ненавидеть','набор → воздушный змей','прыгать → надеяться','резать → милый','иметь'],
      ['корабль','стул','телефон','знать','писать','карабкаться','команда / хлеб / отличный'],
      ['стол','начинать','аналитик','анализ','аналитика','конверсия','Я хочу пойти в магазин.'],
      ['Можешь произнести это по буквам?','Сэм точка Парк, собака, example точка com.','Буквы фамилии Park','Можешь повторить?']],
    2:[['Я Алекс.','Я Алекс, короткая форма.','Я аналитик.'],['Ты Сэм.','Ты Сэм, короткая форма.','Ты на нужной странице.'],
      ['Меня зовут Алекс.','Меня зовут Нора.','Привет, я Алекс.'],['Я разработчик.','Я аналитик.','Я аналитик в e-commerce.'],
      ['Ты Сэм?','Да.','Нет. Я Алекс.'],['Привет, меня зовут Алекс. Я аналитик в e-commerce.','Я работаю с данными о продажах.','Ты аналитик в e-commerce?']],
    3:[['Я работаю в e-commerce.','Я использую Python.','Я изучаю машинное обучение.'],
      ['Я работаю в e-commerce.','Я работаю с данными о продажах.','Я работаю с данными о товарах.'],
      ['Я не использую R.','Я не работаю по воскресеньям.','Я не пишу еженедельный отчёт.'],['продажа','продажи','данные о продажах']],
    4:[['Ты используешь Python?','Да.','Нет.'],['Какими инструментами ты пользуешься?','Какой файл тебе нужен, A или B?','Мне нужен файл B.'],
      ['Где ты сохраняешь файл?','Как ты его открываешь?','Я сохраняю его в этой папке.'],['Можешь повторить?','Можешь показать пример?','Прости, какой файл?']],
    5:[['Два. Ноль. Пять.','Двести пять заказов.','Твой код 614.'],['Тринадцать. Тридцать.','Четырнадцать. Сорок.','Ты сказал тринадцать или тридцать?'],
      ['Три целых двадцать пять сотых.','Ноль целых восемь десятых.','Показатель — 2,5 процента.'],['Двенадцать заказов.','Двенадцать долларов.','Двенадцать процентов.']],
    6:[['Девять пятнадцать.','Девять тридцать утра.','Созвон начинается в два дня.'],['В девять в пятницу.','Утром.','Обновление выйдет в мае.'],
      ['Отправь это не позднее пятницы.','Сайт остаётся открытым до пятницы.','Я закончу отчёт к полудню.'],
      ['Уточню: в пятницу в девять?','Это местное время?','Релиз в девять по UTC.']]
  };
  const coreDrills={
    2:["Hi, my name is Nora. I’m a developer. Are you Alex?","Как зовут говорящую и кем она работает?","Nora, developer;Nora developer",
       "Напиши «Я Алекс. Я аналитик.»","I’m Alex. I’m an analyst.;I am Alex. I am an analyst.;My name is Alex. I’m an analyst.",
       "Ответь вслух: Are you a developer? Затем назови своё имя и роль.","Начни с Yes, I am или No, I’m not. В названии профессии проверь a/an."],
    3:["I work in e-commerce. I use Python. I don’t use R at work.","Какой инструмент человек не использует?","R",
       "Напиши «Я работаю с данными о продажах.»","I work with sales data.",
       "Посмотри на подпись Sales data. Прочитай её и расскажи двумя фразами, с чем работаешь и что изучаешь.","Структура: I work with … / I study … . В sales гласный /eɪ/."],
    4:["Do you need the sales file or the returns file? I saved both in the same folder.","Какие два файла названы? Введи sales и returns через запятую.","sales, returns;sales,returns;returns, sales;returns,sales",
       "Напиши «Какие инструменты ты используешь?»","What tools do you use?",
       "Спроси, где сохранён файл. Потом представь, что не разобрал ответ, и попроси повторить.","Where do you save the file? / Could you say that again? Проверь, что не пропустил do you."],
    5:["We had fourteen orders yesterday and forty today. Today's return rate was two point five percent.","Сколько заказов сегодня и какой процент возвратов? Введи числа через запятую.","40, 2.5;40,2.5;40, 2.5%;40,2.5%",
       "Напиши 3.17 по-английски словами.","three point one seven",
       "Представь, что читаешь отчёт вслух: 13 заказов, 30 долларов, 1.8%.","Thirteen orders. Thirty dollars. One point eight percent. Для 13 и 30 выдели разные части слова."],
    6:["The call is on Friday at nine thirty local time. Please send the report by Thursday afternoon.","Во сколько созвон и к какому дню нужен отчёт? Введи время и день на английском через запятую.","9:30, Thursday;9:30,Thursday;09:30, Thursday;09:30,Thursday",
       "Напиши «Созвон в девять в пятницу.»","The call is at nine on Friday.;The call is at 9 on Friday.",
       "Голосом попроси прислать отчёт не позже среды и уточни, в каком часовом поясе пятничный созвон.","Please send the report by Wednesday. Is the call time local? Не путай by и until."]
  };
  const coreReading={
    3:['This script reads a CSV file.','Что читает скрипт?','CSV file;a CSV file;CSV','This script — «этот скрипт». Reads — «читает». A CSV file — «CSV-файл». Пока главное понять действие, а не запомнить -s в reads.'],
    4:['Which column contains the customer ID?','Какой идентификатор ищут?','customer ID;the customer ID','Column — столбец. Contains — содержит. Customer ID — идентификатор клиента.'],
    5:['Orders: 40. Return rate: 2.5%.','Введи процент возвратов как число.','2.5;2.5%','Orders — число заказов. Return rate — доля возвратов. По-английски 2.5% — two point five percent.'],
    6:['Release notes: the new dashboard goes live on Monday at 09:00 UTC.','В какой день будет доступен дашборд? Ответь по-английски.','Monday;on Monday','Release notes — заметки к выпуску. Goes live — становится доступным. On Monday — в понедельник.']
  };
  const passedChapters=(n)=>new Set(weekEvents(n,'reflection').filter(e=>e.payload?.track==='foundation'&&e.payload.correct).map(e=>e.payload.chapter));
  window.fieldFoundationAudio=[...Object.values(coreLessons).flatMap(({rows,prefix})=>rows.flatMap((row,i)=>row[2].flatMap(([,text,id],j)=>id?[]:[[prefix+'-'+i+'-'+j,text]]))),...Object.entries(coreDrills).map(([number,row])=>['core-drill-'+number,row[0]])];
  const coreKey=n=>n===1?'field-foundation-chapter':n===2?'field-identity-chapter':'field-core-chapter-'+n;
  const maxCore=Object.keys(coreLessons).length;
  const foundationDrills=window.fieldFoundationDrills||[];
  const familyScenes=window.fieldFamilyScenes||[];
  const monthRows=window.fieldMonth||[];
  window.fieldSOS?.forEach((row,i)=>window.fieldFoundationAudio.push(['sos-'+(i+1),row[1]]));
  const monthTheory=(day)=>{
    if(day<=7)return [1,Math.min(day-1,7)];
    if(day<=11)return [2,[0,2,4,3][day-8]];
    if(day<=15)return [3,[0,1,1,2][day-12]];
    if(day<=21)return [4,[0,1,2,3,3,1][day-16]];
    if(day<=25)return [5,day-22];
    return [6,Math.min(day-26,3)];
  };
  const monthEvents=d=>weekEvents(d,'reflection').filter(e=>e.payload?.track==='month');
  const monthDone=d=>monthEvents(d).some(e=>e.payload.kind==='done');
  const nextMonthDay=()=>monthRows.findIndex((_,i)=>!monthDone(i+1))+1||30;
  const monthBlocks=['Чтение и звуки','Фразы о себе','Вопросы и техническое чтение','Цифры, сроки и итог'];
  function monthMap(){
    stopAudio();escapeRecording();
    window.fieldNavigation?.('Первые 30 дней',()=>tab('home'));
    const finished=monthRows.filter((_,i)=>monthDone(i+1)).length;
    root.innerHTML=`<article class="training-shell"><div class="eyebrow">СТАРТ С НУЛЯ</div><h2>Первые 30 дней</h2><p class="muted">Два подхода по часу. В каждом два блока по 25 минут и 10 минут перерыва. Можно разделить на утро и вечер.</p><div class="panel core-step"><h3>${finished} из 30 дней завершено</h3><button class="primary" data-day="${nextMonthDay()}">${finished===30?'Открыть итоговую проверку':'Продолжить · день '+nextMonthDay()}</button></div>${monthBlocks.map((name,k)=>`<section class="panel"><h3>${name}</h3><div class="year-grid">${monthRows.slice(k*7,k===3?30:k*7+7).map(([title],i)=>{const d=k*7+i+1;return `<button data-day="${d}"><span>${String(d).padStart(2,'0')}</span> ${esc(title)}${monthDone(d)?' <small>✓</small>':''}</button>`;}).join('')}</div></section>`).join('')}</article>`;
    root.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>monthDay(Number(b.dataset.day)));
    window.scrollTo(0,0);
  }
  function monthDay(d){
    if(!monthRows[d-1])return monthMap();
    stopAudio();escapeRecording();
    window.fieldNavigation?.('День '+d,monthMap);
    const [title,script,prompt,answers,write,speakPrompt,rubric]=monthRows[d-1];
    const [lessonNumber,chapterNumber]=monthTheory(d), course=coreLessons[lessonNumber];
    const localEvents=monthEvents(d);
    const lastWriting=localEvents.filter(e=>e.payload.kind==='write').at(-1)?.payload.answer||'';
    const previous=d===1?'Перед новой темой прочитай вслух знакомые cat и dog и запиши, в каких звуках сомневаешься.':d>=8?'Не открывая записи, повтори одну фразу или правило со вчерашнего дня и одно с недели назад. Потом сверь.':'Сначала прочитай одно слово или назови правило вчерашнего дня без аудио. Потом сверь.';
    root.innerHTML=`<article class="training-shell"><div class="eyebrow">ДЕНЬ ${String(d).padStart(2,'0')} ИЗ 30</div><h2>${esc(title)}</h2><p class="muted">25 минут → перерыв 10 минут → 25 минут. Вечером такой же второй подход. Время — ориентир, уходить в следующий блок раньше можно.</p>
    <section class="panel core-step"><div class="eyebrow">ПОДХОД 1 / 25 МИНУТ</div><h3>1. Разобрать и прочитать</h3><p>${esc(previous)}</p><p><strong>Сегодня разберись:</strong> ${esc(course.rows[chapterNumber][0])}.</p><button class="utility" id="month-theory">Открыть объяснение и примеры</button><p class="muted">Попробуй прочитать пример до озвучки. Затем включи звук, повтори два раза и объясни правило по-русски своими словами.</p></section>
    <section class="panel core-step"><div class="eyebrow">ПОДХОД 1 / 25 МИНУТ</div><h3>2. Понять на слух</h3><p>Первый раз — целиком в обычном темпе, второй — по нужной детали. Перед проверкой не открывай текст.</p><div class="training-actions"><button class="utility" id="month-play">▶ Слушать</button><button class="utility" id="month-slow">Медленно</button></div><form id="month-listen"><label for="month-answer">${esc(prompt)}</label><input id="month-answer" required maxlength="200" autocomplete="off" spellcheck="false"><button class="primary">Проверить ответ</button></form><p class="feedback" id="month-listen-status" aria-live="polite"></p><details id="month-text"><summary>Текст и правильный ответ</summary><p lang="en">${esc(script)}</p><p>${esc(answers.split(';')[0])}</p></details></section>
    <section class="panel core-step"><div class="eyebrow">ПОДХОД 2 / 25 МИНУТ</div><h3>3. Написать без подсказки</h3><p>${esc(write)}</p><label for="month-write" class="muted">Твой ответ или заметки</label><textarea id="month-write" rows="4" maxlength="4000"></textarea><details><summary>Образец и критерий</summary><p>${esc(rubric)}</p></details><button class="utility" id="month-save">Сохранить ответ</button><p class="feedback" id="month-write-status" aria-live="polite"></p></section>
    <section class="panel core-step"><div class="eyebrow">ПОДХОД 2 / 25 МИНУТ</div><h3>4. Сказать своими словами</h3><p>${esc(speakPrompt)}</p><button class="utility" id="month-record">● Записать себя</button><audio id="recording" controls hidden></audio><details><summary>Как проверить себя</summary><p>${esc(rubric)}</p></details><button class="utility" id="month-say">Отметить устную попытку</button><p class="feedback" id="month-say-status" aria-live="polite"></p></section><button class="primary" id="month-finish">Завершить день</button><p class="feedback" id="month-finish-status" aria-live="polite"></p></article>`;
    get('#month-write').value=lastWriting;
    get('#month-theory').onclick=()=>{
      coreArticle(lessonNumber);
      window.fieldNavigation?.('Объяснение',()=>monthDay(d));
      const cover=get('.article-cover');
      const stay=document.createElement('button');stay.className='primary';stay.textContent='Вернуться к дню '+d;
      stay.onclick=()=>monthDay(d);cover.querySelector('.primary').replaceWith(stay);
      get('#reading-chapter-'+chapterNumber)?.scrollIntoView?.({block:'start'});
    };
    let heard=false,slow=false,peeked=false;
    const feedback=get('#month-listen-status');
    get('#month-play').onclick=()=>{heard=true;playClip('month-'+d,script,.9,feedback);};
    get('#month-slow').onclick=()=>{heard=true;slow=true;playClip('month-'+d,script,.74,feedback,.76);};
    get('#month-text').ontoggle=()=>{if(get('#month-text').open)peeked=true;};
    get('#month-listen').onsubmit=e=>{
      e.preventDefault();const answer=get('#month-answer').value.trim();if(!answer)return;
      if(!heard){feedback.textContent='Сначала включи запись.';return;}
      const correct=answers.split(';').map(normalizeAnswer).includes(normalizeAnswer(answer));
      add(d,'reflection',{track:'month',kind:'listen',answer,correct,revealed:peeked||get('#month-text').open,slow});
      feedback.textContent=correct?'Точно. Теперь сверяй и повторяй вслух.':'Пока не совпало. Послушай нужное место ещё раз.';
    };
    mountStudyPlayer({button:get('#month-play'),slow:get('#month-slow'),clip:'month-'+d,form:get('#month-listen'),transcript:get('#month-text'),onStart:rate=>{heard=true;if(rate<1)slow=true;}});
    get('#month-save').onclick=()=>{const answer=get('#month-write').value.trim();if(answer){add(d,'reflection',{track:'month',kind:'write',answer});get('#month-write-status').textContent='Ответ сохранён.';}};
    const oral=get('#month-say-status');
    get('#month-record').onclick=e=>record(e.currentTarget,oral);
    get('#month-say').onclick=()=>{add(d,'reflection',{track:'month',kind:'say'});oral.textContent='Устная попытка сохранена как отметка.';};
    get('#month-finish').onclick=()=>{
      const e=monthEvents(d);
      if(!e.some(x=>x.payload.kind==='listen'&&x.payload.correct)||!e.some(x=>x.payload.kind==='write')||!e.some(x=>x.payload.kind==='say')){
        get('#month-finish-status').textContent='Нужны верный ответ на слух, сохранённый письменный ответ и отмеченная устная попытка.';return;
      }
      if(!monthDone(d))add(d,'reflection',{track:'month',kind:'done'});
      if(d<30)monthDay(d+1);else monthMap();
    };
    window.scrollTo(0,0);
  }
  window.fieldFoundationAudio.push(...foundationDrills.map((r,i)=>['foundation-drill-'+i,r[4]]),
    ...familyScenes.flatMap(([, ,lines],i)=>lines.map(([en],j)=>['family-'+i+'-'+j,en])));
  function drills(){
    stopAudio();escapeRecording();
    window.fieldNavigation?.('Практика урока 01',()=>openCore(1));
    const solved=new Set(weekEvents(1,'reflection').filter(e=>e.payload?.track==='sound-drill'&&e.payload.correct).map(e=>e.payload.id));
    let active=foundationDrills.findIndex((_,i)=>!solved.has(i));if(active<0)active=0;
    function show(){
      stopAudio();
      const [type,title,prompt,answer,script,explain]=foundationDrills[active];
      let heard=false,accepted=solved.has(active);
      root.innerHTML=`<article class="training-shell"><div class="eyebrow">УРОК 01 · ТРЕНАЖЁР</div><h2>Слух и чтение</h2><p class="muted">Упражнение ${active+1} из ${foundationDrills.length} · решено ${solved.size}</p><div class="meter"><div style="width:${100*solved.size/foundationDrills.length}%"></div></div><section class="panel core-step"><h3>${esc(title)}</h3><p>${esc(prompt)}</p>${type==='listen'?'<div class="training-actions"><button class="utility" id="drill-play">▶ Слушать</button><button class="utility" id="drill-slow">Медленно</button></div>':''}<form id="drill-form"><label for="drill-input">Твой ответ</label><input id="drill-input" required maxlength="200" autocomplete="off" spellcheck="false"><button class="primary">Проверить</button></form><p class="feedback" aria-live="polite"></p><details id="drill-key"><summary>Подсказка и разбор</summary><p>${esc(explain)}</p></details>${type==='read'?'<button class="utility" id="drill-example" hidden>▶ Послушать и повторить</button>':''}</section><footer class="training-actions"><button class="utility" id="drill-prev" ${active===0?'disabled':''}>Предыдущее</button><button class="primary" id="drill-next" ${accepted?'':'disabled'}>${active+1===foundationDrills.length?'К уроку':'Следующее'}</button></footer></article>`;
      const feedback=get('.feedback'),next=get('#drill-next');
      const play=slow=>{heard=true;playClip('foundation-drill-'+active,script,.88,feedback,slow?.75:1);};
      if(type==='listen'){get('#drill-play').onclick=()=>play(false);get('#drill-slow').onclick=()=>play(true);}
      else {const sample=get('#drill-example');sample.hidden=!accepted;sample.onclick=()=>play(false);get('#drill-key').ontoggle=()=>{if(get('#drill-key').open)sample.hidden=false;};}
      get('#drill-form').onsubmit=e=>{
        e.preventDefault();const input=get('#drill-input').value.trim();if(!input)return;
        if(type==='listen'&&!heard){feedback.textContent='Сначала включи запись.';return;}
        const correct=normalizeAnswer(input)===normalizeAnswer(answer);
        add(1,'reflection',{track:'sound-drill',id:active,correct,answer:input,revealed:get('#drill-key').open});
        if(correct){accepted=true;solved.add(active);next.disabled=false;if(type==='read')get('#drill-example').hidden=false;}
        feedback.textContent=correct?'Точно. '+explain+' Теперь повтори вслух.':'Пока не совпало. Попробуй ещё раз или открой разбор.';
      };
      if(active+1===foundationDrills.length&&coreDone(1))next.textContent='К уроку 02';
      next.onclick=()=>{if(!accepted)return;if(active+1<foundationDrills.length){active++;show();}else openCore(coreDone(1)?2:1);};
      get('#drill-prev').onclick=()=>{if(active>0){active--;show();}};
      window.scrollTo(0,0);
    }
    show();
  }
  function family(){
    stopAudio();escapeRecording();
    window.fieldNavigation?.('С дочкой',()=>tab('home'));
    let active=0;
    const done=()=>new Set(weekEvents(1,'reflection').filter(e=>e.payload?.track==='family').map(e=>e.payload.id));
    function show(){
      const [title,action,lines]=familyScenes[active];const completed=done();
      root.innerHTML=`<article class="training-shell"><div class="eyebrow">АНГЛИЙСКИЙ ДОМА</div><h2>С дочкой</h2><p class="muted">Это подсказки для тебя. Выбери момент из вашего дня, сам послушай пример и скажи одну-две фразы во время обычного дела. Дочке не нужно отвечать по-английски.</p><section class="panel"><label for="family-case"><strong>Что вы сейчас делаете?</strong></label><select id="family-case">${familyScenes.map(([label],i)=>`<option value="${i}" ${active===i?'selected':''}>${esc(label)}${completed.has(i)?' ✓':''}</option>`).join('')}</select><p class="muted">Попробовано ситуаций: ${completed.size} из ${familyScenes.length}</p></section><section class="panel core-step"><h3>${esc(title)}</h3><p>${esc(action)}</p><div class="bilingual-list">${lines.map(([en,ru],j)=>`<div class="bilingual-entry"><div><strong lang="en">${esc(en)}</strong><small>${esc(ru)}</small></div><button class="utility clip-play" data-family-audio="${j}">▶ Слушать</button></div>`).join('')}</div><button class="utility" id="family-all">▶ Все фразы подряд</button><p class="feedback" aria-live="polite"></p><button class="primary" id="family-done">${completed.has(active)?'Сказать ещё раз сегодня':'Отметить: сказал вслух'}</button></section></article>`;
      const fb=get('.feedback');
      root.querySelectorAll('[data-family-audio]').forEach(b=>b.onclick=()=>{const j=Number(b.dataset.familyAudio);playClip('family-'+active+'-'+j,lines[j][0],.88,fb);});
      get('#family-all').onclick=()=>playClip('family-scene-'+active,lines.map(r=>r[0]).join(' '),.86,fb);
      get('#family-case').onchange=e=>{stopAudio();active=Number(e.target.value);show();};
      const dock=document.createElement('div');dock.className='family-dock';get('#family-done').before(dock);dock.append(get('#family-done'));
      const mode=document.createElement('button');mode.className='utility';mode.id='family-child-toggle';
      mode.textContent=window.fieldStudyMode?.()==='child'?'Выйти из режима одной руки':'Режим одной руки';
      mode.onclick=()=>{window.fieldSetStudyMode(window.fieldStudyMode()==='child'?'normal':'child');show();};
      get('#family-case').closest('.panel').append(mode);
      if(window.fieldStudyMode?.()==='child'&&active+1<familyScenes.length)get('#family-done').textContent='Отметить и дальше';
      get('#family-done').onclick=()=>{
        add(1,'reflection',{track:'family',id:active});
        if(window.fieldStudyMode?.()==='child'&&active+1<familyScenes.length){stopAudio();active++;show();get('#family-case').closest('.panel').scrollIntoView?.({block:'start'});return;}
        get('#family-done').textContent='Отмечено · повторить можно завтра';get('#family-done').disabled=true;fb.textContent='Ситуация сохранена. Повтори эти же фразы в другой день.';
      };
    }
    show();window.scrollTo(0,0);
  }
  window.fieldFoundationAudio.push(...familyScenes.map(([, ,lines],i)=>['family-scene-'+i,lines.map(r=>r[0]).join(' ')]));
  function coreProgress(n){return weekEvents(n,'reflection').filter(e=>e.payload?.track==='core-drill');}
  function coreDone(n){return passedChapters(n).size===coreLessons[n].rows.length && (n===1||coreProgress(n).some(e=>e.payload.kind==='listen'&&e.payload.correct)&&coreProgress(n).some(e=>e.payload.kind==='write'&&e.payload.correct)&&coreProgress(n).some(e=>e.payload.kind==='say'));}
  function coreCursor(n){
    n=Math.max(1,Math.min(maxCore,n||1));
    for(let i=1;i<n;i++)if(!coreDone(i)){n=i;break;}
    let c=0;try{c=Number(localStorage.getItem(coreKey(n)))||0;}catch{}
    const course=coreLessons[n], first=course.rows.findIndex((_,i)=>!passedChapters(n).has(i));
    const total=course.rows.length;
    return {lesson:n,chapter:Math.max(0,Math.min(first<0?total-1:first,Math.trunc(c))),total,title:course.title};
  }
  function openCore(n){const p=coreCursor(n);foundationLesson(p.chapter,p.lesson);}
  function currentCore(){let n=1;try{n=Number(localStorage.getItem('field-core-active'))||1;}catch{}return coreCursor(n);}
  function corePractice(n){
    stopAudio();escapeRecording();
    window.fieldNavigation?.('Практика',()=>openCore(n));
    const [script,question,keys,task,answers,say,review]=coreDrills[n];
    root.innerHTML=`<button class="utility" data-year-view="core" data-focus="${n}">Вернуться к объяснению</button><div class="eyebrow">ПРАКТИКА · УРОК 0${n}</div><h2>${esc(coreLessons[n].title)}</h2><p class="muted">Три попытки, как на занятии с репетитором. Диктор, письменный ответ, своя речь.</p><section class="panel core-step"><h3>1. Пойми на слух</h3><button class="utility" id="core-audio">▶ Слушать</button><button class="utility" id="core-slow">Медленно</button><form data-drill="listen"><label for="core-listen-answer">${esc(question)}</label><input id="core-listen-answer" required maxlength="200" autocomplete="off"><button class="primary">Проверить ответ</button></form><p class="feedback" aria-live="polite"></p><details><summary>Открыть текст и ключ</summary><p lang="en">${esc(script)}</p><p>${esc(keys.split(';')[0])}</p></details></section><section class="panel core-step"><h3>2. Напиши без вариантов</h3><form data-drill="write"><label for="core-write-answer">${esc(task)}</label><input id="core-write-answer" required maxlength="200" autocomplete="off"><button class="primary">Проверить фразу</button></form><p class="feedback" aria-live="polite"></p><details><summary>Показать образец</summary><p lang="en">${esc(answers.split(';')[0])}</p></details></section><section class="panel core-step"><h3>3. Ответь своим голосом</h3><p>${esc(say)}</p><button class="utility" id="core-record">● Записать себя</button><audio id="recording" controls hidden></audio><details><summary>Как проверить себя</summary><p>${esc(review)}</p></details><button class="utility" id="core-say">Отметить устную попытку</button><p class="feedback" id="core-say-feedback" aria-live="polite"></p></section><button class="primary" id="core-finish"></button>`;
    const finish=get('#core-finish');
    const reading=coreReading[n];
    if(reading){
      const [text,ask,accepted,explanation]=reading;
      const panel=document.createElement('section');panel.className='panel core-step';
      panel.innerHTML=`<h3>Дополнительно · прочитай технический фрагмент</h3><p lang="en"><strong>${esc(text)}</strong></p><form><label for="technical-answer">${esc(ask)}</label><input id="technical-answer" required maxlength="200" autocomplete="off"><button class="primary">Проверить</button></form><p class="feedback" aria-live="polite"></p><details><summary>Разобрать строку</summary><p>${esc(explanation)}</p></details>`;
      finish.before(panel);const form=panel.querySelector('form');
      buildGlossaryLinks(panel.querySelector('p[lang="en"]'));
      form.onsubmit=e=>{e.preventDefault();const answer=form.querySelector('input').value.trim();if(!answer)return;const correct=accepted.split(';').map(normalizeAnswer).includes(normalizeAnswer(answer));add(n,'reflection',{track:'core-drill',kind:'read',answer,correct,revealed:panel.querySelector('details').open});panel.querySelector('.feedback').textContent=correct?'Точно. '+explanation:'Пока не совпало. Посмотри, какое слово обозначает нужную деталь.';};
    }
    const update=()=>{finish.textContent=coreDone(n)?(n<maxCore?'Следующий урок':'К карте курса'):'Выполни три основных шага выше';finish.disabled=!coreDone(n);};
    const lf=get('[data-drill="listen"]').nextElementSibling;
    get('#core-audio').onclick=()=>playClip('core-drill-'+n,script,.9,lf);
    get('#core-slow').onclick=()=>playClip('core-drill-'+n,script,.74,lf,.74);
    root.querySelectorAll('[data-drill]').forEach(form=>{
      let revealed=false;const details=form.parentElement.querySelector('details');details.ontoggle=()=>{if(details.open)revealed=true;};
      form.onsubmit=e=>{e.preventDefault();const answer=form.querySelector('input').value.trim();if(!answer)return;const kind=form.dataset.drill;
        const clean=s=>normalizeAnswer(s).replace(/\bi'm\b/g,'i am').replace(/\s*,\s*/g,',').replace(/\s*[.!?]\s*/g,m=>m.includes('.')&&!m.includes(' ')?'.':' ');
        const correct=(kind==='listen'?keys:answers).split(';').map(clean).includes(clean(answer));
        add(n,'reflection',{track:'core-drill',kind,answer,correct,revealed:revealed||details.open});
        form.nextElementSibling.textContent=correct?'Точно. Теперь произнеси ответ вслух.':'Пока не совпало. Попробуй ещё раз или открой образец.';
        update();
      };
    });
    const listenForm=get('[data-drill="listen"]');
    mountStudyPlayer({button:get('#core-audio'),slow:get('#core-slow'),clip:'core-drill-'+n,form:listenForm,transcript:listenForm.parentElement.querySelector('details')});
    const sf=get('#core-say-feedback');
    get('#core-record').onclick=e=>record(e.currentTarget,sf);
    get('#core-say').onclick=()=>{add(n,'reflection',{track:'core-drill',kind:'say'});sf.textContent='Устная попытка отмечена.';update();};
    finish.onclick=()=>n<maxCore?openCore(n+1):map();
    update();wire();window.scrollTo(0,0);
  }
  function coreArticle(n){
    const course=coreLessons[n];
    if(!course)return map();
    stopAudio();escapeRecording();
    window.fieldNavigation?.('Весь урок',()=>openCore(n));
    const clips=[];
    const parts=course.rows.map(([heading,rule,examples,prompt,options,solution,why],i)=>{
      const buttons=examples.map(([label,script,id],j)=>{
        const index=clips.push([id||course.prefix+'-'+i+'-'+j,script])-1;
        const ru=coreExampleRu[n]?.[i]?.[j]||'';
        return `<div class="bilingual-entry"><div><strong lang="en">${esc(label)}</strong>${ru?`<small>${esc(ru)}</small>`:''}</div><button class="utility clip-play" data-article-audio="${index}" aria-label="Послушать: ${esc(label)}">▶ Слушать</button></div>`;
      }).join('');
      return `<section class="panel article-chapter" id="reading-chapter-${i}"><div class="eyebrow">ГЛАВА ${String(i+1).padStart(2,'0')}</div><h3>${esc(heading)}</h3><p class="article-rule">${esc(rule)}</p><div class="bilingual-list">${buttons}</div><details class="article-review"><summary>Вопрос и разбор</summary><p>${esc(prompt)}</p><p><strong>${esc(options[solution])}</strong> · ${esc(why)}</p></details></section>`;
    }).join('');
    root.innerHTML=`<article class="lesson-article"><header class="article-cover"><div class="eyebrow">ПОЛНЫЙ УРОК ${String(n).padStart(2,'0')}</div><h2>${esc(course.title)}</h2><p>Все объяснения и примеры на одной странице. Можно читать подряд или открыть нужную главу.</p><button class="primary" data-year-view="core" data-focus="${n}">Вернуться к занятиям по шагам</button></header><section class="panel article-toc"><h3>Оглавление</h3><ol>${course.rows.map(([heading],i)=>`<li><button data-article-chapter="${i}">${esc(heading)}</button></li>`).join('')}</ol></section><p class="feedback" aria-live="polite"></p>${parts}<section class="panel article-chapter"><div class="eyebrow">САМОПРОВЕРКА</div><h3>Попробуй сам</h3>${course.checks.map(([q,a])=>`<details class="article-review"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section><button class="primary" data-year-view="core" data-focus="${n}">К уроку по шагам</button>${n===1?'<a class="utility" href="foundation.pdf" target="_blank" rel="noopener">Оригинал · PDF</a>':''}</article>`;
    root.querySelectorAll('[data-article-chapter]').forEach(b=>b.onclick=()=>get('#reading-chapter-'+b.dataset.articleChapter).scrollIntoView?.({block:'start'}));
    root.querySelectorAll('[data-article-audio]').forEach(b=>b.onclick=()=>{const [id,script]=clips[Number(b.dataset.articleAudio)];playClip(id,script,.84,get('.feedback'));});
    root.querySelectorAll('.article-chapter strong[lang="en"]').forEach(buildGlossaryLinks);
    if(n===1){const drill=document.createElement('button');drill.className='utility';drill.textContent='20 упражнений с проверкой';drill.onclick=drills;get('.article-cover').append(drill);}
    wire();window.scrollTo(0,0);
  }
  function firstSoundChapter(){
    const stageKey='field-first-sound-step-v1';
    const clips=[
      {title:'Сначала сама буква',word:'A',ru:'Название буквы',text:'Нажми и послушай последнее слово в записи. Это название буквы A. Оно звучит примерно как «эй». Повтори только его.',id:'letter-0',en:'The letter A.',cta:'Послушать букву A'},
      {title:'Теперь слово «кошка»',word:'cat',ru:'кошка',text:'Нажми и послушай слово целиком. В середине нет «эй». Открой рот чуть шире, чем для русского «э», и повтори за записью. Не читай слово по буквам.',id:'foundation-0-1',en:'cat',cta:'Послушать cat'},
      {title:'Теперь слово «торт»',word:'cake',ru:'торт',text:'Послушай середину слова. Здесь снова слышно «эй», как в названии A. Повтори слово целиком за записью.',id:'foundation-0-2',en:'cake',cta:'Послушать cake'}
    ];
    let stage=0;try{stage=Math.max(0,Math.min(4,Number(localStorage.getItem(stageKey))||0));}catch{}
    if(stage===4&&!passedChapters(1).has(0))stage=3;
    function show(){
      stopAudio();escapeRecording();
      window.fieldNavigation?.('Урок 01 · глава 1',()=>{if(stage>0&&stage<4){stage--;show();}else map();});
      const step=clips[stage],done=stage===4,check=stage===3;
      const body=step?`<section class="panel first-sound-card" id="foundation-current"><h3>${step.title}</h3><div class="first-sound-word"><strong lang="en">${step.word}</strong><span>${step.ru}</span></div><p>${step.text}</p><p class="feedback" aria-live="polite"></p><button class="primary" id="first-action">▶ ${step.cta}</button><button class="utility first-replay" id="first-replay" hidden>↻ Послушать ещё раз</button></section>`
        :check?`<section class="panel first-sound-card" id="foundation-current"><h3>Где слышится «эй»?</h3><p>Ты послушал название A. В каком из двух слов в середине слышится такое же «эй»?</p><div class="first-choices"><button data-first-answer="0"><strong lang="en">cat</strong><small>кошка</small></button><button data-first-answer="1"><strong lang="en">cake</strong><small>торт</small></button></div><p class="feedback" aria-live="polite"></p><button class="utility" id="first-compare">▶ Сравнить A, cat и cake</button></section>`
        :`<section class="panel first-sound-card" id="foundation-current"><h3>Вот и первая разница</h3><p>В <strong lang="en">cake</strong> слышится «эй», как в названии A. В <strong lang="en">cat</strong> середина звучит иначе. Буква одна, звук в словах разный. Этого достаточно для первой главы.</p><details class="first-ipa"><summary>Как это пишут в словаре?</summary><p><strong>/eɪ/</strong> — запись того «эй», которое ты услышал в A и cake. <strong>/æ/</strong> — запись другого гласного, который ты услышал в cat. Косые черты показывают, что внутри записан звук. Ничего заучивать сейчас не нужно.</p></details><button class="primary" id="first-action">Следующая глава</button><button class="utility first-replay" id="first-restart">Пройти эту главу ещё раз</button></section>`;
      root.innerHTML=`<article class="first-sound"><div class="eyebrow">УРОК 01 · ГЛАВА 1 ИЗ 8</div><h2>Как звучит буква A</h2><p class="muted">${done?'Глава пройдена':check?'Шаг 4 из 4 · проверка':'Шаг '+(stage+1)+' из 4 · послушай и повтори'}</p><div class="meter" aria-hidden="true"><div style="width:${(done?4:stage)*25}%"></div></div>${body}<button class="utility first-article" id="first-article">Читать весь урок</button></article>`;
      get('#first-article').onclick=()=>{stopAudio();window.location.assign('./lesson01-v3-preview.html');};
      if(step){
        const btn=get('#first-action'),replay=get('#first-replay'),feedback=get('.feedback');
        let heard=false;
        const listen=()=>{
          feedback.textContent='Слушай и повтори вслух.';
          playClip(step.id,step.en,.87,feedback,.88,()=>{
            heard=true;btn.textContent=stage===0?'К слову cat':stage===1?'К слову cake':'К короткой проверке';
            replay.hidden=false;feedback.textContent='';
          });
        };
        btn.onclick=()=>{if(heard){stage++;show();}else listen();};
        replay.onclick=listen;
      }else if(check){
        const feedback=get('.feedback');
        get('#first-compare').onclick=()=>{
          const sequential=j=>{if(j<clips.length)playClip(clips[j].id,clips[j].en,.86,feedback,.86,()=>sequential(j+1));};
          sequential(0);
        };
        root.querySelectorAll('[data-first-answer]').forEach(btn=>btn.onclick=()=>{
          const correct=btn.dataset.firstAnswer==='1';
          add(1,'reflection',{track:'foundation',chapter:0,correct});
          if(correct){stage=4;show();}
          else{feedback.textContent='В cat «эй» нет. Послушай сравнение и попробуй ещё раз.';}
        });
      }else{
        get('#first-action').onclick=()=>foundationLesson(1,1);
        get('#first-restart').onclick=()=>{stage=0;show();};
      }
      try{localStorage.setItem(stageKey,String(stage));localStorage.setItem(coreKey(1),'0');localStorage.setItem('field-core-active','1');}catch{}
      window.scrollTo(0,0);
    }
    show();
  }
  function foundationLesson(i=0,number=1){
    if(number===1&&i===0){firstSoundChapter();return;}
    stopAudio();escapeRecording();
    window.fieldNavigation?.('Урок '+String(number).padStart(2,'0'),map);
    const course=coreLessons[number], chapters=course.rows;
    const [title,rule,examples,prompt,options,solution,why]=chapters[i];
    const mastered=passedChapters(number);
    const firstUnfinished=chapters.findIndex((_,j)=>!mastered.has(j));
    const available=firstUnfinished<0?chapters.length-1:firstUnfinished;
    if(i>available){foundationLesson(available,number);return;}
    root.innerHTML=`<button class="utility" data-year-view="map">К карте года</button><div class="eyebrow">УРОК 0${number} · С НУЛЯ</div><h2>${esc(course.title)}</h2><p class="muted">Открывай по одной главе. Теория → образец → повтор вслух → проверка.</p><details class="panel"><summary>Как распределить урок на неделю</summary><p>Занятие 1 — первые 2–3 главы. Занятие 2 — остальные главы или сколько успеешь без спешки. Занятие 3 — повтор и запись себя, затем практика без текста. Занятие 4 — итоговое задание на новом примере. По 15–25 минут. В короткий день достаточно одной главы или пяти минут повтора.</p></details><details class="panel" ${i===0?'open':''}><summary>Оглавление · ${mastered.size} из ${chapters.length} глав проверено</summary><div class="year-grid">${chapters.map(([name],j)=>`<button data-chapter="${j}" ${i===j?'aria-current="step"':''}>${mastered.has(j)?'✓ ':''}${j+1}. ${esc(name)}</button>`).join('')}</div></details><section id="foundation-current" class="panel sound-card"><div class="eyebrow">ГЛАВА ${i+1} / ${chapters.length}</div><h3>${esc(title)}</h3><p>${esc(rule)}</p><h4>Послушай → повтори</h4>${examples.map(([label],j)=>`<button class="utility" data-example="${j}">▶ ${esc(label)}</button>`).join('')}<h4>Проверь себя</h4><p>${esc(prompt)}</p>${options.map((label,j)=>`<button class="utility" data-choice="${j}">${esc(label)}</button>`).join('')}<p class="feedback" aria-live="polite"></p><button class="utility" id="foundation-record">● Записать себя</button><audio id="recording" controls hidden></audio></section><button class="primary" id="foundation-next">${i+1<chapters.length?'Следующая глава':'К практике по уроку'}</button><details class="panel" id="core-practice"><summary>Практика по всему уроку и разбор</summary>${course.checks.map(([q,a])=>`<details class="panel"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</details>${number===1?'<a class="utility" href="foundation.pdf" target="_blank" rel="noopener">Оригинал урока · PDF</a>':''}`;
    const feedback=get('.feedback');
    const reader=document.createElement('button');reader.className='utility lesson-reader';reader.textContent='Читать весь урок';reader.onclick=()=>coreArticle(number);get('h2').after(reader);
    if(number===1){const drill=document.createElement('button');drill.className='utility lesson-reader';drill.textContent='Тренажёр · 20 заданий';drill.onclick=drills;reader.after(drill);}
    const labels=coreExampleRu[number]?.[i]||[];
    root.querySelectorAll('[data-example]').forEach((b,j)=>{
      if(!labels[j])return;
      const wrapper=document.createElement('div');wrapper.className='lesson-example';b.before(wrapper);
      wrapper.append(b);const translation=document.createElement('small');translation.lang='ru';translation.textContent=labels[j];wrapper.append(translation);
    });
    root.querySelectorAll('[data-chapter]').forEach(b=>{
      b.disabled=Number(b.dataset.chapter)>available;
      b.onclick=()=>{foundationLesson(Number(b.dataset.chapter),number);get('#foundation-current').scrollIntoView?.();};
    });
    const next=get('#foundation-next');
    let passed=mastered.has(i);
    if(!passed)next.textContent='Дальше после проверки';
    root.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{
      const [,text,id]=examples[Number(b.dataset.example)];playClip(id||course.prefix+'-'+i+'-'+b.dataset.example,text,.8,feedback);
    });
    root.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{
      const correct=Number(b.dataset.choice)===solution;add(number,'reflection',{track:'foundation',chapter:i,correct});feedback.textContent=(correct?'Верно. ':'Пока нет. ')+why;
      if(correct){passed=true;next.textContent=i+1<chapters.length?'Следующая глава':'К практике по уроку';}
    });
    get('#foundation-record').onclick=e=>record(e.currentTarget,feedback);
    next.onclick=()=>{
      if(!passed){feedback.textContent='Сначала попробуй ответить на вопрос в этой главе. Если не вышло, прочитай разбор и попробуй снова.';return;}
      if(i+1<chapters.length){foundationLesson(i+1,number);get('#foundation-current').scrollIntoView?.();}
      else if(number===1){drills();}
      else corePractice(number);
    };
    try { localStorage.setItem(coreKey(number),String(i));localStorage.setItem('field-core-active',String(number)); } catch {}
    wire();
  }
  function lesson(n){
    stopAudio();escapeRecording();
    window.fieldNavigation?.('Практика недели',map);
    const [title,script,prompt,answers,phrase,translation,speaking]=rows[n-1];
    const [freshScript,freshPrompt,freshAnswers]=window.fieldListening[n-1];
    const normalize=normalizeAnswer;
    const phase=Math.floor((n-1)/4);
    const focus=n<=12?'Повтори короткими кусками. Отдельно проговори буквы, цифры или ключевое слово.':n<=24?'Выдели голосом главное слово. Повтори реплику группами, где слышишь паузы.':n<=36?'Повтори за диктором с небольшой задержкой. Не проглатывай цифры и отрицания.':'Перескажи мысль без текста. Затем послушай снова и сравни, какие детали упустил.';
    let revealed=false, listened=false;
    root.innerHTML=`<button class="utility" id="year-back">К карте года</button><div class="eyebrow">НЕДЕЛЯ ${n} / ${n%4===0?'КОНТРОЛЬНАЯ':'ТРЕНИРОВКА'}</div><h2>${esc(title)}</h2>
    <section class="panel"><h3>01 · Услышь</h3><button class="utility" id="year-play">▶ Слушать</button><button class="utility" id="year-slow">Медленно</button><form id="year-form"><label for="year-answer">${esc(prompt)}</label><input id="year-answer" required maxlength="200" autocomplete="off" spellcheck="false"><button class="primary">Проверить</button></form><p class="feedback" aria-live="polite"></p><details id="transcript"><summary>Открыть текст</summary><p lang="en">${esc(script)}</p></details></section>
    <section class="panel"><h3>02 · Повтори и скажи своё</h3><p>${esc(focus)}</p><p><strong>${esc(speaking)}</strong></p><button class="utility" id="year-record">● Записать себя</button><audio id="recording" controls hidden></audio><button class="utility" id="year-repeat">Отметить повтор</button><p class="feedback" id="oral-status" aria-live="polite"></p></section>
    <section class="panel"><h3>03 · Карточка недели</h3><div class="phrase-art" aria-hidden="true">${art[phase]}</div><p>${esc(translation)}</p><details><summary>Показать фразу</summary><p lang="en">${esc(phrase)}</p><button class="utility" id="card-play">▶ Озвучить</button></details><button class="utility" data-known="yes">Вспомнил</button><button class="utility" data-known="no">На повтор</button><p class="feedback" id="card-status" aria-live="polite"></p></section>
    <section class="panel"><h3>04 · Домашка и разбор</h3><label for="year-homework">Напиши ответ или краткий пересказ. Можно добавить, что было трудно.</label><textarea id="year-homework" rows="4" maxlength="4000"></textarea><button class="primary" id="year-save">Сохранить в журнал</button><p class="feedback" id="year-saved" aria-live="polite"></p></section>
    <section class="panel sound-card" id="fresh"><div class="eyebrow">НОВАЯ СИТУАЦИЯ</div><h3>05 · Понял с первого раза?</h3><p class="muted">Первый раз слушай в обычном темпе и не открывай текст. Потом ответь, сверь себя и повтори ключевую фразу вслух.</p><button class="utility" data-fresh-play>▶ Слушать</button><button class="utility" data-fresh-slow>Медленно</button><form data-fresh-form><label for="fresh-answer">${esc(freshPrompt)}</label><input id="fresh-answer" maxlength="200" required autocomplete="off" spellcheck="false"><button class="primary">Проверить</button></form><p class="feedback" data-fresh-feedback aria-live="polite"></p><details data-fresh-text><summary>Открыть текст и ключ</summary><p lang="en">${esc(freshScript)}</p><p><strong>Ответ.</strong> ${esc(freshAnswers.split(';')[0])}</p></details><button class="utility" data-fresh-repeat>Отметить устный повтор</button><p class="feedback" data-fresh-repeat-status aria-live="polite"></p></section>
    ${n<52?'<button class="utility" id="year-next">Следующая неделя</button>':''}`;
    const feedback=get('.feedback');
    get('#year-homework').value=weekEvents(n,'homework').at(-1)?.payload?.text||'';
    const audio = async slower=>{
      listened=true;playClip('year-'+n,script,slower?.74:.93,feedback,slower?.76:1);
    };
    get('#year-play').onclick=()=>audio(false);
    get('#year-slow').onclick=()=>audio(true);
    get('#transcript').ontoggle=e=>{if(e.target.open)revealed=true;};
    get('#year-form').onsubmit=e=>{
      e.preventDefault();
      const answer=get('#year-answer').value.trim();if(!answer)return;
      const correct=answers.split(';').map(normalize).includes(normalize(answer));
      add(n,'listen',{answer,correct,revealed,listened,checkpoint:n%4===0});
      feedback.textContent=correct?'Точно. Теперь проверь себя по тексту.':'Пока не совпало. Послушай ещё раз или сверь с текстом.';
    };
    const freshFeedback=get('[data-fresh-feedback]');
    const freshText=get('[data-fresh-text]');
    let freshListened=false, freshRevealed=false, freshSlowed=false;
    get('[data-fresh-play]').onclick=()=>{freshListened=true;playClip('listen-'+n,freshScript,.94,freshFeedback);};
    get('[data-fresh-slow]').onclick=()=>{freshListened=true;freshSlowed=true;playClip('listen-'+n,freshScript,.76,freshFeedback,.76);};
    freshText.ontoggle=()=>{if(freshText.open)freshRevealed=true;};
    get('[data-fresh-form]').onsubmit=e=>{
      e.preventDefault();
      const answer=get('#fresh-answer').value.trim();if(!answer)return;
      const correct=freshAnswers.split(';').map(normalizeAnswer).includes(normalizeAnswer(answer));
      add(n,'listen',{track:'extra-listening',answer,correct,revealed:freshRevealed||freshText.open,listened:freshListened,slowed:freshSlowed,checkpoint:n%4===0});
      freshFeedback.textContent=correct?'Точно. Теперь скажи ключевую фразу по памяти.':'Пока не совпало. Послушай ещё раз или открой ключ.';
    };
    mountStudyPlayer({button:get('#year-play'),slow:get('#year-slow'),clip:'year-'+n,form:get('#year-form'),transcript:get('#transcript'),onStart:()=>{listened=true;}});
    mountStudyPlayer({button:get('[data-fresh-play]'),slow:get('[data-fresh-slow]'),clip:'listen-'+n,form:get('[data-fresh-form]'),transcript:freshText,onStart:rate=>{freshListened=true;if(rate<1)freshSlowed=true;}});
    get('[data-fresh-repeat]').onclick=()=>{add(n,'repeat',{track:'extra-listening',selfCheck:true});get('[data-fresh-repeat-status]').textContent='Устная попытка отмечена.';};
    get('#year-record').onclick=e=>record(e.currentTarget,get('#oral-status'));
    get('#year-repeat').onclick=()=>{add(n,'repeat',{selfCheck:true});get('#oral-status').textContent='Устная попытка отмечена.';};
    get('#card-play').onclick=()=>playClip('card-'+n,phrase,.9,get('#card-status'));
    root.querySelectorAll('[data-known]').forEach(b=>b.onclick=()=>{const known=b.dataset.known==='yes';add(n,'card',{known});get('#card-status').textContent=known?'Отмечено. Фраза вернётся в повторение.':'Отмечено на повтор завтра.';});
    get('#year-save').onclick=()=>{const text=get('#year-homework').value.trim();if(!text)return;get('#year-saved').textContent=add(n,'homework',{text,checkpoint:n%4===0})?'Сохранено в журнал.':'Не удалось сохранить в браузере. Выгрузи журнал для копии.';};
    get('#year-back').onclick=map;
    if(n===1){
      const base=document.createElement('button');base.className='utility';base.textContent='Сначала урок «Звуки и чтение»';base.onclick=()=>window.fieldYearOpen('foundation');get('#year-back').after(base);
      if(passedChapters(1).size===foundation.length){
        const next=document.createElement('button');next.className='primary';next.textContent='Урок 02 · Как представиться';next.onclick=()=>window.fieldYearOpen('identity');root.append(next);
      }
    }
    if(window.fieldGrammar.some(r=>Number(r[0])===n)){
      const jump=document.createElement('button');jump.className='utility';jump.textContent='Правило недели';jump.onclick=()=>grammar(n);get('#year-back').after(jump);
    }
    if(n<52)get('#year-next').onclick=()=>lesson(n+1);
    window.scrollTo(0,0);
  }
  window.fieldYearProgress=()=>{
    const listens=events.filter(e=>e.type==='listen');
    const grammar=events.filter(e=>e.payload?.track==='grammar');
    const phrases=events.filter(e=>e.payload?.track==='phrase'&&e.type==='repeat');
    const last=events.filter(e=>e.type==='listen'||e.type==='homework'||e.payload?.track==='grammar').at(-1)?.week;
    const core=events.filter(e=>e.payload?.track==='core-drill');
    return {weeks:summary(), listened:listens.filter(e=>e.payload?.listened).length,
      first:listens.filter((e,i)=>e.payload?.correct&&!e.payload?.revealed&&!e.payload?.slowed&&!listens.slice(0,i).some(x=>x.week===e.week&&x.payload?.track===e.payload?.track)).length,
      answers:listens.length, correct:listens.filter(e=>e.payload?.correct).length,
      mistakes:[...listens,...grammar,...core].filter(e=>e.payload?.correct===false).length,
      oral:events.filter(e=>e.type==='repeat'&&e.payload?.track!=='phrase').length,
      homework:new Set(events.filter(e=>e.type==='homework').map(e=>e.week)).size,
      grammar:grammar.filter(e=>e.payload?.correct).length, grammarAttempts:grammar.length,
      checkpoints:new Set(listens.filter(e=>e.payload?.correct&&e.payload?.checkpoint).map(e=>e.week)).size,
      phrases:new Set(phrases.map(e=>e.payload?.id)).size, totalPhrases:window.fieldPhrases.length,
      coreDone:Object.keys(coreLessons).map(Number).filter(coreDone).length, coreReady:maxCore, last};
  };
  window.fieldYearOpen=(view='map',focus)=>{
    if(view==='resume'){const p=currentCore();foundationLesson(p.chapter,p.lesson);}
    else if(view==='foundation'||view==='identity'||view==='core')openCore(view==='identity'?2:view==='core'?Number(focus):1);
    else if(view==='family')family();
    else if(view==='month')monthMap();
    else if(view==='drills')drills();
    else if(view==='phrase')phrasebook();
    else if(view==='grammar')grammar(focus);
    else if(view==='lesson')lesson(Number(focus)||1);
    else map();
  };
  window.fieldYearSync=sync;
  window.fieldJournalEntries=()=>events.slice();
  window.fieldLogAttempt=(payload,week)=>add(week||currentCore().lesson,'reflection',payload);
  window.fieldTodayVisit=(id)=>{
    if(id==='warm'){
      const current=currentCore(), n=current.lesson;
      lesson(n);
      root.querySelector('#card-play')?.closest('section')?.scrollIntoView?.({block:'start'});
    }else if(id==='listen'||id==='output'){
      monthDay(nextMonthDay());
      const target=get(id==='listen'?'#month-listen':'#month-write');
      target?.closest('section')?.scrollIntoView?.({block:'start'});
    }else if(id==='errors'){
      map();
      const heading=get('#journal-out')?.closest('.panel'), details=heading?.querySelector('details');
      if(details)details.open=true;
      heading?.scrollIntoView?.({block:'start'});
    }
    window.fieldNavigation?.('Сессия «Сегодня»',()=>tab('home'));
  };
  window.fieldCoreTitle=n=>coreLessons[n]?.title;
  window.fieldCoreCursor=currentCore;
  window.fieldCorePracticeOpen=n=>{
    if(n===1&&coreDone(1)){drills();return;}
    if(n>1&&coreLessons[n]&&passedChapters(n).size===coreLessons[n].rows.length&&coreDone(n-1))corePractice(n);
    else openCore(n);
  };
  window.fieldYearView=()=>{window.fieldYearOpen();sync().then(ok=>{if(ok&&!root.hidden&&get('#journal-out'))map();});};
  if (!document.querySelector('#home')?.hidden && typeof refresh==='function')refresh();
})();

document.getElementById('phone-course').onclick=()=>{tab('year');document.querySelector('[data-full-course]').click()};
