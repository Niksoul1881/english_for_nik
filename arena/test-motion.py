from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1390,height=900))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto('http://127.0.0.1:8039/arena/')
 p.wait_for_selector('.keep')
 p.evaluate("document.querySelector('.arena').dispatchEvent(new CustomEvent('kit',{detail:[8,5]}))")
 p.evaluate("document.querySelector('.arena').dispatchEvent(new CustomEvent('honours',{detail:[8,5]}))")
 p.wait_for_timeout(550)
 p.locator('.arena').screenshot(path='../../course/mantle.png')
 for tech in ['guard','press','feint','riposte']:
  print(tech,p.evaluate("""async tech=>{
   const a=document.querySelector('.arena'),{exchange}=await import('../duel/ui/combat.mjs?v=33')
   let n=0
   await exchange(a,{tech,round:2,kind:tech==='guard'?'block':'attack',damage:15,heavy:false,lethal:tech==='riposte'},()=>n++)
   if(n!==1||!a.dataset.reach)throw Error('Missing contact')
   return a.dataset.reach
  }""",tech))
 assert not errors,errors
 b.close()
