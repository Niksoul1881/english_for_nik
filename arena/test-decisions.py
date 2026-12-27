"""Fork one local practice checkpoint in an isolated browser. No course or network writes."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--disable-webgl'])
 p=b.new_page(viewport=dict(width=360,height=808),reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(20000)
 p.goto('http://127.0.0.1:8039/arena/#campaign')
 p.wait_for_selector('#trail')
 p.click('[data-mode=grammar]');p.uncheck('#flow');p.click('[data-act=march]')
 p.wait_for_selector('.stances')
 original=p.evaluate("""()=>{
  const key=Object.keys(localStorage).find(k=>k.startsWith('arenaQuest1.'))
  return [key,JSON.parse(localStorage[key])]
 }""")
 key,checkpoint=original
 saved=checkpoint['suspended']
 q=saved['qs'][0]
 saved['cpu']['value']=q['target']
 def play(enemy,choice,hp=[100,100],last=False):
  saved['cpu']['move']=enemy
  saved['hp']=hp
  if last:
   saved['seq']=saved['cpu']['seq']=10
  p.evaluate("([key,c])=>localStorage.setItem(key,JSON.stringify(c))",original)
  p.reload(wait_until='domcontentloaded')
  p.click('[data-act=march]')
  p.wait_for_selector('.stances')
  assert p.inner_text('#panel h2')==q['prompt']
  for tab in range(3):
   p.locator('[data-row]').nth(tab).click()
   option=p.locator('[data-art="'+choice+'"]:enabled')
   if option.count():
    option.click()
    break
  assert p.input_value('#move')==choice
  buttons=p.locator('.answers button')
  buttons.nth(buttons.all_inner_texts().index(q['target'])).click()
  p.wait_for_selector('.dispatch')
  values=[int(p.get_attribute('#'+unit+'-hp','value')) for unit in ('player','enemy')]
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print(q['prompt'],q['target'],choice,enemy,values,flush=True)
  return values
 for enemy,action,hp in [('guard','thrust',[100,100]),('guard','feint',[100,79]),('riposte','thrust',[82,100]),('riposte','press',[100,78]),('step','press',[78,100]),('step','thrust',[100,86])]:
  assert play(enemy,action)==hp
 assert play('guard','guard',[100,100],True)==[100,100]
 assert p.inner_text('#banner')=='Ничья'
 assert play('guard','guard',[95,70],True)==[95,70]
 assert p.get_attribute('.arena','data-ending')=='yield'
 assert not errors,errors
 print('PASS 3 pairs using one answer and two point endings')
 b.close()
