async function dispatch(db,digest,p,now){
 // Solo best marks only. This table never affects competitive rewards.
 if(p.op==='courseProgress'){
  const changes=p.changes||[]
  check(Array.isArray(changes)&&changes.length<=50&&changes.every(x=>Array.isArray(x)&&x.length===2&&Number.isInteger(x[0])&&x[0]>=0&&x[0]<2100&&Number.isInteger(x[1])&&x[1]>=0&&x[1]<=10))
  for(let turn=0;turn<6;turn++){
   const row=await get(db,'SELECT scores,rev FROM arena_path WHERE digest=?',digest)
   const scores=row?JSON.parse(row.scores):{}
   let changed=false
   for(const [step,hits] of changes)if(hits>(scores[step]??-1)){scores[step]=hits;changed=true}
   if(!changed)return {scores}
   const data=JSON.stringify(scores)
   if(row?await run(db,'UPDATE arena_path SET scores=?,rev=rev+1 WHERE digest=? AND rev=?',data,digest,row.rev):
      await run(db,'INSERT OR IGNORE INTO arena_path VALUES (?,?,1)',digest,data))return {scores}
  }
  check(false,'Повтори синхронизацию.',409)
 }
 const me=await identity(db,digest,p,now)
 if(!me){check(['me','register'].includes(p.op),'Войди на арену',401);return {me:null}}
 if(['me','register'].includes(p.op))return {me}
 me.kit=Math.min(8,Math.max(0,p.kit|0))
 if(['home','ready','create','cupJoin','weekly','cupCreate'].includes(p.op)){
  me.marks=(await get(db,'SELECT count(*) AS n FROM practice WHERE knight=? AND stage=3',me.id)).n
 }
 if(p.op==='inbox'){
  const items=await rows(db,`SELECT g.code,g.mode,g.phase,k.nick FROM bouts g JOIN knights k ON g.a=k.id
   WHERE g.b=? AND g.phase='wait' AND g.updated>? ORDER BY g.updated DESC LIMIT 8`,me.id,now-1800000)
  return {items}
 }
 if(['cupCreate','cupList','cupJoin','cupView','cupWatch','weekly'].includes(p.op))return cups(db,me,p,now,digest)
 if(p.op==='drill'||p.op==='learn')return reviewArena(db,me,p,now)
 if(p.op==='flag'){
  check(validId(p.code)&&Number.isInteger(p.seq))
  const row=await get(db,'SELECT data FROM bouts WHERE code=? AND (a=? OR b=?)',p.code,me.id,me.id)
  check(row)
  const s=JSON.parse(row.data),problem=s.history[p.seq]?.qs[s.ids.indexOf(me.id)]?.key
  check(problem)
  await run(db,'INSERT OR IGNORE INTO flags VALUES (?,?,?,?,?,?)',p.code,p.seq,me.id,problem,'Проверить задание и варианты',now)
  return {ok:true}
 }
 return lobby(db,me,p,now)
}
