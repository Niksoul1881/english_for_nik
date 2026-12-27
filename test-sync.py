"""Course account round trip. Default local run uses an isolated conditional object store."""
from playwright.sync_api import sync_playwright
from secrets import token_hex
import sys
import re
live='live' in sys.argv
urls=['https://niksoul1881.github.io/english_for_nik/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/'] if live else ['http://127.0.0.1:8039/']*2
login='qa_'+token_hex(8)
password=token_hex(16)
vault={}
errors=[]
def api(route):
 r=route.request
 k=(r.url.split('/')[-1],r.headers['x-field-id'])
 if r.method=='PUT':
  rev=r.headers['x-revision']
  if rev!=vault.get(k,('new',))[0]:return route.fulfill(status=409)
  vault[k]=(token_hex(16),r.post_data_buffer)
 if k not in vault:return route.fulfill(status=404)
 rev,buf=vault[k]
 route.fulfill(body=buf,headers={'x-revision':rev,'content-type':'application/octet-stream'})

def page(b,i):
 p=b.new_page(viewport=dict(width=[1360,360][i],height=880),service_workers='block')
 p.set_default_timeout(60000 if live else 11000)
 p.on('pageerror',lambda e: errors.append(str(e)))
 if not live:p.route('**/api/*',api)
 p.route('https://telegram.org/**',lambda r:r.abort())
 p.on('response',lambda r:print(i,r.request.method,r.url.split('/')[-1],r.status,flush=True) if '/api/' in r.url and r.status>=400 and r.status!=404 else None)
 p.goto(urls[i]+'?account=1&v=48',wait_until='domcontentloaded')
 p.wait_for_selector('#username')
 assert p.locator('script[src*="pair.js?v=48"]').count()
 return p
def authenticate(p,create=False):
 if create:p.click('#register')
 p.fill('#username',login)
 p.fill('#password',password)
 if create:p.fill('#repeat',password)
 p.click('#submit-account')
 p.wait_for_function('localStorage.accountLogin && document.querySelector("#resume48")')
 assert p.evaluate('localStorage.accountLogin')==login
def resume(p):
 p.click('#resume48')
 return p.wait_for_selector('iframe[title="Урок"]').content_frame()
def refresh(p,condition):
 p.click('#account-open')
 p.wait_for_selector('#now')
 p.click('#now')
 p.wait_for_function(condition)
def flush(p):
 p.wait_for_timeout(850)
 p.click('#account-open')
 p.wait_for_selector('#now')
 p.click('#now')
 p.wait_for_function('document.querySelector("#pair-status").textContent.includes("Синхронизировано")')
def test(a,b):
 # A learner who started offline, before creating an account.
 a.evaluate("""()=>{
  localStorage.fullCoursePoint=JSON.stringify({lesson:2,block:2})
  localStorage['field-path47-2-2']=JSON.stringify({at:1,results:{'base-1':true},draft:'device-only'})
  localStorage['field-base46-check']=JSON.stringify({4:true,5:false})
  localStorage['field-base46-point']='5'
  localStorage['field-guided46-1']=JSON.stringify({2:true})
  localStorage['field-note-2']='private'
  localStorage['answer:l02-e09']='private'
 }""")
 authenticate(a,True)
 authenticate(b)
 assert b.evaluate("""()=>{
  const state=JSON.parse(localStorage['field-path47-2-2'])
  return state.at===1&&state.results['base-1']&&!state.draft&&!localStorage['field-note-2']&&!localStorage['answer:l02-e09']&&
    JSON.parse(localStorage['field-base46-check'])[5]===false&&JSON.parse(localStorage['field-guided46-1'])[2]===true&&localStorage['field-base46-point']==='5'
 }""")
 print('PASS registration and login, legacy position, review, local-only drafts',flush=True)
 f=resume(b)
 f.wait_for_selector('[data-step="base-2"]')
 f.locator('.pair46 button').filter(has_text=re.compile('^Is$')).click()
 f.locator('[data-do=continue]').click()
 f.wait_for_selector('[data-step="base-65"]')
 flush(b)
 refresh(a,"JSON.parse(localStorage['field-path47-2-2']).at===2")
 assert a.evaluate("!JSON.parse(localStorage['field-path47-2-2']).draft")
 f=resume(a)
 f.wait_for_selector('[data-step="base-65"]')
 f.locator('#section').select_option('3')
 f.locator('[data-do=next]').click()
 f.wait_for_selector('.answer47')
 flush(a)
 refresh(b,"JSON.parse(localStorage['field-path47-2-3']||'{}').at===1 && JSON.parse(localStorage.fullCoursePoint).block===3")
 f=resume(b)
 f.wait_for_selector('.answer47')
 print('PASS progress in both directions, step and chapter',flush=True)
 f.locator('#section').select_option('5')
 f.wait_for_selector('[data-step=context-1]')
 f.locator('.skip47').click()
 f.wait_for_selector('form')
 f.evaluate("""()=>{
  const {type,keys,choices}=plan46(data[1],data[1].exercises[8],5,0)
  if(type==='pick')[...M.querySelectorAll('.radio46 button')].find(x=>match46(keys,x.textContent)).click()
  else if(type==='type'){const t=M.querySelector('form textarea');t.value=keys[0];t.dispatchEvent(new Event('input'))}
  else throw Error(type)
  M.querySelector('form').requestSubmit()
 }""")
 f.wait_for_selector('.notice.good')
 f.locator('[data-go="3"]').click()
 flush(b)
 refresh(a,"JSON.parse(localStorage['field-quiz46-2-5']||'{}').at===3 && JSON.parse(localStorage.fullCoursePoint).block===5")
 f=resume(a)
 f.wait_for_selector('[data-go="3"][aria-current="step"]')
 assert f.locator('[data-go="0"].right').count()
 assert a.evaluate("localStorage['field-note-2']==='private'")
 print('PASS quiz number, grade and saved attempt, local note retained',flush=True)
 assert not errors,errors[:2]
with sync_playwright() as pw:
 br=pw.chromium.launch(channel='chrome',args=['--disable-webgl'])
 a=page(br,0)
 b=page(br,1)
 try:test(a,b)
 except Exception:
  for p in (a,b):
   if p.locator('#pair-status').count():print(p.locator('#pair-status').inner_text()[:100])
  print(errors[:2]);raise
 finally:br.close()
