from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1390,height=900))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 base='https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/' if 'live' in sys.argv else 'http://127.0.0.1:8039/arena/'
 p.goto(base+'?v=39#campaign')
 p.wait_for_selector('#trail')
 p.wait_for_selector('.keep')
 p.evaluate("document.querySelector('.arena').dispatchEvent(new CustomEvent('kit',{detail:[8,5]}))")
 p.evaluate("document.querySelector('.arena').dispatchEvent(new CustomEvent('honours',{detail:[8,5]}))")
 p.wait_for_timeout(550)
 p.locator('.arena').screenshot(path='../../course/mantle.png')
 for tech,kind in [('guard','block'),('press','attack'),('feint','attack'),('riposte','attack'),('press','counter'),('riposte','hit')]:
  print(tech,kind,p.evaluate("""async ([tech,kind])=>{
   const a=document.querySelector('.arena'),{exchange}=await import('../duel/ui/combat.mjs?v=34')
   delete a.dataset.reach
   let n=0,contact=0,pose=''
   await exchange(a,{tech,round:2,kind,damage:kind==='block'?0:15,heavy:false,lethal:false},()=>{
    n++;contact=Number(a.dataset.reach);pose=a.dataset.pose
   })
   if(n!==1||!(contact>0)||pose!==(['hit','counter'].includes(kind)?'hit':kind)||a.dataset.pose!=='idle')throw Error('Missing contact or incorrect direction')
   return contact
  }""",[tech,kind]),flush=True)
 assert not errors,errors
 b.close()
