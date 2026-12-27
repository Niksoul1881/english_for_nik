import {readStance} from './coach.mjs'
import {mission,soloGame,playSolo,report,prize,itinerary} from '../app/arena/opponent.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const create=(level,audio)=>{
 const {tier,place}=mission(level)
 return soloGame({code:'npc-1',level,mode:'casual',player:{nick:'Test',crest:3},tier,place,campaign:true,audio},0)
}
for(const audio of [true,false]){
 const book={}
 for(let level=1;level<=70;level++){
  const m=mission(level),s=create(level,audio)
  const lesson=JSON.parse(readFileSync('../app/units/'+level+'.json','utf8'))
  assert.equal(lesson.titleRu,m.topic)
  assert.equal(report(book).front,level)
  assert.equal(m.boss,level%5===0)
  assert.equal(itinerary(level,audio).length,10)
  const keys=new Set()
  while(s.phase!=='done'){
   const v=playSolo(s,{},s.start+50)
   const q=s.qs[0]
   assert(!v.q.target&&!v.q.why&&q.why)
   if(!audio)assert(!q.audio)
   assert(!keys.has(q.key));keys.add(q.key)
   const p={op:'answer',seq:s.seq,phase:'live',value:q.target,move:readStance(v)}
   const r=playSolo(s,p,s.start+1000)
   assert(r.log.at(-1).ok[0])
   if(r.phase==='done')break
   playSolo(s,{op:'next',seq:s.seq},s.start+10000)
   if(s.phase==='save')playSolo(s,{},s.start+2000)
  }
  const done=playSolo(s,{},s.start+20000)
  const reward=prize(book,level,done)
  assert(reward.clear&&reward.stars===3&&reward.earned>=150)
  assert.equal(prize(book,level,done).earned,0)
  assert.equal(prize(book,level,{phase:'done',outcome:1,log:[]}).earned,0)
  assert.equal(report(book).wins,level)
 }
 assert.equal(report(book).kit,8)
 assert.equal(report(book).stars,210)
}
const book={}
const result=(outcome,n)=>({phase:'done',outcome,log:Array.from({length:10},(_,i)=>({ok:[i<n]}))})
assert.throws(()=>prize(book,2,result(0,9)))
assert(!prize(book,1,result(2,7)).clear)
assert.equal(report(book).front,1)
assert(prize(book,1,result(2,8)).clear)
assert.equal(report(book).front,2)
assert.equal(prize(book,1,result(0,10)).earned,35)
console.log('PASS 70 sequential stages × 2, 14 commanders, gear, unique questions, replay, locks and ties')
