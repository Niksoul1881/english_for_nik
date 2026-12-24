from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1420,height=800),device_scale_factor=.6)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto('http://127.0.0.1:8039/arena/')
 p.wait_for_selector('.keep')
 for i in range(8):
  name='place-'+str(i)+'.png' if i else 'yard.png'
  p.evaluate("""async ([i,name])=>{
   const a=document.querySelector('.arena')
   a.dispatchEvent(new CustomEvent('place',{detail:i}))
   const url=getComputedStyle(document.querySelector('.keep')).backgroundImage.split('"')[1]
   if(!url.includes(name))throw Error(url)
   const img=new Image();img.src=url;await img.decode()
  }""",[i,name])
  p.wait_for_timeout(300)
  p.locator('.keep').screenshot(path='../../course/place'+str(i)+'.png')
  print(i,flush=True)
 assert not errors,errors
 b.close()
