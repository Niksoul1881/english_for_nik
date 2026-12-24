function caughtWeek(now=new Date()){
  const [start,end]=fieldErrors.weekBounds(now);
  return fieldReview.catalog().filter(c=>c.caughtAt>=start&&c.caughtAt<end).sort((a,b)=>b.caughtAt-a.caughtAt);
}
function openCaughtWord(back=()=>tab('sounds')){
  stopAudio();escapeRecording();routeBar('Поймал слово',back);
  const host=$('#sounds');let recording,mic,cap,blob,url,alive=true;
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const cleanupMic=()=>{clearTimeout(cap);mic?.getTracks().forEach(x=>x.stop());mic=null;};
  window.fieldVoiceLeave=()=>{
    alive=false;if(recording?.state==='recording')recording.stop();cleanupMic();
    if(url)URL.revokeObjectURL(url);window.fieldVoiceLeave=null;
  };
  host.innerHTML=`<div class="eyebrow">СЛОВА ИЗ ЖИЗНИ</div><h2>Поймал слово</h2><p class="muted">Напиши слово или сохрани голосовую заметку. Укажи, где оно встретилось.</p><form id="caught-form" class="panel"><label for="caught-input">Слово или фраза (если знаешь написание)</label><input id="caught-input" maxlength="80" autocomplete="off"><label for="caught-place">Где встретилось</label><input id="caught-place" required maxlength="120" placeholder="Например, созвон или отчёт"><label for="caught-meaning">Перевод, если знаешь</label><input id="caught-meaning" maxlength="120"><button type="button" class="utility" id="caught-record">● Записать голосом</button><audio id="caught-play" controls hidden></audio><p class="feedback" aria-live="polite"></p><button class="primary" id="caught-save">Сохранить и добавить на повтор</button></form><section class="panel" id="caught-week"></section>`;
  function summary(){
    const list=caughtWeek();
    $('#caught-week').innerHTML=`<h3>Слова недели из жизни · ${list.length}</h3>${list.length?'<ol>'+list.map(x=>`<li><strong>${esc(x.word)}</strong> · ${esc(x.example)}${x.noteId?' · голос':''}</li>`).join('')+'</ol>':'<p>На этой неделе ещё нет слов из жизни.</p>'}`;
  }
  const button=$('#caught-record'), feedback=host.querySelector('.feedback');
  button.onclick=async()=>{
    if(recording?.state==='recording'){recording.stop();return;}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){feedback.textContent='Запись голоса недоступна. Можно ввести слово текстом.';return;}
    button.disabled=true;
    try{
      const got=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!alive){got.getTracks().forEach(x=>x.stop());return;}
      mic=got;recording=new MediaRecorder(mic);const parts=[];
      recording.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
      recording.onstop=()=>{
        cleanupMic();if(!alive)return;
        if(!parts.length){feedback.textContent='Запись пуста. Попробуй ещё раз.';return;}
        blob=new Blob(parts,{type:recording.mimeType||parts[0].type});
        if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);
        const player=$('#caught-play');player.src=url;player.hidden=false;
        button.textContent='● Перезаписать';feedback.textContent='Заметка готова, её ещё нужно сохранить.';
      };
      recording.start();button.textContent='■ Остановить';cap=setTimeout(()=>{if(recording?.state==='recording')recording.stop();},30000);
    }catch{cleanupMic();if(alive)feedback.textContent='Микрофон недоступен. Можно ввести слово текстом.';}
    finally{if(alive)button.disabled=false;}
  };
  $('#caught-form').onsubmit=async event=>{
    event.preventDefault();
    if(recording?.state==='recording'){feedback.textContent='Сначала останови запись.';return;}
    const written=$('#caught-input').value.trim(),place=$('#caught-place').value.trim(),meaning=$('#caught-meaning').value.trim();
    if((!written&&!blob)||!place){feedback.textContent='Добавь слово или голосовую заметку и укажи место.';return;}
    const save=$('#caught-save');save.disabled=true;
    try{
      const now=Date.now(),id='caught-'+(globalThis.crypto?.randomUUID?.()||now+'-'+Math.random().toString(36).slice(2));
      const base=written?glossEntry(written):null;
      const noteId=blob?id:null;
      if(blob)await fieldVoice.save({id,at:now,kind:'word-note',blob});
      fieldReview.enqueue({id,word:written||'Голосовая заметка',ru:meaning||base?.ru||'',ipa:base?.ipa||'',
        audio:base?.audio||'',example:place,translation:'из жизни',noteId,caughtAt:now},now);
      if(!alive)return;
      $('#caught-form').reset();blob=null;if(url)URL.revokeObjectURL(url);url=null;
      $('#caught-play').hidden=true;button.textContent='● Записать голосом';
      feedback.textContent='Слово сохранено и добавлено в очередь повторения.';
      summary();
    }catch{if(alive)feedback.textContent='Не удалось сохранить слово. Проверь свободное место.';}
    finally{if(alive)save.disabled=false;}
  };
  summary();window.scrollTo(0,0);
}
