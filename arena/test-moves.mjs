import {settle} from './test-worker.mjs'
import assert from 'node:assert/strict'
for(const [x,y,d] of [['','',20],['press','',25],['press','guard',15],['feint','guard',25],['riposte','press',35],['','riposte',25]]){
 const s={answers:[{ok:true,move:x},{ok:false,move:y}],energy:[2,2],history:[],combo:[8,1],hp:[100,100],mode:'casual'}
 settle(s,1);assert.equal(s.hp[1],100-d);assert.equal(s.energy[0],x?0:2)
}
console.log('PASS 6 move combinations')
