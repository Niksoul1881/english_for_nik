"""Inspect fixed-time exchanges on the live renderer with the world-space contact probes."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,sys
source=Path('../app/duel/ui/keep.mjs').read_text('utf8')
source=source.replace('requestAnimationFrame(animate)','').replace("powerPreference:'high-performance'","powerPreference:'high-performance',preserveDrawingBuffer:true")
source+="""
window.allContacts=()=>{
 renderer.render=()=>{}
 const stats=[]
 for(const art of ['thrust','press','bash','feint','riposte','bind'])for(const contact of ['shield','plate','bind'])for(const blue of [true,false])for(let from=0;from<3;from++)for(let variant=0;variant<4;variant++){
  if((contact==='shield'&&!['thrust','press'].includes(art))||((art==='bind')!==(contact==='bind')))continue
  if(art==='bash'&&from!==0)continue
  reading={range:from,choices:['neutral','neutral']}
  const beat={art,from,to:1,contact,variant,blue}
  const spec={round:1,beat,kind:blue?'attack':'hit',impact(){},finish(){}}
  const track=trajectory(spec)
  if(!track.found)throw Error('Missing collision')
  motion={...spec,t:-.03,blue,track}
  animate(last+70)
  const {offset,technique}=arena.dataset
  const k=blue?hero:rival
  if(!Number.isFinite(k.head.rotation.x))throw Error('invalid pose')
  stats.push([Number(offset),blue,from,art,variant,contact])
 }
 return stats.sort((a,b)=>b[0]-a[0])
}
let frame=0
window.shot=(options)=>{
 const {art,contact,variant,reason,from,blue,other}=options
 const label=blue?'attack':'hit'
 const beat={art,contact,variant,reason,from,blue,other,to:1}
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d')
 sheet.width=1170;sheet.height=474
 const draw=k=>ctx.drawImage(canvas,390*(k%3),237*Math.floor(k/3),390,237)
 resetFinish();clock=0;last=0;ready=0;motion=null;pan=0
 reading={range:from,choices:blue?[art,other]:[other,art]}
 camera.aspect=390/237;renderer.setPixelRatio(1);renderer.setSize(520,316,false);camera.updateProjectionMatrix()
 const render=renderer.render.bind(renderer)
 let tick=0
 function snap(t){animate((tick+=t))}
 snap(120);draw(0)
 const contacts=[]
 arena.addEventListener('precontact',()=>contacts.push('pre'),{once:true})
 const spec={kind:label,tech:art,beat,round:2,damage:12,impact(){contacts.push([arena.dataset.offset,arena.dataset.surface,arena.dataset.technique])},finish(){}}
 arena.dispatchEvent(new CustomEvent('exchange',{detail:spec}))
 let cursor=1,landed=false,end=false
 for(let j=0;j<45&&motion;j++){
  const a=motion
  const forward=!a.pre
  const should=forward&&((cursor===1&&a.t>-.49)||(cursor===2&&a.t>-.28)||(cursor===3&&a.t>=-.1)||(cursor===4&&a.t>.14)||(cursor===5&&a.t>.32))
  if(!should)renderer.render=()=>{}
  snap(100)
  renderer.render=render
  if(should&&cursor<6)draw(cursor++)
 }
 return [contacts,sheet.toDataURL('image/png').split(',')[1]]
}
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1440,height=960))
 p.on('pageerror',lambda e: print(e,flush=True))
 p.route('**/keep.mjs*',lambda r:r.fulfill(status=200,content_type='text/javascript',body=source))
 p.goto('http://127.0.0.1:8039/arena/#campaign')
 p.wait_for_function('!!window.shot')
 p.wait_for_timeout(800)
 cases=[('thrust','shield','block','guard'),('feint','plate','flank','guard'),('press','shield','pressure','guard'),('bash','plate','bash','thrust'),('riposte','plate','parry','thrust'),('riposte','plate','evade','press'),('thrust','plate','intercept','press'),('press','plate','crush','riposte'),('bind','bind','bind','bind'),('step','miss','wait','guard')]
 for j,(art,contact,reason,other) in enumerate(cases):
  if len(sys.argv)>1 and str(j) not in sys.argv:continue
  contacts,pixels=p.evaluate('x=>window.shot(x)',dict(art=art,contact=contact,reason=reason,other=other,variant=j%4,blue=j%3!=2,**{"from":0 if j==3 else 1}))
  assert len([x for x in contacts if x!='pre'])==1 and ('pre' in contacts)==(reason in ('parry','evade'))
  print(j,contacts,flush=True)
  Path('../../course/check42-'+str(j)+'.png').write_bytes(base64.b64decode(pixels))
 stats=p.evaluate('window.allContacts()')
 assert len(stats)==176 and stats[0][0]<.045,stats[:5]
 print('reach',len(stats),stats[:6],flush=True)
 b.close()
