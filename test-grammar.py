from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,traceback
base=Path(__file__).parent.resolve()
public='live' in sys.argv
urls=['https://niksoul1881.github.io/english_for_nik/','https://polevoy-angliyskiy.vocalcress1.chatgpt.site/'] if public else ['http://127.0.0.1:8039/']*2
source=base/'authoring/reader'
units=[x.split('|')for f in sorted(source.glob('foundation-*.txt')) for x in f.read_text('utf8').splitlines()]
transfer=[x.split('|')for x in (source/'transfer.txt').read_text('utf8').splitlines()]
assert len(units)==115 and len(transfer)==80
for rows,start in ((units,7),(transfer,5)):
 for n,r in enumerate(rows,1):
  assert len(r)==start+5 and all(x.strip()for x in r)
  assert r[start].count('___')==1 and r[-3]!=r[-2]
  files=[f'base-{n}-0',f'base-{n}-1'] if start==7 else [f'context-{n}']
  for name in files:assert (base/'app/audio'/f'{name}.mp3').stat().st_size>1000
def run(p,url,width):
 def click(name):
  p.get_by_text(name,exact=True).filter(visible=True).first.click()
 def visit(query):
  p.goto(url+'?v=46&'+query,wait_until='domcontentloaded')
  p.wait_for_selector('#school .answers46' if query.startswith('base=') else '#school .recap46')
 def play():
  a=p.locator('#school .language46 audio').first
  a.evaluate("a=>a.play()")
  p.wait_for_function("document.querySelector('#school .language46 audio').ended")
 visit('base=1')
 print(url,width,p.locator('#school h1').inner_text(),flush=True)
 assert p.locator('#school .explain46 audio').count()==2
 play()
 if 'screen' in sys.argv:p.screenshot(path=str(base.parent/f'course/g46-{width}.png'))
 p.locator('#school .answers46').get_by_text('am',exact=True).click()
 p.wait_for_selector('#school .wrong46')
 p.locator('#school .answers46').get_by_text('is',exact=True).click()
 click('Написать по памяти')
 p.locator('.apply46 textarea').fill('1')
 click('Проверить')
 assert p.locator('.apply46 .wrong46').count()==1
 p.locator('.apply46 textarea').fill('I am at home.')
 click('Проверить')
 p.locator('.apply46 .good46 button').click()
 click('‹ Все темы')
 assert p.locator('#school .recap46 button').count()==115
 if not public:
  p.locator('#school .recap46 button').first.click()
  for lo in range(0,115,10):
   p.evaluate("""([rows,lo])=>{
    const f=s=>document.querySelector('#school '+s)
    const assert=(ok,t)=>{if(!ok)throw Error(t+' at '+(lo+1))}
    for(const row of rows){
     assert(f('h1').textContent===row[1],'title')
     assert(document.documentElement.scrollWidth<=innerWidth+2,'overflow')
     const answer=x=>[...document.querySelectorAll('#school .answers46 button')].find(b=>b.textContent===x).click()
     answer(row[10]);assert(f('.wrong46'),'false');answer(row[9]);assert(f('.good46'),'true')
     f('.answer46 button').click()
     f('.apply46 textarea').value=row[3].replace(/ → /g,' ').replace(/ — /g,' ')
     f('.checkrow46 button').click()
     assert(f('.good46'),'recall')
     f('.answer46 button').click()
     lo++
    }
   }""",[units[lo:lo+10],lo])
  assert p.evaluate("Object.values(JSON.parse(localStorage['field-base46-check'])).filter(Boolean).length")==115
  print('PASS 115 rules, wrong and correct choices, recall and navigation',flush=True)
 visit('level=A2.2')
 p.locator('#school .recap46 button').first.click()
 assert p.locator('#school h1').inner_text()==transfer[20][1]
 play()
 click(transfer[20][7])
 assert p.locator('#school .good46').count()
 if not public:
  for i,name in enumerate(['A1','A2.1','A2.2','B1.1','B1.2','B1.3','B1.4','B2.1']):
   visit('level='+name)
   p.locator('#school .recap46 button').first.click()
   p.evaluate("""rows=>{
    for(const row of rows){
     if(document.querySelector('#school h1').textContent!==row[1])throw Error(row[1])
     if(document.documentElement.scrollWidth>innerWidth+2)throw Error('overflow '+row[1])
     const answer=x=>[...document.querySelectorAll('#school .answers46 button')].find(b=>b.textContent===x).click()
     answer(row[8]);if(!document.querySelector('.wrong46'))throw Error('wrong '+row[1])
     answer(row[7]);document.querySelector('.good46 button').click()
    }
   }""",transfer[i*10:i*10+10])
  print('PASS 8 packs × 10 checks',flush=True)
 for name in ['audio/base-1-0.mp3','audio/context-21.mp3','school.js','school.css']:
  response=p.request.get(url+name+'?v=46')
  assert response.ok and response.body()==(base/'app'/name).read_bytes(),(name,response.status)
 print('PASS direct links and content',width,flush=True)
with sync_playwright() as pw:
 for i,(url,width) in enumerate(zip(urls,[1400,360])):
  b=pw.chromium.launch(channel='msedge' if i else 'chrome',args=['--disable-webgl','--autoplay-policy=no-user-gesture-required'])
  p=b.new_page(viewport=dict(width=width,height=890))
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  try:
   run(p,url,width)
   assert not errors,errors[:2]
  except Exception:
   print(errors[:2],p.locator('body').inner_text()[:350])
   traceback.print_exc(limit=3)
   if 'screen' in sys.argv:p.screenshot(path=str(base.parent/'course/g46-error.png'))
   sys.exit(1)
  finally:b.close()
