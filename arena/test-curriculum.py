"""Resume the actual v43 lesson-three question, then play two rematches."""
import subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from lesson_cards import collect
old=subprocess.check_output(['git','show','234fd46:app/arena/opponent.mjs'])
targets={ru:en.rstrip('.?!') for _,en,ru in collect()[2]}
local='http://127.0.0.1:8039/'
urls=['https://niksoul1881.github.io/english_for_nik/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/'] if 'live' in sys.argv else [local]*2
with sync_playwright() as pw:
 for i,(base,width) in enumerate(zip(urls,[1440,360])):
  b=pw.chromium.launch(channel='msedge' if i else 'chrome',args=['--disable-webgl'])
  p=b.new_page(viewport=dict(width=width,height=870),reduced_motion='reduce')
  p.set_default_timeout(15000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.route('**/v43-lesson.mjs',lambda r:r.fulfill(status=200,content_type='text/javascript',body=old))
  p.goto(base+'arena/?v=44#campaign',wait_until='domcontentloaded')
  p.click('[data-mode=build]');p.uncheck('#flow');p.click('[data-act=march]')
  p.wait_for_selector('#tokens')
  assert 'по буквам' in p.inner_text('.instruction')
  key=p.evaluate("""async()=>{
   const v=await import('./v43-lesson.mjs')
   let s
   for(let j=0;j<600;j++){
    s=v.soloGame({level:3,mode:'build',tier:0,place:5,untimed:true,player:{crest:0,nick:'Ты'},campaign:true},0)
    if(s.qs[0].prompt==='Я инженер.')break
   }
   if(s.qs[0].prompt!=='Я инженер.')throw Error('Missing fixture')
   const key=Object.keys(localStorage).find(k=>k.startsWith('arenaQuest1.'))
   const book={1:{stars:3,xp:200},2:{stars:2,xp:155}}
   localStorage[key]=JSON.stringify({book,options:{auto:false,mode:'build'},suspended:s})
   return key
  }""")
  def resume():
   p.reload(wait_until='domcontentloaded')
   assert 'из 30' in p.inner_text('.mode-note')
   assert 'A1 → A2' in p.inner_text('#panel')
   p.wait_for_selector('canvas.keep.film')
   if Path('../../course').is_dir(): p.screenshot(path=f'../../course/topic-menu44-{width}.png',full_page=True)
   p.click('[data-act=march]')
   p.wait_for_selector('.loose button')
   assert 'Бой 03' in p.inner_text('h1') and 'Что я делаю' in p.inner_text('h1')
   return p.inner_text('.exercise h2')
  title=resume()
  assert title in targets and resume()==title
  assert p.evaluate("k=>JSON.parse(localStorage[k]).book[2].xp",key)==155
  seen=set()
  for run in range(3):
   if run:p.click('[data-act=again]')
   for step in range(10):
    p.wait_for_selector('.loose button')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if run==0 and step==0 and Path('../../course').is_dir():
     p.screenshot(path=f'../../course/topic44-{width}.png')
    title=p.inner_text('.exercise h2')
    assert title in targets and title not in seen,(title,seen)
    seen.add(title)
    p.evaluate("""words=>{
     for(const word of words){
      const b=[...document.querySelectorAll('.loose button')].find(x=>x.textContent===word)
      if(!b)throw Error('Missing token '+word)
      b.click()
     }
     document.querySelector('#tokens .primary').click()
    }""",targets[title].split())
    p.wait_for_selector('[data-act=next],.spoils')
    if p.locator('.spoils').count():break
    assert not p.locator('.result .bad').count()
    assert p.inner_text('.result strong')==targets[title]
    p.click('[data-act=next]')
   assert p.locator('.spoils').count()
  p.click('[data-act=advance]')
  p.wait_for_selector('.loose button')
  assert 'Бой 04' in p.inner_text('h1') and p.inner_text('.exercise h2').endswith('?')
  assert not errors,errors
  print('PASS',width,'v43 engineer upgraded, preserved XP,',len(seen),'distinct action phrases, then lesson 4',flush=True)
  b.close()
