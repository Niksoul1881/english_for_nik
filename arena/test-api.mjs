import worker from './test-worker.mjs'
import {memory} from './local.mjs'
import assert from 'node:assert/strict'
const DB=memory()
let now=Date.now()
Date.now=()=>now
export const advance=n=>now+=n
export async function call(n,op,x={},status=200){
 const body=JSON.stringify({...x,op})
 const r=await worker.fetch(new Request('https://localhost/api/arena',{method:'POST',headers:{Authorization:'Bearer '+String(n).repeat(64),'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body))},body}),{DB})
 const data=await r.json()
 assert.equal(r.status,status,op+' '+JSON.stringify(data).slice(0,200))
 return data
}
assert.equal((await call(1,'me')).me,null)
assert.deepEqual((await call(1,'courseProgress',{changes:[[0,8],[2099,10]]})).scores,{0:8,2099:10})
assert.deepEqual((await call(2,'courseProgress')).scores,{})
assert.deepEqual((await call(1,'courseProgress',{changes:[[0,4],[12,0]]})).scores,{0:8,12:0,2099:10})
await call(1,'courseProgress',{changes:[[3000,10]]},400)
await call(1,'courseProgress',{changes:[[0,11]]},400)
for(const n of [1,2,3,4]){
 const {me}=await call(n,'register',{nick:'Тест'+n,crest:n})
 assert(!me.digest&&me.nick==='Тест'+n)
 assert.equal(me.id,(await call(n,'me')).me.id)
}
await call(5,'register',{nick:'тест1',crest:2},409)
await call(5,'register',{nick:'<img>',crest:0},400)
console.log('PASS 4 players, unique names, private authentication')
