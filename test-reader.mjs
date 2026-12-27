import {readFileSync as read,statSync} from 'node:fs'
import {runInNewContext,Script} from 'node:vm'
import assert from 'node:assert/strict'
const get=x=>read(new URL(x,import.meta.url),'utf8')
const shell=get('app/school.js')
const frame=JSON.parse(shell.split(' f.srcdoc=')[1].split(".replace('__PARAMS__'")[0])
const page=get('app/full-course.html')
for(const x of [frame,page])new Script(x.split('<script>').at(-1).split('</script>')[0])
const extract=x=>x.slice(x.indexOf('// reader:module'),x.indexOf('function sound(k)'))
assert.equal(extract(frame),extract(page))
const ctx={M:{addEventListener(){}},addEventListener(){},document:{addEventListener(){}}}
runInNewContext(extract(frame)+'\nthis.rows=syllabus46;this.quiz=plan46;this.check=match46;',ctx)
const tally={},errors=[],ids=new Set()
for(let n=1;n<=70;n++){
 const c=JSON.parse(get('app/units/'+n+'.json')),audio=new Map(c.audio.map(x=>[x.id,x.scriptEn]))
 const scope=ctx.rows[n-1]
 assert.equal(c.parts.length,8);assert.equal(c.phrases.length,17);assert.equal(c.exercises.length,24)
 assert.equal(Number(scope[0]),n);assert(Number(scope[1])<n)
 assert.equal(audio.get('model-'+String(n).padStart(2,'0')),scope[4])
 assert.notEqual(scope[8],scope[9])
 assert(scope[11]&&scope[12])
 for(const a of c.audio){
  assert(!ids.has(a.id),a.id);ids.add(a.id)
  assert(statSync(new URL('app/audio/'+a.id+'.mp3',import.meta.url)).size>500,a.id)
  assert(!/the letter [a-z]\./i.test(a.scriptEn),a.id)
 }
 for(const w of c.phrases){
  assert.notEqual(w.audioId,w.exampleAudioId);assert(w.ru&&w.ipa&&w.example.includes(' — '))
  assert.equal(audio.get(w.audioId),w.en);assert.equal(audio.get(w.exampleAudioId),w.example.split(' — ')[0].trim())
 }
 if(n===1)assert.equal(c.audio.filter(a=>/^lesson01-v3-letter-[a-z]$/.test(a.id)).length,26)
 for(const [idx,e] of c.exercises.entries()){
  const j=idx<8?4:idx<20?5:6, k=idx-(j===5?8:j===6?20:0)
  const {type,choices,keys,question}=ctx.quiz(c,e,j,k)
  assert(!ids.has(e.id));ids.add(e.id)
  tally[type]=(tally[type]||0)+1
  assert(question&&e.solution,e.id)
  if(j===4)assert(audio.has(e.audioId))
  if(j===6){assert(['free','voice'].includes(type));continue}
  if(!keys.length||keys.some(x=>!ctx.check(keys,x))||ctx.check(keys,'')||ctx.check(keys,'xxx ??? 90900'))errors.push([e.id,'key'])
  if(type==='pick'&&choices.filter(x=>ctx.check(keys,x)).length!==1)errors.push([e.id,choices,keys])
  if(type==='build'&&!ctx.check(keys,choices.join(' ')))errors.push([e.id,choices,keys])
  if(e.id==='l01-e04'){
   for(const x of ['1','nora dot hill at example dot com','nora.hill@examplecom','nora.hill@example.com.'])assert(!ctx.check(keys,x))
   assert(ctx.check(keys,' NORA.HILL@example.com '))
  }
 }
}
console.log(tally,errors.slice(0,12));assert.equal(errors.length,0);assert.equal(tally.free+tally.voice,280)
console.log('70 routes, 1190 word/example pairs, 1400 checked and 280 self-assessed tasks')
