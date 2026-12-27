from playwright.sync_api import sync_playwright
import sys,json
words=json.load(open('../app/units/1.json',encoding='utf8'))['phrases']
def target(q):
 return next(x['ru'] if x['en']==q else x['en'] for x in words if q in (x['ru'],x['en']))
pages='https://niksoul1881.github.io/english_for_nik/arena/'
site='https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/'
local='http://127.0.0.1:8039/arena/'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 for i,base in enumerate([pages,site] if 'live' in sys.argv else [local,local]):
  p=b.new_page(viewport=dict(width=360 if i else 1440,height=840 if i else 980),reduced_motion='reduce')
  p.set_default_timeout(22000)
  errors=[];calls=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/api/arena',lambda r:(calls.append(r.request.url),r.abort()))
  def click(action):p.click('[data-act="'+action+'"]')
  def check():
   assert not errors,errors
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  def reply(right=True):
   p.wait_for_selector('.answers button')
   buttons=p.locator('.answers button')
   idx=buttons.all_inner_texts().index(target(p.inner_text('#panel h2')))
   read=p.inner_text('.fence strong')
   action=next((x for prefix,x in [('Прячет','feint'),('Заводит','step'),('Опускает','riposte'),('Держит','feint'),('Прижал','step')] if read.startswith(prefix)),'thrust')
   for k in (0,1,2):
    p.locator('[data-row]').nth(k).click()
    option=p.locator('[data-art="'+action+'"]:enabled')
    if option.count():
     option.click()
     break
   buttons.nth((idx+(0 if right else 1))%4).click()
  p.goto(base+'?v=39#campaign',wait_until='domcontentloaded')
  p.wait_for_selector('#trail')
  assert p.locator('#trail button:disabled').count()==4
  p.wait_for_timeout(900)
  p.screenshot(path='../../course/quest'+str(i)+'.png',full_page=True)
  check()
  p.uncheck('#speech')
  click('march')
  reply()
  p.wait_for_selector('.read-more')
  p.wait_for_selector('.answers button')
  assert '2 / 10' in p.inner_text('#round')
  reply()
  p.wait_for_selector('.answers button')
  question=p.inner_text('#panel h2')
  hp=p.inner_text('.vitals')
  p.reload(wait_until='domcontentloaded')
  assert 'ход 3' in p.inner_text('[data-act=march]')
  click('march')
  p.wait_for_selector('.answers')
  assert p.inner_text('#panel h2')==question and hp==p.inner_text('.vitals')
  click('suspend')
  p.uncheck('#flow')
  click('march')
  p.wait_for_selector('.stances')
  for j in range(8):
   reply()
   p.wait_for_selector('[data-act=next],.spoils')
   if p.locator('.spoils').count():break
   click('next')
   p.wait_for_selector('.answers button,.spoils')
   if p.locator('.spoils').count():break
  assert 'XP' in p.inner_text('.spoils')
  assert 'Кольчуга' in p.inner_text('.spoils')
  check()
  p.screenshot(path='../../course/reward'+str(i)+'.png',full_page=True)
  click('advance')
  p.wait_for_selector('.answers button')
  assert 'Бой 02' in p.inner_text('h1')
  click('suspend')
  p.wait_for_selector('[data-act=giveUpJourney]')
  assert '1 / 70' in p.inner_text('#brand')
  p.once('dialog',lambda d:d.accept())
  click('giveUpJourney')
  p.wait_for_selector('#speech')
  click('stage:1')
  p.check('#flow')
  click('march')
  reply(False)
  p.wait_for_selector('.result .bad')
  p.wait_for_timeout(3100)
  assert p.locator('.result .bad').count()==1
  assert not calls,calls
  check()
  print('PASS 3rd turn reload, save & exit, auto, error hold, XP, gear, next battle, replay',base,i,flush=True)
  p.close()
 b.close()
