from playwright.sync_api import sync_playwright
import sys
urls=['https://niksoul1881.github.io/english_for_nik/arena/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/'] if 'live' in sys.argv else ['http://127.0.0.1:8039/arena/']
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 for url in urls:
  p=b.new_page(viewport=dict(width=360,height=800),reduced_motion='reduce')
  p.set_default_timeout(22000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('response',lambda r:print('http',r.status,r.url,flush=True) if r.status>=400 else None)
  p.goto(url+'?v=38#solo',wait_until='domcontentloaded')
  p.select_option('#mode','sound')
  p.fill('#level','10')
  p.select_option('#place','4')
  p.click('[data-act=download]')
  p.wait_for_function("document.querySelector('#offlineInfo').innerText.match(/Сохранено|не удалось/)", timeout=60000)
  status=p.inner_text('#offlineInfo')
  print(status,url,flush=True)
  assert 'Сохранено' in status,errors
  p.wait_for_function('!!navigator.serviceWorker.controller')
  p.context.set_offline(True)
  p.reload(wait_until='domcontentloaded')
  p.wait_for_selector('#rivals')
  assert p.input_value('#mode')=='sound' and p.input_value('#level')=='10'
  p.click('[data-act=beginSolo]')
  p.click('[data-act=listen]')
  p.locator('.answers button').first.click()
  p.wait_for_selector('.result audio')
  assert p.evaluate("""async()=>{const r=await fetch(document.querySelector('audio').src,{headers:{Range:'bytes=0-63'}});return r.status===206&&(await r.blob()).size===64}""")
  p.reload(wait_until='domcontentloaded')
  p.fill('#level','70')
  p.click('[data-act=beginSolo]')
  p.wait_for_selector('#toast')
  assert 'не скачан' in p.inner_text('#toast')
  p.select_option('#mode','build')
  p.click('[data-act=beginSolo]')
  p.wait_for_selector('#tokens')
  while p.locator('.loose button').count():
   p.locator('.loose button').first.click()
  p.click('#tokens button.primary')
  p.wait_for_selector('.result')
  print('PASS offline reload, audio ranges, missing audio warning and assembly',url,flush=True)
  assert not errors,errors
  p.close()
 b.close()
