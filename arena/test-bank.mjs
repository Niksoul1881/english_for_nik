import {question,meaning,accepted,lexicon,basics,thresholds,courseCards} from './test-worker.mjs'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const ids=new Set()
function verify(q){
 assert(q.prompt&&q.why&&q.word&&q.retry)
 assert.equal(new Set(q.choices).size,4)
 assert.equal(q.choices.filter(x=>x===q.target).length,1)
 assert(!ids.has(q.type+q.key))
 ids.add(q.type+q.key)
}
for(let n=0;n<lexicon.length;n++){
 const [en,ru,eg,au]=lexicon[n]
 assert(existsSync('../app/audio/'+au+'.mp3')&&eg)
 for(const t of ['w','r','s']){
  const q=question(t,Math.floor(n/17)+1,[],n)
  verify(q)
  if(t==='s')assert(q.audio&&!q.context&&q.instruction==='На слух')
  assert(q.choices.every(x=>x.length<=24&&!/[;«]/.test(x)),q.key)
  if(n===16)assert.equal(q.target,t==='r'?'at':'@')
  if(n===101)assert.equal(q.target,t==='r'?'at':'в точное время')
  if(n===15)assert.equal(q.target,t==='r'?'dot':'.')
  if(q.symbols)assert.deepEqual(q.choices.slice().sort(),['@','.','-','_'].sort())
  assert(!accepted(q,''))
  assert.deepEqual(q.choices.filter(x=>accepted(q,x)),[q.target])
  assert.equal(q.target,t==='r'?en:meaning(n))
 }
}
basics.forEach((v,n)=>verify(question('g',thresholds[n],[],n)))
basics.forEach((v,n)=>{
 const q=question('b',thresholds[n],[],n)
 assert.notEqual(q.choices.join(' '),q.target)
 assert.deepEqual(q.target.split(' ').sort(),q.choices.slice().sort())
 assert(!q.prompt.includes('___')&&/[а-я]/i.test(q.prompt))
 ids.add('b'+n)
})
for(let n=0;n<17;n++)verify(question('f',1,[],n))
for(const [n,{level}] of courseCards){
 verify(question('g',level,[],n))
 const b=question('b',level,[],n)
 assert(!ids.has('b'+b.key))
 ids.add('b'+b.key)
}
console.log(ids.size-2*basics.length,'current,',2*basics.length,'legacy PASS unique keys, choices, answers, prompts, audio')
