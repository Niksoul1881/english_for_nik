import {guide} from './guide.mjs'
import {feedback} from './feedback.mjs?v=33'
import {exchange} from './combat.mjs?v=41'
export function updateArena(state, enemy) {
  for (const [name,value,max] of [['player',state.playerHp,100],['enemy',state.enemyHp,enemy.hp]]) {
    const meter = document.getElementById(name+'-hp');
    meter.max = max;
    meter.value = value;
    document.getElementById(name+'-value').textContent = value+' / '+max;
  }
  document.getElementById('enemy-name').textContent = enemy.name;
  if(enemy.color)document.querySelector('#enemy-tunic').setAttribute('fill',enemy.color);
  if(enemy.crest)document.querySelector('#enemy-crest').setAttribute('d',enemy.crest);
  document.getElementById('round').textContent = 'Раунд '+state.round+' / '+state.maxRounds;
  document.getElementById('combo').textContent = 'Комбо '+state.combo;
}

try {
  const preferences = JSON.parse(localStorage.getItem('field-english-v1') || '{}');
  document.body.classList.toggle('dark', Boolean(preferences.dark || preferences.studyMode === 'night'));
} catch {}
import {createBattle,Phase} from '../engine/state.mjs';
import {advance,resolve,useHint} from '../engine/rules.mjs?v=31';
import {checkAnswer} from '../engine/checker.mjs';
import {selectQuestion} from '../engine/selector.mjs';
import {button,renderBuild,renderChoices} from './task.mjs';
import {createEffects} from './effects.mjs';
import {courseLevel,questionPools,recordAnswer} from '../adapter/progress.mjs';
import {readProgress,finishBattle} from '../adapter/storage.mjs';


const task = document.querySelector('#task');
const banner = document.querySelector('#banner');
const arena = document.querySelector('.arena');
const emit=(name,detail)=>arena.dispatchEvent(new CustomEvent(name,{detail}))
const practice=!completedIntro()
const trainingKey='field-training-opponent'
const opponent=()=>practice?Number(localStorage.getItem(trainingKey)||0):Number(readProgress(localStorage).enemyIndex)||0
arena.addEventListener('ready3d',()=>emit('rival',enemy?enemyIndex:opponent()))
document.querySelectorAll('.route i').forEach((el,i)=>el.classList.toggle('current',i===opponent()))
document.querySelector('#enemy-name').textContent=['Стражник','Бродяга','Странствующий рыцарь','Барон'][opponent()]
document.querySelector('#enemy-value').textContent=[90,60,100,120][opponent()]+' / '+[90,60,100,120][opponent()]

const score=document.querySelector('#honour')
const xp=()=>Number(localStorage.getItem('field-duel-honour')||0)
function medal(){score.textContent=['Оруженосец','Страж','Рыцарь','Маршал'][Math.min(3,Math.floor(xp()/150))]+'  ·  '+xp()+' XP'}
medal()
if(practice)document.querySelector('#start').textContent='Начать тренировочный бой'
import('./keep.mjs?v=41').catch(()=>import('./film.mjs?v=41')).catch(()=>{})

let enemy, enemies, enemyIndex=0, state, bank, config, question, used, errors=[], retry=[], previous=[];
const listening = new Audio();
const transcripts = {
  'audio/lesson01-v3-word-ship.mp3':'ship',
  'audio/lesson01-v3-word-cake.mp3':'cake',
  'audio/02-listen-1.mp3':'Hello. My name is Lily.',
  'audio/02-listen-3.mp3':'My name’s Joe. I’m an engineer.'
};
let prefs={}, gamePrefs={};
try {
  prefs=JSON.parse(localStorage.getItem('field-english-v1')||'{}');
  gamePrefs=JSON.parse(localStorage.getItem('field-duel-settings-v1')||'{}');
} catch {}
const quiet=['child','night'].includes(prefs.studyMode);
const soundBox=document.querySelector('#duel-sound'), vibrationBox=document.querySelector('#duel-vibration');
const levelBox=document.querySelector('#duel-level'), lightBox=document.querySelector('#duel-light'), timerBox=document.querySelector('#duel-timer');
let battleOptions, countdown;
soundBox.checked=gamePrefs.sound??(!quiet||prefs.modeSound===true);
vibrationBox.checked=gamePrefs.vibration??!quiet;
lightBox.checked=Boolean(gamePrefs.light);
timerBox.checked=gamePrefs.timer!==false;
const unlockedLevel=Number(readProgress(localStorage).unlockedLevel)||1;
for(const o of levelBox.options)o.disabled=Number(o.value)>unlockedLevel;
levelBox.value=String(Math.max(1,Math.min(unlockedLevel,Number(gamePrefs.level)||1)));
timerBox.disabled=Number(levelBox.value)===1;
const effects=createEffects({sound:soundBox.checked,vibration:vibrationBox.checked});
for(const box of [soundBox,vibrationBox,levelBox,lightBox,timerBox])box.addEventListener('change',()=>{
  const enabled={sound:soundBox.checked,vibration:vibrationBox.checked,level:Number(levelBox.value),light:lightBox.checked,timer:timerBox.checked};
  timerBox.disabled=enabled.level===1;
  effects.settings(enabled);
  if(!enabled.sound)listening.pause();
  try{localStorage.setItem('field-duel-settings-v1',JSON.stringify(enabled));}catch{}
});
const tg=globalThis.Telegram?.WebApp;
if('serviceWorker' in navigator&&globalThis.isSecureContext)navigator.serviceWorker.register('../sw.js').catch(()=>{});
let nativeAction;
function mainButton(target) {
  if(!tg?.initData||!tg.MainButton)return;
  if(nativeAction)tg.MainButton.offClick(nativeAction);
  nativeAction=undefined;
  if(!target){tg.MainButton.hide();return;}
  nativeAction=()=>{if(target.isConnected&&!target.disabled)target.click();};
  tg.MainButton.setText(target.textContent);
  tg.MainButton.onClick(nativeAction);
  tg.MainButton.show();
}
globalThis.addEventListener('pagehide',()=>{mainButton(null);countdown?.();listening.pause();});
const paragraph = (parent,text,klass) => {
  const p = document.createElement('p');p.textContent=text;
  if(klass)p.className=klass;
  parent.append(p);return p;
};

function completedIntro() {
  try {
    return courseLevel(localStorage)>=2;
  } catch {return false;}
}
async function load(path) {
  const response = await fetch(new URL(path,import.meta.url));
  if (!response.ok) throw new Error('Duel assets: '+response.status);
  return response.json();
}
function next(steps = 1) {
  while(steps--)state=advance(state);
  if(state.phase===Phase.CHECK_END)state=advance(state);
  if(state.phase===Phase.RESULT){
    schoolLedger.scope(null);
    updateArena(state,enemy);task.replaceChildren();
    const won=state.result==='win';
    arena.dataset.fallen=won?'enemy':'player'
    arena.dataset.ending=!state.playerHp||!state.enemyHp?'knockout':'yield'
    emit('victor',won)
    const reward=state.correct*5+(won?25:0)
    localStorage.setItem('field-duel-honour',String(xp()+reward));medal()
    paragraph(task,'Награда за бой · +'+reward+' XP')

    banner.textContent=won?'Победа':'Бой окончен';
    const title=document.createElement('h2');
    title.textContent=won?'Победа':'Попробуем ещё раз?';
    task.append(title);
    paragraph(task,'Верных ответов: '+state.correct+' из '+state.answered);
    paragraph(task,'Лучшее комбо: '+state.bestCombo+' · Ошибок: '+state.mistakes);
    if(errors.length){
      const recap=document.createElement('details'), summary=document.createElement('summary');
      summary.textContent='Разобрать ошибки · '+errors.length;
      recap.append(summary);
      for(const entry of errors){
        const row=document.createElement('div');row.className='answer-result';
        paragraph(row,entry.item.prompt_ru);
        feedback(row,entry);
        recap.append(row);
      }
      task.append(recap);
    }
    let updated;
    try {if(practice&&won)localStorage.setItem(trainingKey,String((enemyIndex+1)%enemies.length));if(!practice)updated=finishBattle(localStorage,state,enemyIndex,enemies.length);}
    catch {paragraph(task,'Итог не сохранился на этом устройстве.');}
    if(updated?.unlockedLevel>state.level)paragraph(task,'Доступен уровень '+updated.unlockedLevel+'.');
    const action=button(won?'Следующий соперник':'Реванш',()=>{
      if(won){enemyIndex=updated?.enemyIndex??(enemyIndex+1)%enemies.length;begin();}
      else begin({retry:[...new Set(errors.map(e=>e.item.id))],previous:used});
    },'primary');
    task.append(action,button('Настройки боя',()=>location.reload()));
    mainButton(action);
    return;
  }
  draw();
}
function draw(skipSpecial = false) {
  mainButton(null);
  countdown?.();
  updateArena(state,enemy);
  const attack=state.phase===Phase.PLAYER_ATTACK;
  const special=attack&&state.special&&soundBox.checked&&!skipSpecial;
  const types=attack?(special?['listen']:['build']):['cloze','translate'];
  const pools=questionPools(localStorage,fieldReview);
  question=selectQuestion(bank,{unlocked:Math.max(2,courseLevel(localStorage)),current:2,types,used,retry,previous,weights:config.weights,...pools});
  if(!question){task.textContent='Не хватает вопросов для боя.';return;}
  used.push(question.id);
  task.replaceChildren();
  arena.dataset.pose='idle';
  banner.textContent=attack?'Твой ход':'Ход соперника';
  paragraph(task,special?'СПЕЦУДАР · УСЛЫШЬ ФРАЗУ':attack?'АТАКА · СОБЕРИ ФРАЗУ':'ЗАЩИТА · ВЫБЕРИ ОТВЕТ','task-label');
  const title=document.createElement('h2');
  title.textContent=question.prompt_ru;
  if(question.type==='translate')title.lang='en';
  task.append(title);
  const answer=a=>respond(question,a);
  let panel, status;
  if(special){
    const item=question;
    const play=button('▶ Послушать',async()=>{
      if(!soundBox.checked){status.textContent='Звук выключен.';return;}
      listening.pause();
      listening.src=new URL('../../'+item.audio_file,import.meta.url);
      try{
        await listening.play();
        if(question===item)panel.enable();
      }catch{if(question===item)status.textContent='Не удалось включить запись. Можно сыграть обычное задание.';}
    });
    const skip=button('Без аудио',()=>{listening.pause();draw(true);});
    task.append(play,' ',skip);
    panel=renderChoices(task,item,answer,undefined,false);
    status=paragraph(task,'');
    status.setAttribute('role','status');
  }else if(attack)panel=renderBuild(task,question,answer);
  else panel=renderChoices(task,question,answer);
  {
    const hint=button(state.help?'Раунд помощи':'Подсказка',()=>{
      state=useHint(state);if(!special)panel.hint();hint.disabled=true;guide(task,question,true);updateArena(state,enemy);
    },'duel-hint');
    task.append(hint);
    if(state.help){if(!special)panel.hint();hint.disabled=true;guide(task,question,true);}
  }
  const remaining=battleOptions.timer?config.timeLimits[state.level-1]:0;
  if(remaining>0){
    const item=question;
    const timer=paragraph(task,remaining+' с');
    timer.setAttribute('role','timer');
    timer.setAttribute('aria-label','Время на ответ');
    let ms=remaining*1000,last=performance.now();
    const tick=setInterval(()=>{
      const now=performance.now();
      if(!document.hidden&&!task.querySelector(".rule-card"))ms-=now-last;
      last=now;
      if(task.querySelector('.rule-card')){timer.textContent='Пауза';return}
      timer.textContent=Math.max(0,Math.ceil(ms/1000))+' с';
      if(ms<=0)respond(item,null,true);
    },200);
    const pause=()=>{last=performance.now();};
    document.addEventListener('visibilitychange',pause);
    countdown=()=>{clearInterval(tick);document.removeEventListener('visibilitychange',pause);countdown=null;};
  }
}
async function respond(item,answer,timeout=false) {
  if(![Phase.PLAYER_ATTACK,Phase.ENEMY_ATTACK].includes(state.phase)||item!==question)return;
  const grade=checkAnswer(item,answer);
  listening.pause();
  countdown?.();
  const attack=state.phase===Phase.PLAYER_ATTACK;
  state=resolve(state,{correct:grade.correct,type:item.type,timeout},config);
  mainButton(null)
  task.querySelectorAll('button').forEach(b=>b.disabled=true)
  const {damage,correct,special}=state.resolution
  const kind=correct?(attack?'attack':'block'):(attack?'counter':'hit')
  const lethal=!state.playerHp||!state.enemyHp
  const heavy=correct&&attack&&(special||state.combo>=5)
  const beat=exchange(arena,{kind,damage,heavy,lethal,round:state.round},()=>{
    updateArena(state,enemy)
    result.hidden=false
    effects.cue(correct)
  })
  task.replaceChildren();
  const result=document.createElement('div');
  result.className='answer-result';result.hidden=true;
  paragraph(result,correct?(attack?'Соперник −'+damage+' HP':'Удар отражён · урона нет'):(timeout?'Время вышло':attack?'Контрудар':'Удар соперника')+' · Ты −'+damage+' HP','task-label')
  const target=item.type==='build'?item.answer_tokens.join(' '):item.options[item.correct_option];
  const given=timeout?'Время вышло':Array.isArray(answer)?answer.join(' '):item.options[answer];
  if(!grade.correct){
    const entry={item,target,answer:given}
    errors.push(entry)
    feedback(result,entry)
  }else{
    paragraph(result,'Верно.')
    paragraph(result,item.explanation_ru)
  }
  if(item.type==='listen'){
    const text=paragraph(result,transcripts[item.audio_file]||target,'duel-transcript');text.lang='en';
  }
  try{
    if(!practice)recordAnswer({store:localStorage,review:fieldReview,deck:window.fieldLessonDecks?.[2]||[],question:item,
      correct:grade.correct,answer:given,
      id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)});
  }catch{paragraph(result,'Не удалось сохранить результат в этом браузере.');}
  task.append(result)
  await beat
  const action=button(lethal?'Итоги боя':'Дальше',()=>next(),'primary');
  task.append(action);
  mainButton(action);
}
function begin(rematch = {}) {
  schoolLedger.scope(7,'Дуэль слов');
  enemy=enemies[enemyIndex];
  delete arena.dataset.fallen;delete arena.dataset.ending;arena.dataset.pose='idle'
  emit('rival',enemyIndex)
  document.querySelectorAll('.route i').forEach((el,i)=>el.classList.toggle('current',i===enemyIndex))
  state=createBattle(config,enemy,battleOptions);
  used=[];errors=[];retry=rematch.retry||[];previous=rematch.previous||[];
  next(2);
}
document.querySelector('#start').addEventListener('click',async event=>{
  const start=event.currentTarget;
  start.disabled=true;
  battleOptions={level:Number(levelBox.value),light:lightBox.checked,timer:timerBox.checked};
  effects.arm();
  try {
    [config,bank,enemies]=await Promise.all([load('../config.json'),load('../content/questions.json'),load('../content/enemies.json')]);
    enemyIndex=Math.max(0,Math.min(enemies.length-1,opponent()));
    begin();
  } catch {
    start.disabled=false;
    paragraph(task,'Не удалось загрузить вопросы. Попробуй ещё раз.');
  }
});
mainButton(document.querySelector('#start'));

document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return
 const items=task.querySelectorAll('.choices button:not([hidden]),.word-bank button')
 if(/^[1-9]$/.test(e.key)&&items[+e.key-1]){e.preventDefault();items[+e.key-1].click()}
 if(e.key==='Backspace'&&task.querySelector('.word-line button')){e.preventDefault();task.querySelector('.word-line button:last-child').click()}
 if(e.key==='Enter'&&task.querySelector('.primary')){e.preventDefault();task.querySelector('.primary').click()}
})
