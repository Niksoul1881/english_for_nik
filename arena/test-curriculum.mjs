import assert from 'node:assert/strict'
import {question,lessonCards,courseCards,accepted} from './test-worker.mjs'
import {soloGame,playSolo,refreshWord,mission,topicPractice} from '../app/arena/opponent.mjs'

const texts=new Set(),prompts=new Set(),keys=new Set()
const sorted=s=>s.toLowerCase().split(' ').sort()
for(const [id,{level,row:[,en,ru]}] of courseCards){
 const g=question('g',level,[],id),b=question('b',level,[],id)
 assert(!keys.has(g.key)&&g.key===b.key)
 keys.add(g.key)
 assert(!texts.has(en)&&!prompts.has(ru),en)
 texts.add(en);prompts.add(ru)
 assert.equal(g.prompt.replace('___',g.target),en)
 assert.equal(g.context,ru);assert.equal(b.prompt,ru)
 assert(g.why&&g.note&&b.note&&g.retry&&b.retry)
 assert.equal(new Set(g.choices).size,4,en)
 assert.deepEqual(g.choices.filter(x=>accepted(g,x)),[g.target],en)
 assert(!accepted(b,b.choices.join(' ')),en)
 assert.equal(b.letters?b.target.replaceAll(' ',''):b.target,en.replace(/[.?!]$/,''))
 for(const v of [b.target,...b.variants]){
  assert.deepEqual(sorted(v),sorted(b.choices.join(' ')),en)
  assert(accepted(b,v))
 }
}
assert.equal(lessonCards.length,70)
assert(lessonCards.every(d=>d.length>=20))
assert.equal(lessonCards[2].length,30)
const begin=(level,mode,recent=[])=>soloGame({level,mode,tier:0,place:1,player:{crest:0},campaign:true,recent},0)
let turns=0
for(const mode of ['grammar','build']){
 const all=new Set()
 for(let n=1;n<=70;n++){
  let recent=[]
  assert(mission(n).goal&&mission(n).band)
  assert(topicPractice(n,mode,[]).includes('0 из '+lessonCards[n-1].length))
  for(let run=0;run<(n===3?3:2);run++){
   const s=begin(n,mode,recent.slice())
   while(s.phase!=='done'){
    const q=s.qs[0]
    assert.equal(courseCards.get(+q.key.slice(1)).level,n)
    assert(!all.has(q.key),'Repeated on lesson '+n+' attempt '+run+' '+q.prompt)
    all.add(q.key);recent.push(q.key)
    if(n===3)assert(!/engineer|analyst|инженер|аналитик/i.test(JSON.stringify(q)))
    if(n===1)assert(q.letters)
    s.cpu.value=q.target
    const v=playSolo(s,{op:'answer',seq:s.seq,phase:'live',value:q.target},s.start+50)
    assert(v.log.at(-1).ok[0])
    turns++
    if(s.phase==='break')playSolo(s,{op:'next',seq:s.seq},s.start+1000)
   }
   assert.equal(s.seq,10)
  }
 }
}
for(const type of ['b','g']){
 const s=begin(3,type==='b'?'build':'grammar')
 const old=question(type,3,[],7)
 s.qs=[old,old];s.cpu.value=old.target
 s.hp=[80,70];s.seq=4
 refreshWord(s)
 assert.equal(s.seq,4);assert.deepEqual(s.hp,[80,70])
 assert.equal(courseCards.get(+s.qs[0].key.slice(1)).level,3)
 assert.equal(s.qs[0].target,s.cpu.value)
}
console.log('PASS',keys.size,'different cards,',turns,'turns, no repeats on the first two runs of each stage, three on stage 3, v43 resume')
