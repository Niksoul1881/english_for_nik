const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
const key = 'field-english-v1';
let state = {mode:'core', done:{}, sessions:{}, dark:false, score:{}};
try { Object.assign(state, JSON.parse(localStorage.getItem(key) || '{}')); } catch {}
const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} };
const studyMode=()=>['night','child'].includes(state.studyMode)?state.studyMode:'normal';
window.fieldStudyMode=studyMode;
window.fieldCanPlay=()=>studyMode()==='normal'||state.modeSound===true;
window.fieldCanVibrate=()=>studyMode()==='normal';
window.fieldSoundOff='Звук выключен в этом режиме. Его можно включить в «Я».';
window.fieldSetStudyMode=mode=>{
  if(!['normal','night','child'].includes(mode))return;
  if(studyMode()!==mode)state.modeSound=false;
  state.studyMode=mode;save();theme();
  if(!window.fieldCanPlay()){stopAudio();document.querySelectorAll('audio').forEach(x=>x.pause());}
};
const steps = [
  ['Запиши адрес','Включи звук и запиши адрес целиком.','It’s Maya dot Fox at example dot com.','maya.fox@example.com','@ — at, точка — dot.'],
  ['Назови свой email','Продиктуй вслух sam.park@example.com.','','','Самопроверка — слышны обе точки, at и обе части имени.'],
  ['Исправь собеседника','Ты сказал Park. Послушай, как тебя поняли, и поправь фамилию.','Sorry, was that Clark?','','Например, Sorry, it’s Park. P-A-R-K.'],
  ['Различи буквы','Запиши три буквы в том же порядке, без пробелов.','Your code is B, P, T.','bpt','Если путаются B и P, произнеси их отдельно.'],
  ['Запиши номер','Введи четыре цифры номера заказа.','Your order number is five zero two nine.','5029','Цифры в номере удобно читать по одной.'],
  ['Расскажи о работе','Ответь вслух на вопрос одной фразой.','What do you do?','','Например, I work in e-commerce.'],
  ['Новый звонок','Ты оставляешь контакты. Назови Alex Reed и alex.reed@example.com, затем уточни написание фамилии.','Could I have your name and email address? Was that Alex Read?','','Сверь имя, адрес и уточнение R-E-E-D.'],
  ['Подтверди номер','Введи номер, затем повтори его вслух.','Your reference number is two six zero four.','2604','Повтори номер по одной цифре.']
];
const modes = {quick:[0,1],core:[0,1,2,3,4,5],deep:[0,1,2,3,4,5,6,7]};
let recorder, stream, recordingURL, generation = 0;
const mp3 = new Audio();
const files = new Set([...(window.fieldAudioFiles||[]),...reviewDeck.map(card=>card.audio),...lessonGloss.map(card=>card.audio)]);
const stopAudio = () => { window.fieldStudyStop?.();mp3.onended=null;mp3.pause(); window.speechSynthesis?.cancel(); };
function playClip(id, script, rate, feedback, playbackRate=1, onEnd) {
  if(!window.fieldCanPlay()){feedback.textContent=window.fieldSoundOff;return;}
  stopAudio();
  if (!files.has(id)) { speak(script, rate, feedback,onEnd); return; }
  mp3.src = 'audio/' + id + '.mp3';
  mp3.playbackRate = playbackRate;
  if(onEnd)mp3.onended=()=>{mp3.onended=null;if(feedback.isConnected)onEnd();};
  mp3.play().catch(e => { if(feedback.isConnected&&e.name!=='AbortError') speak(script, rate, feedback,onEnd); });
}
const escapeRecording = () => {
  window.fieldGameStop?.();
  window.fieldVoiceLeave?.();
  generation++;
  if(recorder?.state === 'recording') recorder.stop();
  stream?.getTracks().forEach(t=>t.stop());
  recorder = stream = null;
  if(recordingURL) URL.revokeObjectURL(recordingURL);
  recordingURL = null;
};
function theme() {
  document.body.dataset.studyMode=studyMode();
  document.body.classList.toggle('dark',state.dark||studyMode()==='night');
  const color = studyMode()==='night'?'#0c1916':state.dark?'#122622':'#f5f0e5';
  document.querySelector('meta[name=theme-color]').content=color;
  tg?.setHeaderColor?.(color);
  tg?.setBackgroundColor?.(color);
}
document.addEventListener('play',e=>{if(e.target instanceof HTMLAudioElement&&!window.fieldCanPlay())e.target.pause();},true);
$('#theme').onclick=()=>{state.dark=!state.dark;save();theme();};
let routeBack=null;
function routeBar(title,back){

  routeBack=back;
  $('#route-bar').hidden=!back;
  $('#route-title').textContent=title;
  try { if(back||$('#sos-dialog')?.open)tg?.BackButton?.show();else tg?.BackButton?.hide(); } catch {}
}
window.fieldNavigation=routeBar;
const goBack=()=>$('#sos-dialog')?.open?$('#sos-dialog').close():$('#word-dialog')?.open?$('#word-dialog').close():routeBack?.();
$('#route-back').onclick=goBack;
$('#route-exit').onclick=()=>tab('home');
try{tg?.BackButton?.onClick(goBack);}catch{}
function tab(id) {
  if(window.schoolGo&&id==='home')return window.schoolGo(0)
  escapeRecording();
  stopAudio();
  routeBar(({year:'Курс',sounds:'Аудио',practice:'Практика',progress:'Прогресс'})[id]||'',id==='home'?null:()=>tab('home'));
  for(const name of ['home','practice','sounds','year','progress']) $('#'+name).hidden=name!==id;
  all('nav button').forEach(b=>b.dataset.tab===id ? b.setAttribute('aria-current','page') : b.removeAttribute('aria-current'));
  if(id==='home') refresh();
  if(id==='practice') practice();
  if(id==='sounds') soundBank();
  if(id==='year') window.fieldYearView?.();
  if(id==='progress') progress();
  window.scrollTo(0,0);
}
function openTrack(track){
  if(track==='sounds'){bankSection=1;tab('sounds');return;}
  tab('year');window.fieldYearOpen?.(track);
}
document.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>openTrack(b.dataset.track));
function refresh(){
  all('.modes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));
  const p=window.fieldCoreCursor?.()||{lesson:1,chapter:0,total:8,title:'Звуки и чтение'};
  $('#current-lesson-title').textContent=p.title;
  $('#today-position').textContent=`Урок ${p.lesson} · глава ${p.chapter+1} из ${p.total}`;
  renderTodayPlan();
}
const todayOptions={30:[5,10,5,5,5,0],60:[10,15,15,10,10,0],120:[15,25,25,30,15,10]};
const todayBlocks=[['warm','Разминка · повторение карточек'],['new','Новое · глава урока'],['listen','Слух и произношение'],['output','Письмо и речь'],['errors','Разбор ошибок'],['break','Перерыв']];
function todayDuration(){try{const n=Number(localStorage.getItem('field-today-minutes'));if(todayOptions[n])return n;}catch{}return 60;}
function todayRecord(){
  const now=new Date();
  const date=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
  let saved;try{saved=JSON.parse(localStorage.getItem('field-today-checks')||'null');}catch{}
  return saved?.date===date&&Array.isArray(saved.checked)?saved:{date,checked:[]};
}
function openTodayBlock(id){
  if(id==='warm'){tab('sounds');openReview(()=>tab('home'));return;}
  if(id==='errors'){tab('sounds');openErrorLog(()=>tab('home'));return;}
  if(id==='new'){openTrack('resume');return;}
  tab('year');window.fieldTodayVisit?.(id);
}
function renderTodayPlan(){
  const minutes=todayDuration(), durations=todayOptions[minutes], rec=todayRecord();
  const active=todayBlocks.map(([id,label],i)=>({id,label,length:durations[i]})).filter(x=>x.length>0);
  const finished=active.every(x=>rec.checked.includes(x.id));
  const box=$('#today-plan');
  box.innerHTML=`<h3>План на сегодня · ${minutes} мин</h3><div class="today-blocks">${active.map(({id,label,length})=>`<div class="today-block"><label><input type="checkbox" data-today-check="${id}" ${rec.checked.includes(id)?'checked':''}><span>${label}</span></label><span class="today-minutes">${length} мин</span>${id==='break'?'':'<button class="utility" data-today-open="'+id+'" aria-label="Открыть: '+label+'">Открыть</button>'}</div>`).join('')}</div><p class="muted" id="today-result" aria-live="polite">${finished?'Сессия на сегодня завершена.':'Отмечай блоки после занятия. Незавершённое не переносится долгом.'}</p>`;
  box.querySelectorAll('[data-today-check]').forEach(el=>el.onchange=()=>{
    const r=todayRecord(), set=new Set(r.checked);
    if(el.checked)set.add(el.dataset.todayCheck);else set.delete(el.dataset.todayCheck);
    try{localStorage.setItem('field-today-checks',JSON.stringify({date:r.date,checked:[...set]}));}catch{}
    $('#today-result').textContent=active.every(x=>set.has(x.id))?'Сессия на сегодня завершена.':'Отмечай блоки после занятия. Незавершённое не переносится долгом.';
  });
  box.querySelectorAll('[data-today-open]').forEach(b=>b.onclick=()=>openTodayBlock(b.dataset.todayOpen));
}
all('nav button').forEach(b=>b.onclick=()=>{
  let active=1;try{active=Number(localStorage.getItem('field-core-active'))||1;}catch{}
  if(b.dataset.tab==='practice'&&window.fieldCorePracticeOpen){
    tab('year'); window.fieldCorePracticeOpen(active);
    all('nav button').forEach(x=>x===b?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
  }else tab(b.dataset.tab);
});
all('.modes button').forEach(b=>b.onclick=()=>{state.mode=b.dataset.mode;save();refresh();});
$('#start').onclick=()=>openTrack('resume');
const sos=$('#sos-dialog');
let sosOffline=false;
if('serviceWorker' in navigator&&window.isSecureContext){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    sosOffline=true;const status=$('#sos-status');if(status)status.textContent='Фразы и озвучка сохранены для работы без интернета.';
  }).catch(()=>{});
}
function renderSOS(presented=null){
  stopAudio();
  const rows=window.fieldSOS||[];
  const groups=[...new Set(rows.map(r=>r[0]))], index=presented;
  if(index!==null){
    sos.innerHTML='<header><button class="utility" id="sos-list">‹ Все фразы</button><button class="utility" data-sos-close>Закрыть</button></header><div class="sos-present"><strong lang="en"></strong><p></p><button class="primary" data-sos-play>Слушать</button><p class="feedback" aria-live="polite"></p></div>';
    sos.querySelector('strong').textContent=rows[index][1];
    sos.querySelector('.sos-present p').textContent=rows[index][2];
    $('#sos-list').onclick=()=>renderSOS();
    sos.querySelector('[data-sos-play]').onclick=()=>playClip('sos-'+(index+1),rows[index][1],.86,sos.querySelector('.feedback'));
  }else{
    const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    sos.innerHTML=`<header><h2>SOS</h2><button class="utility" data-sos-close>Закрыть</button></header><p id="sos-status" class="muted">${sosOffline?'Фразы и озвучка сохранены для работы без интернета.':'Для первого сохранения офлайн-озвучки нужен интернет.'}</p><p class="feedback" aria-live="polite"></p>${groups.map(group=>`<section class="panel"><h3>${esc(group)}</h3>${rows.map(([g,en,ru],i)=>g===group?`<div class="bilingual-entry"><button class="sos-phrase" data-sos-present="${i}"><strong lang="en">${esc(en)}</strong><small>${esc(ru)}</small></button><button class="utility clip-play" data-sos-row="${i}" aria-label="Послушать: ${esc(ru)}">▶</button></div>`:'').join('')}</section>`).join('')}`;
    sos.querySelectorAll('[data-sos-present]').forEach(b=>b.onclick=()=>renderSOS(Number(b.dataset.sosPresent)));
    sos.querySelectorAll('[data-sos-row]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.sosRow);playClip('sos-'+(i+1),rows[i][1],.86,sos.querySelector('.feedback'));});
  }
  sos.querySelector('[data-sos-close]').onclick=()=>sos.close();
  sos.scrollTop=0;
}
$('#sos-open').onclick=()=>{renderSOS();sos.showModal();try{tg?.BackButton?.show();}catch{}};
sos.addEventListener('close',()=>{stopAudio();if(!routeBack)try{tg?.BackButton?.hide();}catch{}});
function speak(script, rate, feedback,onEnd){
  if(!window.speechSynthesis || !window.SpeechSynthesisUtterance){feedback.textContent='На этом устройстве озвучка недоступна.';return;}
  const u=new SpeechSynthesisUtterance(script);
  u.lang='en-GB';u.rate=rate;
  if(onEnd)u.onend=()=>{if(feedback.isConnected)onEnd();};
  u.onerror=e=>{if(feedback.isConnected&&!['canceled','interrupted'].includes(e.error)) feedback.textContent='Не удалось включить озвучку.';};
  speechSynthesis.cancel();speechSynthesis.speak(u);
}
let bankSection = 1;
const phoneticEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phoneticData=()=>Object.entries(window.fieldAudio)[1][1];
function phoneticWord([row,i]){
  if(row>=100){const [en,ru]=window.fieldSoundExtraRows[row-100][i];return {en,ru,id:'sound-'+en.toLowerCase()};}
  return {en:phoneticData()[row][1].split(' | ')[i],ru:window.fieldAudioRu['Звуки'][row][i],id:'bank-1-'+row+'-'+i};
}
const phoneticStateKey='field-phonetics-v1';
function phoneticState(){try{return JSON.parse(localStorage.getItem(phoneticStateKey)||'{}')||{};}catch{return {};}}
function phoneticSave(symbol,detail){
  try{
    const state=phoneticState(),old=state[symbol]||{}
    const next={...old,...detail,updated:Date.now()}
    if(detail.total&&old.total&&old.correct*detail.total>detail.correct*old.total){
      next.correct=old.correct;next.total=old.total
    }
    state[symbol]=next
    localStorage.setItem(phoneticStateKey,JSON.stringify(state))
    window.dispatchEvent(new Event('phonetic-progress'))
  }catch{}
}
function mouthDrawing(kind){
  const vowels={'high':[68,45],'near-high':[89,65],'low-front':[104,121],'mid-front':[79,90],'mid-centre':[133,105],'centre':[136,81],
    'back-low-round':[163,120],'back-mid-round':[178,89],'back-near-high':[172,63],'back-high-round':[191,48],'back-low-open':[166,128],'central-mid-long':[134,89]};
  const glides={'glide-ei':[[83,92],[78,57]],'glide-ai':[[125,122],[83,59]],'glide-oi':[[173,93],[87,58]],'glide-ou':[[132,86],[172,60]],'glide-au':[[124,126],[171,62]],'glide-ie':[[86,57],[133,87]],'glide-ee':[[86,81],[133,91]],'glide-ue':[[171,59],[136,85]]};
  if(glides[kind]){
    const [[x,y],[ex,ey]]=glides[kind], angle=Math.atan2(ey-y,ex-x);
    const wing=(offset)=>[ex-13*Math.cos(angle+offset),ey-13*Math.sin(angle+offset)];
    return `<svg viewBox="0 0 250 161" role="img" aria-label="Схема плавного движения языка в пределах одного слога"><path d="M56 31h151l-36 104H104zM76 84h112m-57-52 8 103" fill="none" stroke="currentColor" opacity=".27"/><path d="M${x} ${y}L${ex} ${ey}M${wing(-.55).join(' ')}L${ex} ${ey}L${wing(.55).join(' ')}" fill="none" stroke="#f4bc45" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="6" fill="#f4bc45"/><g fill="currentColor" font-size="12"><text x="54" y="21">Вперёд</text><text x="165" y="21">Назад</text><text x="9" y="47">Высоко</text><text x="15" y="123">Низко</text></g></svg>`;
  }
  if(vowels[kind]){
    const [x,y]=vowels[kind];
    return `<svg viewBox="0 0 250 161" role="img" aria-label="Примерная область подъёма языка"><path d="M56 31h151l-36 104H104zM76 84h112m-57-52 8 103" fill="none" stroke="currentColor" opacity=".27"/><circle cx="${x}" cy="${y}" r="12" fill="#f4bc45" /><circle cx="${x}" cy="${y}" r="4" fill="#163b34"/><g fill="currentColor" font-size="12"><text x="54" y="21">Вперёд</text><text x="165" y="21">Назад</text><text x="9" y="47">Высоко</text><text x="15" y="123">Низко</text></g></svg>`;
  }
  const lip=['round','lip-teeth','lips-stop','lips-nasal'].includes(kind);
  const points={'teeth':[61,76],'front-ridge':[93,63],'lip-teeth':[43,83],'round':[35,73],'lips-stop':[38,76],'lips-nasal':[38,76],
    'ridge-closure':[87,62],'velar-stop':[153,59],'glottal':[187,96],'ridge-nasal':[87,62],'velar-nasal':[153,59],
    'lateral':[86,62],'r-approach':[107,75],'palatal':[123,61]};
  const [x,y]=points[kind]||[109,63];
  const tongue=lip?'M68 113Q106 86 165 103L188 130':'M57 114Q72 104 '+x+' '+y+'Q124 90 175 110L187 130';
  const label=lip?'губы':kind==='glottal'?'гортань':'язык';
  return `<svg viewBox="0 0 250 161" role="img" aria-label="Схема рта сбоку, отмечена рабочая область"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M31 62q12-13 25-6h10q27-30 98-18 25 7 31 30M29 88q13 13 27 8l17 25 113 10M57 57v17h14V55M36 87q13-9 24 2"/><path d="${kind==='glottal'?'M68 113Q106 86 165 103L188 130':tongue}" stroke="#cf8660" stroke-width="6"/><path d="M${x} ${y}L${x} 23H171" stroke-dasharray="3 5" opacity=".65"/></g><circle cx="${x}" cy="${y}" r="7" fill="#f4bc45"/><text x="174" y="26" fill="currentColor" font-size="12">${label}</text></svg>`;
}
function phoneticHeader(){
  const bank=Object.entries(window.fieldAudio);
  return `<div class="eyebrow">ПРОИЗНОШЕНИЕ</div><h2>Все ${window.fieldSounds.length} звука</h2><p class="muted">Полная британская учебная таблица. Выбери любой звук: положение языка и губ, слух и устный повтор.</p><div class="bank-tabs" aria-label="Темы аудио">${bank.map(([label],i)=>`<button data-bank="${i}" aria-pressed="${i===bankSection}">${phoneticEsc(label)}</button>`).join('')}</div>`;
}
function linkSoundTabs(){
  all('[data-bank]').forEach(b=>b.onclick=()=>{stopAudio();bankSection=Number(b.dataset.bank);soundBank();$('[data-bank="'+bankSection+'"]')?.focus();});
}
function soundStudio(){
  stopAudio();escapeRecording();routeBar('Фонетика',()=>tab('home'));
  const sounds=window.fieldSounds,state=phoneticState();
  const groups=['Гласные','Дифтонги','Согласные'];
  $('#sounds').innerHTML=phoneticHeader()+`<div class="sound-front"><button class="utility" id="word-images">Слова с картинками</button><details class="panel"><summary>Что значат значки /…/?</summary><p>Между косыми чертами записан звук. Знак ː в /iː/ означает долгий гласный. Знак ˈ в записи слова стоит перед ударным слогом. Дифтонг — гласный, меняющий звучание внутри одного слога.</p></details></div><div class="bank-tabs sound-group-jump" aria-label="Перейти к разделу">${groups.map((g,i)=>`<button data-sound-group="${i}">${g}</button>`).join('')}</div>${groups.map((group,j)=>`<section class="sound-group" id="sound-group-${j}"><h3>${group} · ${sounds.filter(x=>x[1]===group).length}</h3><div class="sound-grid">${sounds.map(([sym,g,word],i)=>g===group?`<button data-sound="${i}"><strong>/${sym}/</strong><small lang="en">${word}</small>${state[sym]?.total?`<small>Слух ${state[sym].correct}/${state[sym].total}</small>`:''}${state[sym]?.spoken?'<small>✓ Повторил</small>':''}</button>`:'').join('')}</div></section>`).join('')}`;
  linkSoundTabs();
  addReviewEntry();
  const game=document.createElement('button');game.id='sound-game-open';game.className='utility';game.textContent='Игра на слух · 60 сек';
  game.onclick=()=>openSoundGame();$('#word-images').before(game);
  all('[data-sound]').forEach(b=>b.onclick=()=>soundLesson(Number(b.dataset.sound),0));
  all('[data-sound-group]').forEach(b=>b.onclick=()=>$('#sound-group-'+b.dataset.soundGroup)?.scrollIntoView?.({block:'start'}));
  $('#word-images').onclick=()=>imageCards(0);
}
function addReviewEntry(){
  const b=document.createElement('button');b.id='review-open';b.className='utility';b.textContent='Повторить карточки';
  b.onclick=()=>openReview();$('#sounds .bank-tabs')?.before(b);
  const found=document.createElement('button');found.id='caught-open';found.className='utility';found.textContent='Поймал слово';
  found.onclick=()=>openCaughtWord();b.after(found);
}
function soundLesson(index,stage){
  stopAudio();escapeRecording();
  const [symbol,,word,,pose,contrast,kind,examples,pairs]=window.fieldSounds[index];
  routeBar('/'+symbol+'/',()=>{soundStudio();window.scrollTo(0,0);});
  const base=`<div class="eyebrow">ЗВУК /${symbol}/</div><h2>${['Поставь звук','Проверь слух','Скажи сам'][stage]}</h2>`;
  let clipIndex=0;
  const after=`<footer class="training-actions">${stage>0?'<button class="utility" id="sound-prev">Назад к шагу</button>':''}<button class="primary" id="sound-next">${['К проверке слуха','К записи голоса','К сетке звуков'][stage]}</button></footer>`;
  const heading=`<div class="sound-steps" aria-label="Этапы">${['Объяснение','Слух','Речь'].map((label,i)=>`<button class="utility" data-sound-stage="${i}" aria-pressed="${i===stage}">${i+1} · ${label}</button>`).join('')}</div>`;
  function exampleList(){
    return examples.map((ref,i)=>{
      const {en,ru}=phoneticWord(ref);
      return `<div class="bilingual-entry"><div><strong lang="en">${phoneticEsc(en)}</strong><small>${phoneticEsc(ru)}</small></div><button class="utility clip-play" data-sound-example="${i}">▶ Слушать</button></div>`;
    }).join('');
  }
  const area=stage===0?`<section class="panel sound-plate"><div class="mouth-drawing">${mouthDrawing(kind)}</div><p class="muted diagram-note">Схема-подсказка, не снимок положения языка.</p><h3>Губы, язык, воздух</h3><p>${phoneticEsc(pose)}</p><details class="panel"><summary>Частая ошибка</summary><p>${phoneticEsc(contrast)}</p></details></section><section class="panel"><h3>Послушай и повтори</h3><div class="bilingual-list">${exampleList()}</div><p class="feedback" aria-live="polite"></p></section>`
    :stage===1?`<section class="panel" id="sound-round"></section>`
    :`<section class="panel"><h3>Повтори без спешки</h3><p>Послушай слово, повтори за диктором, затем скажи его без записи. Сделай один дубль из трёх слов. Слушай только тот звук, который тренируешь.</p><div class="bilingual-list">${exampleList()}</div><p><strong>Что проверить:</strong> ${phoneticEsc(contrast)}</p><button class="utility" id="sound-record">● Записать себя</button><audio id="recording" controls hidden></audio><p class="feedback" aria-live="polite"></p><button class="utility" id="sound-spoken">Отметить устный повтор</button></section>`;
  $('#sounds').innerHTML=base+heading+area+after;
  const go=i=>soundLesson(index,i);
  all('[data-sound-stage]').forEach(b=>b.onclick=()=>go(Number(b.dataset.soundStage)));
  if(stage>0)$('#sound-prev').onclick=()=>go(stage-1);
  $('#sound-next').onclick=()=>stage===2?(soundStudio(),window.scrollTo(0,0)):go(stage+1);
  all('[data-sound-example]').forEach(b=>b.onclick=()=>{const {id,en}=phoneticWord(examples[Number(b.dataset.soundExample)]);playClip(id,en,.88,$('#sounds .feedback'));});
  if(stage===2){
    const f=$('#sounds .feedback');
    $('#sound-record').onclick=e=>record(e.currentTarget,f);
    $('#sound-spoken').onclick=()=>{phoneticSave(symbol,{spoken:true});f.textContent='Устная попытка отмечена. Это самопроверка, а не автоматическая оценка.';};
  }
  if(stage===1){
    let correct=0;
    const tasks=pairs.length?pairs.flatMap(([r,a,b])=>[
      {options:[phoneticWord([r,a]),phoneticWord([r,b])],answer:0},
      {options:[phoneticWord([r,a]),phoneticWord([r,b])],answer:1}
    ]):[
      {clip:phoneticWord([8,0]),options:[{en:'Первый слог'},{en:'Второй слог'}],prompt:'Какой слог слабый?',answer:0,why:'Первый слог слабый: /əˈbaʊt/.'},
      {clip:phoneticWord([8,1]),options:[{en:'Первый и третий'},{en:'Второй и третий'}],prompt:'В каких слогах слышится /ə/?',answer:0,why:'Первый и третий: /bəˈnɑː.nə/.'},
      {clip:phoneticWord([8,3]),options:[{en:'Первый слог'},{en:'Второй слог'}],prompt:'Какой слог ударный, а значит НЕ содержит слабое /ə/?',answer:1,why:'Второй слог ударный: /təˈdeɪ/.'}
    ];
    for(let i=tasks.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[tasks[i],tasks[j]]=[tasks[j],tasks[i]];}
    function question(){
      const host=$('#sound-round');
      if(clipIndex>=tasks.length){
        phoneticSave(symbol,{correct,total:tasks.length});
        host.innerHTML=`<h3>Раунд закончен · ${correct} из ${tasks.length}</h3><p>Если слова ещё сливаются, вернись к объяснению и послушай пару с переводами.</p><button class="utility" id="sound-restart">Ещё один раунд</button>`;
        $('#sound-restart').onclick=()=>go(1);return;
      }
      const task=tasks[clipIndex], clip=task.clip||task.options[task.answer];
      let heard=false, submitted=false;
      host.innerHTML=`<h3>Попытка ${clipIndex+1} из ${tasks.length}</h3><p>${phoneticEsc(task.prompt||'Послушай и выбери, какое слово прозвучало.')}</p><button class="utility" id="sound-test-play">▶ Слушать</button><div class="training-actions">${task.options.map((x,j)=>`<button class="utility" data-sound-answer="${j}" disabled>${phoneticEsc(x.en)}</button>`).join('')}</div><p class="feedback" aria-live="polite"></p><button class="utility" id="sound-next-question" hidden>Следующая попытка</button>`;
      const f=host.querySelector('.feedback');
      $('#sound-test-play').onclick=()=>{heard=true;all('[data-sound-answer]').forEach(b=>b.disabled=submitted);playClip(clip.id,clip.en,.88,f);};
      all('[data-sound-answer]').forEach(b=>b.onclick=()=>{
        if(!heard||submitted)return; submitted=true;
        const ok=Number(b.dataset.soundAnswer)===task.answer;if(ok)correct++;
        window.fieldLogAttempt?.({track:'phonetic-round',errorType:'sound',correct:ok,answer:task.options[Number(b.dataset.soundAnswer)]?.en,symbol});
        f.textContent=(ok?'Точно. ':'Пока нет. ')+(task.why?clip.en+': '+task.why:'Прозвучало '+clip.en+' — '+clip.ru+'.');
        all('[data-sound-answer]').forEach(x=>x.disabled=true);$('#sound-next-question').hidden=false;
      });
      $('#sound-next-question').onclick=()=>{stopAudio();clipIndex++;question();};
    }
    question();
  }
  window.scrollTo(0,0);
}
function imageCards(i){
  stopAudio();escapeRecording();
  routeBar('Слова с картинками',()=>{soundStudio();window.scrollTo(0,0);});
  const cards=window.fieldImageCards,[en,ru,ref,drawing]=cards[i], {id}=phoneticWord(ref);
  $('#sounds').innerHTML=`<div class="eyebrow">КАРТОЧКА ${i+1} / ${cards.length}</div><h2>Узнай слово</h2><article class="panel image-card"><svg viewBox="0 0 140 105" aria-hidden="true">${drawing}</svg><p>Назови предмет по-английски, потом открой ответ.</p><details><summary>Показать слово</summary><p><strong lang="en">${en}</strong> · ${ru}</p><button class="utility" id="image-listen">▶ Послушать</button></details><p class="feedback" aria-live="polite"></p></article><div class="training-actions"><button class="utility" id="image-prev" ${i===0?'disabled':''}>Предыдущая</button><button class="primary" id="image-next">${i+1===cards.length?'К звукам':'Следующая'}</button></div>`;
  $('#image-listen').onclick=()=>playClip(id,en,.88,$('#sounds .feedback'));
  $('#image-prev').onclick=()=>{if(i>0)imageCards(i-1);};
  $('#image-next').onclick=()=>i+1<cards.length?imageCards(i+1):soundStudio();
  window.scrollTo(0,0);
}
function soundBank(){
  if(bankSection===1&&window.fieldSounds?.length){soundStudio();return;}
  routeBar('Слова',()=>tab('home'));
  const bank = Object.entries(window.fieldAudio);
  const [name, rows] = bank[bankSection];
  const ipa = [['/ /','Рамка вокруг подсказки к произношению. Не произноси сами черты.'],['ˈ','Следующий слог ударный. В vowel /ˈvaʊəl/ ударение в начале.'],['ː','Гласный долгий. Сравни sheep и ship, не своди отличие только к длине.'],['ə','Слабый безударный гласный, как в начале about.'],['θ ð','Два звука для th. В thin без голоса, в then с голосом.'],['ʃ tʃ','Звуки в начале ship и chip.']];
  const safe = s => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const actions = [];
  function button(label,id,text,cls='utility'){
    const n=actions.push([id,text])-1;
    return `<button class="${cls}" data-clip="${n}" aria-label="Послушать ${safe(label)}">${safe(label)} <span aria-hidden="true">▶</span></button>`;
  }
  const body = rows.map(([title,text,note],row)=>{
    if(title==='alphabet')return `<div class="letters">${[...text].map((l,i)=>button(l,'letter-'+i,l==='Z'?'zee':'The letter '+l+'.','letter')).join('')}</div><div class="panel">${button('Z · UK','letter-z-uk','zed')}</div>`;
    if(title==='letter-notes')return `<p class="muted">${safe(text)}</p>`;
    if(title==='ipa-notes')return `<details class="panel ipa" open><summary>Что за значки в уроке?</summary><p>${safe(text)}</p><dl>${ipa.map(([mark,meaning])=>`<dt>${mark}</dt><dd>${safe(meaning)}</dd>`).join('')}</dl></details>`;
    const prefix='bank-'+bankSection+'-'+row;
    const pieces=text.split(' | ');
    const ru=window.fieldAudioRu?.[name]?.[row]||[];
    return `<article class="panel sound-card"><h3>${safe(title)}</h3><p class="muted">${safe(note||'')}</p><div class="bilingual-list">${pieces.map((p,i)=>`<div class="bilingual-entry"><div><strong lang="en">${safe(p)}</strong>${ru[i]?`<small lang="ru">${safe(ru[i])}</small>`:''}</div>${button('Слушать',prefix+'-'+i,p,'utility clip-play')}</div>`).join('')}</div>${bankSection===1&&pieces.length>1?button('Сравнить подряд',prefix+'-all',pieces.join('. ')):''}</article>`;
  }).join('');
  $('#sounds').innerHTML=`<div class="eyebrow">СЛОВА И ЗВУКИ</div><h1>Слушай.<br><em>Повторяй.</em></h1><p class="muted">Посмотри на перевод, послушай пример и повтори его вслух.</p><div class="bank-tabs" aria-label="Темы аудио">${bank.map(([label],i)=>`<button data-bank="${i}" aria-pressed="${i===bankSection}">${safe(label)}</button>`).join('')}</div><h2 class="bank-heading">${safe(name)}</h2><p class="feedback bank-feedback" aria-live="polite"></p>${body}`;
  all('[data-bank]').forEach(b=>b.onclick=()=>{stopAudio();bankSection=Number(b.dataset.bank);soundBank();$('[data-bank="'+bankSection+'"]').focus();});
  all('[data-clip]').forEach(b=>b.onclick=()=>{const [id,text]=actions[Number(b.dataset.clip)];const feedback=$('.bank-feedback');feedback.textContent='';playClip(id,text,.88,feedback);});
  const jump=document.createElement('button');jump.className='utility';jump.textContent='Разговорник A1–B2';jump.onclick=()=>openTrack('phrase');$('.bank-heading').before(jump);
  addReviewEntry();
  if(name==='С дочкой'){const guide=document.createElement('button');guide.className='primary';guide.textContent='Открыть практику с дочкой';guide.onclick=()=>openTrack('family');$('.bank-heading').after(guide);}
  if(bankSection===1){
    const quiz=document.createElement('section');quiz.className='panel sound-card';
    quiz.innerHTML='<h3>Тренировка слуха</h3><p>Послушай и выбери, какое слово услышал. Затем повтори его вслух.</p><button class="utility" data-play>▶ Слушать</button><button class="utility" data-a></button><button class="utility" data-b></button><button class="utility" data-new>Следующая пара</button><p class="feedback" aria-live="polite"></p>';
    $('.bank-heading').after(quiz);
    let pair=-1, side=0;
    const fb=quiz.querySelector('.feedback'), a=quiz.querySelector('[data-a]'), b=quiz.querySelector('[data-b]');
    const newPair=()=>{stopAudio();pair=(pair+1)%7;side=Math.random()<.5?0:1;[a.textContent,b.textContent]=rows[pair+1][1].split(' | ');fb.textContent='';};
    quiz.querySelector('[data-play]').onclick=()=>playClip('bank-1-'+(pair+1)+'-'+side,side?b.textContent:a.textContent,.9,fb);
    [a,b].forEach((btn,i)=>btn.onclick=()=>{fb.textContent=i===side?'Верно. Теперь произнеси слово сам.':'Пока нет. Послушай ещё раз и сравни.';});
    quiz.querySelector('[data-new]').onclick=newPair;newPair();
  }
}
async function record(btn, feedback){
  if(recorder?.state==='recording'){recorder.stop();return;}
  if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){feedback.textContent='Запись здесь недоступна. Можно ответить вслух и сверить себя.';return;}
  const id=generation;
  btn.disabled=true;
  try{
    const mic=await navigator.mediaDevices.getUserMedia({audio:true});
    if(id!==generation){mic.getTracks().forEach(t=>t.stop());return;}
    stream=mic;
    recorder=new MediaRecorder(mic);
    const chunks=[];
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onstop=()=>{
      mic.getTracks().forEach(t=>t.stop());
      if(id!==generation)return;
      if(recordingURL)URL.revokeObjectURL(recordingURL);
      recordingURL=URL.createObjectURL(new Blob(chunks,{type:chunks[0]?.type||'audio/webm'}));
      const audio=btn.closest('.ph-record')?.querySelector('audio')||$('#recording');
      audio.src=recordingURL;audio.hidden=false;btn.textContent='● Перезаписать';
    };
    recorder.start();btn.textContent='■ Остановить';
  }catch{stream?.getTracks().forEach(t=>t.stop());feedback.textContent='Микрофон недоступен. Ответь вслух и сверь себя.';}
  finally{btn.disabled=false;}
}
function practice(){
  const mode=state.mode, order=modes[mode], i=state.sessions[mode]||0;
  const step=order[i], [title,prompt,script,answer,hint]=steps[step];
  const previouslyWrong=Boolean(state.score[step]?.wrong);
  let checked=false, revealed=false;
  $('#practice').innerHTML=`<div class="eyebrow">НА СВЯЗИ / ${i+1} ИЗ ${order.length}</div><div class="meter"><div style="width:${100*i/order.length}%"></div></div><h2>${title}</h2><p class="muted">${prompt}</p><div class="panel">${script?'<button class="utility" id="listen">▶ Слушать</button><button class="utility" id="slow">Медленно</button>':''}${answer?'<input id="answer" aria-label="Твой ответ" placeholder="Твой ответ" autocomplete="off" autocapitalize="off" spellcheck="false">':'<button class="utility" id="record">● Записать себя</button><audio id="recording" controls hidden></audio>'}<button class="utility" id="hint">${answer?'Подсказка':'Критерий ответа'}</button><p class="feedback" aria-live="polite"></p><button id="next" class="primary">${answer?'Проверить':'Ответил вслух'} <span>↗</span></button></div>`;
  const feedback=$('.feedback'), input=$('#answer'), next=$('#next');
  if(step===0){
    const example=document.createElement('details');example.className='practice-sample';
    example.innerHTML='<summary>Сначала пример</summary><p><strong lang="en">Sam dot Park at example dot com.</strong><br>Это адрес <code>sam.park@example.com</code>.</p><p><b>dot</b> — точка, <b>at</b> — знак @. <b lang="en">My email is…</b> значит «Мой адрес почты…». В записи будет другой адрес.</p>';
    $('#practice .panel').prepend(example);
  }
  if(script){$('#listen').onclick=()=>playClip('mission-'+step,script,.94,feedback);$('#slow').onclick=()=>playClip('mission-'+step+'-slow',script,.68,feedback);}
  if(!answer) $('#record').onclick=e=>record(e.currentTarget,feedback);
  $('#hint').onclick=()=>{revealed=true;feedback.textContent=hint;};
  function proceed(){
    escapeRecording();
    stopAudio();
    if(i+1===order.length){state.done[mode]=true;state.sessions[mode]=0;save();tab('progress');return;}
    state.sessions[mode]=i+1;save();practice();
  }
  next.onclick=()=>{
    if(!answer){state.score[step]={spoken:true};save();proceed();return;}
    if(checked){proceed();return;}
    const value=input.value.trim().toLowerCase();
    if(!value){feedback.textContent='Впиши ответ после прослушивания.';return;}
    if(value!==answer){
      window.fieldLogAttempt?.({track:'original-mission',errorType:step===0?'spelling':'listen',correct:false,answer:value},1);
      state.score[step]={...state.score[step],wrong:true};save();feedback.textContent='Пока не совпало. Послушай ещё раз или открой подсказку.';return;
    }
    checked=true;
    state.score[step]={solved:true,wrong:previouslyWrong||Boolean(state.score[step]?.wrong),hint:revealed||Boolean(state.score[step]?.hint)};save();
    feedback.textContent='Верно. '+hint;
    next.firstChild.textContent='Дальше ';
  };
  input?.addEventListener('keydown',e=>{if(e.key==='Enter')next.click();});
}
function progress(){
  const vals=Object.values(state.score);
  const clean=vals.filter(x=>x.solved&&!x.wrong&&!x.hint).length;
  const aided=vals.filter(x=>x.solved&&(x.wrong||x.hint)).length;
  const spoken=vals.filter(x=>x.spoken).length;
  const done=Object.values(state.done).filter(Boolean).length;
  const year=window.fieldYearProgress?.();
  $('#progress').innerHTML=`<div class="eyebrow">FIELD REPORT / 52</div><h1>Твой<br><em>прогресс.</em></h1>${year?`<section class="panel"><h3>Курс на год</h3><p><strong>${year.weeks} / 52</strong> недель с точным ответом и устной попыткой</p><p>Аудирование <strong>${year.correct} / ${year.answers}</strong> верно · ${year.first} с первой попытки без текста</p><p>Контрольные с точным ответом <strong>${year.checkpoints} / 13</strong></p><p>Устные попытки по курсу <strong>${year.oral}</strong> · домашки <strong>${year.homework}</strong></p><p>Грамматика <strong>${year.grammar} / ${year.grammarAttempts}</strong> верно · ошибок на разбор <strong>${year.mistakes}</strong></p><p>Фраз проговорено <strong>${year.phrases} / ${year.totalPhrases}</strong></p></section>`:''}<details class="panel"><summary>Стартовая миссия</summary><p>Без подсказки <strong>${clean}</strong> · после повтора или подсказки <strong>${aided}</strong></p><p>Устные попытки <strong>${spoken}</strong> · форматы <strong>${done} / 3</strong></p></details><p class="muted">Речь оцениваешь сам. Прогресс хранится на этом устройстве.</p><button id="again" class="primary">${year?.last?'К неделе '+year.last:'К первой неделе'} <span>↗</span></button><button id="report-journal" class="utility">К карте и журналу</button>`;
  $('#again').onclick=()=>{tab('year');window.fieldYearOpen?.('lesson',year?.last||1);};
  if(year){
    const panel=$('#progress .panel'), core=document.createElement('p');
    core.innerHTML='<strong>'+year.coreDone+' / '+year.coreReady+'</strong> доступных опорных уроков пройдено';
    panel.querySelector('h3').after(core);
    $('#again').firstChild.textContent='Продолжить основной курс ';
    $('#again').onclick=()=>openTrack('resume');
  }
  const settings=document.createElement('section');settings.className='panel today-settings';
  const log=document.createElement('button');log.id='error-open';log.className='utility';log.textContent='Журнал ошибок и упражнения';
  log.onclick=()=>{tab('sounds');openErrorLog();};$('#progress').append(log);
  const voice=document.createElement('button');voice.id='voice-open';voice.className='utility';voice.textContent='Голос до и после';
  voice.onclick=()=>{tab('sounds');openVoiceArchive();};$('#progress').append(voice);
  const weekly=document.createElement('button');weekly.id='week-open';weekly.className='utility';weekly.textContent='Недельный отчёт';
  weekly.onclick=()=>{tab('sounds');openWeekReport();};$('#progress').append(weekly);
  settings.innerHTML=`<h3>Время на занятие</h3><label for="today-length">Длительность сессии «Сегодня»</label><select id="today-length">${[30,60,120].map(m=>`<option value="${m}" ${todayDuration()===m?'selected':''}>${m} минут</option>`).join('')}</select><p class="muted">Выбор сохраняется на этом устройстве.</p>`;
  $('#progress').append(settings);
  $('#today-length').onchange=e=>{try{localStorage.setItem('field-today-minutes',e.target.value);}catch{}};
  const modesPanel=document.createElement('section');modesPanel.className='panel today-settings';
  modesPanel.innerHTML=`<h3>Режим занятия</h3><label for="study-mode">Оформление и звук</label><select id="study-mode"><option value="normal">Обычный</option><option value="night">Ночной</option><option value="child">С ребёнком · одной рукой</option></select><label class="voice-check" id="mode-sound-label"><input type="checkbox" id="mode-sound"> Включить звук в тихом режиме</label><p class="muted" id="mode-explainer"></p>`;
  $('#progress').append(modesPanel);
  const selector=$('#study-mode'), soundSwitch=$('#mode-sound');
  const refreshModes=()=>{
    const m=studyMode();selector.value=m;$('#mode-sound-label').hidden=m==='normal';soundSwitch.checked=state.modeSound===true;
    $('#mode-explainer').textContent=m==='normal'?'Звук включается только по нажатию.':'По умолчанию без звука и вибрации. Звук можно включить вручную.';
  };
  selector.onchange=()=>{window.fieldSetStudyMode(selector.value);refreshModes();};
  soundSwitch.onchange=()=>{state.modeSound=soundSwitch.checked;save();if(!window.fieldCanPlay()){stopAudio();document.querySelectorAll('audio').forEach(x=>x.pause());}};
  refreshModes();
  $('#report-journal').onclick=()=>tab('year');
}
theme();tab('home');
