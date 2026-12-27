// Browser-only rival. The human and the CPU use the same turn validator as a room.
function check(ok,msg){if(!ok)throw Error(msg)}
export const rivals=[
 {nick:'Том',rank:'Страж',crest:1,kit:1,accuracy:.53,pace:9200,style:'Чаще ошибается. Подойдёт для спокойного повторения.'},
 {nick:'Гаррет',rank:'Дуэлянт',crest:3,kit:3,accuracy:.65,pace:6500,style:'Отвечает увереннее. Закрепи знакомые слова и фразы.'},
 {nick:'Роланд',rank:'Ветеран',crest:5,kit:6,accuracy:.81,pace:4300,style:'Редко ошибается. Проверь, что ты помнишь без подсказок.'},
 {nick:'Эдмунд',rank:'Командир',crest:2,kit:8,accuracy:.94,pace:2850,style:'Самый точный соперник. Пройди проверку по знакомой теме.'}
]
export const clips=level=>lexicon.slice((level-1)*17,level*17).map(row=>'../audio/'+encodeURIComponent(row[3])+'.mp3')
function prepare(s,now){
 const bot=rivals[s.tier],save=s.phase==='save'
 const duration=s.end-s.start
 s.start=now+(save?600:s.seq===1?1450:450)
 s.end=s.untimed?Infinity:s.start+duration
 if(save&&s.rescue===0)return
 const q=s.qs[1]
 const correct=s.tier===0&&(s.seq===1||s.history.at(-1)?.beat?.reason==='pressure')||Math.random()<(s.quest?.accuracy??bot.accuracy)*(save ? .82 : 1)
 const wrong=q.type==='input'?'':q.type==='b'?q.choices.join(' '):pick(q.choices.filter(x=>!accepted(q,x)))
 // Commit before the player's first click. CPU times are simulated, so a quick
 // player never has to wait for the full thinking time after answering.
 const ms=Math.round(Math.min(duration-300,bot.pace*(.77+.46*Math.random())+(q.type==='b'?3300:q.audio?1100:0)))
 const value=save?(correct?q.word:''):correct?q.target:wrong
 s.cpu={op:'answer',seq:s.seq,phase:s.phase,value,ms}
}
export function soloGame({code,player,tier,level,mode,place,untimed,campaign=false,audio=true,recent=[]},now){
 const bot=rivals[tier]
 check(bot&&Number.isInteger(level)&&level>=1&&level<=70,'Выбери урок от 1 до 70')
 check(['words','grammar','casual','build','sound','phonetics'].includes(mode),'Выбери формат тренировки')
 const cpu={nick:bot.nick,crest:bot.crest===player.crest?4:bot.crest,kit:bot.kit}
 const s={code,recent:[recent],tier,mode,place,untimed,players:[player,cpu],levels:[level,level],hp:[100,100],
  seq:0,history:[],combo:[0,0],ready:[false,false],saved:[false,false]}
 if(campaign){
  check(mode!=='phonetics','Для фонетики выбери быстрый бой')
  s.quest=mission(level)
  s.deck=itinerary(level,audio,mode)
  s.untimed=true
  if(s.quest.boss)cpu.kit=Math.min(8,cpu.kit+2)
 }
 startGame(s,now)
 prepare(s,now)
 return s
}
// Rebuild the same vocabulary card in the current format. This also handles a
// suspended v42 lesson, without changing its score, sequence or the CPU result.
export function refreshWord(s,silent=false){
 const old=s.qs[0]
 if(old.key.startsWith('g')&&!courseCards.has(+old.key.slice(1))){
  // Replace obsolete off-topic questions on resume. Never replay a scored turn.
  if(s.seq>1&&s.levels[0]<=2)return
  const q=question(old.type,s.levels[0],s.history.map(h=>h.qs[0].key),null,s.recent?.[0]||[])
  const right=accepted(old,s.cpu.value)
  s.cpu.value=right?q.target:q.type==='b'?q.choices.join(' '):q.choices.find(x=>!accepted(q,x))
  s.qs=[q,q]
  s.stamp=''
  return
 }
 if(!old.key.startsWith('w')||(!silent&&(old.instruction||old.type==='f')))return
 const type=silent?(old.type==='f'?'r':'w'):old.type
 const n=Number(old.key.slice(1)),q=question(type,Math.floor(n/17)+1,[],n)
 if(s.cpu){
  const correct=accepted(old,s.cpu.value)
  s.cpu.value=correct?q.target:q.choices.find(x=>!accepted(q,x))
 }
 s.qs=[q,q]
}
export function silentQuestion(s){
 if(s.qs[0].audio)refreshWord(s,true)
}
export function playSolo(s,p,now){
 const key=()=>s.phase+'-'+s.seq
 const before=key()
 if(s.phase==='save'&&s.rescue===0&&p.op==='answer'&&now>=s.start&&now<s.end){
  const q=s.qs[0]
  s.rescueNote={correct:norm(p.value)===norm(q.word),answer:q.word,attempt:p.value,seq:s.seq}
 }
 if(s.phase==='live'&&now>=s.start&&!s.answers[1]){
  turn(s,1,s.cpu,s.start+s.cpu.ms)
 }
 if(s.phase==='save'&&s.rescue===1&&now>=s.start+1400&&p.op!=='giveup'){
  turn(s,1,s.cpu,now)
 }else turn(s,0,p,now)
 if(before!==key()){
  if(s.phase==='live'||s.phase==='save')prepare(s,now)
  if(s.phase==='break'){
   s.until=Infinity
   s.ready[1]=true
  }
 }
 return {...viewGame(s,0,now),solo:true,tier:s.tier,untimed:s.untimed,rescueNote:s.rescueNote,quest:s.quest}
}
