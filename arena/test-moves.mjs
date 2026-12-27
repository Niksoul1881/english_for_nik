import {settle} from './test-worker.mjs'
import assert from 'node:assert/strict'
const legacy=['thrust','press','guard','feint','riposte','step','bash',undefined]
const arts=new Set(),reasons=new Set()
for(const solo of [false,true])for(const x of legacy)for(const y of legacy){
 for(const [a,b] of [[true,true],[false,false],[true,false],[false,true]]){
  const s={hp:[100,100],history:[],combo:[0,0],cpu:solo?{}:null,saved:[false,false]}
  for(let n=0;n<10;n++){
   s.seq=n+1;s.answers=[{ok:a,move:x,ms:16000},{ok:b,move:y,ms:300}]
   s.hp=[100,100]
   settle(s,1)
   const damage=solo&&a===b?10:a===b?0:20
   const winner=!damage?2:a?0:1
   const h=s.history.at(-1)
   assert.deepEqual(s.hp,[100-(winner===1?damage:0),100-(winner===0?damage:0)])
   assert.equal(h.win,winner)
   assert.equal(h.damage,damage)
   if(damage)assert.equal(h.beat.actor,winner)
   arts.add(h.beat.art);reasons.add(h.beat.reason)
  }
 }
}
assert(arts.size>=7&&reasons.size>=10)
console.log('PASS automatic 3D choreography, answer-only scoring and legacy input isolation')
