async function cups(db,me,p,now,digest){
 if(p.op==='cupWatch'){
  check(validId(p.id)&&validId(p.code))
  const saved=await get(db,'SELECT data FROM cups WHERE id=?',p.id)
  check(saved,'Турнир не найден',404)
  const c=JSON.parse(saved.data)
  check(c.members.some(m=>m.id===me.id)&&c.ties.some(t=>t.games.includes(p.code)),'Только для участников турнира',403)
  const bout=await get(db,'SELECT data FROM bouts WHERE code=?',p.code)
  const s=JSON.parse(bout.data)
  check(s.cup===p.id,'Другой турнир',403)
  return {players:s.players,hp:s.hp,phase:s.phase,seq:s.seq,place:s.place,outcome:s.outcome,combo:s.combo,
   log:s.history.map(h=>({win:h.win,damage:h.damage,hp:h.hp,combo:h.combo,moves:h.answers.map(a=>a.move||'')}))}
 }
 if(p.op==='cupCreate'||p.op==='weekly'){
  const weekly=p.op==='weekly'
  const monday=Math.floor((now+3*dayMs)/(7*dayMs))*7*dayMs-3*dayMs
  const id=weekly?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('weekly/'+digest+'/'+monday))).slice(0,10),b=>b.toString(16).padStart(2,'0')).join(''):randomId()
  const data={members:[me],ties:[],opened:now,week:weekly?monday:null}
  await run(db,'INSERT OR IGNORE INTO cups VALUES (?,0,?,?)',id,JSON.stringify(data),now)
  return {id}
 }
 if(p.op==='cupList'){
  const r=await rows(db,'SELECT id,data FROM cups WHERE data LIKE ? ORDER BY updated DESC LIMIT 20','%'+me.id+'%')
  return {list:r.map(x=>{const c=JSON.parse(x.data);return {id:x.id,week:c.week,opened:c.opened,n:c.members.length,winner:c.winner?.nick}})}
 }
 check(validId(p.id))
 for(let a=0;a<6;a++){
  const r=await get(db,'SELECT * FROM cups WHERE id=?',p.id)
  check(r,'Турнир не найден',404)
  const c=JSON.parse(r.data)
  let joined=c.members.some(x=>x.id===me.id)
  if(p.op==='cupJoin'&&!joined){
   check(c.members.length<4,'Все четыре места заняты',409)
   c.members.push(me);joined=true
  }
  check(joined||c.members.length<4,'В этом турнире уже четыре участника',403)
  const stats=[]
  if(c.members.length===4&&!c.winner){
   if(!c.ties.length)c.ties=[[0,1],[2,3]].map(pair=>({pair,score:[0,0],games:[]}))
   for(let j=0;j<c.ties.length;j++){
    const t=c.ties[j]
    if(t.winner!=null)continue
    if(t.current){
     const result=await get(db,'SELECT outcome,phase,data FROM bouts WHERE code=?',t.current)
     if(result.phase==='done'||result.phase==='closed'){
      t.current=null
      if(result.outcome===0||result.outcome===1){
       if(++t.score[result.outcome]>=(j===2?2:1))t.winner=t.pair[result.outcome]
      }
     }else{
      const s=JSON.parse(result.data)
      stats[j]={hp:s.hp,seq:s.seq,phase:s.phase}
     }
    }
    if(!t.current&&t.winner==null){
     const players=t.pair.map(idx=>c.members[idx])
     const s=room(players[0],{mode:'casual',place:j===2?7:1},now)
     s.players=players;s.ids=players.map(x=>x.id);s.cup=p.id
     t.current=await insert(db,s,now,'cup-'+p.id+'-'+j+'-'+t.games.length)
     t.games.push(t.current)
    }
   }
   if(c.ties.length===2&&c.ties.every(t=>t.winner!=null))c.ties.push({pair:c.ties.map(t=>t.winner),score:[0,0],games:[]})
   if(c.ties[2]?.winner!=null){c.winner=c.members[c.ties[2].winner];c.finished=now}
  }
  const data=JSON.stringify(c)
  if(data===r.data||await run(db,'UPDATE cups SET rev=rev+1,data=?,updated=? WHERE id=? AND rev=?',data,now,p.id,r.rev)){
   return {...c,joined,stats}
  }
 }
 check(false,'Обнови турнир',409)
}
