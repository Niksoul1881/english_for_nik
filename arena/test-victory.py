"""Play real UI rounds, including a failed last chance, in two separate clients."""
from playwright.sync_api import sync_playwright
import json,sys
words=json.load(open('../app/units/1.json',encoding='utf8'))['phrases']
def target(q):
 return next(x['ru'] if x['en']==q else x['en'] for x in words if q in (x['ru'],x['en']))
with sync_playwright() as pw:
 for cpu,base in enumerate(['https://niksoul1881.github.io/english_for_nik/arena/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/']):
  if 'local' in sys.argv:base='http://127.0.0.1:8039/arena/'
  b=pw.chromium.launch(channel='msedge' if cpu else 'chrome',args=['--disable-webgl'] if cpu else ['--enable-unsafe-swiftshader'])
  p=b.new_page(viewport=dict(width=360 if cpu else 1440,height=900))
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(30000)
  p.goto(base+'?v=42#campaign',wait_until='domcontentloaded',timeout=40000)
  p.wait_for_selector('#trail')
  p.wait_for_selector('.keep.film' if cpu else 'canvas.keep:not(.film)')
  def click(action):p.locator('[data-act="'+action+'"]').click()
  p.click('[data-mode="words"]')
  p.uncheck('#flow')
  click('march')
  for j in range(10):
   p.wait_for_selector('.answers button')
   buttons=p.locator('.answers button')
   idx=buttons.all_inner_texts().index(target(p.inner_text('#panel h2')))
   if not cpu:
    p.locator('.stances').wait_for()
    tell=p.inner_text('.fence strong')
    tactic=next((x for prefix,x in [('Прячет','feint'),('Заводит','step'),('Опускает','riposte'),('Держит','press'),('Прижал','step')] if tell.startswith(prefix)),'thrust')
    for tab in [0,1,2]:
     p.locator('[data-row]').nth(tab).click()
     option=p.locator('[data-art="'+tactic+'"]:enabled')
     if option.count():
      option.click()
      break
    if j<3:p.screenshot(path='../../course/guard'+str(j)+'.png')
   buttons.nth((idx+cpu)%4).click()
   p.wait_for_selector('[data-act=next],.spoils')
   if p.locator('.spoils').count():break
   print('HP',p.inner_text('#player-value'),p.inner_text('#enemy-value'),flush=True)
   click('next')
   p.wait_for_selector('.answers, #typed, .spoils')
   if p.locator('#typed').count():
    assert cpu
    p.fill('#typed','incorrect')
    p.click('#rescue button')
    p.wait_for_selector('.spoils')
    break
   if p.locator('.spoils').count():break
  assert p.locator('.spoils').count()
  assert p.get_attribute('.arena','data-fallen')==('player' if cpu else 'enemy')
  assert p.get_attribute('.arena','data-ending')=='knockout'
  assert p.inner_text('#player-value' if cpu else '#enemy-value').startswith('0 /')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not errors,errors
  p.wait_for_timeout(1200)
  p.screenshot(path='../../course/final-fight'+str(cpu)+'.png')
  print('PASS',cpu,base,j+1,p.inner_text('#banner'),flush=True)
  click('again')
  p.wait_for_selector('.answers')
  assert not p.get_attribute('.arena','data-fallen')
  assert p.inner_text('#player-value')=='100 / 100' and p.inner_text('#enemy-value')=='100 / 100'
  b.close()
