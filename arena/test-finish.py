"""Visual regression for both finishers and a points loss. Run from arena."""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pl:
 b=pl.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 for w,base in [(1380,'https://niksoul1881.github.io/english_for_nik/arena/'),(365,'https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/')]:
  p=b.new_page(viewport=dict(width=w,height=880))
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((base if 'live' in sys.argv else 'http://127.0.0.1:8039/arena/')+'?v=42#campaign',wait_until='domcontentloaded')
  p.wait_for_selector('#quest-mode',state='attached')
  p.wait_for_selector('.keep')
  p.wait_for_timeout(450)
  def shot(name):
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
   if 'shots' in sys.argv:p.screenshot(path='../../course/'+name+str(w)+'.png')
  shot('road')
  for mode in ('grammar','build','words','sound','casual'):
   p.click('[data-mode="'+mode+'"]')
   assert p.locator('#quest-mode').input_value()==mode
  for i,kind in enumerate(['attack','counter','yield']):
   r=p.evaluate("""async kind=>{
    const a=document.querySelector('.arena'),{exchange}=await import('../duel/ui/combat.mjs?v=42')
    a.dispatchEvent(new CustomEvent('rival',{detail:0}))
    a.dispatchEvent(new CustomEvent('kit',{detail:[6,5]}))
    if(kind==='yield'){
      a.dataset.fallen='enemy';a.dataset.ending='yield'
      a.dispatchEvent(new CustomEvent('victor',{detail:true}))
      return 'yield'
    }
    let n=0
    await exchange(a,{round:kind==='attack'?5:6,kind,damage:20,heavy:true,lethal:true},()=>n++)
    return [n,a.dataset.pose,a.dataset.reach,a.dataset.fallen]
   }""",kind)
   print(w,kind,r,errors,flush=True)
   if kind!='yield':assert r[0]==1 and r[1]=='fallen' and r[3]==('enemy' if kind=='attack' else 'player')
   p.wait_for_timeout(1800 if kind=='yield' else 500)
   shot(kind)
   assert not errors,errors
  p.close()
 b.close()
