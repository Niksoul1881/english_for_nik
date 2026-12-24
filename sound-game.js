function openSoundGame(back=()=>tab('sounds')){
  stopAudio();escapeRecording();routeBar('Раунд на слух',back);
  const host=$('#sounds');let timer,deadline=0,count=0,correct=0, pairIndex=0,round=[],active=false;
  const word=(en,id,ru)=>({en,id,ru});
  const P=phoneticWord;
  const pool=[
    [P([1,0]),P([1,1]),'/iː/ и /ɪ/'],[P([2,0]),P([2,1]),'/æ/ и /e/'],
    [P([3,0]),P([3,1]),'/ʌ/ и /æ/'],[P([5,0]),P([5,1]),'/w/ и /v/'],
    [P([6,0]),P([6,1]),'/ʃ/ и /tʃ/'],[P([7,0]),P([7,1]),'/s/ и /z/'],
    [P([4,0]),word('sin','sound-sin','грех'),'/θ/ и /s/'],
    [P([4,0]),word('fin','gloss-fin','плавник'),'/θ/ и /f/']
  ];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const draw=()=>pool.flatMap(([a,b,label])=>[{options:[a,b],answer:0,label},{options:[a,b],answer:1,label}])
    .map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  function cleanup(){
    active=false;clearInterval(timer);window.fieldGameStop=null;
  }
  function intro(){
    cleanup();stopAudio();
    window.fieldGameStop=cleanup;
    host.innerHTML='<div class="eyebrow">МИНИМАЛЬНЫЕ ПАРЫ</div><h2>60 секунд на слух</h2><section class="panel"><p>Слушай слово и выбирай, какое из двух прозвучало. В паре меняется только один звук. Ошибки сохраняются в журнале, пропуск или окончание времени — нет.</p><button class="primary" id="game-start">Начать раунд</button></section>';
    $('#game-start').onclick=start;
  }
  function start(){
    count=correct=pairIndex=0;round=draw();active=true;deadline=Date.now()+60000;
    clearInterval(timer);timer=setInterval(tick,200);question();
  }
  function tick(){
    if(!active)return;
    const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    if(!left){finish();return;}
    const clock=$('#game-clock');if(clock)clock.textContent=left+' сек';
  }
  function finish(){
    if(!active)return;
    cleanup();stopAudio();
    window.fieldGameStop=cleanup;
    host.innerHTML=`<div class="eyebrow">РАУНД ЗАКОНЧЕН</div><h2>${correct} из ${count}</h2><section class="panel"><p>${count?'Ошибки раунда сохранены в журнале.':'Ни одного ответа не засчитано.'}</p><button class="primary" id="game-again">Новый раунд</button><button class="utility" id="game-errors">Журнал ошибок</button></section>`;
    $('#game-again').onclick=start;
    $('#game-errors').onclick=()=>openErrorLog(()=>tab('sounds'));
  }
  function question(){
    if(!active)return;
    if(Date.now()>=deadline){finish();return;}
    const q=round[pairIndex++];if(!q){round=draw();pairIndex=0;question();return;}
    const clip=q.options[q.answer];
    host.innerHTML=`<div class="eyebrow">РАУНД НА СЛУХ · <span id="game-clock">${Math.ceil((deadline-Date.now())/1000)} сек</span></div><h2>Что прозвучало?</h2><section class="panel"><p>Пара ${esc(q.label)}</p><button class="primary" id="game-audio">▶ Слушать</button><div class="review-grades">${q.options.map((o,i)=>`<button class="utility" data-game-answer="${i}" disabled>${esc(o.en)}</button>`).join('')}</div><p class="feedback" aria-live="polite"></p><button class="utility" id="game-next" hidden>Следующая пара</button></section>`;
    const f=host.querySelector('.feedback');let answered=false;
    $('#game-audio').onclick=()=>playClip(clip.id,clip.en,.88,f,1,()=>{
      if(active&&!answered&&Date.now()<deadline)host.querySelectorAll('[data-game-answer]').forEach(x=>x.disabled=false);
    });
    host.querySelectorAll('[data-game-answer]').forEach(b=>b.onclick=()=>{
      if(!active||answered)return;
      if(Date.now()>=deadline){finish();return;}
      answered=true;count++;const ok=Number(b.dataset.gameAnswer)===q.answer;
      if(ok)correct++;
      window.fieldLogAttempt?.({track:'sound-game',errorType:'sound',correct:ok,answer:q.options[Number(b.dataset.gameAnswer)].en,target:clip.en,pair:q.label});
      f.textContent=(ok?'Точно. ':'Пока нет. ')+'Прозвучало '+clip.en+' — '+clip.ru+'.';
      host.querySelectorAll('[data-game-answer]').forEach(x=>x.disabled=true);
      $('#game-next').hidden=false;
    });
    $('#game-next').onclick=()=>{stopAudio();question();};
  }
  intro();window.scrollTo(0,0);
}
