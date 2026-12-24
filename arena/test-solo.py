from playwright.sync_api import sync_playwright
import sys,json,time
remote=['https://niksoul1881.github.io/english_for_nik/arena/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/']
local='http://127.0.0.1:8039/arena/'
words=json.load(open('../app/units/1.json',encoding='utf8'))['phrases']
def target(q):
 return next(x['ru'] if x['en']==q else x['en'] for x in words if q in (x['ru'],x['en']))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 for i,url in enumerate(remote if 'live' in sys.argv else [local,local]):
  p=b.new_page(viewport=dict(width=390 if i else 1440,height=850 if i else 940),device_scale_factor=1,reduced_motion='reduce' if i or 'fast' in sys.argv else 'no-preference')
  p.set_default_timeout(18000)
  errors=[];calls=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/api/arena',lambda r:(calls.append(r.request.url),r.abort()))
  p.goto(url+'?v=38#solo',wait_until='domcontentloaded')
  p.wait_for_selector('#rivals button')
  assert p.locator('#rivals button').count()==4
  assert p.locator('#mode option').count()==6 and p.locator('#place option').count()==8
  p.click('[data-act="rival:3"]')
  p.select_option('#mode','words')
  p.select_option('#place','3')
  p.fill('#level','1')
  p.wait_for_timeout(1500)
  p.screenshot(path='../../course/npc'+str(i)+'.png',full_page=True)
  def width():
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.evaluate('[document.documentElement.scrollWidth,innerWidth]')
  width()
  p.click('[data-act=beginSolo]')
  p.wait_for_selector('.answers button')
  assert 'Эдмунд' in p.inner_text('.vitals')
  for j in range(10):
   buttons=p.locator('.answers button')
   buttons.first.wait_for()
   choices=buttons.all_inner_texts()
   answer=target(p.inner_text('#panel h2'))
   buttons.nth((choices.index(answer)+1)%4).click()
   p.wait_for_selector('.result')
   assert answer in p.inner_text('#panel')
   if j==0:
    width()
    p.screenshot(path='../../course/npc-play'+str(i)+'.png',full_page=True)
   if p.locator('[data-act=again]').count():break
   p.click('[data-act=next]')
   p.wait_for_selector('.answers button,#typed')
   if p.locator('#typed').count():
    p.fill('#typed','incorrect')
    p.click('#rescue button')
    break
  p.wait_for_selector('[data-act=again]')
  assert int(p.get_attribute('#player-hp','value'))<100
  assert p.locator('[data-act=ghost],[data-act=study]').count()==0
  p.click('[data-act=fix]')
  while not p.locator('[data-act=again]').count():
   opts=p.locator('.answers button')
   opts.nth(opts.all_inner_texts().index(target(p.inner_text('#panel h2')))).click()
   p.click('[data-act=revise]')
  p.click('[data-act=again]')
  p.wait_for_selector('.answers button')
  p.once('dialog',lambda d:d.accept())
  p.click('[data-act=giveup]')
  p.click('[data-act=solo]')
  assert 'из 2' in p.inner_text('#score')
  p.reload(wait_until='domcontentloaded')
  assert 'из 2' in p.inner_text('#score')
  assert p.input_value('#mode')=='words' and p.input_value('#place')=='3'
  p.fill('#level','70')
  p.select_option('#mode','sound')
  p.select_option('#pace','timed')
  p.click('[data-act=beginSolo]')
  p.wait_for_selector('[data-act=listen]')
  p.click('[data-act=listen]')
  assert not p.locator('.result').count()
  p.locator('.answers button').first.click()
  p.wait_for_selector('.result audio')
  assert p.evaluate("""async()=>{const r=await fetch(document.querySelector('audio').src);return r.ok&&(await r.blob()).size>500}""")
  assert not calls and not errors,(calls,errors)
  print('PASS CPU only, full battle, corrections, replay, local record, lesson 70 audio, no API',url,i,flush=True)
  if i:
   p.goto(url+'?v=38',wait_until='domcontentloaded')
   p.click('[data-act=solo]')
   p.wait_for_selector('#rivals')
   print('PASS API down -> CPU',flush=True)
  p.close()
 b.close()
