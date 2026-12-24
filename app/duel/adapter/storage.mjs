const KEY = 'field-duel-results-v1';
export function readProgress(store) {
  const defaults={wins:0,battles:0,enemyIndex:0,bestCombo:0,unlockedLevel:1,recent:[]};
  try {return {...defaults,...JSON.parse(store.getItem(KEY)||'{}')};}
  catch {return defaults;}
}
export function finishBattle(store, state, enemyIndex, enemyCount) {
  const record=readProgress(store);
  const won=state.result==='win';
  const score=state.answered?state.correct/state.answered:0;
  const recent=[...record.recent,{level:state.level,score}].slice(-3);
  let unlockedLevel=record.unlockedLevel;
  if(recent.length===3&&recent.every(x=>x.level===unlockedLevel&&x.score>=.8))unlockedLevel=Math.min(3,unlockedLevel+1);
  const result={wins:record.wins+Number(won),battles:record.battles+1,
    enemyIndex:won?(enemyIndex+1)%enemyCount:enemyIndex,
    bestCombo:Math.max(record.bestCombo,state.bestCombo),unlockedLevel,recent};
  store.setItem(KEY,JSON.stringify(result));
  return result;
}
