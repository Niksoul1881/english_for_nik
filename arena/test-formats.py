from playwright.sync_api import sync_playwright
from time import time
import sys
nonce=str(int(time()))[-8:]
live='live' in sys.argv
base='https://niksoul1881.github.io/english_for_nik/arena/' if live else 'http://127.0.0.1:8039/arena/'
site='https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/' if live else base
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--disable-webgl','--autoplay-policy=no-user-gesture-required'])
 errors=[]
 def player(i,url):
  p=b.new_page(viewport=dict(width=375,height=845),reduced_motion='reduce')
  p.set_default_timeout(25000)
  p.on('pageerror',lambda err:errors.append(str(err)))
  p.on('dialog',lambda d:d.accept())
  p.add_init_script("window.ap=[];let orig=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){ap.push(this);return orig.call(this)}")
  p.goto(url,wait_until='domcontentloaded')
  p.fill('#nickname','Cast'+nonce+str(i))
  p.click('#signup button')
  return p
 a=player(0,base)
 for mode in ('build','phonetics'):
  a.click('[data-mode="'+mode+'"]')
  assert a.input_value('#mode')==mode
  a.fill('#level','45')
  a.click('[data-act=create]')
  link=a.input_value('#invite').replace(base,site)
  if mode=='build':c=player(1,link)
  else:
   c.goto(link,wait_until='domcontentloaded')
   c.reload(wait_until='domcontentloaded')
  c.click('[data-act=join]')
  for p in (a,c):p.click('[data-act=ready]')
  for p in (a,c):
   if mode=='build':
    p.wait_for_selector('#tokens')
    p.evaluate("""()=>{const q=s=>document.querySelector(s)
     q('.loose button').click()
     q('.chosen').click()
     if(q('.chosen')||!q('#tokens .primary').disabled)throw Error('undo')
     while(q('.loose button'))q('.loose button').click()
     q('#tokens .primary').click()
    }""")
   else:
    p.wait_for_selector('[data-act=listen]')
    p.wait_for_function('ap.some(x=>x.duration>0&&x.currentTime>0)')
    p.locator('.answers button').first.click()
  for p in (a,c):
   p.wait_for_selector('.result strong')
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  a.click('[data-act=giveup]')
  for p in (a,c):
   p.wait_for_selector('[data-act=again]')
  if mode=='build':
   assert a.locator('[data-act=fix]').count(),a.inner_text('#panel')[:230]
   a.click('[data-act=fix]')
   a.wait_for_selector('#tokens')
   c.click('[data-act=ghost]')
   c.wait_for_selector('#tokens')
  for p in (a,c):p.click('[data-act=home]')
  print('PASS',mode,flush=True)
 a.click('[data-act=study]')
 a.wait_for_selector('[data-act^=learn]')
 assert not errors,errors
 print('PASS D1 review after new formats',flush=True)
 b.close()
