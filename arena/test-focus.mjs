import assert from 'node:assert/strict'
import {soloGame,playSolo,itinerary} from '../app/arena/opponent.mjs'
const modes={words:'wr',grammar:'g',build:'b',sound:'s'}
let turns=0
for(let level=1;level<=70;level++)for(const [mode,types] of Object.entries(modes)){
 const s=soloGame({level,mode,tier:0,place:1,player:{crest:0},campaign:true},0)
 const seen=new Set()
 assert(itinerary(level,true,mode).every(t=>types.includes(t)))
 while(s.phase!=='done'){
  const q=s.qs[0]
  assert(types.includes(q.type))
  assert(!seen.has(q.key));seen.add(q.key)
  if(q.type==='b')assert(![q.target,...q.variants].map(x=>x.toLowerCase()).includes(q.choices.join(' ').toLowerCase()))
  s.cpu.value=q.target;s.cpu.move='thrust'
  const v=playSolo(s,{op:'answer',seq:s.seq,phase:'live',value:q.target},s.start+50)
  turns++
  assert.deepEqual(v.hp,[100,100-10*s.seq]);assert.equal(v.log.at(-1).beat.contact,'plate')
  if(s.phase==='break')playSolo(s,{op:'next',seq:s.seq},s.start+1000)
 }
 assert.equal(s.outcome,0)
 assert.equal(s.seq,10)
 assert.equal(s.rescue,undefined)
}
console.log('PASS 70 lessons x 4 dedicated formats,',turns,'exchanges and automatic finishes')
