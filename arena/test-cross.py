"""Chrome and Edge play one ranked fight and rematch with controlled test profiles."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, sys, time
local='http://127.0.0.1:8039/arena/'
live='live' in sys.argv
motion='motion' in sys.argv
urls=['https://niksoul1881.github.io/english_for_nik/arena/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/'] if live else [local,local]
slug=str(time.time_ns())[-9:]
words=json.loads(Path('../app/units/1.json').read_text('utf8'))['phrases']
pairs={a:b for x in words for a,b in [(x['en'],x['ru']),(x['ru'],x['en'])]}
def correct(prompt):
 if prompt in pairs:return pairs[prompt]
 if prompt.startswith('I ___'):return 'am'
 if prompt.startswith('You ___'):return 'are'
 if prompt.startswith('My name'):return 'is'
 if prompt.startswith('My ___'):return 'name'
 if '___' in prompt:return 'an' if 'analyst' in prompt or 'engineer' in prompt else 'a'
 raise AssertionError('Unknown question')
def press(page,action):
 page.click('[data-act="'+action+'"]')
def study_keys(page):
 return page.evaluate("""() => Object.fromEntries(['fullCoursePoint','fullAttempts','field-review-v1','field-school-v2','field-english-v1'].map(k=>[k,localStorage.getItem(k)]))""")
def exact(page,value):
 b=page.locator('.answers button')
 b.nth(b.all_inner_texts().index(value)).click()
errors=[]
with sync_playwright() as pw:
 browsers=[]
 pages=[]
 original=[]
 for index,channel in enumerate(('chrome','msedge')):
  b=pw.chromium.launch(channel=channel,args=['--enable-unsafe-swiftshader'] if motion else ['--disable-webgl'])
  browsers.append(b)
  p=b.new_page(viewport=dict(width=1220 if not index else 360,height=825),has_touch=bool(index),reduced_motion='no-preference' if motion else 'reduce')
  p.set_default_timeout(21000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('dialog',lambda dialog:dialog.accept())
  p.goto(urls[index]+'?v=42',wait_until='domcontentloaded')
  p.wait_for_selector('#nickname')
  p.evaluate("""i=>{
   localStorage.fullCoursePoint=JSON.stringify({lesson:i?32:17,block:3})
   localStorage.fullAttempts=JSON.stringify([{id:'l01-e01',correct:!!i}])
   localStorage['field-review-v1']=JSON.stringify({cards:{ship:{interval:3+i}},activity:[]})
   localStorage['field-school-v2']=JSON.stringify({version:2,stage:i,tests:[{id:'QA',score:4+i}],sessions:[]})
   localStorage['field-english-v1']=JSON.stringify({done:{test:true},sessions:{},score:{quiz:i+1}})
  }""",index)
  original.append(study_keys(p))
  if index:
   p.goto(invite.replace(urls[0],urls[1]),wait_until='domcontentloaded')
  p.reload(wait_until='domcontentloaded')
  p.fill('#nickname','QA'+slug+str(index))
  p.click('#signup button')
  assert p.input_value('#level')==('32' if index else '17')
  p.fill('#level','1' if index else '3')
  if index:
   press(p,'join')
  else:
   p.select_option('#mode','rank')
   press(p,'create')
   invite=p.input_value('#invite')
   assert len(invite.split('#')[-1])==20
  pages.append(p)
  print('PASS',channel,b.version,'test profile and course point',flush=True)
 a,c=pages
 for p in pages:press(p,'ready')
 for n in range(1,7):
  if n==2:c.reload(wait_until='domcontentloaded')
  for p in pages:p.wait_for_selector('.answers button',timeout=30000)
  for p in pages:assert p.locator('.stances').count()==1
  q=a.inner_text('#panel h2')
  assert q==c.inner_text('#panel h2')
  if n==1:first=q
  value=correct(q)
  wrong=next(x for x in c.locator('.answers button').all_inner_texts() if x!=value)
  if n==1:
   def replay(route):
    req=route.request.post_data_json
    if req.get('op')!='answer':
     route.continue_()
     return
    first=route.fetch().json()
    assert first['sent'] and 'intent' not in first and 'log' not in first
    duplicate=route.fetch().json()
    assert first['hp']==duplicate['hp']==[100,100]
    assert duplicate['seq']==1
    route.abort('connectionreset')
   a.route('**/api/arena',replay)
  exact(a,value)
  if n==1:
   a.wait_for_selector('#toast')
   a.unroute('**/api/arena',replay)
   a.wait_for_function("document.querySelector('#panel').innerText.includes('Ответ принят')")
   assert not c.locator('.result').count()
   print('PASS duplicate answer and dropped response, no leak',flush=True)
  assert not c.locator('.result').count()
  exact(c,wrong)
  if n==6:break
  for p in pages:p.wait_for_selector('[data-act=next]')
  if motion:
   for player in pages:
    assert player.locator('canvas.keep:not(.film)').count()==1
    assert player.get_attribute('.arena','data-surface')=='plate'
    assert float(player.get_attribute('.arena','data-offset'))<.045
   if n==1:print('PASS mirrored WebGL impacts',flush=True)
  assert value in c.inner_text('.result strong')
  assert a.inner_text('#enemy-value')==c.inner_text('#player-value')==str(100-n*20)+' / 100'
  assert a.inner_text('#player-value')==c.inner_text('#enemy-value')=='100 / 100'
  assert 'врагу' in a.inner_text('.dispatch') and 'тебе' in c.inner_text('.dispatch')
  if n==1 and not live:
   press(c,'flag:0')
   c.wait_for_selector('#toast')
   assert 'отправлен' in c.inner_text('#toast')
  for p in pages:press(p,'next')
  if n==5:
   c.fill('#typed',first)
   c.click('#rescue button')
 for i,p in enumerate(pages):
  p.wait_for_selector('[data-act=again]')
  assert ('-16 RP' if i else '+16 RP') in p.inner_text('#panel')
  assert study_keys(p)==original[i]
 print('PASS ranked result on both clients after reconnect and typed save',flush=True)
 for p in pages:press(p,'again')
 for p in pages:p.wait_for_selector('[data-act=ready]')
 assert a.url.split('#')[-1]==c.url.split('#')[-1]!=invite.split('#')[-1]
 for p in pages:press(p,'ready')
 for p in pages:p.wait_for_selector('.answers button')
 press(c,'giveup')
 for i,p in enumerate(pages):
  p.wait_for_selector('[data-act=again]')
  assert '0 RP' in p.inner_text('#panel')
  p.reload(wait_until='domcontentloaded')
  p.wait_for_selector('[data-act=again]')
  press(p,'home')
  p.wait_for_selector('#mode')
  assert ('984 RP' if i else '1016 RP') in p.inner_text('#brand')
  assert study_keys(p)==original[i]
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 print('PASS one shared rematch, persistent RP, study progress unchanged',flush=True)
 press(c,'study')
 c.wait_for_selector('[data-act^="learn:"]')
 assert '6' in c.inner_text('#panel') and 'расписания' in c.inner_text('#panel')
 c.locator('.answers button').first.click()
 c.wait_for_selector('.result, [data-act^="study"]')
 press(a,'recap')
 a.locator('[data-act^="open:"]').nth(1).click()
 press(a,'ghost')
 a.wait_for_selector('.answers button')
 assert a.inner_text('#panel h2')==first
 exact(a,correct(first))
 press(a,'ghostNext')
 a.wait_for_selector('.answers button')
 assert study_keys(a)==original[0] and study_keys(c)==original[1]
 assert not errors,errors
 print('PASS correction queue, ghost from the archive and independent profiles',flush=True)
 for b in browsers:b.close()
