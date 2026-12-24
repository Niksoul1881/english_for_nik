import {question,lexicon,basics,thresholds} from './test-worker.mjs'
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
  if(t==='s')assert.equal(q.prompt,'Что означает слово?')
  assert.equal(q.target,t==='r'?en:ru)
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
console.log(ids.size,basics.length,'PASS unique keys, choices, answers, prompts, audio')
