"""Bake transparent fight frames from our WebGL rig. Run from arena with local.mjs --serve."""
import base64,json
from pathlib import Path
from playwright.sync_api import sync_playwright
ui=Path('../app/duel/ui')
folder=ui/'motions'
folder.mkdir(exist_ok=True)
source=(ui/'keep.mjs').read_text('utf8')
source=source.replace(' requestAnimationFrame(animate)','').replace('requestAnimationFrame(animate)','').replace("powerPreference:'high-performance'","powerPreference:'high-performance',preserveDrawingBuffer:true")
source+="""
window.film=(kind,style,ko)=>{
 resetFinish();motion=null;enterAt=-10;last=0;clock=0;pan=0
 camera.aspect=1.75
 renderer.setPixelRatio(1);renderer.setSize(672,384,false)
 camera.updateProjectionMatrix()
 dress[0](5);dress[1](6)
 hero.team.color.set(0x14566d);rival.team.color.set(0x8c241a)
 hero.cloth.material.color.copy(hero.team.color);rival.cloth.material.color.copy(rival.team.color)
 const pov=kind==='attack'
 const size=kind==='rest'?12:kind==='yield'?1:ko?48:30
 const sheet=document.createElement('canvas')
 sheet.width=672*(size===1?1:6);sheet.height=384*Math.ceil(size/6)
 const draw=sheet.getContext('2d')
 let hit=0,frame=0
 arena.dataset.ending=ko?'knockout':'yield'
 if(kind==='yield'){victory(style===0);ready=-3}
 else if(kind!=='rest'){
  motion={kind,t:-.54,style,lethal:ko,heavy:ko,landed:false,impact(){hit=frame;if(ko)victory(pov)},finish(){}}
 }
 for(frame=0;frame<size;frame++){
  animate((frame+1)*(ko?70:kind==='rest'?100:50))
  draw.drawImage(canvas,672*(frame%6),384*Math.floor(frame/6))
 }
 return {hit,size,pixels:sheet.toDataURL('image/webp',.9).split(',')[1]}
}
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1360,height=920))
 p.on('pageerror',lambda e: print(str(e),flush=True))
 p.route('**/keep.mjs*',lambda r:r.fulfill(status=200,content_type='text/javascript',body=source))
 p.goto('http://127.0.0.1:8039/arena/?v=41#campaign')
 p.wait_for_function('!!window.film')
 p.wait_for_timeout(800)
 meta={}
 for key,kind,style,ko in [('rest','rest',0,False),('defend','block',0,False)]+[(s+str(i),op,i,False) for i in range(4) for s,op in [('blue','attack'),('red','hit')]]+[('win','attack',1,True),('loss','hit',0,True),('bow0','yield',0,False),('bow1','yield',1,False)]:
  r=p.evaluate('args=>window.film(...args)',[kind,style,ko])
  data=base64.b64decode(r.pop('pixels'))
  assert data[:4]==b'RIFF' and data[8:12]==b'WEBP',key
  (folder/(key+'.webp')).write_bytes(data)
  meta[key]=r
  print(key,r,len(data),flush=True)
 b.close()
