"""Start from real ninth-turn checkpoints. Test voluntary writing and private speech."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--disable-webgl','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport=dict(width=360,height=800),reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.set_default_timeout(12000)
 p.goto('http://127.0.0.1:8039/arena/?v=45#campaign',wait_until='domcontentloaded')
 p.select_option('#path-lesson','3')
 for step in (65,71,77,83,89):
  p.evaluate("""async step=>{
   const e=await import('./opponent.mjs?v=45')
   const key=Object.keys(localStorage).find(k=>k.startsWith('arenaPath1.'))
   const state=JSON.parse(localStorage[key])
   const game=e.courseFight({player:{nick:'Test',crest:0},code:'test',state,step},0)
   for(let i=1;i<=9;i++){
    e.playSolo(game,{op:'answer',value:game.qs[0].target,phase:'live',seq:i},game.start+600)
    if(i<9)e.playSolo(game,{op:'next',seq:i},game.start+1500)
   }
   state.paused=game
   localStorage[key]=JSON.stringify(state)
  }""",step)
  p.reload(wait_until='domcontentloaded')
  p.click('[data-act=takePath]')
  p.click('[data-act=next]')
  p.wait_for_selector('.exercise')
  q=p.evaluate("JSON.parse(localStorage[Object.keys(localStorage).find(k=>k.startsWith('arenaPath1.'))]).paused.qs[0]")
  if q['type']=='input':
   p.fill('#path-entry input',q['target'])
   p.press('#path-entry input','Enter')
  elif q['type']=='b':
   for word in q['target'].split(' '):p.locator('.loose').get_by_text(word,exact=True).first.click()
   p.click('#tokens .primary')
  else:p.click('[data-act="pick:'+str(q['choices'].index(q['target']))+'"]')
  p.wait_for_selector('.path-task')
  if step in (65,77):
   p.fill('.path-task textarea','Test draft')
  else:
   p.click('[data-act=recordPractice]')
   p.wait_for_timeout(620)
   p.click('[data-act=recordPractice]')
   p.wait_for_selector('#path-voice audio')
   assert p.locator('#path-voice audio').get_attribute('src').startswith('blob:')
  p.click('.path-task summary')
  if step!=89:
   p.wait_for_selector('.path-task details audio')
   assert '03-model-' in p.locator('.path-task details audio').get_attribute('src')
  assert not errors,errors
  p.click('[data-act=route]')
  p.wait_for_selector('#route-board')
  assert not p.locator('#path-voice').count()
  print('PASS output',step,flush=True)
 assert p.input_value('#path-lesson')=='4'
 b.close()
