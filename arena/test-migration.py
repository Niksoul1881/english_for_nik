"""Rehydrate a pre-tactics checkpoint from the published v41 opponent engine."""
from playwright.sync_api import sync_playwright
import subprocess
old=subprocess.check_output(['git','show','c55a14c:app/arena/opponent.mjs'])
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--disable-webgl'])
 p=b.new_page(viewport=dict(width=360,height=780),reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route('**/v41.mjs',lambda r:r.fulfill(status=200,content_type='text/javascript',body=old))
 p.goto('http://127.0.0.1:8039/arena/#campaign')
 p.wait_for_selector('#trail')
 p.click('[data-act=march]')
 p.wait_for_selector('.answers button')
 original=p.evaluate("""async()=>{
  const v=await import('./v41.mjs')
  const s=v.soloGame({level:1,mode:'grammar',tier:0,place:3,untimed:true,player:{crest:0,nick:'Hero'},campaign:true},0)
  for(let n=0;n<2;n++){
   v.playSolo(s,{op:'answer',seq:s.seq,phase:'live',value:s.qs[0].target},s.start+50)
   v.playSolo(s,{op:'next',seq:s.seq},s.start+120)
  }
  const key=Object.keys(localStorage).find(x=>x.startsWith('arenaQuest1.'))
  localStorage[key]=JSON.stringify({book:{},options:{auto:false,mode:'grammar'},suspended:s})
  localStorage.fullAttempts=JSON.stringify([{id:'l01-e01',correct:true}])
  return [s.hp,s.qs[0].prompt]
 }""")
 def resume():
  p.reload()
  p.wait_for_selector('[data-act=march]')
  assert 'ход 3' in p.inner_text('[data-act=march]')
  assert p.input_value('#quest-mode')=='grammar'
  p.click('[data-act=march]')
  p.wait_for_selector('.answers button')
  assert [int(p.get_attribute('#'+x+'-hp','value')) for x in ['player','enemy']]==original[0]
  assert p.inner_text('#panel h2')==original[1]
 resume()
 p.evaluate("localStorage.linkCode='test-other-browser-identity'")
 p.reload()
 p.wait_for_selector('#trail')
 assert 'ход 3' not in p.inner_text('[data-act=march]')
 p.evaluate("localStorage.removeItem('linkCode')")
 resume()
 p.locator('.answers button').first.click()
 p.wait_for_selector('[data-act=next]')
 assert p.evaluate("JSON.parse(localStorage.fullAttempts).length===1")
 assert not errors,errors
 print('PASS v41 turn 3, format, exact question and HP, separate guest/linked records, continue, no course writes')
 b.close()
