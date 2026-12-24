from playwright.sync_api import sync_playwright
from time import time
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=320,height=660),is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(12000)
 p.goto('http://127.0.0.1:8039/arena/')
 def check():
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.locator('body').inner_text()[:100]
  assert not errors,errors
 p.wait_for_selector('#nickname')
 check()
 p.fill('#nickname','W'*10+str(int(time()))[-8:])
 p.tap('#signup button')
 p.wait_for_selector('#mode')
 check()
 for act in ['board','armour','study','cup','recap']:
  p.tap('[data-act='+act+']')
  p.wait_for_selector('[data-act=home]')
  check()
  p.tap('[data-act=home]')
  p.wait_for_selector('#mode')
 p.tap('[data-act=cup]')
 p.tap('[data-act=cupCreate]')
 p.wait_for_selector('#invite')
 check()
 print('PASS 320px touch signup, hall, board, armour, review, cup, archive')
 b.close()
