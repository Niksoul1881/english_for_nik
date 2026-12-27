// Five sessions per lesson. The last two exchanges retrieve earlier material.
const sequence=[["Сначала пойми","Что значит слово?","wwwwwwww"],
["","Слова в обе стороны","wwwwrrrr"],
["","Что ты слышишь","sssshhhh"],
["","Читаем по смыслу","ppppvvvv"],
["","Орфография","oooogggg"],
["","Первая проверка","wwrrsspb"],
["Понимаю на слух","Узнай на слух","hhhhssss"],
["","Фраза целиком","mmmmpppp"],
["","Ключевая деталь","llllrrrr"],
["","По буквам","ddddoooo"],
["","Собери на слух","zzzzbbbb"],
["","Проверка слуха","mmllddhh"],
["Строю фразы","Порядок слов","bbbbpppp"],
["","Подбери форму","ggggvvvv"],
["","Напиши сам","ttttoooo"],
["","Переведи мысль","vvvvrrrr"],
["","Связи между словами","ggggbbbb"],
["","Сборка без подсказки","ttzzggbb"],
["Применяю","Точный смысл","wwrrsshh"],
["","Вспомни слово","kkkktddd"],
["","Услышь и напиши","uuuuzzzz"],
["","Что пропущено","ttttgggg"],
["","Обратный перевод","vvvvoooo"],
["","Самостоятельная работа","kkddttpp"],
["Проверяю себя","Слух и смысл","mmlddhss"],
["","Прочитай и вспомни","wroxsxhh"],
["","Диктант","uuuuddtt"],
["","Грамматика в деле","bbgxttvv"],
["","Без опоры","kkkkuutt"],
["","Контрольная","!psbglkv"]]
export const totalFights=70*sequence.length
const wordKinds='wrshdox',phraseKinds='bgpvt',audioKinds='shdlmzu'
const labelOf={w:'Значение',r:'Вспомни слово',s:'Слово на слух',h:'Узнай написание',d:'Диктант',o:'Буквы',x:'По подсказке',
 b:'Порядок слов',g:'Пропуск',p:'Чтение',v:'Перевод',t:'Вставь сам',
 m:'Смысл на слух',z:'Собери на слух',u:'Диктант',k:'Практика урока',l:'Слух · детали','!':'Ситуация'}
const stageTitles=['Слова и смысл','На слух','Построение фраз','Применение','Проверка']
export function routeInfo(step){
 const level=Math.floor(step/30)+1,slot=step%30,unit=Math.floor(slot/6),round=slot%6
 return {level,slot,unit,round,step,session:5*(level-1)+unit,topic:topics[level-1],sessionTitle:stageTitles[unit],
  title:sequence[slot][1],limit:round===5?8:7}
}
const setOf=c=>wordKinds.includes(c)?'w':phraseKinds.includes(c)?'g':'mzu'.includes(c)?'a':c
const ref=(n,k,j)=>n+':'+k+':'+j
function readRef(id){
 const [n,k,j]=id.split(':')
 return {n:+n,k,j:+j,group:ref(+n,setOf(k),+j)}
}
const schedules=new Map()
function curriculum(n){
 if(schedules.has(n))return schedules.get(n)
 const rows=lessonCards[n-1],unit=practicePack[n-1]
 const sizes={w:17,g:rows.length,a:unit.heard.length,k:unit.write.length,l:unit.ear.length,'!':1}
 const offered=new Map(),used=new Set()
 const cost=(set,i)=>set==='g'?rows[i][1].split(' ').length:0
 const plan=sequence.map(([,title,slots],step)=>{
  const present=new Set()
  const wishes=[...slots+(step===0?'ww':'')]
  // Preserve the requested skill first, then make sure no item occurs twice in a fight.
  return wishes.map((want,pos)=>{
   const ordered=[...new Set([want,...(audioKinds.includes(want)?'smhzud':'bgpvtwrxo'),'s','d','m'])]
   for(const k of ordered){
    const set=setOf(k),options=[]
    for(let i=0;i<sizes[set];i++){
     const id=ref(n,k,i),key=ref(n,set,i)
     if(used.has(id)||present.has(key))continue
     const word=set==='w'?lexicon[(n-1)*17+i][0]:''
     if(k==='o'&&(word.length<3||word.length>14||!/^[a-zA-Z]+$/.test(word)))continue
     if(k==='z'&&n>1&&unit.heard[i][1].split(' ').length<2)continue
     // Put the extended listening task at the end of the topic.
     if(k==='l'&&i===7&&step!==29)continue
     const due=offered.get(key)??-40
     const variation=(i*37+step*13+pos*19+n*17)%47
     const length=cost(set,i),ideal=(n<11?3:n<=27?4:n<=52?5:7)+Math.floor(step/10)
     const score=(due===step-1?2000:0)+due*16+variation+(length?Math.abs(length-ideal)*5:0)
     options.push({score,key,id})
    }
    if(!options.length)continue
    const {key,id}=options.sort((a,b)=>a.score-b.score)[0]
    used.add(id);present.add(key);offered.set(key,step)
    return id
   }
   throw Error('Нет заданий для урока '+n+' · '+title)
  })
 })
 schedules.set(n,plan)
 return plan
}
export const routeCore=step=>curriculum(routeInfo(step).level)[step%30].slice()
export function routeClips(n){
 const u=practicePack[n-1]
 return [...new Set([...clips(n),...[...u.heard.map(x=>x[0]),...u.ear.map(x=>x[4]),...u.models].map(id=>'../audio/'+encodeURIComponent(id)+'.mp3')])]
}
function optionsFor(rows,i,col){
 const correct=rows[i][col]
 return shuffled([correct,...shuffled([...new Set(rows.map(r=>r[col]))].filter(x=>norm(x)!==norm(correct))).slice(0,3)])
}
function scramble(tokens){
 const choices=shuffled(tokens)
 if(choices.join(' ')===tokens.join(' '))choices.push(choices.shift())
 return choices
}
function practiceCard(n,k,i){
 const unit=practicePack[n-1],rows=lessonCards[n-1],first=n===1
 const number=(n-1)*17+i
 const word=t=>question(t,n,[],number)
 const phrase=t=>courseDrill(t,rows[i][0])
 if('wrs'.includes(k))return word(k)
 if('bg'.includes(k))return phrase(k)
 const written=(prompt,target,instruction,why,more={})=>({type:'input',prompt,target,choices:[],instruction,why,variants:[],...more})
 const pickOne=(prompt,target,choices,instruction,why,more={})=>({type:'select',prompt,target,choices,instruction,why,...more})
 if(wordKinds.includes(k)){
  const [en,,,audio]=lexicon[number],q=word('r')
  const note=[q.note,q.example].filter(Boolean).join(' ')
  if(k==='h')return pickOne('Какое слово звучит?',en,q.choices,'Узнай слово',note,{audio,pair:q.pair,note})
  if(k==='d')return written('Напиши слово из записи',en,'Диктант',note,{audio,pair:q.pair,note})
  if(k==='o'){
   const letters=[...en]
   return {type:'b',letters:true,prompt:q.prompt,context:q.context,instruction:'Собери слово из букв',target:letters.join(' '),choices:scramble(letters),variants:[],why:q.why,pair:q.pair,note}
  }
  return written(q.prompt,en,'Напиши по-английски',note,{pair:q.pair,note,context:[q.context,'Начало «'+en[0]+'» · знаков '+en.length].filter(Boolean).join(' ')})
 }
 if(phraseKinds.includes(k)){
  const [id,en,ru]=rows[i],g=phrase('g')
  if(k==='t')return written(g.prompt,g.target,first?'Впиши пропущенную букву':'Впиши слово по переводу',g.note,{context:ru,pair:g.pair,note:g.note,example:ru})
  if(first){
   const f=k==='p'?0:en.length-1
   const target=en[f]
   return pickOne(ru,target,shuffled([target,...shuffled([...'abcdefghijklmnopqrstuvwxyz'].filter(x=>x!==target)).slice(0,3)]),
    k==='p'?'С какой буквы начинается английское слово?':'Какая буква в конце английского слова?',g.note,{pair:en+' — '+ru,note:g.note})
  }
  const direct=k==='p'
  return pickOne(direct?en:ru,direct?ru:en,optionsFor(rows,i,direct?2:1),direct?'Выбери перевод фразы':'Как сказать это по-английски?',g.note,
   {pair:en,example:ru,note:g.note,wide:true})
 }
 if('mzu'.includes(k)){
  const [audio,en,ru]=unit.heard[i]
  if(first){
   const target=k==='m'?en.toLowerCase():en
   if(k==='u')return written('Напиши букву из записи',target,'Диктант',ru,{audio})
   if(k==='z'){
    const pos=en.charCodeAt(0)-65,step=pos===25?-1:1,answer=String.fromCharCode(65+pos+step)
    return pickOne(step===1?'Какая буква идёт следующей?':'Какая буква идёт перед ней?',answer,
      shuffled([answer,...shuffled([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(x=>x!==answer)).slice(0,3)]),'Алфавит',
      'В записи звучит '+en+'. Порядок в алфавите — '+(step===1?en+' → '+answer:answer+' → '+en)+'.',{audio})
   }
   return pickOne('Какую букву назвали?',target,optionsFor(unit.heard,i,1).map(x=>x.toLowerCase()),'Узнай букву',ru,{audio})
  }
  if(k==='m')return pickOne('Что означает фраза?',ru,optionsFor(unit.heard,i,2),'Послушай и выбери',ru,{audio,pair:en,example:ru,wide:true})
  if(k==='z'){
   const words=sentenceText(en).split(' ')
   return {type:'b',prompt:'Собери фразу из записи',target:words.join(' '),choices:scramble(words),audio,variants:[],why:ru,note:ru}
  }
  return written('Напиши фразу из записи',en,'Диктант',ru,{audio,context:'Регистр и знаки препинания можно пропустить.',dictation:true})
 }
 if(k==='k'||k==='l'){
  const [,prompt,answers,why,audio]=(k==='l'?unit.ear:unit.write)[i]
  return written(prompt,answers[0],k==='l'?'Услышь деталь':'Введи ответ',why,{audio,variants:answers.slice(1)})
 }
 if(k==='!'){
  const [en,ru,ask,answer,...wrong]=unit.story
  return pickOne(ask,answer,shuffled([answer,...wrong]),'Прочитай и ответь',ru,{context:en,wide:true})
 }
 throw Error('Недоступная карточка')
}
export const routeCorrect=(q,v)=>accepted(q,v)
export function schoolCard(id){
 const {n,k,j}=readRef(id)
 const q=practiceCard(n,k,j)
 return {...q,key:id,skill:labelOf[k],source:n,word:q.word||q.target,retry:q.retry||q.prompt}
}
export function afterSession(step){
 const {unit,level}=routeInfo(step),u=practicePack[level-1]
 if(unit===4)return {spoken:true,instruction:'Расскажи эту ситуацию своими словами. Сначала скажи вслух, затем сравни с образцом.',example:u.story[0]+' — '+u.story[1]}
 const spoken=unit===1||unit===3
 const row=(spoken?u.voice:u.free)[Math.floor(unit/2)]
 return {spoken,instruction:row[0],example:row[1],audio:u.models[[0,2,1,3][unit]]}
}

// Exercises reappear after one, three and seven days, or sooner on a long run.
export function retain(errors,id,ok,attempt,now){
 const old=errors[id]
 if(!ok){errors[id]={stage:0,turn:attempt+1,due:now+86400000};return}
 if(!old||old.turn>attempt&&old.due>now)return
 if(old.stage===2){delete errors[id];return}
 const stage=old.stage+1
 errors[id]={stage,turn:attempt+[1,6,18][stage],due:now+[1,2,4][stage]*86400000}
}
// Keep failed items for retrieval. On a rematch vary the other prompts within the same skill.
function remix(refs,level,slot,state){
 const old=new Set(state.recent?.[level]||[])
 const taken=new Set(refs.map(id=>readRef(id).group))
 const sameLesson=curriculum(level).flat()
 const focus=new Set()
 let changed=0
 for(const i of shuffled(refs.map((_,j)=>j))){
  const id=refs[i],{k}=readRef(id)
  if(state.errors[id]||k==='!'){focus.add(id);continue}
  if(changed>=Math.ceil(refs.length*.6))continue
  const options=shuffled(sameLesson.filter(other=>{
   const item=readRef(other)
   return item.k===k&&!taken.has(item.group)
  }))
  const next=options.find(x=>!old.has(x))||options[0]
  if(next){refs[i]=next;taken.add(readRef(next).group);changed++}
 }
 const order=shuffled(refs).sort((a,b)=>Number(focus.has(b))-Number(focus.has(a)))
 refs.splice(0,refs.length,...order)
}
export function schoolDeck(step,state,now=Date.now(),practice=false){
 const {level,slot}=routeInfo(step)
 const refs=practice?[]:routeCore(step)
 if(!practice&&state.scores[step]!==undefined)remix(refs,level,slot,state)
 const used=new Set(refs.map(id=>readRef(id).group))
 const extra=[]
 const add=(id,reason)=>{
  const {group}=readRef(id)
  if(used.has(group)||refs.length+extra.length>=10)return
  used.add(group);extra.push({id,reason})
 }
 const due=Object.entries(state.errors||{}).filter(([id,v])=>readRef(id).n<=level&&(practice||v.turn<=state.turn||v.due<=now))
 due.sort((a,b)=>a[1].turn-b[1].turn||a[1].due-b[1].due)
 for(const [id] of due)add(id,'Разбор ошибки')
 const prior=[]
 if(slot)for(let f=0;f<slot;f++)prior.push(...curriculum(level)[f])
 const earlier=[]
 for(let n=level-1;n>=Math.max(1,level-6);n--)if(state.scores[(n-1)*30+29]>=8)earlier.push(...curriculum(n).flat())
 const draw=pool=>{
  if(!pool.length)return
  const p=(state.turn*13+step*17)%pool.length
  for(let i=0;i<pool.length&&refs.length+extra.length<10;i++){
   const id=pool[(p+i)%pool.length]
   add(id,'Повторение')
  }
 }
 if(!practice&&earlier.length&&(!slot||slot%2===1))draw(earlier)
 if(!practice)draw(prior)
 if(practice){
  const pool=curriculum(level).flat(),recent=new Set(state.recent?.[level]||[])
  draw(shuffled(pool.filter(id=>!recent.has(id))))
  draw(shuffled(pool))
 }
 if(refs.length+extra.length!==10)throw Error('Не удалось собрать тренировку')
 const all=refs.map(id=>({id,reason:''}))
 for(let i=0;i<extra.length;i++)all.splice(Math.min(2+i*4,all.length),0,extra[i])
 return all.map(({id,reason})=>({...schoolCard(id),reason}))
}
export function routeStats(scores){
 let count=0,xp=0,lessons=0,sessions=0,front=0
 for(let f=0;f<totalFights;f++){
  const hits=scores[f]??0,pass=hits>=(f%6===5?8:7)
  xp+=hits
  if(pass){count++;if(f%6===5)sessions++;if(f%30===29)lessons++;if(front===f)front++}
 }
 return {count,xp,front:Math.min(front,totalFights-1),sessions,lessons}
}
export function firstFight(scores,level){
 const base=(level-1)*30
 let step=base
 while(step<base+29&&(scores[step]||0)>=routeInfo(step).limit)step++
 return step
}
export function finishPath(state,game){
 const step=game.quest.step,info=routeInfo(step)
 const hits=game.history.filter(h=>h.answers[0].ok).length
 const prior=state.scores[step]||0
 const clear=hits>=info.limit&&game.history.length===10
 if(!game.quest.review)state.scores[step]=Math.max(prior,hits)
 state.recent??={}
 state.recent[info.level]=[...(state.recent[info.level]||[]),...game.training.map(q=>q.skippedAudio||q.key)].slice(-30)
 state.turn++
 return {hits,clear,gain:game.quest.review?0:Math.max(hits-prior,0),...info}
}
export function courseFight({step,player,state,code,review=false},now){
 const info=routeInfo(step),level=info.level
 const q=mission(level),tier=Math.min(3,Math.max(q.tier,info.round===5?1:0))
 const game=soloGame({level,tier,place:q.place,mode:'casual',player,code,untimed:true,campaign:true},now)
 game.quest={...q,path:true,review,step}
 game.training=schoolDeck(step,state,Date.now(),review)
 game.qs=[game.training[0],game.training[0]]
 prepare(game,now)
 return game
}
export function replaceSound(game){
 const old=game.qs[0]
 if(!old.audio)return
 const {n,k,j}=readRef(old.key)
 const used=new Set(game.training.map(item=>item&&readRef(item.key).group))
 // Switching modes must never show the recording or its transcript as a hint.
 // Pick a different prompt and schedule the missed audio for a future turn.
 let q
 const type='dlu'.includes(k)?'x':'r'
 for(let i=1;i<=17;i++){
  const index=(j+i)%17
  if(!used.has(ref(n,'w',index))){q=schoolCard(ref(n,type,index));break}
 }
 q.skippedAudio=old.key
 q.reason='Без звука'
 game.training[game.seq-1]=q
 game.qs=[q,q]
 game.cpu.value=q.target
 game.stamp=''
}
