// Worker contract test. No network, real credentials or real pupil data.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const src=readFileSync(new URL('./arena/base.txt',import.meta.url),'utf8')
const worker=(await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).default
const rows=new Map()
const env={BUCKET:{
 get:async k=>rows.get(k),
 async put(k,body,options){
  if(options.onlyIf.etagDoesNotMatch==='*'&&rows.has(k))return null
  const obj={body,etag:'1'.repeat(32)}
  rows.set(k,obj)
  return obj
 }
}}
const req=(path,body,rev='new',origin='https://niksoul1881.github.io')=>worker.fetch(new Request('https://example.com/api/'+path,{
 method:body?'PUT':'GET',headers:{Origin:origin,'X-Field-Id':'a'.repeat(64),...(body?{'X-Revision':rev,'Content-Length':body.byteLength}:{})},body
}),env)
const data=crypto.getRandomValues(new Uint8Array(76))
assert.equal((await req('account')).status,404)
assert.equal((await req('account',data.slice(1))).status,400)
assert.equal((await req('account',data)).status,200)
assert.equal((await req('account',data)).status,409)
assert.equal((await req('account',data,'1'.repeat(32))).status,400)
assert.equal((await req('account',null,null,'https://different.example.com')).status,403)
assert.equal((await req('progress')).status,404)
assert.deepEqual(new Uint8Array(await (await req('account')).arrayBuffer()),data)
console.log('PASS account binding, origin, size, duplicate login, distinct journal storage')
