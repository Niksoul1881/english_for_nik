/* SM-2-style scheduler. Dates are epoch milliseconds; the new-card limit
   resets at midnight on this device. Due cards come before new cards. */
const fieldReview=(()=>{
  const day=86400000, key='field-review-v1';
  const fresh=()=>({limit:5,cards:{},activity:[],extra:[],pinned:[]});
  const get=()=>{try{const s=JSON.parse(localStorage.getItem(key)||'null');return s&&s.cards&&Array.isArray(s.activity)?s:fresh();}catch{return fresh();}};
  const put=s=>{localStorage.setItem(key,JSON.stringify(s));return s;};
  const localDay=t=>{const d=new Date(t);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');};
  const limit=n=>Math.min(30,Math.max(0,Number.isFinite(+n)?Math.trunc(+n):5));
  function queue(s,deck,now=Date.now()){
    const introduced=Object.values(s.cards).filter(c=>c.started!=null&&localDay(c.started)===localDay(now)).length;
    const due=deck.filter(c=>s.cards[c.id]?.due<=now).sort((a,b)=>s.cards[a.id].due-s.cards[b.id].due);
    const pinned=new Map((s.pinned||[]).map((id,i)=>[id,i]));
    const rank=id=>pinned.get(id)??Number.MAX_SAFE_INTEGER;
    const next=deck.filter(c=>!s.cards[c.id]).sort((a,b)=>rank(a.id)-rank(b.id)).slice(0,Math.max(0,limit(s.limit)-introduced));
    return [...due,...next].slice(0,30);
  }
  function grade(prior,rating,now=Date.now()){
    if(!['again','hard','good','easy'].includes(rating))throw new Error('Invalid review rating');
    const prev=prior||{ease:2.5,interval:0,passes:0,started:now};
    if(rating==='again')return {...prev,ease:Math.max(1.3,prev.ease-.2),interval:0,passes:0,due:now+600000};
    const ease=Math.min(3.2,Math.max(1.3,prev.ease+(rating==='hard'?-.15:rating==='easy'?.15:0)));
    const interval=rating==='hard'?Math.max(1,Math.ceil(prev.interval*1.2)):
      rating==='easy'?Math.max(4,Math.ceil(prev.interval*ease*1.3)):
      prev.passes<4?[1,3,7,14][prev.passes]:Math.max(1,Math.ceil(prev.interval*ease));
    return {...prev,ease,interval,passes:prev.passes+1,due:now+interval*day};
  }
  function saveRating(card,rating,mode,correct,now=Date.now()){
    const s=get(), prev=s.cards[card.id];
    if(mode==='duel'){
      if(!catalog(s).some(c=>c.id===card.id)){
        s.extra=s.extra||[];
        s.extra.push(card);
      }
    }else if(!prev&&!queue(s,catalog(s),now).some(c=>c.id===card.id))return null;
    const updated=grade(prev,rating,now);
    s.cards[card.id]=updated;
    s.pinned=(s.pinned||[]).filter(id=>id!==card.id);
    s.activity.push({id:card.id,rating,mode,correct,at:now,first:!prev});
    if(s.activity.length>2000)s.activity=s.activity.slice(-2000);
    put(s);
    return updated;
  }
  function catalog(s=get()){return [...reviewDeck,...(s.extra||[])];}
  function enqueue(card,now=Date.now()){
    const s=get();s.extra=s.extra||[];
    if(!catalog(s).some(x=>x.id===card.id))s.extra.push(card);
    s.pinned=[card.id,...(s.pinned||[]).filter(x=>x!==card.id)];
    if(s.cards[card.id])s.cards[card.id].due=now;
    put(s);
  }
  return {get,put,queue,grade,saveRating,limit,localDay,key,catalog,enqueue};
})();

// Vocabulary and recordings from the approved lesson 1 V3. Add future approved
// words here without changing existing IDs or the order of the course.
const reviewDeck=[
 ['cat','kæt','кошка','a cat','кошка'],['dog','dɒɡ','собака','a dog','собака'],
 ['cake','keɪk','торт','a cake','торт'],['hat','hæt','шляпа','a hat','шляпа'],
 ['kite','kaɪt','воздушный змей','a kite','воздушный змей'],['ship','ʃɪp','корабль','a ship','корабль'],
 ['sheep','ʃiːp','овца','a sheep','овца'],['thin','θɪn','тонкий','thin paper','тонкая бумага'],
 ['then','ðen','затем','and then','и затем'],['west','west','запад','the west','запад'],
 ['vest','vest','майка (UK), жилет (US)','a vest','предмет одежды без рукавов'],
 ['phone','fəʊn','телефон','my phone','мой телефон'],['write','raɪt','писать','write it','напиши это'],
 ['table','ˈteɪ.bəl','стол, таблица','a table','стол'],['about','əˈbaʊt','о, об','about a cat','о кошке'],
 ['dot','dɒt','точка в адресе','dot com','точка com'],['at','æt','знак @ при диктовке','at example','@example']
].map(([word,ipa,ru,example,translation])=>({id:'v3-'+word,word,ipa,ru,example,translation,audio:'lesson01-v3-word-'+word}));

function openReview(back=()=>tab('sounds'),mode='recall',note=''){
  stopAudio();escapeRecording();
  routeBar('Повторение',back);
  const host=$('#sounds'), s=fieldReview.get(), deck=fieldReview.catalog(s),queue=fieldReview.queue(s,deck), card=queue[0];
  const modes=[['listen','Слышу и выбираю'],['recall','Вижу и вспоминаю'],['write','Пишу сам']];
  const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const modesHtml=modes.map(([id,label])=>`<button class="utility" data-review-mode="${id}" aria-pressed="${mode===id}">${label}</button>`).join('');
  const settings=`<details class="panel"><summary>Лимит новых карточек</summary><label for="review-limit">Новых в день, от 0 до 30</label><input id="review-limit" type="number" min="0" max="30" value="${fieldReview.limit(s.limit)}"><button id="review-limit-save" class="utility">Сохранить</button></details>`;
  host.innerHTML=`<div class="eyebrow">СЛОВА · ПОВТОРЕНИЕ</div><h2>Карточки</h2><p class="muted" aria-live="polite">${e(note||'В очереди сейчас '+queue.length+' из максимум 30 карточек.')}</p><div class="review-modes">${modesHtml}</div><section id="review-card" class="panel"></section>${settings}`;
  host.querySelectorAll('[data-review-mode]').forEach(b=>b.onclick=()=>openReview(back,b.dataset.reviewMode));
  $('#review-limit-save').onclick=()=>{
    const next=fieldReview.get(),input=$('#review-limit');if(!input.reportValidity()||input.value==='')return;
    next.limit=fieldReview.limit(input.value);
    try {fieldReview.put(next);openReview(back,mode,'Лимит новых карточек сохранён.');}
    catch{$('#review-card').textContent='Браузер не смог сохранить настройку.';}
  };
  const panel=$('#review-card');
  if(!card){
    const earliest=Math.min(...deck.map(x=>s.cards[x.id]?.due??Infinity));
    panel.innerHTML=`<h3>На сейчас всё</h3><p>${Number.isFinite(earliest)?'Ближайшее повторение — '+e(new Date(earliest).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}))+'.':'Нет карточек, доступных по текущему дневному лимиту.'}</p>`;
    return;
  }
  const details=`<div id="review-answer" hidden><h3 lang="en">${e(card.word)} ${card.ipa?`<small>/${e(card.ipa)}/</small>`:''}</h3><p>${e(card.ru||'Перевод пока не записан.')}</p><p><strong lang="en">${e(card.example||'')}</strong> ${e(card.translation||'')}</p>${card.noteId||card.word!=='Голосовая заметка'?'<button class="utility" id="review-sample">▶ Послушать</button>':''}<div class="review-grades">${[['again','Не помню'],['hard','Трудно'],['good','Хорошо'],['easy','Легко']].map(([v,l])=>`<button class="utility" data-review-grade="${v}">${l}</button>`).join('')}</div></div>`;
  const selfReview=Boolean(card.noteId||!card.ru);
  let prompt='';
  if(selfReview){
    prompt=`<h3>${e(card.word)}</h3><p>Вспомни, где встретил это слово и что хотел запомнить.</p>${card.noteId?'<button class="utility" id="review-note">▶ Моя заметка</button>':''}<button class="primary" id="review-flip">Показать контекст</button>`;
  }else if(mode==='listen'){
    const options=[card,...deck.filter(x=>x.id!==card.id&&x.ru!==card.ru).sort(()=>Math.random()-.5).slice(0,2)].sort(()=>Math.random()-.5);
    prompt=`<p>Сначала включи запись, потом выбери перевод.</p><button class="primary" id="review-play">▶ Слушать</button><div class="review-grades">${options.map(x=>`<button class="utility" data-review-choice="${x.id}" disabled>${e(x.ru)}</button>`).join('')}</div>`;
  }else if(mode==='write'){
    prompt=`<form id="review-write"><label for="review-input">Напиши по-английски: ${e(card.ru)}</label><input required maxlength="80" id="review-input" autocomplete="off" spellcheck="false"><button class="primary">Проверить</button></form>`;
  }else{
    prompt=`<h3 lang="en">${e(card.word)}</h3><p>Вспомни значение и произнеси слово.</p><button class="primary" id="review-flip">Показать ответ</button>`;
  }
  panel.innerHTML=prompt+'<p class="feedback" aria-live="polite"></p>'+details;
  let correct=null,shown=false;
  const fb=panel.querySelector('.feedback');
  const play=async()=>{
    if(window.fieldCanPlay&&!window.fieldCanPlay()){fb.textContent=window.fieldSoundOff;return;}
    if(!card.noteId){playClip(card.audio,card.word,.86,fb);return;}
    try{
      const rec=await fieldVoice.read(card.noteId);if(!panel.isConnected)return;
      if(!rec?.blob){fb.textContent='Голосовой файл недоступен на этом устройстве.';return;}
      stopAudio();const url=URL.createObjectURL(rec.blob), clip=new Audio(url);
      let freed=false;
      const cleanup=()=>{if(freed)return;freed=true;clip.pause();URL.revokeObjectURL(url);if(window.fieldStudyStop===cleanup)window.fieldStudyStop=null;};
      window.fieldStudyStop=cleanup;clip.onended=cleanup;
      clip.play().catch(()=>{cleanup();if(fb.isConnected)fb.textContent='Не удалось включить заметку.';});
    }catch{if(fb.isConnected)fb.textContent='Не удалось открыть заметку.';}
  };
  const reveal=value=>{
    if(shown)return;shown=true;correct=value;
    if(value!==null)fb.textContent=value?'Верно. Теперь оцени, насколько легко было вспомнить.':'Пока не совпало. Посмотри ответ и выбери, насколько трудно было вспомнить.';
    $('#review-answer').hidden=false;
    panel.querySelectorAll('[data-review-choice]').forEach(b=>b.disabled=true);
    if($('#review-flip'))$('#review-flip').disabled=true;
    if($('#review-write'))$('#review-write button').disabled=true;
  };
  if(selfReview){
    $('#review-flip').onclick=()=>reveal(null);
    if($('#review-note'))$('#review-note').onclick=play;
  }else if(mode==='listen'){
    $('#review-play').onclick=()=>{
      playClip(card.audio,card.word,.86,fb,1,()=>{if(!shown)panel.querySelectorAll('[data-review-choice]').forEach(b=>b.disabled=false);});
    };
    panel.querySelectorAll('[data-review-choice]').forEach(b=>b.onclick=()=>reveal(b.dataset.reviewChoice===card.id));
  }else if(mode==='write'){
    $('#review-write').onsubmit=event=>{event.preventDefault();const normalize=s=>s.trim().toLowerCase().replace(/[’‘]/g,"'");const answer=normalize($('#review-input').value);if(answer)reveal(answer===normalize(card.word));};
  }else $('#review-flip').onclick=()=>reveal(null);
  if($('#review-sample'))$('#review-sample').onclick=play;
  panel.querySelectorAll('[data-review-grade]').forEach(b=>b.onclick=()=>{
    if(!shown)return;
    try{
      const saved=fieldReview.saveRating(card,b.dataset.reviewGrade,mode,correct);
      if(!saved){openReview(back,mode,'Очередь уже обновилась.');return;}
      if(correct===false||b.dataset.reviewGrade==='again')window.fieldLogAttempt?.({track:'review-card',errorType:mode==='write'?'spelling':'words',correct:false,card:card.id});
      document.dispatchEvent(new CustomEvent('field-review-answer',{detail:{card,rating:b.dataset.reviewGrade,mode,correct}}));
      openReview(back,mode,'Следующее повторение «'+card.word+'» — '+new Date(saved.due).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})+'.');
    }catch{fb.textContent='Браузер не смог сохранить ответ. Попробуй ещё раз.';}
  });
}
