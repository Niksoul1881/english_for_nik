import {memory} from './local.mjs'
import {initArena,run,reviewArena,lexicon} from './test-worker.mjs'
import assert from 'node:assert/strict'
const db=memory(),now=Date.now(),day=86400000
await initArena(db)
async function add(n,miss=[]){
 const history=miss.map(j=>({qs:[{key:'w'+j},{key:'w'+j}],answers:[{ok:false},{ok:true}]}))
 await run(db,"INSERT INTO bouts(code,a,b,mode,phase,rev,updated,data) VALUES (?,'a','b','casual','done',0,?,?)",'n'+n,now+n,JSON.stringify({history}))
}
const ask=(n,p={},id='a')=>reviewArena(db,{id},{op:'drill',...p},now+n*day)
await add(0,[0,1])
for(let n=1;n<60;n++)await add(n)
const first=await ask(0),second=await ask(0,{after:first.problem})
assert.equal(first.count,2);assert.notEqual(first.problem,second.problem)
assert.equal((await ask(0,{},'b')).count,0)
for(const [stage,t] of [1,3,7].entries()){
 for(let j=0;j<2;j++){
  const c=await ask(t)
  assert(c.due&&c.stage===stage)
  const v=lexicon[+c.problem.slice(1)][stage===1?1:0]
  assert((await ask(t,{op:'learn',problem:c.problem,revision:c.revision,stage,value:v})).ok)
 }
 assert(!(await ask(t)).due)
}
assert.equal((await ask(7)).stars,2)
await add(8*day,[0])
const retry=await ask(9)
assert(retry.stage===0&&retry.stars===1&&retry.due)
await ask(9,{op:'learn',problem:'w0',stage:0,value:'bad'})
assert.equal((await ask(9)).date,now+day*10)
console.log('PASS 60 games, two profiles, warmup rotation, days 1/3/7, badges, relapse')
