import {memory} from './local.mjs'
import {initArena,updateBout,get,run} from './test-worker.mjs'
import assert from 'node:assert/strict'
const db=memory()
await initArena(db)
await run(db,"INSERT INTO bouts(code,a,mode,phase,rev,updated,data) VALUES ('a','u','casual','live',0,1,?)",JSON.stringify({ids:['u'],phase:'live',n:0}))
await Promise.all([0,1,2].map(i=>updateBout(db,'a',i,s=>{s.n++;return {write:true,at:1}})))
assert.equal(JSON.parse((await get(db,'SELECT data FROM bouts')).data).n,3)
console.log('PASS schema and concurrent updates')
