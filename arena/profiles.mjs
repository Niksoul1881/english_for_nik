const badge=p=>({id:p.id,nick:p.nick,crest:p.crest,seen:p.seen})
const validId=x=>typeof x==='string'&&/^[a-f0-9]{20}$/.test(x)
async function identity(db,digest,p,now){
 let me=await get(db,'SELECT * FROM knights WHERE digest=?',digest)
 if(!me&&p.op==='register'){
  const nick=String(p.nick||'').trim().normalize('NFKC')
  check(/^[A-Za-zА-Яа-яЁё0-9_-]{2,18}$/.test(nick),'Ник от 2 до 18 знаков. Подойдут буквы, цифры, дефис и подчёркивание.')
  const crest=Number(p.crest)
  check(Number.isInteger(crest)&&crest>=0&&crest<6)
  await run(db,'INSERT OR IGNORE INTO knights VALUES (?,?,?,?,?,?)',randomId(),digest,nick,nick.toLowerCase(),crest,now)
  me=await get(db,'SELECT * FROM knights WHERE digest=?',digest)
  check(me,'Ник занят. Выбери другой.',409)
 }
 if(!me)return null
 if(now-me.seen>30000){await run(db,'UPDATE knights SET seen=? WHERE id=?',now,me.id);me.seen=now}
 return badge(me)
}
