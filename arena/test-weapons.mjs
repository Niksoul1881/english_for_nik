import {withCombatAudio} from './weapons.mjs'
import assert from 'node:assert/strict'
// Observe callback timing without playing or manufacturing a recording.
for(const kind of ['attack','counter','block','hit']){
 const log=[]
 let impact
 const run=withCombatAudio((arena,action,land)=>{impact=land;return 'pending'},{play:id=>log.push(id)})
 assert.equal(run(null,{kind},()=>log.push('hp')),'pending')
 assert.deepEqual(log,['swing'])
 impact()
 impact()
 assert.deepEqual(log,['swing',kind==='block'?'shield':'plate','hp'])
}
console.log('PASS 4 combat callbacks and one cue per impact. No recordings used.')
