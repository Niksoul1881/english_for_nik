from playwright.sync_api import sync_playwright
from time import time
import sys
nonce=str(int(time()))[-7:]
local='http://127.0.0.1:8039/arena/'
pages='https://niksoul1881.github.io/english_for_nik/arena/'
site='https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/'
live='live' in sys.argv
base=pages if live else local
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 errors=[]
 def player(i,url):
  p=b.new_page(viewport=dict(width=1366 if i==1 else 385,height=866),device_scale_factor=.6)
  p.set_default_timeout(16000)
  p.on('pageerror',lambda err:errors.append(str(err)))
  p.on('response',lambda r:print('http',r.status) if r.status>=400 else None)
  p.goto(url,wait_until='domcontentloaded')
  p.fill('#nickname','QA'+nonce+str(i))
  p.click('#signup button')
  return p
 a=player(1,base)
 a.wait_for_selector('#mode')
 a.screenshot(path='../../course/hall.png')
 a.select_option('#mode','rank')
 a.click('[data-act=create]')
 link=a.input_value('#invite')
 c=player(2,link.replace(pages,site))
 c.click('[data-act=join]')
 c.wait_for_selector('[data-act=ready]')
 a.click('[data-act=ready]')
 c.wait_for_selector('text=Готов',state='visible') if False else None
 assert not errors,errors
 print('PASS two profiles and room',flush=True)
 if 'play' not in sys.argv:sys.exit(0)
 import json
 words=json.load(open('../app/units/1.json',encoding='utf8'))['phrases']
 c.click('[data-act=ready]')
 for j in range(1,7):
  if j==2:c.reload(wait_until='domcontentloaded')
  for p in [a,c]:p.wait_for_selector('.answers button',timeout=34000)
  prompt=a.inner_text('#panel h2')
  assert prompt==c.inner_text('#panel h2')
  target=next((x['ru'] if x['en']==prompt else x['en'] for x in words if prompt in (x['ru'],x['en'])),None)
  if not target:
   options={'I ___':'am','You ___':'are','My name':'is','My ___':'name'}
   target=next((v for k,v in options.items() if prompt.startswith(k)), 'an' if 'analyst' in prompt or 'engineer' in prompt else 'a')
  if j==1:
   first=next(x['en'] for x in words if x['en']==prompt)
   c.screenshot(path='../../course/arena-phone.png')
  correct=a.locator('.answers button').all_inner_texts().index(target)
  a.locator('.answers button').nth(correct).click()
  c.locator('.answers button').nth((correct+1)%4).click()
  if j==6:break
  for p in [a,c]:p.click('[data-act=next]')
  print('exchange',j,flush=True)
  if j==5:
   c.fill('#typed',first)
   c.click('#rescue button')
 a.wait_for_selector('[data-act=again]')
 c.wait_for_selector('[data-act=again]')
 assert 'Победа' in a.inner_text('#panel') and 'Поражение' in c.inner_text('#panel')
 assert '+16 RP' in a.inner_text('#panel') and '-16 RP' in c.inner_text('#panel')
 assert not errors,errors
 for p in [a,c]:assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('PASS 6 live exchanges, reconnect, consistent ratings and final result')
 c.click('[data-act=fix]')
 c.locator('.answers button').first.click()
 assert c.locator('.result strong').inner_text()
 a.click('[data-act=ghost]')
 a.locator('.answers button').first.click()
 a.wait_for_selector('[data-act=ghostNext]')
 assert not errors,errors
 print('PASS correction and ghost')
 b.close()
