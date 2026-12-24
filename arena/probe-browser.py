from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe')
 for url in ['https://polevoy-angliyskiy.vocalcress1.chatgpt.site/arena/','https://niksoul1881.github.io/english_for_nik/']:
  p=b.new_page()
  p.route('https://telegram.org/**',lambda r:r.abort())
  p.on('response',lambda r:print('api',r.status) if '/api/arena' in r.url else None)
  p.on('console',lambda msg:print(msg.text[:170]) if msg.type=='error' else None)
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_timeout(1800)
  print(p.evaluate("""async()=>{try{const key=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');const r=await fetch('https://polevoy-angliyskiy.vocalcress1.chatgpt.site/api/arena',{headers:{authorization:'Bearer '+key,'Content-Type':'application/json'},method:'POST',body:'{"op":"me"}'});return [r.status,(await r.text()).slice(0,120)]}catch(e){return String(e)}}"""))
  p.close()
 b.close()
