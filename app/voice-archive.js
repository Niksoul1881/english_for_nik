// Voice never leaves this browser. IndexedDB stores the original audio Blob.
const fieldVoice=(()=>{
  const key=localStorage.voiceLibrary||'field-voice-archive', period=28;
  const connect=()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open(key,1);
    req.onupgradeneeded=()=>req.result.createObjectStore('records',{keyPath:'id'});
    req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
  });
  async function tx(mode,act){
    const db=await connect();
    return new Promise((resolve,reject)=>{
      const request=db.transaction('records',mode);
      let value;request.oncomplete=()=>{db.close();resolve(value);};
      request.onerror=request.onabort=()=>{db.close();reject(request.error);};
      act(request.objectStore('records')).onsuccess=e=>value=e.target.result;
    });
  }
  const list=async()=> (await tx('readonly',s=>s.getAll())).filter(r=>r.kind!=='word-note').sort((a,b)=>a.at-b.at);
  const save=r=>tx('readwrite',s=>s.add(r));
  const read=id=>tx('readonly',s=>s.get(id));
  function schedule(rows,now=Date.now()){
    const first=rows.find(x=>x.kind==='baseline');
    if(!first)return {kind:'baseline',slot:0,at:now,open:true};
    const done=Math.max(0,...rows.filter(x=>x.kind==='checkpoint').map(x=>x.slot));
    const date=new Date(first.at);
    date.setDate(date.getDate()+period*(done+1));
    return {kind:'checkpoint',slot:done+1,at:+date,open:now>=+date};
  }
  return {list,save,read,schedule};
})();

function openVoiceArchive(back=()=>tab('progress')){
  stopAudio();escapeRecording();routeBar('Голос до и после',back);
  const host=$('#sounds');let rows=[], rec, mic, cap, player, ended, urls=[], pending=null, alive=true;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const checklist=['Слова понятно различаются','Ударение слышно','Звуки th и w/v не сливаются','Темп удобен для слушателя'];
  const stopMic=()=>{clearTimeout(cap);mic?.getTracks().forEach(x=>x.stop());mic=null;};
  function clearAudio(){if(player){player.pause();if(ended)player.removeEventListener('ended',ended);}player=null;ended=null;urls.forEach(x=>URL.revokeObjectURL(x));urls=[];}
  window.fieldVoiceLeave=()=>{
    alive=false;
    if(rec?.state==='recording')rec.stop();
    stopMic();clearAudio();window.fieldVoiceLeave=null;
  };
  host.innerHTML='<section class="panel"><p>Загружаю записи…</p></section>';
  fieldVoice.list().then(data=>{if(alive){rows=data;render();}}).catch(()=>{
    if(alive)host.innerHTML='<section class="panel"><p>Не удалось открыть хранилище записей. В этом браузере архив недоступен.</p></section>';
  });
  function render(){
    const now=Date.now(), due=fieldVoice.schedule(rows,now);
    const label=row=>new Date(row.at).toLocaleDateString('ru-RU')+' · '+(row.kind==='baseline'?'первый день':row.kind==='checkpoint'?'снимок '+row.slot:'внеплановая');
    const choice=rows.map(row=>`<option value="${esc(row.id)}">${esc(label(row))}</option>`).join('');
    host.innerHTML=`<div class="eyebrow">САМОПРОВЕРКА</div><h2>Голос до и после</h2><p class="muted">Записи хранятся на этом устройстве. Приложение не оценивает акцент автоматически.</p><section class="panel"><h3>${due.kind==='baseline'?'Первый день':due.open?'Пора записать новый дубль':'Следующий снимок: '+new Date(due.at).toLocaleDateString('ru-RU')}</h3><p>До 60 секунд. Прочитай один и тот же набор, чтобы было что сравнить.</p><p lang="en">cat · cake · ship · sheep · thin · then · west · vest · table · about · phone.</p><p lang="en">My name is Alex. Could you say that again?</p><p class="muted">Меня зовут Алекс. Не могли бы вы повторить?</p><button class="primary" id="voice-record">● ${due.open?'Начать запись':'Записать внеплановый дубль'}</button><button class="utility" id="voice-save" hidden>Сохранить дубль</button><audio id="voice-preview" controls hidden></audio><p class="feedback" aria-live="polite"></p></section>
    ${rows.length?`<section class="panel"><h3>Сравнить записи</h3><label for="voice-a">Первый дубль</label><select id="voice-a">${choice}</select><label for="voice-b">Второй дубль</label><select id="voice-b">${choice}</select><button class="primary" id="voice-compare">▶ Прослушать подряд</button><p id="voice-compare-status" class="feedback" aria-live="polite"></p><audio id="voice-player" controls hidden></audio><fieldset id="voice-checks"><legend>Что слышно в последней записи?</legend>${checklist.map((x,i)=>`<label class="voice-check"><input type="checkbox" data-voice-check="${i}"> ${x}</label>`).join('')}</fieldset></section>`:'<section class="panel"><p>После первого дубля здесь появится архив.</p></section>'}`;
    const f=host.querySelector('.feedback'),button=$('#voice-record'), preview=$('#voice-preview');
    button.onclick=async()=>{
      if(rec?.state==='recording'){rec.stop();return;}
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){f.textContent='Запись голоса недоступна в этом браузере.';return;}
      button.disabled=true;$('#voice-save').hidden=true;preview.hidden=true;pending=null;
      try{
        const got=await navigator.mediaDevices.getUserMedia({audio:true});
        if(!alive){got.getTracks().forEach(x=>x.stop());return;}
        mic=got;const chunks=[];rec=new MediaRecorder(mic);const started=Date.now();
        rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
        rec.onstop=()=>{
          stopMic();if(!alive)return;
          button.textContent='● Записать ещё раз';
          if(!chunks.length){f.textContent='Запись пуста. Попробуй ещё раз.';return;}
          const blob=new Blob(chunks,{type:rec.mimeType||chunks[0].type});
          pending={id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random(),at:started,
            kind:due.open?due.kind:'extra',slot:due.open?due.slot:null,ms:Date.now()-started,blob};
          const url=URL.createObjectURL(blob);urls.push(url);preview.src=url;preview.hidden=false;
          $('#voice-save').hidden=false;f.textContent='Прослушай дубль или сохрани его в архив.';
        };
        rec.start();button.textContent='■ Остановить';f.textContent='Идёт запись. Максимум 60 секунд.';
        cap=setTimeout(()=>{if(rec?.state==='recording')rec.stop();},60000);
      }catch{stopMic();if(alive)f.textContent='Не удалось включить микрофон. Проверь разрешение браузера.';}
      finally{if(alive)button.disabled=false;}
    };
    $('#voice-save').onclick=async()=>{
      if(!pending)return;
      const saveButton=$('#voice-save');saveButton.disabled=true;
      try{
        await fieldVoice.save(pending);
        if(!alive)return;
        rows=await fieldVoice.list();pending=null;clearAudio();render();
        host.querySelector('.feedback').textContent='Дубль сохранён на устройстве.';
      }catch{if(alive){f.textContent='Не удалось сохранить запись. Проверь свободное место.';saveButton.disabled=false;}}
    };
    if(!rows.length)return;
    const a=$('#voice-a'), b=$('#voice-b'), compare=$('#voice-compare'), status=$('#voice-compare-status');
    b.value=rows.at(-1).id;
    const id=()=>a.value+'|'+b.value;
    let checks={};
    try{checks=JSON.parse(localStorage.getItem('field-voice-checks')||'{}');}catch{}
    const boxes=[...host.querySelectorAll('[data-voice-check]')];
    function update(){
      clearAudio();$('#voice-player').hidden=true;
      compare.disabled=a.value===b.value;
      status.textContent=compare.disabled?'Для сравнения выбери две разные записи.':'';
      boxes.forEach((box,i)=>box.checked=Boolean(checks[id()]?.[i]));
    }
    a.onchange=b.onchange=update;
    boxes.forEach((box,i)=>box.onchange=()=>{checks[id()]=boxes.map(x=>x.checked);try{localStorage.setItem('field-voice-checks',JSON.stringify(checks));}catch{}});
    compare.onclick=()=>{
      if(window.fieldCanPlay&&!window.fieldCanPlay()){status.textContent=window.fieldSoundOff;return;}
      stopAudio();preview.pause();clearAudio();player=$('#voice-player');player.hidden=false;
      const first=rows.find(x=>x.id===a.value),last=rows.find(x=>x.id===b.value);
      if(!first||!last||first===last)return;
      const play=(row,text)=>{const u=URL.createObjectURL(row.blob);urls.push(u);player.src=u;status.textContent=text;player.play().catch(()=>{status.textContent='Нажми воспроизведение в плеере.';});};
      ended=()=>{if(alive&&player)play(last,'Играет второй дубль.');};player.addEventListener('ended',ended,{once:true});
      play(first,'Играет первый дубль.');
    };
    update();
  }
  window.scrollTo(0,0);
}
