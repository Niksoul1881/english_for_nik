const KEY = 'field-journal-v1';
export const errorType = (type) => ({grammar:'grammar',vocab:'words',listening:'listen',spelling:'spelling'})[type];
const sourceType = type => ({grammar:'grammar',words:'vocab',listen:'listening',sound:'listening',reading:'spelling',spelling:'spelling'})[type];

export function journal(store) {
  try {
    const data=JSON.parse(store.getItem(KEY)||'[]');
    return Array.isArray(data)?data:[];
  } catch {return [];}
}
export function unlockedLesson(entries) {
  const reflection = (n, track) => entries.filter(e=>e.week===n&&e.type==='reflection'&&e.payload?.track===track);
  const passed = n => new Set(reflection(n,'foundation').filter(e=>e.payload.correct).map(e=>e.payload.chapter)).size;
  if(passed(1)!==8)return 0;
  const checks=reflection(2,'core-drill');
  if(passed(2)===6&&checks.some(e=>e.payload.kind==='listen'&&e.payload.correct)
    &&checks.some(e=>e.payload.kind==='write'&&e.payload.correct)&&checks.some(e=>e.payload.kind==='say'))return 2;
  return 1;
}
export function courseLevel(store) {
  const legacy=unlockedLesson(journal(store));
  if(legacy===2)return legacy;
  try {
    const ids=new Set(JSON.parse(store.getItem('field-intro-solved')||'[]'));
    for(const a of JSON.parse(store.getItem('fullAttempts')||'[]')){
      if(a.correct===true||a.correct===null)ids.add(a.id);
    }
    let level=legacy;
    for(let n=1;n<=2;n++){
      if(level>=n)continue;
      for(let j=1;j<=24;j++){
        if(!ids.has('l0'+n+'-e'+String(j).padStart(2,'0')))return level;
      }
      level=n;
    }
    return level;
  }catch{return legacy}
}
export function questionPools(store, review, now=new Date()) {
  const state=review.get();
  const due=review.catalog(state).filter(c=>state.cards[c.id]?.due<=+now).map(c=>c.id);
  const day=new Date(now);day.setHours(0,0,0,0);day.setDate(day.getDate()-((day.getDay()+6)%7));
  const counts={};
  for(const entry of journal(store)){
    const p=entry.payload, type=sourceType(p?.errorType);
    if(p?.correct===false&&type&&Date.parse(entry.at)>=+day&&Date.parse(entry.at)<=+now)counts[type]=(counts[type]||0)+1;
  }
  const weak=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b)).slice(0,3);
  return {due, weak};
}
export function recordAnswer({store,review,deck,question,correct,answer,now=Date.now(),id}) {
  const current=journal(store);
  if(current.some(e=>e.id===id))return false;
  const lookup=new Map([...review.catalog(),...deck].map(c=>[c.id,c]));
  const card=question.tags.map(tag=>lookup.get(tag)).find(Boolean);
  const entry={id,week:question.unlock_lesson,type:'reflection',at:new Date(now).toISOString(),
    payload:{track:'word-duel',question:question.id,correct,answer:String(answer).slice(0,160)}};
  if(!correct)entry.payload.errorType=errorType(question.error_type);
  if(card)entry.payload.card=card.id;
  store.setItem(KEY,JSON.stringify([...current,entry]));
  if(card)review.saveRating(card,correct?'good':'again','duel',correct,now);
  return true;
}
