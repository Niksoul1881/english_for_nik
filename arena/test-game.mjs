import {call,advance} from './test-api.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const words=JSON.parse(readFileSync('../app/units/1.json')).phrases
const labels={at:'@',dot:'.',table:'стол',cake:'торт',vest:'майка'}
for(const w of words)w.ru=labels[w.en]??w.ru
const {code}=await call(1,'create',{mode:'rank'})
const go=(n,op='view',p={})=>call(n,op,{code,...p})
await go(2,'join')
await go(1,'ready')
let s=await go(2,'ready')
assert(!s.q)
for(let seq=1;seq<=6;seq++){
 advance(4100)
 s=await go(1)
 const q=s.q
 assert(!['target','why','word','example','note','pair','reasonFor','retry','brief'].some(k=>k in q))
 assert.deepEqual(q,(await go(2)).q)
 const t=q.type==='g'?({'I ___ a parent.':'am','You ___ a teacher.':'are','My name ___ Alex.':'is','I’m ___ analyst.':'an','I’m ___ student.':'a','I ___ Lena.':'am','You ___ an engineer.':'are','I am ___ engineer.':'an','My ___ is Sam.':'name','I am ___ developer.':'a','My name ___ Rita.':'is','I’m ___ teacher.':'a'})[q.prompt]:q.type==='w'?words.find(w=>w.en===q.prompt).ru:words.find(w=>w.ru===q.prompt).en
 assert(t)
 const answer=(i,value)=>go(i,'answer',{seq,phase:'live',value})
 const bad=q.choices.find(x=>x!==t)
 assert((await answer(1,t)).sent)
 await answer(1,bad)
 assert(!(await go(2)).log)
 s=await answer(2,bad)
 assert.equal(s.hp[0],100)
 assert.equal(s.hp[1],Math.max(0,100-20*seq))
 if(seq===6)break
 await Promise.all([1,2].map(n=>go(n,'next',{seq})))
 if(seq===5){
  assert.equal((await go(1)).phase,'save')
  advance(1800)
  const {word}=s.log[0].question
  s=await go(2,'answer',{seq,phase:'save',value:word})
  assert.equal(s.hp[1],5)
 }
}
assert.equal(s.outcome,0)
assert.equal((await go(1)).delta,16)
assert.equal((await call(1,'home')).board[0].rp,1016)
const h=await call(1,'home')
assert.equal(h.board[1].rp,984)
assert.deepEqual(h.rivals[h.board[1].id].hits,[6,0])
assert.equal((await go(2,'again')).goto,(await go(1,'again')).goto)
const old=(await go(2,'again')).goto
await call(1,'leave',{code:old})
const replay=(await go(1,'again')).goto
assert.notEqual(replay,old)
assert.equal((await go(2,'again')).goto,replay)
console.log('PASS 6 exchanges, simultaneous advance, reconnect, late replays, last chance, single RP and rematch')
await go(2,'flag',{seq:0})
await call(4,'flag',{code,seq:0},400)
const c=await call(2,'drill')
assert(c.count===6&&!c.due)
advance(86400001)
const d=await call(2,'drill')
assert(d.due)
const a=await call(2,'learn',{problem:d.problem,stage:0,value:s.log[0].question.word})
assert(a.ok)
console.log('PASS reports and spaced recall')
