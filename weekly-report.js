// Visible study time, not planned minutes. An unattended tab is capped at
// three minutes after the last interaction; hidden time is never counted.
const fieldStudyStats=(()=>{
  const key='field-study-time-v1', idle=180000;
  let running=false,start=null,last=null;
  const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{return {};}};
  const midnight=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d;};
  const nextMidnight=t=>{const d=midnight(t);d.setDate(d.getDate()+1);return d;};
  function accumulate(data,from,to){
    for(let t=from;t<to;){
      const d=+midnight(t), stop=Math.min(+nextMidnight(t),to);
      if(stop<=t)break;
      data[d]=(Number(data[d])||0)+(stop-t);
      t=stop;
    }
    return data;
  }
  function flush(now=Date.now()){
    if(start===null||window.fieldChanging)return;
    const end=Math.min(now,last+idle);
    if(end>start){
      try{
        const data=accumulate(read(),start,end);
        for(const k of Object.keys(data))if(+k<now-120*86400000)delete data[k];
        localStorage.setItem(key,JSON.stringify(data));
      }catch{}
    }
    start=end>=last+idle?null:now;
  }
  const visible=()=>document.visibilityState!=='hidden';
  function interact(now=Date.now()){
    if(!running||!visible())return;
    flush(now);last=now;if(start===null)start=now;
  }
  function scope(value,now=Date.now()){
    flush(now);running=Boolean(value);
    if(running&&visible()){start=now;last=now;}else{start=null;last=null;}
  }
  function attach(){
    document.addEventListener('pointerdown',()=>interact(),{passive:true});
    document.addEventListener('keydown',()=>interact(),{passive:true});
    document.addEventListener('play',()=>interact(),true);
    document.addEventListener('visibilitychange',()=>{
      if(visible()){if(running)interact();}
      else {flush();start=null;}
    });
    window.addEventListener('pagehide',()=>{flush();start=null;});
    window.addEventListener('pageshow',()=>{if(running)interact();});
    setInterval(()=>{if(visible())flush();},15000);
  }
  return {key,read,scope,flush,attach,accumulate};
})();


function makeWeekReport(data,reviews,caught,journal,now=new Date()){
  const r=fieldErrors.report(journal,now);
  const inWeek=t=>Number.isFinite(t)&&t>=r.start&&t<r.end;
  const minutesMs=Object.entries(data).filter(([t])=>inWeek(Number(t))).reduce((sum,[,n])=>sum+(Number(n)||0),0);
  const wordIds=new Set(reviews.filter(a=>inWeek(a.at)).map(a=>a.id));
  const caughtIds=new Set(caught.filter(a=>inWeek(a.caughtAt)).map(a=>a.id));
  const mistakes=r.errors.filter(x=>inWeek(x.time)).length;
  const most=r.top[0]?.[0];
  const target=most?'Сделай одно новое упражнение по теме «'+fieldErrors.categories[most].label+'».':
    wordIds.size?'Повтори пять карточек без подсказки.':'Пройди один блок занятия «Сегодня».';
  return {start:r.start,end:r.end,minutes:Math.floor(minutesMs/60000),words:wordIds.size,caught:caughtIds.size,mistakes,target,most};
}

function openWeekReport(back=()=>tab('progress')){
  stopAudio();escapeRecording();routeBar('Недельный отчёт',back);
  fieldStudyStats.flush();
  const r=makeWeekReport(fieldStudyStats.read(),fieldReview.get().activity,fieldReview.catalog(),window.fieldJournalEntries?.()||[]);
  const last=new Date(r.end);last.setDate(last.getDate()-1);
  const date=d=>new Date(d).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  $('#sounds').innerHTML=`<div class="eyebrow">ПРОГРЕСС</div><h2>Неделя</h2><p class="muted">${date(r.start)} – ${date(last)}</p><section class="panel"><div class="weekly-metrics"><div><strong id="week-minutes">${r.minutes}</strong><small>минут в занятиях</small></div><div><strong id="week-words">${r.words}</strong><small>разных слов повторено</small></div><div><strong id="week-caught">${r.caught}</strong><small>слов из жизни</small></div><div><strong id="week-errors">${r.mistakes}</strong><small>ошибок на разбор</small></div></div><p class="muted">Учитывается время с открытым занятием. Скрытая вкладка и долгое бездействие не считаются.</p></section><section class="panel"><h3>Одна цель на неделю</h3><p id="week-target">${esc(r.target)}</p><button class="primary" id="week-action">К практике</button></section>`;
  $('#week-action').onclick=()=>{
    if(r.most)openErrorLog(()=>openWeekReport(back));
    else if(r.words)openReview(()=>openWeekReport(back));
    else tab('home');
  };
  window.scrollTo(0,0);
}
