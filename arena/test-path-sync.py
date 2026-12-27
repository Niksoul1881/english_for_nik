"""Two local course profiles. Exercise sync, attempt persistence and offline audio."""
from playwright.sync_api import sync_playwright
import uuid
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--disable-webgl','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 url='http://127.0.0.1:8039/arena/?v=45#campaign'
 errors=[]
 def begin(key):
  p=b.new_page(viewport=dict(width=390,height=820),reduced_motion='reduce')
  p.set_default_timeout(20000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.add_init_script('localStorage.linkCode="'+key+'"')
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function("document.querySelector('.path-sync')?.innerText.includes('синхронизированы')")
  return p
 def click(act):p.click('[data-act="'+act+'"]')
 def read():return p.evaluate("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('arenaPath1.'))])")
 key=uuid.uuid4().hex
 p=begin(key)
 p.select_option('#path-lesson','3')
 p.click('#route-mobile details summary')
 click('download')
 p.wait_for_function("document.querySelector('#offlineInfo').innerText.match(/Сохранено|не удалось/)",timeout=70000)
 assert 'Сохранено' in p.inner_text('#offlineInfo')
 p.wait_for_function('!!navigator.serviceWorker.controller')
 p.context.set_offline(True)
 p.reload(wait_until='domcontentloaded')
 p.wait_for_selector('#route-board')
 assert p.evaluate("""async()=>{const r=await fetch('../audio/03-example-03.mp3',{headers:{Range:'bytes=0-63'}});return r.status===206&&(await r.blob()).size===64}""")
 click('takePath')
 for i in range(10):
  p.wait_for_selector('.answers')
  q=read()['paused']['qs'][0]
  click('pick:'+str(q['choices'].index(q['target'])))
  if i<9:click('next')
 p.wait_for_selector('[data-act=continuePath]')
 assert read()['pending']=={'60':10}
 p.context.set_offline(False)
 p.wait_for_function("!Object.keys(JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('arenaPath1.'))]).pending).length")
 print('PASS offline download, range request, ten answers, reconnect',flush=True)
 a=p
 p=begin(key)
 assert read()['scores']=={'60':10}
 assert p.input_value('#path-lesson')=='3'
 assert 'Бой 2 из 6' in p.text_content('.next-bout')
 p=begin(uuid.uuid4().hex)
 assert read()['scores']=={}
 print('PASS new browser same account, independent second account',flush=True)
 assert not errors,errors
 b.close()
