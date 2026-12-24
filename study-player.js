function mountStudyPlayer({button,slow,clip,form,transcript,onStart}){
  if(!button||!form||!transcript)return;
  const box=document.createElement('div');box.className='study-player';
  box.innerHTML=`<div class="study-player-controls"><button type="button" class="utility" data-sp-play>▶ Слушать</button><button type="button" class="utility" data-sp-pause disabled>Пауза</button><label>Скорость <select data-sp-rate aria-label="Скорость записи"><option value=".7">0,7×</option><option value="1" selected>1×</option><option value="1.2">1,2×</option></select></label></div><details><summary>Отрезок и повтор за диктором</summary><p class="muted" data-sp-length>Длительность появится после загрузки звука.</p><div class="study-player-controls"><label>С, сек <input type="number" min="0" value="0" step=".1" data-sp-from></label><label>До, сек <input type="number" min="0" step=".1" placeholder="до конца" data-sp-to></label><button type="button" class="utility" data-sp-loop aria-pressed="false">Зациклить отрезок</button></div><button type="button" class="utility" data-sp-shadow>Повторить за диктором</button></details><p class="feedback" data-sp-message aria-live="polite"></p>`;
  button.before(box);button.hidden=true;if(slow)slow.hidden=true;
  transcript.hidden=true;
  const get=s=>box.querySelector(s), audio=new Audio('audio/'+clip+'.mp3');
  audio.preload='metadata';
  const rangeFrom=get('[data-sp-from]'),rangeTo=get('[data-sp-to]'),length=get('[data-sp-length]');
  const rate=get('[data-sp-rate]'),pause=get('[data-sp-pause]'),loop=get('[data-sp-loop]'),msg=get('[data-sp-message]');
  let heard=false,mode='plain',timer=null,mark=0;
  function stop(){
    ++mark;clearTimeout(timer);audio.pause();pause.disabled=true;
    loop.setAttribute('aria-pressed','false');loop.textContent='Зациклить отрезок';
    if(window.fieldStudyStop===stop)window.fieldStudyStop=null;
  }
  function bounds(){
    const from=Number(rangeFrom.value), to=rangeTo.value===''?audio.duration:Number(rangeTo.value);
    if(!Number.isFinite(audio.duration))return null;
    if(!Number.isFinite(from)||!Number.isFinite(to)||from<0||to-from<.15||to>audio.duration+.01)return false;
    return [from,Math.min(to,audio.duration)];
  }
  audio.addEventListener('loadedmetadata',()=>{
    const exact=Math.floor(audio.duration*10)/10;
    rangeTo.placeholder=exact.toFixed(1);
    length.textContent='Длительность записи: '+audio.duration.toFixed(2)+' сек.';
  });
  rate.onchange=()=>{audio.playbackRate=Number(rate.value);};
  audio.addEventListener('playing',()=>{
    heard=true;pause.disabled=false;onStart?.(audio.playbackRate);
  });
  function play(next,rewind=true){
    if(window.fieldCanPlay&&!window.fieldCanPlay()){msg.textContent=window.fieldSoundOff;return;}
    if(next!=='plain'){
      const b=bounds();
      if(!b){msg.textContent=b===false?'Укажи отрезок внутри записи не короче 0,15 сек.':'Подожди загрузку записи или сначала нажми «Слушать».';return;}
    }
    stopAudio();
    window.fieldStudyStop=stop;
    mode=next;audio.playbackRate=Number(rate.value);
    if(rewind&&Number.isFinite(audio.duration))audio.currentTime=next==='plain'?0:bounds()[0];
    if(next==='loop'){loop.setAttribute('aria-pressed','true');loop.textContent='Остановить цикл';}
    msg.textContent=next==='shadow'?'Сначала слушай диктора.':next==='loop'?'Повторяется выбранный отрезок.':'';
    const active=++mark;
    audio.play().catch(e=>{if(active===mark&&box.isConnected&&e.name!=='AbortError'){stop();msg.textContent='Не удалось включить запись. Проверь подключение и повтори.';}});
  }
  function shadowPause(){
    audio.pause();pause.disabled=false;
    msg.textContent='Пауза 3 секунды. Подготовься повторить.';
    clearTimeout(timer);
    timer=setTimeout(()=>{if(box.isConnected&&window.fieldStudyStop===stop){pause.disabled=true;msg.textContent='Теперь повтори вслух. Можно снова включить образец.';window.fieldStudyStop=null;}},3000);
  }
  audio.addEventListener('timeupdate',()=>{
    if(mode==='plain'||audio.paused)return;
    const b=bounds();
    if(b&&audio.currentTime>=b[1]-.02){
      if(mode==='loop')audio.currentTime=b[0];else shadowPause();
    }
  });
  audio.addEventListener('ended',()=>{
    if(window.fieldStudyStop!==stop)return;
    const b=bounds();
    if(mode==='loop'&&b){audio.currentTime=b[0];audio.play().catch(stop);}
    else if(mode==='shadow')shadowPause();
    else stop();
  });
  get('[data-sp-play]').onclick=()=>play('plain');
  pause.onclick=()=>{stop();msg.textContent='Воспроизведение остановлено.';};
  loop.onclick=()=>{if(loop.getAttribute('aria-pressed')==='true'){stop();msg.textContent='Цикл остановлен.';}else play('loop');};
  get('[data-sp-shadow]').onclick=()=>play('shadow');
  form.addEventListener('submit',event=>{
    if(!form.querySelector('input')?.value.trim())return;
    if(!heard){event.preventDefault();event.stopImmediatePropagation();msg.textContent='Сначала послушай запись.';return;}
    transcript.hidden=false;
    transcript.querySelectorAll('p[lang="en"]').forEach(buildGlossaryLinks);
  },true);
}
