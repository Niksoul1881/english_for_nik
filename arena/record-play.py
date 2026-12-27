"""Record the actual solo UI at fixed frame intervals on software WebGL.
Only the render clock and animation watchdog are controlled during capture."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,subprocess,sys
root=Path('../../course')
ui=Path('../app/duel/ui')
words=json.loads(Path('../app/units/1.json').read_text('utf8'))['phrases']
pairs={a:b for x in words for a,b in [(x['en'],x['ru']),(x['ru'],x['en'])]}
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 for width in ([360] if 'phone' in sys.argv else [1440]):
  p=b.new_page(viewport=dict(width=width,height=900))
  p.set_default_timeout(30000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.add_init_script('let seed=446;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)')
  src=(ui/'keep.mjs').read_text('utf8').replace('requestAnimationFrame(animate)','')
  src+=""";window.frame42=dt=>{animate(last+dt);return [motion?.t??null,!!motion?.pre,arena.dataset.surface,arena.dataset.offset,arena.dataset.pose]}"""
  p.route('**/keep.mjs*',lambda r:r.fulfill(status=200,content_type='text/javascript',body=src))
  src2=(ui/'combat.mjs').read_text('utf8').replace('lethal?8500:6500','180000')
  p.route('**/combat.mjs*',lambda r:r.fulfill(status=200,content_type='text/javascript',body=src2))
  p.goto('http://127.0.0.1:8039/arena/#campaign')
  p.wait_for_function('!!window.frame42')
  p.click('[data-mode=words]')
  p.uncheck('#flow');p.click('[data-act=march]')
  video=width==1440
  if video:
   film=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-c:v','libx264','-preset','veryfast','-threads','3','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(root/'arena42.mp4')],stdin=subprocess.PIPE)
  def frame(repeat=1):
   if video:
    data=p.screenshot(type='jpeg',quality=93)
    for _ in range(repeat):film.stdin.write(data)
  def button(a):p.click('[data-act="'+a+'"]')
  def photo(n):
   p.screenshot(path=root/('shot%d-%s.png'%(width,n)))
  def tick():return p.evaluate('window.frame42(1000/24)')
  for turn in range(10):
   p.wait_for_selector('.answers button')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   read=p.inner_text('.fence strong')
   act=next((x for pre,x in [('Прячет','feint'),('Заводит','step'),('Опускает','riposte'),('Держит','press'),('Прижал','step')] if read.startswith(pre)),'thrust')
   if turn<=1:act='press'
   if turn==3:act='guard'
   if turn==4:act='feint'
   if turn==2:act='thrust'
   for tab in range(3):
    p.locator('[data-row]').nth(tab).click()
    option=p.locator('[data-art="'+act+'"]:enabled')
    if option.count():option.click();break
   buttons=p.locator('.answers button')
   idx=buttons.all_inner_texts().index(pairs[p.inner_text('#panel h2')])
   if turn==0:
    p.evaluate("""() => {window.tagStart=0;document.querySelector('.arena').addEventListener('contact',()=>{
      window.tagStart=performance.now()
      for(const a of document.getAnimations())if(a.effect.target.classList.contains('hit-number'))a.pause()
    })}""")
   p.mouse.move(7,7)
   tick();frame(18)
   buttons.nth(idx).click()
   p.wait_for_function("document.querySelector('.arena').dataset.pose==='windup'")
   shots=set()
   for _ in range(146):
    t,pre,surface,offset,pose=tick()
    if t is not None and t>=0:p.evaluate("""t=>{for(const a of document.getAnimations())if(a.effect.target.classList.contains('hit-number'))a.currentTime=125+t*1000}""",t)
    if not pre and t is not None:
     for step,gate in [('wind',-.39),('contact',0),('reaction',.26)]:
      if t>=gate and step not in shots:
       photo(str(turn)+'-'+step);shots.add(step)
    frame()
    if t is None:break
   p.wait_for_selector('[data-act=next],.spoils')
   tick();frame(24)
   print(width,turn,act,surface,offset,p.inner_text('.dispatch')[:98],p.inner_text('#enemy-value'),flush=True)
   if p.locator('.spoils').count():break
   button('next')
  photo('final')
  frame(24)
  if video:
   film.stdin.close()
   assert film.wait()==0
  assert p.locator('.spoils').count() and not errors,errors
  p.close()
 b.close()
