"""Exercise the published client in an isolated guest browser, with no writes to the live API."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
live="live" in sys.argv
urls=['https://niksoul1881.github.io/english_for_nik/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/'] if live else ['http://127.0.0.1:8039/']*2
with sync_playwright() as pw:
 for i,(base,width) in enumerate(zip(urls,[1440,360])):
  b=pw.chromium.launch(channel='msedge' if i else 'chrome',args=['--disable-webgl'])
  p=b.new_page(viewport=dict(width=width,height=870),reduced_motion='reduce')
  p.set_default_timeout(16000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  url=base+'arena/?v=45#campaign'
  def click(action):p.click('[data-act="'+action+'"]')
  def check():
   assert not errors,errors
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),p.url
  def wait(selector):
   try:p.wait_for_selector(selector)
   except:
    print(errors,p.inner_text('body')[:470],flush=True);raise
   check()
  def state():return p.evaluate("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('arenaPath1.'))])")
  def jump(step):
   p.evaluate("""step=>{
    const key=Object.keys(localStorage).find(k=>k.startsWith('arenaPath1.'))
    const s=JSON.parse(localStorage[key])
    const level=Math.floor(step/30)+1
    s.paused=null;s.level=level;s.scores={};s.errors={}
    for(let i=(level-1)*30;i<step;i++)s.scores[i]=10
    localStorage[key]=JSON.stringify(s)
   }""",step)
   p.reload(wait_until='domcontentloaded')
   click('takePath')
   wait('.exercise')
  p.goto(url,wait_until='domcontentloaded')
  wait('#route-board')
  assert p.locator('#path-lesson option').count()==70
  p.select_option('#path-lesson','3')
  assert 'Урок 03' in p.inner_text('#round')
  p.wait_for_timeout(450)
  screenshots=Path('../../course')
  if screenshots.is_dir():p.screenshot(path=str(screenshots/f'path45-{width}.png'),full_page=True)
  click('takePath')
  for j in range(10):
   wait('.exercise')
   q=state()['paused']['qs'][0]
   assert q['source']==3 and q['type']=='w'
   click('pick:'+str((q['choices'].index(q['target'])+(j==0))%len(q['choices'])))
   if j<9:
    wait('[data-act=next]')
    if j==0:
     assert p.locator('.bad').count()
     p.reload(wait_until='domcontentloaded')
     wait('#route-board')
     click('takePath')
     wait('[data-act=next]')
     assert len(state()['errors'])==1
    click('next')
  wait('[data-act=continuePath]')
  assert state()['scores']['60']==9
  assert p.locator('[data-act=fix]').count()
  click('continuePath')
  wait('.exercise')
  assert state()['paused']['quest']['step']==61
  jump(69)
  wait('#path-entry')
  assert p.locator('[data-act=listen]').count()
  click('showKey');wait('[data-act=next]')
  assert p.locator('.bad').count()
  click('next');wait('.exercise')
  click('textInstead')
  wait('#path-entry')
  assert not p.locator('[data-act=listen]').count()
  p.fill('#path-entry input',state()['paused']['qs'][0]['target'])
  p.press('#path-entry input','Enter')
  wait('[data-act=next]')
  assert not p.locator('.bad').count()
  jump(2099)
  assert '70' in p.inner_text('h1') and p.locator('.context').count()
  check()
  print('PASS',width,'full ten questions, persisted mistake, continue, audio, typing, lesson 70',flush=True)
  b.close()
