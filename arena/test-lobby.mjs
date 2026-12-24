import {call,advance} from './test-api.mjs'
import assert from 'node:assert/strict'
const {code}=await call(1,'create',{mode:'casual',level:3})
assert.equal((await call(2,'view',{code})).guest,true)
const joins=await Promise.allSettled([2,3].map(n=>call(n,'join',{code})))
assert.equal(joins.filter(r=>r.status==='fulfilled').length,1)
await call(4,'view',{code},403)
assert.equal((await call(1,'ready',{code})).phase,'wait')
assert.equal((await call(1,'home')).board.length,2)
advance(1800001);await call(1,'view',{code},410)
console.log('PASS private invitation, race for last slot, waiting for both, expiry')
