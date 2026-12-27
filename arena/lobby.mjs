const level=x=>Math.min(70,Math.max(1,Math.trunc(Number(x)||1)))
const modes=['casual','rank','grammar','words','sound','phonetics','build']
async function home(db,me,now){
 const list=await rows(db,`SELECT code,a,b,phase,updated,mode,outcome,delta FROM bouts
 WHERE (a=? OR b=?) AND (phase='done' OR updated>?) AND phase!='closed' ORDER BY updated DESC LIMIT 25`,me.id,me.id,now-1800000)
 const board=await rows(db,`SELECT k.id,k.nick,k.crest,k.seen,
 1000+coalesce(sum(CASE WHEN k.id=g.a THEN g.delta ELSE -g.delta END),0) rp,
 count(g.code) games,coalesce(sum(CASE WHEN (k.id=g.a AND outcome=0) OR (k.id=g.b AND outcome=1) THEN 1 ELSE 0 END),0) wins,
 coalesce(sum(CASE WHEN outcome=2 THEN 1 ELSE 0 END),0) draws
 FROM knights k LEFT JOIN bouts g ON (k.id=g.a OR k.id=g.b) AND phase='done'
 WHERE k.id=? OR k.id IN (SELECT CASE WHEN a=? THEN b ELSE a END FROM bouts WHERE (a=? OR b=?) AND b IS NOT NULL AND phase!='closed')
 GROUP BY k.id ORDER BY rp DESC,wins DESC LIMIT 64`,me.id,me.id,me.id,me.id)
 const recent=await rows(db,"SELECT a,b,outcome,data FROM bouts WHERE (a=? OR b=?) AND phase='done' ORDER BY updated DESC LIMIT 25",me.id,me.id)
 const rivals={}
 for(const r of recent){
  const i=Number(r.b===me.id),other=i?r.a:r.b
  const stats=rivals[other]??={results:[],hits:[0,0],time:[0,0],best:[0,0],total:0}
  stats.results.push(r.outcome===2?'=':r.outcome===i?'+':'−')
  for(const x of JSON.parse(r.data).history){
   stats.total++
   for(const [j,id] of [i,1-i].entries()){
    if(x.answers[id].ok){stats.hits[j]++;stats.time[j]+=x.answers[id].ms}
    stats.best[j]=Math.max(stats.best[j],x.combo[id])
   }
  }
 }
 return {list,board,now,rivals,marks:me.marks}
}
function room(me,p,now){
 check(modes.includes(p.mode))
 return {code:randomId(),ids:[me.id],players:[me],levels:[level(p.level)],phase:'wait',mode:p.mode,place:Math.max(0,Math.min(7,p.place|0)),created:now,ready:[false,false],hp:[100,100],history:[],combo:[0,0],saved:[false,false],seq:0}
}
async function insert(db,s,now,replay=null){
 await run(db,'INSERT OR IGNORE INTO bouts(code,a,b,mode,phase,rev,updated,data,replay) VALUES (?,?,?,?,?,0,?,?,?)',s.code,s.ids[0],s.ids[1]||null,s.mode,s.phase,now,JSON.stringify(s),replay)
 if(replay)return (await get(db,'SELECT code FROM bouts WHERE replay=?',replay)).code
 return s.code
}
async function lobby(db,me,p,now){
 if(p.op==='home')return home(db,me,now)
 if(p.op==='create'){
  const s=room(me,p,now)
  if(p.invite){
   check(validId(p.invite)&&p.invite!==me.id)
   const friend=await get(db,`SELECT id,nick,crest,seen FROM knights WHERE id=? AND EXISTS(SELECT 1 FROM bouts WHERE ((a=? AND b=?) OR (a=? AND b=?)) AND phase='done')`,p.invite,p.invite,me.id,me.id,p.invite)
   check(friend,'Сначала сыграйте по ссылке')
   s.ids.push(friend.id);s.players.push(friend)
  }
  return {code:await insert(db,s,now)}
 }
 check(validId(p.code),'Проверь код комнаты')
 return updateBout(db,p.code,me.id,async (s,row)=>{
  let i=s.ids.indexOf(me.id),write=false
  if(s.phase==='wait'){
   check(s.cup||now-row.updated<1800000,'Срок приглашения истёк',410)
   if(i<0){
    check(s.ids.length===1,'Место соперника уже занято',403)
    if(p.op==='view')return {value:{...summary(s),guest:true}}
    check(p.op==='join','Сначала прими приглашение',403)
    i=1;s.ids.push(me.id);s.players.push(me);s.levels.push(level(p.level));write=true
   }
   if(p.op==='leave'&&!s.cup){s.phase='closed';write=true}
   if(p.op==='ready'&&!s.ready[i]){
    s.players[i]=me;s.levels[i]=level(p.level);s.ready[i]=true;write=true
    if(s.ready.every(Boolean))startGame(s,now)
   }
  }
  check(i>=0,'Приватный поединок',403)
  if(s.phase==='closed'||s.phase==='wait')return {value:{...summary(s),ready:s.ready,i,now},write,at:now}
  return matchAction(db,me,p,now,s,i,write)
 })
}
async function matchAction(db,me,p,now,s,i,write){
 write=turn(s,i,p,now,write)
 if(p.op==='again'&&s.phase==='done'&&!s.cup){
  await run(db,"UPDATE bouts SET replay=NULL WHERE replay=? AND (phase IN ('closed','done') OR (phase='wait' AND updated<=?))",s.code,now-1800000)
  const r=room(s.players[0],{level:s.levels[0],mode:s.mode,place:s.place},now)
  r.players=s.players;r.ids=s.ids;r.levels=s.levels
  r.recent=[0,1].map(i=>[...(s.recent?.[i]||[]),...s.history.map(h=>h.qs[i].key)].slice(-50))
  return {value:{goto:await insert(db,r,now,s.code)}}
 }
 return {value:viewGame(s,i,now),write,at:now}
}
