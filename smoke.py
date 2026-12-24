from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import sys
root=Path(__file__).resolve().parent/'app'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=s.serve_forever,daemon=True).start()
live=False
with sync_playwright() as w:
 chrome=Path('C:/Program Files/Google/Chrome/Application/chrome.exe')
 b=w.chromium.launch(executable_path=str(chrome) if chrome.exists() else None,args=['--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':384,'height':685},service_workers='block' if not live else 'allow')
 p.set_default_timeout(12000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 if not live:
  p.route('**/full-course.html*',lambda route:route.abort())
  p.route('**/units/1.json',lambda route:route.abort(),times=1)
 p.goto(f'http://127.0.0.1:{s.server_port}/',wait_until='domcontentloaded')
 p.get_by_text('Начать с уроков',exact=True).click()
 p.get_by_text('Сегодня',exact=True).last.click()
 p.locator('#school button').filter(has_text='Звуки и чтение').first.click()
 f=p.frame_locator('#school iframe')
 if not live:f.get_by_text('Повторить загрузку').click()
 for n in (1,70):
  if n==70:f.locator('#lesson').select_option('69')
  f.locator('main h2').first.wait_for()
  print(n, f.locator('#lesson').input_value(),flush=True)
  assert f.locator('#lesson').input_value()==str(n-1)
  f.locator('#section').select_option('4')
  print(f.locator('article audio').first.evaluate('async a=>{await a.play();return a.currentSrc}'),flush=True)
 assert not errors,errors[:2]
 b.close()
