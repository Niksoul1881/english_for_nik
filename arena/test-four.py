from playwright.sync_api import sync_playwright
from time import time
import sys
nonce=str(int(time()))[-7:]
pages='https://niksoul1881.github.io/english_for_nik/arena/'
site='https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/'
if 'live' not in sys.argv:pages=site='http://127.0.0.1:8039/arena/'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--disable-webgl','--autoplay-policy=no-user-gesture-required'])
 errors=[]
 def player(i,link):
  p=b.new_page(viewport=dict(width=382,height=810),reduced_motion='reduce')
  p.set_default_timeout(22000)
  p.on('pageerror',lambda err:errors.append(str(err)))
  p.on('response',lambda r:print('http',r.status) if r.status>=400 else None)
  p.add_init_script("window.ap=[];document.addEventListener('DOMContentLoaded',()=>{let orig=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){ap.push(this);return orig.call(this)}})")
  p.goto(link,wait_until='domcontentloaded')
  p.fill('#nickname','FleetQA'+nonce+str(i))
  p.click('#signup button')
  return p
 a=player(0,pages)
 a.select_option('#mode','sound')
 a.select_option('#place','5')
 a.click('[data-act=create]')
 link=a.input_value('#invite')
 c=player(1,link.replace(pages,site))
 c.click('[data-act=join]')
 for p in (a,c):p.click('[data-act=ready]')
 for p in (a,c):
  p.wait_for_selector('[data-act=listen]')
  p.click('[data-act=listen]')
  p.wait_for_function('ap.some(x=>x.duration>0&&x.currentTime>0)')
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  p.locator('.answers button').first.click()
 print('PASS two MP3s and answers',flush=True)
 a.wait_for_selector('[data-act=next]')
 a.on('dialog',lambda d:d.accept())
 a.click('[data-act=giveup]')
 for p in (a,c):p.wait_for_selector('[data-act=again]')
 a.click('[data-act=home]')
 c.click('[data-act=home]')
 c.wait_for_selector('#mode')
 a.click('[data-act=board]')
 a.click('[data-act^=challenge]')
 c.wait_for_selector('#inbox button',timeout=30000)
 print('PASS incoming challenge in open hall')
 a.click('[data-act=leave]')
 a.click('[data-act=home]')
 a.click('[data-act=cup]')
 a.click('[data-act=weekly]')
 link=a.input_value('#invite')
 c.goto(link.replace(pages,site),wait_until='domcontentloaded')
 # If this was a hash-only navigation, reload to simulate a received invitation.
 c.reload(wait_until='domcontentloaded')
 c.click('[data-act^=cupJoin]')
 d=player(2,link)
 d.click('[data-act^=cupJoin]')
 e=player(3,link.replace(pages,site))
 e.click('[data-act^=cupJoin]')
 for p in [a,c,d,e]:
  p.wait_for_selector('[data-act^=open]')
  assert 'Полуфинал 2' in p.inner_text('#panel') or 'ПОЛУФИНАЛ 2' in p.inner_text('#panel')
 assert not errors,errors
 print('PASS tournament bracket for four accounts',flush=True)
 d.click('[data-act^=watch]')
 for p in (a,c):
  p.click('[data-act^=open]')
  p.click('[data-act=ready]')
 for p in (a,c):p.locator('.answers button').first.click()
 d.wait_for_function("document.querySelector('#round').textContent.includes('1 /')")
 assert not d.locator('.answers').count()
 a.wait_for_selector('[data-act=next]')
 a.click('[data-act=giveup]')
 d.wait_for_function("document.querySelector('#banner').textContent.includes('Завершён')")
 assert not errors,errors
 print('PASS private spectator sees round and outcome')
 b.close()
