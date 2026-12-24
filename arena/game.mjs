const basics=[
 ['I ___ a parent.','am','Я родитель. После I нужна форма am.','is','are','be'],
 ['You ___ a teacher.','are','Ты учитель. С you ставим are.','am','is','be'],
 ['My name ___ Alex.','is','Меня зовут Алекс. My name означает одно имя, поэтому is.','am','are','be'],
 ['I’m ___ analyst.','an','Я аналитик. Перед гласным звуком в analyst ставь an.','a','am','is'],
 ['I’m ___ student.','a','Я студент. В начале student согласный звук, поэтому a.','an','is','am'],
 ['I ___ Lena.','am','Я Лена. I am сокращается до I’m. Не добавляй is.','are','is','be'],
 ['You ___ an engineer.','are','Вы инженер. Для you используй are независимо от числа людей.','am','is','be'],
 ['I am ___ engineer.','an','Я инженер. В начале engineer гласный звук, поэтому an.','a','am','are'],
 ['My ___ is Sam.','name','Меня зовут Сэм. My name означает «моё имя».','am','is','are'],
 ['I am ___ developer.','a','Я разработчик. Developer начинается с согласного звука.','an','am','are'],
 ['My name ___ Rita.','is','Меня зовут Рита. Говорим об одном имени, поэтому is.','am','be','are'],
 ['I’m ___ teacher.','a','Я учитель. В I’m уже есть am. Перед teacher нужен артикль a.','an','am','is']
]
const pick=a=>a[Math.floor(Math.random()*a.length)]
function shuffled(list){
 const a=list.slice()
 for(let n=a.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[a[n],a[j]]=[a[j],a[n]]}
 return a
}
const norm=v=>String(v??'').normalize('NFKC').toLowerCase().trim().replace(/[’‘]/g,"'").replace(/[.!?]+$/,'').replace(/\s+/g,' ')
function question(type,lvl,seen=[],fixed=null){
 if(type==='f')return phonetics(seen,fixed)
 if(type==='g'||type==='b'){
  const pool=basics.map((_,n)=>n).filter(n=>thresholds[n]<=lvl&&!seen.includes('g'+n)).reverse().slice(0,14)
  const n=fixed??pick(pool.length?pool:[0])
  if(type==='b')return assembly(n)
  const [prompt,target,why,...rest]=basics[n]
  return {key:'g'+n,type,prompt,target,why,choices:shuffled([target,...rest]),retry:prompt,word:target}
 }
 const pool=shuffled(Array.from({length:17},(_,j)=>(lvl-1)*17+j))
 const n=fixed??pool.find(j=>!seen.includes('w'+j))??pool[0]
 const [word,ru,eg,audio]=lexicon[n],reverse=type==='r'
 const target=reverse?word:ru
 const choices=[target],avoid=[norm(word),norm(ru)]
 for(const j of pool){
  const [x,y]=lexicon[j]
  if(avoid.includes(norm(x))||avoid.includes(norm(y)))continue
  avoid.push(norm(x),norm(y));choices.push(reverse?x:y)
  if(choices.length===4)break
 }
 return {key:'w'+n,type,prompt:type==='s'?'Что означает слово?':reverse?ru:word,target,choices:shuffled(choices),audio:type==='s'?audio:null,why:word+' — '+ru+'. '+eg,word,retry:'Напиши по-английски · '+ru}
}
function startGame(s,now){
 s.energy??=[0,0]
 s.seq++;s.phase='live';s.answers=[null,null];s.start=now+(s.seq===1?3500:2200)
 const type=({grammar:'g',sound:'s',words:s.seq%2?'w':'r',phonetics:'f',build:'b'})[s.mode]||(['w','r','w','g','r','w','g','b','r','b'][s.seq-1])
 const ranked=s.mode==='rank',low=Math.min(...s.levels)
 const next=(l,i)=>question(type,l,s.history.map(h=>h.qs[i].key))
 const a=next(ranked?low:s.levels[0],0)
 s.qs=[a,ranked||s.levels[0]===s.levels[1]?a:next(s.levels[1],1)]
 s.end=s.start+(['s','f','b'].includes(type)?20000:type==='g'?16000:13500)
}
function endGame(s,winner){
 s.phase='done';s.outcome=winner
 s.delta=s.mode==='rank'&&winner!==2&&s.history.length>=3?(winner===0?16:-16):0
}
function settle(s,now){
 const [a,b]=s.answers
 const speed=a.ok&&b.ok&&!['sound','phonetics'].includes(s.mode)&&Math.abs(a.ms-b.ms)>=1000
 const win=a.ok!==b.ok?(a.ok?0:1):speed?(a.ms<b.ms?0:1):2
 const lost=1-win
 s.combo=s.combo.map((c,i)=>s.answers[i].ok?c+1:0)
 let damage=win===2?0:speed?5:20
 const moves=s.answers.map(a=>a.move||'')
 if(win!==2){
  if(moves[win]==='press')damage+=5
  if(moves[lost]==='guard'&&moves[win]!=='feint')damage=Math.max(0,damage-10)
  if(moves[win]==='feint'&&moves[lost]==='guard')damage+=5
  if(moves[win]==='riposte')damage+=moves[lost]==='press'?15:0
  if(moves[lost]==='riposte')damage+=5
 }
 s.energy=s.energy.map((v,i)=>moves[i]?0:Math.min(2,v+Number(s.answers[i].ok)))
 if(damage)s.hp[lost]=Math.max(0,s.hp[lost]-damage)
 s.history.push({qs:s.qs,answers:s.answers,win,damage,hp:[...s.hp],combo:[...s.combo]})
 s.phase='break';s.until=now+8500;s.ready=[false,false]
 if(damage&&s.hp[lost]===0){
  if(!s.saved[lost]&&s.history.some(h=>!h.answers[lost].ok)){
   s.rescue=lost;s.saved[lost]=true
  }else endGame(s,win)
 }else if(s.seq===10)endGame(s,s.hp[0]===s.hp[1]?2:s.hp[0]>s.hp[1]?0:1)
}
function viewGame(s,i,now){
 const v={...summary(s),i,seq:s.seq,hp:s.hp,combo:s.combo,energy:s.energy,now,start:s.start,end:s.end,until:s.until,ready:s.ready,rescue:s.rescue}
 if(s.phase==='live'||s.phase==='save'){
  v.sent=!!s.answers[i]
  if(now>=s.start&&!v.sent&&(s.phase==='live'||s.rescue===i)){
   const {type,prompt,choices,audio}=s.qs[i]
   v.q=s.phase==='save'?{prompt:s.qs[i].retry,type:'text'}:{type,prompt,choices,audio}
  }
 }
 if(['break','done'].includes(s.phase)){
  v.outcome=s.outcome;v.delta=i?-s.delta:s.delta
  v.log=s.history.map(h=>({win:h.win,damage:h.damage,moves:h.answers.map(x=>x.move||''),ms:h.answers.map(x=>x.ms),ok:h.answers.map(x=>x.ok),mine:h.answers[i].value,question:h.qs[i],saved:h.saved}))
 }
 return v
}
async function matchAction(db,me,p,now,s,i,write){
 if(p.op==='giveup'&&s.phase!=='done'){
  endGame(s,1-i);write=true
 }
 if(s.phase==='break'){
  if(p.op==='next'&&p.seq===s.seq&&!s.ready[i]){s.ready[i]=true;write=true}
  if(now>=s.until||s.ready.every(Boolean)){
   if(s.rescue!==undefined){
    s.phase='save';s.start=now+1700;s.end=s.start+14000;s.answers=[null,null]
    s.qs=s.qs.slice()
    s.qs[s.rescue]=s.history.find(h=>!h.answers[s.rescue].ok).qs[s.rescue]
   }else startGame(s,now)
   write=true
  }
 }
 if(['live','save'].includes(s.phase)){
  const save=s.phase==='save'
  if(p.op==='answer'&&s.seq===p.seq&&p.phase===s.phase&&now>=s.start&&now<s.end&&!s.answers[i]&&(!save||s.rescue===i)){
   const q=s.qs[i]
   check(typeof p.value==='string'&&p.value.length<=240,'Нужен короткий ответ')
   const valid=q.type==='b'?JSON.stringify(p.value.split(' ').sort())===JSON.stringify(q.choices.slice().sort()):q.choices.includes(p.value)
   check(save||valid,'Вариант недоступен')
   const ok=save?norm(p.value)===norm(q.word):accepted(q,p.value)
   const move=!save&&s.energy[i]===2&&['press','guard','feint','riposte'].includes(p.move)?p.move:''
   s.answers[i]={ok,value:save?'':p.value,ms:now-s.start,move}
   write=true
  }
  if(now>=s.end||(save?s.answers[s.rescue]:s.answers.every(Boolean))){
   if(save){
    const j=s.rescue
    if(s.answers[j]?.ok){
     s.hp[j]=5;s.history.at(-1).saved=j;delete s.rescue
     if(s.seq===10)endGame(s,s.hp[0]===s.hp[1]?2:s.hp[0]>s.hp[1]?0:1)
     else startGame(s,now)
    }else endGame(s,1-j)
   }else{
    s.answers=s.answers.map(a=>a||{ok:false,value:'',ms:s.end-s.start})
    settle(s,now)
   }
   write=true
  }
 }
 if(p.op==='again'&&s.phase==='done'&&!s.cup){
  await run(db,"UPDATE bouts SET replay=NULL WHERE replay=? AND (phase IN ('closed','done') OR (phase='wait' AND updated<=?))",s.code,now-1800000)
  const r=room(s.players[0],{level:s.levels[0],mode:s.mode,place:s.place},now)
  r.players=s.players;r.ids=s.ids;r.levels=s.levels
  return {value:{goto:await insert(db,r,now,s.code)}}
 }
 return {value:viewGame(s,i,now),write,at:now}
}
