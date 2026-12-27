// The Arena owns these tables, independent of encrypted study journals.
const schema=[
 'CREATE TABLE IF NOT EXISTS arena_path (digest TEXT PRIMARY KEY, scores TEXT NOT NULL, rev INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS knights (id TEXT PRIMARY KEY, digest TEXT UNIQUE NOT NULL, nick TEXT NOT NULL, folded TEXT UNIQUE NOT NULL, crest INTEGER NOT NULL, seen INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS bouts (code TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT, mode TEXT NOT NULL, phase TEXT NOT NULL, rev INTEGER NOT NULL, updated INTEGER NOT NULL, data TEXT NOT NULL, outcome INTEGER, delta INTEGER DEFAULT 0, replay TEXT UNIQUE)',
 'CREATE INDEX IF NOT EXISTS arena_a ON bouts(a,updated)',
 'CREATE INDEX IF NOT EXISTS arena_b ON bouts(b,updated)',
 'CREATE TABLE IF NOT EXISTS flags (code TEXT, seq INTEGER, knight TEXT, problem TEXT, reason TEXT, stamp INTEGER, PRIMARY KEY(code,seq,knight))',
 'CREATE TABLE IF NOT EXISTS practice (knight TEXT, problem TEXT, stage INTEGER, due INTEGER, last INTEGER, PRIMARY KEY(knight,problem))',
 'CREATE TABLE IF NOT EXISTS cups (id TEXT PRIMARY KEY, rev INTEGER, data TEXT, updated INTEGER)'
]
let initialized
async function initArena(db){
 if(!initialized)initialized=db.batch(schema.map(sql=>db.prepare(sql))).catch(e=>{initialized=null;throw e})
 await initialized
}
const stmt=(db,sql,...p)=>db.prepare(sql).bind(...p)
const get=(db,...p)=>stmt(db,...p).first()
const rows=async(db,...p)=>(await stmt(db,...p).all()).results
const run=async(db,...p)=>(await stmt(db,...p).run()).meta.changes
const randomId=()=>crypto.randomUUID().replaceAll('-','').slice(0,20)
function check(ok,msg='Неверный запрос',status=400){if(!ok)throw Object.assign(Error(msg),{http:status})}
const arenaReply=(data,status=200)=>reply(JSON.stringify(data),status,{'Content-Type':'application/json; charset=utf-8','Vary':'Origin'})
async function arenaApi(req,env){
 const origin=req.headers.get('Origin')
 if(origin&&origin!==new URL(req.url).origin&&origin!==pages)return reply('',403)
 if(req.method==='OPTIONS')return reply(null,204,{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'3600'})
 try{
  check(req.method==='POST'&&req.headers.get('content-type')?.startsWith('application/json'))
  const token=req.headers.get('Authorization')||''
  check(/^Bearer [a-f0-9]{64}$/.test(token),'Войдите в игровой профиль',401)
  const size=Number(req.headers.get('content-length'))
  check(size>0&&size<=2048,'Недопустимый размер запроса',413)
  const p=await req.json().catch(()=>null)
  check(p&&typeof p.op==='string')
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
  const digest=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
  await initArena(env.DB)
  return arenaReply(await dispatch(env.DB,digest,p,Date.now()))
 }catch(e){if(!e.http)console.error('Arena error',e.name)
  return arenaReply({error:e.http?e.message:'Арена временно недоступна. Попробуй ещё раз.'},e.http||503)}
}
// A concurrent write always reloads the committed round before validation.
async function updateBout(db,code,actor,fn){
 for(let attempt=0;attempt<6;attempt++){
  const row=await get(db,'SELECT * FROM bouts WHERE code=?',code)
  check(row,'Комната не найдена',404)
  const state=JSON.parse(row.data)
  const res=await fn(state,row,actor)
  if(!res.write)return res.value
  const won=await run(db,'UPDATE bouts SET rev=rev+1,b=?,phase=?,updated=?,outcome=?,delta=?,data=? WHERE code=? AND rev=?',
   state.ids[1]||null,state.phase,res.at,state.outcome??null,state.delta||0,JSON.stringify(state),code,row.rev)
  if(won)return res.value
 }
 check(false,'Идёт обмен ходами. Повтори действие.',409)
}
