import {call} from './test-api.mjs'
import assert from 'node:assert/strict'
const {id}=await call(1,'cupCreate')
for(const n of [2,3,4])await call(n,'cupJoin',{id})
const view=()=>call(1,'cupView',{id})
async function match(j,a,b){
 const {ties}=await view()
 const code=ties[j].current
 await call(a,'ready',{code})
 await call(b,'ready',{code})
 await call(b,'giveup',{code})
}
await match(0,1,2);await match(1,3,4)
await view()
await match(2,1,3)
await match(2,3,1)
await match(2,1,3)
const c=await view()
assert.equal(c.winner.nick,'Тест1')
assert.deepEqual(c.ties[2].score,[2,1])
assert.equal((await call(3,'cupList')).list[0].winner,'Тест1')
console.log('PASS 4 players, 5 matches, final 2-1, persistent history')
