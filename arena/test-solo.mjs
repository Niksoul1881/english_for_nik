import {soloGame,playSolo} from '../app/arena/opponent.mjs'
import assert from 'node:assert/strict'
const create=(tier=0,mode='words',level=1,untimed=true)=>soloGame({player:{nick:'Me',crest:0},code:'npc-1',level,mode,tier,untimed,place:2},0)
const act=(s,value,t,move)=>playSolo(s,{op:'answer',seq:s.seq,phase:s.phase,value,move},s.start+t)
const next=s=>playSolo(s,{op:'next',seq:s.seq},s.start+150000)
const stats=[0,0,0,0],moves=new Set()
let num=0
for(let level=1;level<=70;level++)for(let tier=0;tier<4;tier++)for(const mode of ['grammar','sound','build','words','phonetics','casual']){
 const s=create(tier,mode,level)
 assert(!playSolo(s,{},0).q)
 while(s.phase!=='done'){
  assert.equal(s.phase,'live')
  const v=playSolo(s,{},s.start+1)
  assert(!v.q.target&&!v.q.word&&!v.q.why&&!v.log&&!v.cpu)
  const cpu=structuredClone(s.cpu),q=s.qs[0]
  const r=act(s,q.target,50000)
  assert.deepEqual(cpu,s.cpu)
  const h=r.log.at(-1)
  assert(h.ok[0])
  assert.notEqual(h.win,1)
  assert(!!h.beat&&h.damage>=0)
  assert(h.beat.contact==='plate'||h.damage===0)
  if(s.hp[1]===0)assert.equal(s.phase,'done')
  if(h.ok[1])stats[tier]++
  for(const move of h.moves)moves.add(move)
  if(r.phase==='done')break
  assert.equal(playSolo(s,{},s.start+130000).phase,'break')
  next(s)
  if(s.phase==='save')playSolo(s,{},s.start+1600)
 }
 assert(s.seq<=10&&s.hp[0]===100&&s.delta===0&&s.outcome!==1)
 num++
}
assert.deepEqual(moves,new Set(['thrust','bash','guard','step','press','riposte','feint']))
assert(stats.every((x,j)=>!j||x>stats[j-1]))
const force=s=>{s.cpu.value=s.qs[1].target;s.cpu.ms=2000}
const timed=create(1,'words',1,false)
force(timed)
assert.equal(act(timed,timed.qs[0].target,5000).hp[0],100)
next(timed)
force(timed);timed.cpu.move="thrust"
assert.equal(playSolo(timed,{},timed.end+1).hp[0],80)
const calm=create(3)
force(calm)
calm.hp[0]=10
const wrong=calm.qs[0].choices.find(c=>c!==calm.qs[0].target)
const answer=calm.qs[0].word
assert.equal(act(calm,wrong,1000).rescue,0)
next(calm)
assert.equal(playSolo(calm,{},calm.start+1).q.type,'text')
assert.equal(act(calm,answer,100000).hp[0],5)
force(calm)
assert.equal(act(calm,calm.qs[0].choices.find(c=>c!==calm.qs[0].target),1500).outcome,1)
assert.throws(()=>create(0,'rank'))
console.log('PASS',num,'solo games • 70 lessons • 6 modes • difficulty hits',stats,'• automatic actions, pause, timeout and typed rescue')
