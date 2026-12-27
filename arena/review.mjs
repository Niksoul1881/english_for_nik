const dayMs=86400000
async function reviewArena(db,me,p,now){
 // One row per missed concept, independent of how many newer bouts exist.
 const mistakes=await rows(db,`SELECT
    json_extract(h.value,CASE WHEN g.a=? THEN '$.qs[0].key' ELSE '$.qs[1].key' END) AS problem,
    max(g.updated) AS stamp,min(h.key) AS pos
   FROM bouts g, json_each(g.data,'$.history') h
   WHERE (g.a=? OR g.b=?) AND g.phase='done'
    AND json_extract(h.value,CASE WHEN g.a=? THEN '$.answers[0].ok' ELSE '$.answers[1].ok' END)=0
   GROUP BY problem ORDER BY stamp,pos,problem`,me.id,me.id,me.id,me.id)
 const cards=await rows(db,'SELECT * FROM practice WHERE knight=?',me.id)
 const list=new Map(cards.map(x=>[x.problem,x]))
 for(const {problem,stamp} of mistakes){
  if((list.get(problem)?.last||0)<stamp)list.set(problem,{problem,stage:0,due:stamp+dayMs,last:stamp})
 }
 const queue=[...list.values()].filter(x=>x.stage<3).sort((a,b)=>a.due-b.due)
 const count=queue.length,stars=list.size-count
 if(!count)return {stars,count}
 const pos=queue.findIndex(x=>x.problem===p.after)
 const card=p.op==='learn'?queue.find(x=>x.problem===p.problem):
   queue[0].due<=now?queue[0]:queue[(pos+1)%count]
 check(card&&(!p.revision||p.revision===card.last),'Карточка изменилась. Открой повторы заново.',409)
 const n=Number(card.problem.slice(1)),grammar=card.problem.startsWith('g')
 const similar=grammar&&!courseCards.has(n)?basics.map((b,j)=>b[1]===basics[n][1]&&thresholds[j]<=thresholds[n]?j:-1).filter(j=>j>=0):[]
 const index=grammar&&similar.length?similar[(similar.indexOf(n)+1+card.stage)%similar.length]:n
 const q=question(grammar?'g':card.stage===1?'w':'r',Math.floor(n/17)+1,[],index)
 const due=now>=card.due
 if(p.op==='learn'){
  check(p.problem===card.problem&&p.stage===card.stage&&typeof p.value==='string'&&p.value.length<=240)
  const ok=accepted(q,p.value)
  if(due){
   const stage=ok?card.stage+1:0
   await run(db,`INSERT INTO practice VALUES (?,?,?,?,?) ON CONFLICT(knight,problem) DO UPDATE SET stage=excluded.stage,due=excluded.due,last=excluded.last WHERE last<excluded.last`,me.id,p.problem,stage,now+[1,2,4,0][stage]*dayMs,now)
  }
  return {ok,due,why:q.why,target:q.target,question:q}
 }
 return {stars,count,stage:card.stage,problem:card.problem,revision:card.last,due,date:card.due,type:q.type,prompt:q.prompt,choices:q.choices,instruction:q.instruction,context:q.context,symbols:q.symbols,letters:q.letters}
}
