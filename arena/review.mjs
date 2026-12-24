const dayMs=86400000
async function reviewArena(db,me,p,now){
 // Rebuild outstanding mistakes even after a disconnect during the last strike.
 const bouts=await rows(db,"SELECT data,updated FROM bouts WHERE (a=? OR b=?) AND phase='done' ORDER BY updated DESC LIMIT 50",me.id,me.id)
 const cards=await rows(db,'SELECT * FROM practice WHERE knight=?',me.id)
 const list=new Map(cards.map(x=>[x.problem,x]))
 for(const row of bouts){
  const s=JSON.parse(row.data),i=s.ids.indexOf(me.id)
  for(const h of s.history){
   if(h.answers[i].ok)continue
   const problem=h.qs[i].key
   if((list.get(problem)?.last||0)<row.updated)list.set(problem,{problem,stage:0,due:row.updated+dayMs,last:row.updated})
  }
 }
 const all=[...list.values()].sort((a,b)=>a.due-b.due)
 const count=all.filter(x=>x.stage<3).length
 const stars=all.length-count
 const card=all.find(x=>x.stage<3)
 if(!card)return {stars,count}
 const n=Number(card.problem.slice(1)),grammar=card.problem.startsWith('g')
 const similar=grammar?basics.map((b,j)=>b[1]===basics[n][1]&&thresholds[j]<=thresholds[n]?j:-1).filter(j=>j>=0):[]
 const index=grammar?similar[(similar.indexOf(n)+1+card.stage)%similar.length]:n
 const q=question(grammar?'g':card.stage===1?'w':'r',Math.floor(n/17)+1,[],index)
 const due=now>=card.due
 if(p.op==='learn'){
  check(p.problem===card.problem&&p.stage===card.stage&&typeof p.value==='string'&&p.value.length<=240)
  const ok=norm(p.value)===norm(q.target)
  if(due){
   const stage=ok?card.stage+1:0
   await run(db,`INSERT INTO practice VALUES (?,?,?,?,?) ON CONFLICT(knight,problem) DO UPDATE SET stage=excluded.stage,due=excluded.due,last=excluded.last WHERE last<excluded.last`,me.id,p.problem,stage,now+[1,2,4,0][stage]*dayMs,now)
  }
  return {ok,due,why:q.why,target:q.target}
 }
 return {stars,count,stage:card.stage,problem:card.problem,due,date:card.due,prompt:q.prompt,choices:q.choices}
}
