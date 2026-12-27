// One deterministic combat model for the Worker and local opponents.
// Ranges 0,1,2 = shoulder to shoulder, striking distance, out of measure.
// Never read elapsed time, rendering state or an uncommitted opponent action.
const arts={
 thrust:['Выпад',0,'Достаёт издали. Легко парировать.'],
 press:['Сверху',3,'Сминает щит. После промаха ты открыт.'],
 feint:['Финт',2,'Обходит щит и парирование. Уязвим для выпада.'],
 bash:['Толчок',1,'Щитом вплотную. Отход ловит тебя на шаге.'],
 guard:['Щит',0,'Блокирует выпад. Против финта бок открыт.'],
 riposte:['Отбив',1,'Отводит выпад. Тяжёлый удар перебьёт клинок.'],
 step:['Отход',0,'Уклонение и ответ. Длинный выпад догоняет.']
}
function footing(s){
 return s.field??={range:1,breath:[6,6],shield:[2,2]}
}
function forbidden(f,i,m){
 if(!Object.hasOwn(arts,m))return 'Неизвестный приём'
 if(f.breath[i]<arts[m][1])return 'Нужно сил — '+arts[m][1]
 if(!f.shield[i]&&['guard','riposte','bash'].includes(m))return 'Сначала восстанови защиту'
 if(m==='bash'&&f.range!==0)return 'Только вплотную'
 if(['press','feint'].includes(m)&&f.range===2)return 'Слишком далеко'
 return ''
}
function exchangeResult(s){
 const f=footing(s),r=f.range,A=s.answers
 const m=A.map((a,i)=>forbidden(f,i,a.move)?'thrust':a.move)
 const ok=A.map(a=>a.ok)
 const field={range:r,breath:f.breath.map((e,i)=>Math.min(6,e-arts[m[i]][1]+({thrust:1,guard:2,step:3}[m[i]]||0))),
  shield:f.shield.map((h,i)=>h===0?2:Math.min(2,h+Number(m[i]==='step'&&ok[i])))}
 let win=2,damage=0,actor=0,art='thrust',contact='bind',reason='bind',opening=-1
 const set=(i,amount,why,range,style=m[i],collision='plate')=>{
  actor=i;art=style;win=amount?i:2;damage=amount;contact=collision;reason=why;field.range=range
 }
 const both=(x,y)=>m.includes(x)&&m.includes(y)
 const side=x=>m.indexOf(x)
 const clash=(x,n,why,range,style,hit)=>set(side(x),n,why,range,style,hit)
 if(ok[0]!==ok[1]){
  const i=+ok[1],a=m[i]
  // An English error leaves the flank unguarded. A defensive choice can still
  // punish it, but a committed cut does more damage than waiting behind a shield.
  set(i,({press:28,feint:23,bash:18,guard:14,step:12,riposte:18})[a]||20,'error',
   a==='step'?2:a==='bash'?1:Math.max(0,r-1),['guard','step','riposte'].includes(a)?'riposte':a)
 }else if(!ok[0]){
  if(s.cpu)set(1,12,'exposed',1,'thrust')
  else set(0,0,'hesitate',1,'step','miss')
 }else if(m[0]===m[1]){
  const a=m[0],passive=['guard','step','riposte'].includes(a)
  set(0,0,passive?'wait':'bind',a==='step'?2:a==='thrust'?Math.max(0,r-1):r,a,passive?'miss':'bind')
 }else if(m.includes('step')){
  const i=side('step'),other=m[1-i]
  if(other==='thrust')set(1-i,14,'chase',1)
  else if(['guard','riposte'].includes(other))set(i,0,'wait',2,'step','miss')
  else set(i,other==='press'?22:14,'evade',2,'riposte')
 }else if(m.includes('bash')){
  clash('bash',12,'bash',1)
  field.shield[1-actor]=0
 }else if(m.includes('guard')){
  const i=1-side('guard')
  if(m[i]==='feint')set(i,21,'flank',0)
  else if(m[i]==='riposte')set(i,0,'wait',r,'guard','miss')
  else if(m[i]==='press'){
   field.shield[1-i]--
   set(i,field.shield[1-i]?0:9,field.shield[1-i]?'pressure':'break',0,'press','shield')
  }else set(i,0,'block',Math.max(0,r-1),'thrust','shield')
 }else if(both('riposte','thrust'))clash('riposte',18,'parry',1)
 else if(both('riposte','press'))clash('press',22,'crush',0)
 else if(both('feint','riposte'))clash('feint',19,'deceive',0)
 else if(both('thrust','feint'))clash('thrust',16,'interrupt',0)
 else if(both('press','feint'))clash('press',20,'cleave',0)
 else if(both('thrust','press')){
  if(r===0)clash('press',21,'crowd',1)
  else clash('thrust',16,'intercept',0)
 }
 if(reason==='evade'&&m[1-actor]==='press')field.shield[1-actor]=0
 // Open guard lasts one decision. A clean answer and reach are still required.
 if(ok[0]&&ok[1]&&f.shield.includes(0)&&f.shield[0]!==f.shield[1]){
  const j=f.shield.indexOf(0),i=1-j
  if(m[i]==='thrust'||m[i]==='press'&&m[j]!=='step'){
   set(i,m[i]==='press'?32:18,'finish',Math.max(0,r-1))
  }else if(win===i)damage+=4
 }
 opening=field.shield.indexOf(0)
 if(win!==2)damage=Math.min(s.hp[1-win],damage)
 if(reason==='error'&&f.shield[1-win]===0)reason='gap'
 s.field=field
 const earlier=s.history.at(-1)?.beat
 const chain=earlier?.actor===actor?1:0
 const variety=reason==='chase'?3:reason==='parry'?0:reason==='evade'?1:
  (s.history.length+2*chain+r+(earlier?.contact==='shield'?1:0))%(['bash','bind'].includes(art)||contact==='bind'?3:4)
 const beat={actor,other:m[1-actor],chain,variant:variety,art,contact,reason,from:r,to:field.range,opening}
 return {win,damage,beat}
}
