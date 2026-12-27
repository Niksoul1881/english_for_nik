"""Check the first lessons in disposable profiles. Never send answers to the server."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
local='http://127.0.0.1:8039/'
urls=['https://niksoul1881.github.io/english_for_nik/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/'] if 'live' in sys.argv else [local]*2
with sync_playwright() as pw:
 for base,width in zip(urls,[1440,360]):
  b=pw.chromium.launch(channel='chrome' if width>400 else 'msedge',args=['--disable-webgl'])
  p=b.new_page(viewport=dict(width=width,height=870),reduced_motion='reduce')
  p.set_default_timeout(14500)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(base+'arena/?v=43#campaign',wait_until='domcontentloaded')
  p.click('[data-mode=words]');p.uncheck('#flow');p.click('[data-act=march]')
  p.wait_for_selector('.answers button')
  key=p.evaluate("Object.keys(localStorage).find(k=>k.startsWith('arenaQuest1.'))")
  assert key
  def pose(n,kind):
   p.evaluate("""async ([key,n,type])=>{
    const engine=await import('./opponent.mjs?v=43')
    const level=Math.floor(n/17)+1
    const s=engine.soloGame({level,mode:type==='s'?'sound':'words',tier:0,place:3,untimed:true,player:{crest:0,nick:'Ты'},campaign:true},0)
    s.qs=[{key:'w'+n,type,word:'old',target:'old',choices:['old']}];s.cpu.value='old'
    const book={}
    for(let i=1;i<level;++i)book[i]={stars:3,xp:150}
    localStorage[key]=JSON.stringify({book,options:{auto:false,mode:s.mode},suspended:s})
   }""",[key,n,kind])
   p.reload(wait_until='domcontentloaded')
   p.click('[data-act=march]');p.wait_for_selector('.answers button')
   assert not p.locator('.fence,.stances,#move,[data-art],.guide').count()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   labels=p.locator('.answers button').all_inner_texts()
   assert len(set(labels))==4 and all(len(l)<=24 for l in labels),labels
   return p.inner_text('.exercise h2'),labels
  def answer(value):
   buttons=p.locator('.answers button')
   buttons.nth(buttons.all_inner_texts().index(value)).click()
   p.wait_for_selector('.result')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   return p.inner_text('.result')
  title,labels=pose(16,'w')
  assert title=='at' and set(labels)=={'@','.','-','_'},(title,labels)
  assert 'адресе почты' in p.inner_text('.instruction')
  assert 'собака' in p.get_attribute('[data-caption="собака"]','aria-label')
  if Path('../../course').is_dir(): p.screenshot(path=f'../../course/at43-{width}.png')
  result=answer('.')
  assert 'точка' in result and 'at — @' in result and 'dot' in result and 'cat@example.com' in result,result
  assert p.locator('.result .bad').count() and int(p.get_attribute('#player-hp','value'))<100
  if Path('../../course').is_dir(): p.screenshot(path=f'../../course/why43-{width}.png')
  title,labels=pose(16,'r')
  assert title=='@' and {'at','dot'}<=set(labels)
  assert 'верно' in answer('at').lower() and int(p.get_attribute('#enemy-hp','value'))<100
  title,labels=pose(15,'s')
  assert 'знак' in title and 'dot' not in p.inner_text('#panel') and 'example.com' not in p.inner_text('#panel')
  p.click('[data-act=listen]')
  assert 'dot — .' in answer('.')
  for n,word,expected in [(10,'vest','майка'),(13,'table','стол'),(18,'am','I ___ Max.'),(101,'at','в точное время')]:
   title,labels=pose(n,'w')
   assert title==word and expected in labels,(n,title,labels)
  assert not errors,errors
  print('PASS',width,'mail symbols, wrong and correct answer, listening, contexts and checkpoints',flush=True)
  b.close()
