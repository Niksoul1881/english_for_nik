import * as p from '../app/arena/opponent.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
assert.ok(p.routeCorrect({type:'input',target:'I don’t write code.',dictation:true,variants:[]},'I do not write code'))
assert.ok(!p.routeCorrect({type:'input',target:'I don’t write code.',dictation:true,variants:[]},'I write code'))
const ids=new Set(),texts=new Set(),clips=new Set(),kinds={}
const state={scores:{},errors:{},turn:0}
let fresh=0,repeat=0,sound=0,typed=0
function play(step,hits=10,review=false){
 const game=p.courseFight({step,player:{nick:'Test',crest:0},state,code:'npc',review},0)
 assert.equal(new Set(game.training.map(q=>q.key)).size,10)
 for(let i=0;i<10;i++){
  const q=game.qs[0],now=game.start+60
  const v=p.playSolo(game,{op:'view'},now)
  assert.equal(v.phase,'live')
  assert.ok(v.q&&!('target' in v.q)&&!('why'in v.q)&&!('pair'in v.q))
  assert.ok(q.prompt&&q.target&&q.target.length<=240&&q.why,q.key+' '+JSON.stringify(q))
  assert.ok(p.routeCorrect(q,q.target))
  if(q.type==='input'){
   assert.ok(!p.routeCorrect(q,''))
   if(hits===10&&!review)typed++
  }else if(q.type==='b'){
   assert.deepEqual(q.choices.slice().sort(),q.target.split(' ').sort(),q.key)
   assert.ok(!p.routeCorrect(q,q.choices.join(' ')),q.key)
  }else{
   assert.equal(q.choices.filter(x=>p.routeCorrect(q,x)).length,1,q.key+' '+q.choices)
   assert.equal(new Set(q.choices).size,q.choices.length,q.key)
   assert.ok(q.choices.length>=2,q.key)
  }
  if(hits===10&&!review){
   if(q.reason)repeat++
   else{
    fresh++
    assert.ok(!ids.has(q.key),q.key)
    ids.add(q.key)
    const type=q.key.split(':')[1];kinds[type]=(kinds[type]||0)+1
    assert.equal(q.source,Math.floor(step/30)+1)
   }
   texts.add([q.prompt,q.audio||'',q.target].join('|'))
   if(q.audio){
    sound++;clips.add(q.audio)
    const copy={seq:game.seq,qs:[q],training:[],cpu:{}}
    p.replaceSound(copy)
    assert.ok(!copy.qs[0].audio&&copy.qs[0].target&&copy.qs[0].skippedAudio&&copy.qs[0].key!==q.key)
   }
  }
  const value=i<hits?q.target:q.type==='input'?'???':q.type==='b'?q.choices.join(' '):q.choices.find(x=>!p.routeCorrect(q,x))
  const result=p.playSolo(game,{op:'answer',value,phase:'live',seq:i+1},now+80)
  assert.equal(result.phase,i===9?'done':'break',q.key)
  assert.equal(result.log[i].ok[0],i<hits,q.key)
  if(i<9)p.playSolo(game,{op:'next',seq:i+1},now+90)
 }
 const r=p.finishPath(state,game)
 assert.equal(r.hits,hits)
 assert.equal(game.outcome===0,r.clear)
 return r
}
for(let j=0;j<p.totalFights;j++){
 const info=p.routeInfo(j)
 if(!info.slot)for(const url of p.routeClips(info.level))assert.ok(fs.existsSync(new URL('../app/arena/'+url,import.meta.url)),url)
 assert.equal(p.firstFight(state.scores,info.level),j)
 assert.equal(p.routeStats(state.scores).front,j)
 assert.ok(play(j).clear)
 if(info.round===5){const x=p.afterSession(j);assert.ok(x.example&&x.instruction,JSON.stringify(info))}
}
assert.deepEqual(p.routeStats(state.scores),{count:2100,xp:21000,lessons:70,sessions:350,front:2099})
assert.equal(fresh,16940)
assert.equal(repeat,4060)
for(const j of [0,5,60,2099]){
 const limit=p.routeInfo(j).limit
 for(const hits of [0,limit-1,limit])assert.equal(play(j,hits).clear,hits===limit)
 assert.equal(state.scores[j],10)
}
const again={turn:2,scores:{60:6},errors:{},recent:{3:p.routeCore(60)}}
const keep=again.recent[3][0]
p.retain(again.errors,keep,false,1,1)
const revised=p.schoolDeck(60,again,1).map(x=>x.key)
assert.ok(revised.includes(keep)&&revised.filter(x=>!again.recent[3].includes(x)).length>=5)
const id=p.routeCore(0).find(id=>!p.routeCore(1).some(x=>x.split(':')[2]===id.split(':')[2])),errors={}
p.retain(errors,id,false,0,0)
assert.ok(p.schoolDeck(1,{turn:1,errors,scores:{}},1).some(q=>q.key===id&&q.reason))
for(const t of [1,7,25])p.retain(errors,id,true,t,1)
assert.ok(!errors[id])
console.log({fresh,repeat,sound,typed,distinctPromptTarget:texts.size,clips:clips.size,kinds})
