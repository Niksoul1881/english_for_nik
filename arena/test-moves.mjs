import {settle} from './test-worker.mjs'
import assert from 'node:assert/strict'
const bout=(a,b,range=1,field,ok=[true,true])=>{
 const q={key:'g0',target:'am',prompt:'I ___ a parent.'}
 const s={qs:[q,q],answers:[a,b].map((move,i)=>({ok:ok[i],value:ok[i]?'am':'is',move,ms:i?800:12300})),
  field:field||{range,breath:[6,6],shield:[2,2]},history:[],combo:[8,1],hp:[100,100],mode:'casual',saved:[false,false]}
 settle(s,1)
 const {beat,damage,win}=s.history[0]
 return {beat,damage,win,field:s.field,hp:s.hp}
}
for(const [a,b,win,damage,reason,r] of [
 ['thrust','guard',2,0,'block'],['feint','guard',0,21,'flank'],['press','guard',2,0,'pressure'],
 ['thrust','riposte',1,18,'parry'],['press','riposte',0,22,'crush'],['feint','riposte',0,19,'deceive'],
 ['press','step',1,22,'evade'],['thrust','step',0,14,'chase'],['bash','step',1,14,'evade',0],
 ['thrust','press',0,16,'intercept'],['thrust','press',1,21,'crowd',0]
]){
 const hit=bout(a,b,r),flip=bout(b,a,r)
 assert.deepEqual([hit.win,hit.damage,hit.beat.reason],[win,damage,reason])
 assert.deepEqual(hit.hp,flip.hp.reverse())
 console.log('Same question, both am',a,b,hit.hp,reason)
}
const first=bout('press','guard')
const second=bout('press','guard',0,first.field)
assert.equal(second.field.shield[1],0)
assert.equal(second.field.breath[0],0)
assert.equal(bout('thrust','thrust',0,second.field).damage,18)
assert.equal(bout('press','thrust',0,second.field).beat.art,'thrust')
for(const a of ['thrust','press','guard','feint','riposte','step','bash']){
 assert.equal(bout(a,'thrust',0,null,[false,true]).win,1)
 assert.equal(bout(a,'thrust',0,null,[false,false]).damage,0)
}
console.log('PASS followups, distance, energy and correctness gates')
