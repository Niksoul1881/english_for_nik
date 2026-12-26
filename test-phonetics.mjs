// Run from the repository root with node test-phonetics.mjs
import {readFileSync,statSync} from 'node:fs'
import {runInThisContext} from 'node:vm'
import assert from 'node:assert/strict'
const file=f=>new URL('./app/'+f,import.meta.url)
const text=f=>readFileSync(file(f),'utf8')
globalThis.window=globalThis
for(const f of ['audio-bank','year-data','phonetic-course','phonetic-guides'])runInThisContext(text(f+'.js'))
const source=text('app.js')
const resolve=runInThisContext(source.slice(source.indexOf('const phoneticData'),source.indexOf('const phoneticStateKey'))+';phoneticWord')
const clips=new Set(),words=new Set()
const {ipa,cues,letters,letterIPA}=pronunciationCourse
const normalize=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'')
function audio(id){
 assert(statSync(file('audio/'+id+'.mp3')).size>300,id)
 clips.add(id)
}
function word(ref){
 const w=resolve(ref)
 assert(w.en&&w.ru&&ipa[w.en.toLowerCase()],w.en)
 audio(w.id)
 words.add(w.en.toLowerCase())
 return w
}
assert.equal(new Set(fieldSounds.map(x=>x[0])).size,44)
assert.deepEqual(['Гласные','Дифтонги','Согласные'].map(group=>fieldSounds.filter(x=>x[1]===group).length),[12,8,24])
for(const [sound,,head,,pose,error,kind,refs,contrasts] of fieldSounds){
 const [letters,title,hint]=cues[sound]
 assert(pose&&kind&&title&&hint&&error)
 assert.equal(refs.length,3)
 assert.equal(contrasts.length,sound==='ə'?0:3)
 assert.equal(word(refs[0]).en,head)
 refs.map(word).forEach(({en},i)=>{
  const k=en.toLowerCase()
  assert(ipa[k].includes(sound),en+' '+ipa[k]+' '+sound)
  assert(k.includes(letters.split(' ')[i]),k)
 })
 for(const [row,j,k] of contrasts)assert.notEqual(word([row,j]).id,word([row,k]).id)
}
assert.equal(letters.length,26)
assert.equal(letterIPA.length,26)
for(const l of 'abcdefghijklmnopqrstuvwxyz')audio('lesson01-v3-letter-'+l)
audio('lesson01-v3-letter-zee')
const scripts=new Map(Array.from({length:9},(_,i)=>JSON.parse(text('units/'+(i+1)+'.json')).audio).flat().map(x=>[x.id,x.scriptEn]))
function check(id,en,ru){
 audio(id)
 assert(en&&ru)
 if(scripts.has(id))assert.equal(normalize(en),normalize(scripts.get(id)),id+' '+en+' / '+scripts.get(id))
}
assert.equal(pronunciationGuides.length,18)
for(const [category,name,body,examples,rule,question,options,key,why,say,ref] of pronunciationGuides){
 assert(['С нуля','Как читать','Ударение','Связная речь','Интонация'].includes(category))
 assert(fieldSounds[ref]&&name&&body&&rule&&question&&options[key]&&why&&say)
 assert(new Set(options).size===options.length&&examples.length>=2)
 examples.forEach(x=>check(...x))
}
assert.equal(pronunciationStories.length,4)
for(const [name,id,question,options,key,lines,why] of pronunciationStories){
 assert(name&&question&&options[key]&&why&&lines.length>=2)
 assert(lines.every(([en,ru])=>en&&ru))
 check(id,lines.map(x=>x[0]).join(' '),'translated')
}
console.log('PASS 44 sounds, 26 letters, 18 guides, 4 dialogues,',words.size,'words,',clips.size,'distinct clips')
