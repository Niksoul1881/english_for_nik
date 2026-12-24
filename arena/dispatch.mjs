async function dispatch(db,digest,p,now){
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
