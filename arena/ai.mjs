// Browser-only rival. The human and the CPU use the same turn validator as a room.
function check(ok,msg){if(!ok)throw Error(msg)}
export const rivals=[
 {nick:'Том',rank:'Страж',crest:1,kit:1,accuracy:.53,pace:9200,style:'Дважды упирается в щит. Обойди его финтом или расшатай двумя ударами сверху. Повторный выпад он отобьёт.'},
 {nick:'Гаррет',rank:'Дуэлянт',crest:3,kit:3,accuracy:.65,pace:6500,style:'Уходит с линии удара, затем колет издали. Догони его выпадом, а на обратном шаге отведи клинок.'},
 {nick:'Роланд',rank:'Ветеран',crest:5,kit:6,accuracy:.81,pace:4300,style:'Запоминает повторные атаки. Если дважды сделал выпад, готовь финт против его отбива.'},
 {nick:'Эдмунд',rank:'Командир',crest:2,kit:8,accuracy:.94,pace:2850,style:'Сначала выматывает щитом. Потеряв защиту, пойдёт в натиск. Вымани удар сверху и отступи.'}
]
export const clips=level=>lexicon.slice((level-1)*17,level*17).map(row=>'../audio/'+encodeURIComponent(row[3])+'.mp3')
function strategy(s){
 const f=footing(s),r=f.range
 const history=s.history.slice(-3).map(h=>h.answers[0].move)
 const last=history.at(-1),repeat=last&&history.at(-2)===last
 const counter={thrust:'riposte',press:'step',step:'thrust',guard:'feint',bash:'step',riposte:'feint',feint:'thrust'}
 const available=(...opts)=>opts.find(m=>!forbidden(f,1,m))||'thrust'
 const cycle=list=>list[(s.seq-1+(s.quest?.chapter||0))%list.length]
 if(!f.shield[0])return available(s.tier>1?'press':'thrust')
 if(s.tier===0){
  if(repeat&&last==='thrust')return available('riposte','guard')
  if(last==='feint')return available('thrust')
  if(s.history.at(-1)?.beat?.reason==='pressure')return 'guard'
  if(r===0&&s.seq%2)return available('bash','guard')
  return available(cycle(['guard','guard','press','thrust','guard','step']),'guard')
 }
 if(s.tier===1){
  if(r===0)return 'step'
  if(r===2)return available(cycle(['thrust','riposte','thrust']),'thrust')
  return available(cycle(['step','thrust','riposte','thrust','step','feint']),'step')
 }
 if(s.tier===2){
  if(repeat)return available(counter[last],'thrust')
  if(s.seq%3===0&&last)return available(counter[last],'guard')
  return available(cycle(['feint','thrust','guard','press','bash','step','riposte']),'thrust')
 }
 const enraged=s.history.some(h=>h.beat?.opening===1)||s.hp[1]<=42
 if(enraged)return available(r===0?'bash':'press',r===2?'thrust':'feint','thrust')
 if(f.breath[0]<2)return available('press','thrust')
 return available(cycle(['guard','press','guard','riposte','guard','feint']),'guard')
}
function prepare(s,now){
 const bot=rivals[s.tier],save=s.phase==='save'
 const duration=s.end-s.start
 s.start=now+(save?600:s.seq===1?1450:450)
 s.end=s.untimed?Infinity:s.start+duration
 if(save&&s.rescue===0)return
 const q=s.qs[1]
 const correct=s.tier===0&&(s.seq===1||s.history.at(-1)?.beat?.reason==='pressure')||Math.random()<(s.quest?.accuracy??bot.accuracy)*(save ? .82 : 1)
 const wrong=q.type==='b'?q.choices.join(' '):pick(q.choices.filter(x=>!accepted(q,x)))
 // Commit before the player's first click. CPU times are simulated, so a quick
 // player never has to wait for the full thinking time after answering.
 const ms=Math.round(Math.min(duration-300,bot.pace*(.77+.46*Math.random())+(q.type==='b'?3300:q.audio?1100:0)))
 const value=save?(correct?q.word:''):correct?q.target:wrong
 s.cpu={op:'answer',seq:s.seq,phase:s.phase,value,move:save?'':strategy(s),ms}
}
export function soloGame({code,player,tier,level,mode,place,untimed,campaign=false,audio=true},now){
 const bot=rivals[tier]
 check(bot&&Number.isInteger(level)&&level>=1&&level<=70,'Выбери урок от 1 до 70')
 check(['words','grammar','casual','build','sound','phonetics'].includes(mode),'Выбери формат тренировки')
 const cpu={nick:bot.nick,crest:bot.crest===player.crest?4:bot.crest,kit:bot.kit}
 const s={code,tier,mode,place,untimed,players:[player,cpu],levels:[level,level],hp:[100,100],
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
export function silentQuestion(s){
 const old=s.qs[0]
 if(!old.audio)return
 const q=old.type==='s'?{...old,type:'w',audio:null,prompt:old.word}:
  {...old,type:'r',audio:null,prompt:lexicon[Number(old.key.slice(1))][1]}
 s.qs=[q,q]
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
 return {...viewGame(s,0,now),solo:true,intent:s.phase==='live'?s.cpu?.move:null,tier:s.tier,untimed:s.untimed,rescueNote:s.rescueNote,quest:s.quest}
}
