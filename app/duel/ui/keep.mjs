import * as T from './three.mjs'
import {mergeGeometries} from './merge.mjs'
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.05,110)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
const host=document.querySelector('.arena-scene')
const canvas=renderer.domElement
canvas.className='keep'
renderer.setPixelRatio(Math.min(2,Math.max(1,devicePixelRatio)))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.04
const fog=0xeab596
scene.fog=new T.FogExp2(fog,.007)
scene.background=null
const pi=Math.PI,sin=Math.sin,cos=Math.cos
let seed=2526
const rand=()=>((seed=seed*16807%2147483647)/2147483647)

function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const materials=new Map()
function mat(c){
 if(c.isMaterial)return c
 if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.88}))
 return materials.get(c)
}
function obj(p,geo,c,x,y,z){
 const m=new T.Mesh(geo,mat(c));p.add(m);m.position.set(x,y,z)
 m.castShadow=m.receiveShadow=true;return m
}
const box=(p,c,x,y,z,w,h,d)=>obj(p,new T.BoxGeometry(w,h,d),c,x,y,z)
const tube=(p,c,x,y,z,a,b,h,n=12)=>obj(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z)
function ball(p,c,x,y,z,w,h,d,l=1){const m=obj(p,new T.IcosahedronGeometry(1,l),c,x,y,z);m.scale.set(w,h,d);return m}
function combine(p){
 const batches=new Map()
 for(const m of p.children.slice()){
 if(!m.isMesh)continue
 m.updateMatrix()
 const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry).applyMatrix4(m.matrix)
 if(!batches.has(m.material))batches.set(m.material,[])
 batches.get(m.material).push(g);p.remove(m)
 }
 for(const [c,gs] of batches){obj(p,mergeGeometries(gs),c,0,0,0);gs.forEach(g=>g.dispose())}
}
const daylight=new T.DirectionalLight(0xffeed7,2.1)
daylight.position.set(-5,9,3);daylight.castShadow=true
Object.assign(daylight.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:22})
daylight.shadow.mapSize.set(1024,1024);daylight.shadow.bias=-.0002;daylight.shadow.normalBias=.004
scene.add(daylight,new T.HemisphereLight(0xe6efff,0x92745c,1.08))
const rim=new T.DirectionalLight(0xe0efff,2.3);rim.position.set(1,3,-4);scene.add(rim)
const floor=obj(scene,new T.PlaneGeometry(18,16),new T.ShadowMaterial({opacity:.4}),0,-.008,0)
floor.rotation.x=-pi/2;floor.castShadow=false
const plate=new T.TextureLoader().load(new URL('yard.png',import.meta.url).href,tex=>{
 tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping
 scene.environment=tex;scene.environmentIntensity=1.28
})
const rough=new Uint8Array(256*256)
for(let i=0;i<rough.length;i++)rough[i]=110+rand()*138+7*sin(i/256)
const texture=new T.DataTexture(rough,256,256,T.RedFormat)
texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.needsUpdate=true
const steel=(color,roughness=.29)=>new T.MeshStandardMaterial({color,roughness,metalness:.86,bumpMap:texture,bumpScale:.0011})
const iron=steel(0x919494),edge=steel(0xe7ebed,.21),gun=steel(0x474441,.43),brass=steel(0xc8a469,.35)
const gap=0x100e0c,shoe=0x34231d,strap=0x502e18
const mailTex=document.createElement('canvas');mailTex.width=mailTex.height=256
const ct=mailTex.getContext('2d')
ct.fillStyle='#181919';ct.fillRect(0,0,256,256)
for(let i=0;i<32;i++)for(let j=-1;j<17;j++){
 ct.beginPath();ct.ellipse(j*16+(i%2)*8,i*8,7,5,.3,.2,6)
 ct.strokeStyle=i%2?'#73736e':'#91908b';ct.lineWidth=2;ct.stroke()
}
const rings=new T.CanvasTexture(mailTex);rings.colorSpace=T.SRGBColorSpace;rings.anisotropy=4
const mail=new T.MeshStandardMaterial({map:rings,metalness:.47,roughness:.5,bumpMap:rings,bumpScale:.0018})
function lathe(p,c,x,y,z,profile,depth=1){
 const geo=new T.LatheGeometry(profile.map(([r,a])=>new T.Vector2(r,a)),40)
 const part=obj(p,geo,c,x,y,z);part.scale.z=depth;return part
}
function band(p,m,x,y,z,r,h,d=1){
 const b=tube(p,m,x,y,z,r,r,h,40);b.scale.z=d;return b
}
function stud(p,x,y,z,r=.008){ball(p,brass,x,y,z,r,r,r,1)}
function knight(side){
 const foe=side===1,team=new T.MeshStandardMaterial({color:foe?0x772419:0x193958,roughness:1,bumpMap:texture,bumpScale:.002})
 const g=group(scene,side*1.12,0,0),body=group(g,0,.917,0),head=group(body,0,.748,.045)
 const legs=[],arms=[],elbows=[];let shield
 for(const s of [-1,1]){
 const foot=group(g),shin=group(g),upper=group(g)
 legs.push({foot,shin,upper,s})
 lathe(upper,iron,0,0,0,[[.085,0],[.093,.025],[.112,.3],[.103,.43]],1.12)
 for(let j=0;j<4;j++)stud(upper,s*.086,.06+j*.076,.07)
 band(upper,strap,0,.132,0,.104,.022,1.14)
 ball(shin,gun,0,.414,0,.091,.092,.099,2)
 ball(shin,iron,0,.42,.074,.089,.092,.054,2)
 lathe(shin,iron,0,0,0,[[.063,0],[.052,.066],[.069,.18],[.081,.25],[.072,.321],[.082,.39]],1.2)
 for(const y of [.09,.29,.36]){band(shin,y<.36?strap:gun,0,y,0,.074,.022,1.19);stud(shin,s*.075,y,0)}
 ball(foot,shoe,0,.055,.064,.073,.062,.166,2)
 ball(foot,gap,0,.026,.067,.078,.025,.165,2)
 for(let j=0;j<7;j++)ball(foot,j===6?gun:iron,0,.074-j*.004,.02+j*.028,.075,.061-j*.004,.054,2)
 combine(upper);combine(shin);combine(foot)
 }
 lathe(body,mail,0,0,0,[[.267,-.19],[.258,-.09],[.175,.17]],.78)
 lathe(body,team,0,0,0,[[.27,-.13],[.225,.06],[.173,.21],[.243,.47],[.157,.62]],.76)
 for(let i=0;i<28;i++){
 const a=i*pi/14
 const fold=ball(body,team,.227*sin(a),-.014,.176*cos(a),.024,.129,.019)
 fold.rotation.x=-.24*cos(a);fold.rotation.z=.29*sin(a)
 }
 lathe(body,iron,0,0,0,[[.18,.16],[.177,.254],[.206,.34],[.24,.46],[.232,.52],[.16,.615],[.104,.63]],.82)
 for(let j=0;j<4;j++){
 const r=.229-j*.013,y=.027+j*.052
 lathe(body,iron,0,y,0,[[r,0],[r,.009],[r-.018,.065]],.84)
 band(body,gun,0,y,0,r+.001,.006,.84)
 for(let a=-2;a<=2;a++)stud(body,r*sin(.57*a),y+.015,.84*r*cos(.57*a))
 }
 band(body,strap,0,.153,0,.207,.048,.883)
 box(body,brass,0,.153,.187,.063,.042,.016)
 for(let i=-1;i<2;i+=2){
 const belt=box(body,strap,i*.146,.525,.128,.045,.204,.014);belt.rotation.x=-.43
 stud(body,i*.146,.456,.17)
 }
 band(body,mail,0,.634,0,.141,.15,1.04)
 for(let i=0;i<3;i++)band(body,foe?team:gun,0,.59+i*.026,0,.178-i*.012,.029,.88)
 lathe(head,iron,0,0,0,[[.139,-.04],[.145,.066],[.142,.112],[.13,.159],[.096,.195],[.05,.216],[0,.227]],1.14)
 ball(head,gun,0,.009,-.104,.15,.082,.135,2)
 band(head,gap,0,.049,0,.146,.039,1.19)
 lathe(head,edge,0,.073,.008,[[.154,0],[.155,.008],[.144,.017],[.128,.074]],1.22)
 lathe(head,iron,0,-.133,.011,[[.122,0],[.136,.064],[.148,.148],[.155,.168]],1.25)
 for(let s of [-1,1]){
 ball(head,gun,s*.154,.066,0,.015,.039,.037,2)
 stud(head,s*.172,.066,0,.012)
 for(let j=1;j<=6;j++){
 const a=.135*j*s
 for(let k=0;k<2;k++)ball(head,gap,.146*sin(a),-.001-k*.025,.011+(.185-k*.005)*cos(a),.005,.008,.006)
 }}
 for(let j=0;j<16;j++)stud(head,.148*sin(pi*j/8),.096,.008+.179*cos(pi*j/8),.004)
 box(head,gun,0,.052,.181,.012,.048,.009)
 combine(head)
 const weapon=group(body)
 for(const s of [-1,1]){
 const arm=group(body,s*.248,.535,0)
 arms.push(arm)
 ball(arm,mail,0,-.133,.009,.094,.222,.102,2)
 for(let i=0;i<5;i++){
 const r=.129-i*.008
 lathe(arm,iron,0,.009-.041*i,0,[[r,0],[r,.007],[r-.016,.055]],1.14)
 band(arm,gun,0,.012-.041*i,0,r+.002,.005,1.14)
 stud(arm,s*r,.029-.041*i,0)
 }
 ball(arm,iron,0,.043,0,.118,.098,.128,3)
 band(arm,team,0,-.184,0,.094,.05)
 ball(arm,gun,0,-.26,.048,.089,.092,.096,2)
 const elbow=group(arm,0,-.26,.048);elbows.push(elbow)
 const lower=group(elbow,0,.26,-.048)
 const fore=tube(lower,iron,0,-.24,.207,.063,.085,.275,24);fore.rotation.x=1.44
 for(let j=0;j<3;j++)band(lower,j===1?strap:gun,0,-.252+.014*j,.121+.092*j,.088-.006*j,.023).rotation.x=pi/2
 ball(lower,shoe,0,-.224,.412,.068,.084,.085,2)
 for(let j=0;j<4;j++){
 ball(lower,iron,s*.029,-.172-j*.032,.422,.048,.025,.076,2)
 stud(lower,s*.069,-.172-j*.032,.422,.005)}
 if(s===1){
 lower.add(weapon);weapon.position.set(0,-.221,.408);weapon.scale.y=.94
 band(weapon,strap,0,0,0,.024,.259)
 for(let i=0;i<10;i++)band(weapon,gun,0,-.111+i*.023,0,.0245,.003)
 ball(weapon,iron,0,-.156,0,.041,.046,.048,2)
 box(weapon,iron,0,.119,0,.037,.026,.331)
 tube(weapon,edge,0,.551,0,.022,.044,.849,4)
 tube(weapon,edge,0,1.047,0,0,.022,.144,4)
 box(weapon,gun,0,.389,.004,.061,.503,.008)
 combine(weapon)
 }else{
 shield=group(lower,0,-.231,.469);shield.rotation.y=foe?1.92:-.24
 const n=36
 for(const [color,r,d,h] of [[gun,.293,0,.042],[team,.274,.021,.032],[iron,.112,.04,.034]]){
 band(shield,color,0,0,d,r,h).rotation.x=pi/2}
 ball(shield,iron,0,0,.051,.092,.092,.091,3)
 for(let j=0;j<n;j++)stud(shield,.258*sin(j*pi*2/n),.258*cos(j*pi*2/n),.04,.006)
 for(let j=0;j<8;j++){
 const a=j*pi/4
 const m=box(shield,gun,.183*sin(a),.183*cos(a),.04,.018,.148,.014);m.rotation.z=-a
 stud(shield,.127*sin(a),.127*cos(a),.053,.008)
 }
 combine(shield)
 }
 combine(lower)
 combine(arm)
 }
 combine(body)
 g.rotation.y=-side*1.12
 return {g,body,head,arms,weapon,legs,team,shield,elbows,side}
}
const hero=knight(-1),rival=knight(1)
const sparks=Array.from({length:18},()=>{const m=box(scene,new T.MeshBasicMaterial({color:rand()<.5?0xffdb73:0xff6f12}),0,0,0,.009,.055,.009);m.visible=false;m.castShadow=false;return [m,rand()*8-4,rand()*6-1,rand()*5-2]})
const flash=new T.PointLight(0xffb541,0,4);flash.position.set(0,1.43,.5);scene.add(flash)
const arena=document.querySelector('.arena')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const up=new T.Vector3(0,1,0),V=T.Vector3
const S=x=>Math.max(0,Math.min(1,x))
const ramp=(t,a,b)=>{const x=S((t-a)/(b-a));return x*x*(3-2*x)}
const pulse=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d)
const touch=new V(),aim=new V(),grip=new V(),q=new T.Quaternion(),mixQ=new T.Quaternion()
let motion=null,last=0,pan=0,winner=null,fall=0,clock=0,ready=0
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
}
canvas.addEventListener('pointermove',e=>pan=(e.offsetX/canvas.clientWidth-.5)*.54)
canvas.onpointerleave=()=>pan=0
// Local +Z is forward. Plant the feet independently and solve the knee triangle.
function plant(k,leg,step,lift){
 const {s,foot,shin,upper}=leg
 foot.position.set(.13*s,lift,step)
 foot.rotation.set(.18*lift,-s*.19,0)
 const ankle=shin.position.copy(foot.position);ankle.y+=.066
 const hip=new V(.11*s,k.body.position.y-.022,0)
 const axis=hip.clone().sub(ankle),span=axis.length()
 axis.normalize()
 const forward=new V(s*.16,0,1)
 forward.addScaledVector(axis,-forward.dot(axis)).normalize()
 const bend=Math.sqrt(Math.max(.0006,.444**2-span**2/4))
 const knee=upper.position.lerpVectors(hip,ankle,.5).addScaledVector(forward,bend)
 for(const [bone,end,len] of [[shin,knee,.418],[upper,hip,.428]]){
  const dir=end.clone().sub(bone.position)
  bone.scale.y=dir.length()/len
  bone.quaternion.setFromUnitVectors(up,dir.normalize())
 }
}
const dust=new T.BufferGeometry(),grit=new Float32Array(50*3)
dust.setAttribute('position',new T.BufferAttribute(grit,3))
const motes=new T.Points(dust,new T.PointsMaterial({color:0xc2a076,size:.031,transparent:true,opacity:.65,depthWrite:false}))
motes.frustumCulled=false;scene.add(motes)
const fan=new T.BufferGeometry(),strips=8,points=new Float32Array(strips*18)
fan.setAttribute('position',new T.BufferAttribute(points,3))
const blur=new T.Mesh(fan,new T.MeshBasicMaterial({color:0xfff8de,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false}))
blur.frustumCulled=false;scene.add(blur)
const sweep=[]
function streak(k,visible){
 if(!visible){blur.visible=false;sweep.length=0;return}
 sweep.unshift([k.weapon.localToWorld(new V(0,.52,0)),k.weapon.localToWorld(new V(0,1.116,0))])
 if(sweep.length>strips+1)sweep.pop()
 points.fill(0)
 for(let i=1;i<sweep.length;i++){
  const [a,b]=sweep[i-1],[c,d]=sweep[i]
  ;[a,b,c,b,d,c].forEach((v,j)=>v.toArray(points,(i-1)*18+j*3))
 }
 blur.visible=sweep.length>1;fan.attributes.position.needsUpdate=true
}
function pose(k,i,t,a){
 const active=a&&(i===0)===(a.kind==='attack')
 const direction=-k.side
 const guard=(a?.kind==='block'||a?.pre)&&!active
 const heavy=a?.heavy
 const high=a?.style===1
 const thrust=a?.style===2
 const lost=winner!==null&&winner!==i
 const sway=reduced.matches?0:sin(clock*2.7+i*2.9)
 const shuffle=reduced.matches?0:pulse((clock+i*2.7)%6,.3,1,1.9,2.7)
 const brace=guard?pulse(t,-.38,-.045,.13,.61):0
 const feint=0
 const wind=active?pulse(t,-.52,-.245,-.205,-.015):0
 const drive=active?pulse(t,-.295,-.005,.112,.72):0
 const recover=active?pulse(t,.055,.18,.21,.6):0
 const recoil=!active&&a?pulse(t,.016,.17,.22,.71)*(guard?.4:1):0
 const stagger=lost?fall:0
 const win=winner===i?fall:0
 const reach=heavy?.84:guard?.57:.755
 const base=1.145-.077*shuffle
 const center=drive*reach-wind*.136+feint*.295-recoil*.31
 k.g.position.x=direction*(center-base)
 k.g.position.z=.06*sin(clock*1.52+i)*Number(!reduced.matches)
 k.g.rotation.y=direction*1.23
 k.body.position.y=.883+.018*sway-.092*drive-.042*wind-.09*recoil-.035*feint-.36*stagger
 k.body.rotation.set(.135+.043*sway+.29*drive-.195*wind-.55*recoil+.24*feint+.6*stagger,
   direction*.19+.08*sway-.73*wind+.52*drive-.46*brace-.48*recoil,
   -.035*sway+.17*wind-.16*drive+.18*recoil)
 k.head.rotation.set(-.088-.18*drive+.14*wind-.31*recoil+.4*stagger,
   direction*.25-k.body.rotation.y*.83,.066*sway+.2*recoil)
 for(const leg of k.legs){
  const lead=leg.s===direction
  const forward=lead?.225:-.205
  const phase=active?pulse(t,lead?-.33:-.18,lead?-.066:.06,lead?.31:.14,lead?.71:.55):0
  const retreat=active?0:pulse(t,lead?.11:0,lead?.32:.155,lead?.39:.44,lead?.62:.714)
  const offset=phase*(lead?reach+.08:reach-.16)-retreat*.275+feint*(lead?.38:.17)
  const lift=sin(phase*pi)*.113+sin(retreat*pi)*.075+sin(feint*pi)*.082
  plant(k,leg,forward+offset-center*.94+stagger*(lead?.23:-.28),lift)
 }
 // Elbow flexion is independent of the shoulder windup.
 const [left,right]=k.arms
 right.rotation.set(-.11-.047*sway-(thrust?.26:1.04)*wind-.97*drive-.43*feint+.31*recoil-1.42*win,
  -.25+wind*.22-.34*drive+.14*recoil,.16+.52*wind+.16*drive)
 k.elbows[1].rotation.x=-.07-.38*wind+.83*drive+.32*recover+.26*stagger
 left.rotation.set(.16+.075*sway-.97*brace+.32*drive+.55*recoil+.41*stagger,
   -.1+.58*brace-.55*drive-.72*recoil,-.08-.41*drive)
 k.elbows[0].rotation.x=-.12+.55*brace+.24*recoil
 k.shield.rotation.z=0
 k.shield.rotation.y=(i?1.92:-.24)*(1-brace)
 k.shield.rotation.x=.18*recoil-.06*sway
 k.weapon.rotation.set(1.02+.18*sway-(thrust?.4:1.59)*wind+.35*feint+.45*recoil+.6*stagger-.2*win,
   .06,.09+.48*wind-.36*drive)
 if(active){
  const cut=high?0:thrust?0:wind
  k.body.rotation.y-=.53*cut
  right.rotation.z+=.84*cut
  right.rotation.x-=high?.91*wind:0
  k.weapon.rotation.x-=high?.36*wind:0
  if(thrust){
   k.body.position.y-=.095*drive
   right.rotation.y+=.36*wind
   k.elbows[1].rotation.x-=.42*wind
  }
 }else if(guard){
  k.shield.rotation.z=.42*brace
  left.rotation.x-=.34*pulse(t,-.12,.025,.08,.28)
 }
 return {drive,brace,wind}
}
function animate(ms){
 requestAnimationFrame(animate)
 if(document.hidden||ms-last<(motion?10:24))return
 const dt=Math.max(0,Math.min(.051,(ms-last)/1000))
 last=ms;clock+=dt
 if(winner!==null)fall=ramp(clock-ready,0,.71)
 let a=motion
 if(a){
  if(a.pre && a.t>.62){
   motion=a=a.next; a.t=-.43
  }
  const prev=a.t
  a.t+=dt*(a.heavy?.86:1)
  if(prev<0&&a.t>=0)a.t=0
 }
 const freeze=a?.heavy?.132:.077
 const t=a?Math.min(0,a.t)+Math.max(0,a.t-freeze):2
 const blue=a?.kind==='attack',block=a?.kind==='block'||a?.pre
 const attacker=blue?hero:rival,defender=blue?rival:hero
 const left=pose(hero,0,t,a),right=pose(rival,1,t,a)
 const {drive}=blue?left:right
 const kick=t>=0?Math.exp(-t*14):0
 if(a){
  // Aim the blade at the moving shield boss or pauldron at contact.
  if(t<=0){
   if(block)defender.shield.localToWorld(touch.set(0,.04,.11))
   else defender.body.localToWorld(touch.set(-.04,a.style===1?.59:.405,.222))
  }
  const weapon=attacker.weapon
  weapon.getWorldPosition(grip)
  aim.copy(touch).sub(grip)
  const arc=pulse(t,-.21,-.006,.17,.57)
  if(t>0){aim.y+=(block?.66:-.46)*ramp(t,0,.21);aim.z+=.24*ramp(t,0,.25)}
  const path=sin(pi*ramp(t,-.21,0))
  if(a.style===0){aim.z+=.83*path;aim.y+=.14*path}
  if(a.style===1)aim.y+=1.38*path
  if(a.style===2&&t>0&&!block)aim.y+=.46*ramp(t,0,.21)
  const len=aim.length()
  mixQ.setFromUnitVectors(up,aim.normalize())
  weapon.parent.getWorldQuaternion(q)
  mixQ.premultiply(q.invert())
  weapon.quaternion.slerp(mixQ,arc)
  if(t===0&&!a.landed){
   a.landed=true
   arena.dataset.reach=len.toFixed(2)
   a.impact()
  }
 }
 streak(attacker,a&&a.style!==2&&t>-.189&&t<.12)
 const elapsed=a?a.t:2
 for(const [m,vx,vy,vz] of sparks){
  m.visible=elapsed>=0&&elapsed<.32
  if(!m.visible)continue
  m.position.copy(touch);m.position.x+=vx*elapsed*.53;m.position.y+=vy*elapsed*.52-5*elapsed**2;m.position.z+=vz*elapsed*.48
  m.rotation.z=vx*elapsed*4;m.scale.setScalar(1-elapsed/.32)
 }
 flash.position.copy(touch);flash.position.z+=.18;flash.intensity=(a?.heavy?2.1:1.1)*kick
 motes.visible=!!a&&t>-.1&&t<.56
 if(motes.visible){
  const d=t+.1
  for(let i=0;i<50;i++){
   grit[i*3]=(blue?-.23:.23)+cos(i*13.4)*d*.75
   grit[i*3+1]=Math.max(0,d*(.25+i%8*.16)-2*d*d)
   grit[i*3+2]=.23+sin(i*3.54)*d
  }
  motes.material.opacity=.62*(1-d/.66);dust.attributes.position.needsUpdate=true
 }
 const zoom=a?pulse(t,-.42,-.01,.082,.685):0
 const drift=reduced.matches?0:sin(clock*.52)*.22
 const focus=blue?1:-1
 camera.position.set((reduced.matches?0:pan)+drift+focus*.36*zoom+.046*kick*sin(clock*130),
   1.24-.245*zoom+.039*kick*cos(clock*156),Math.max(4.14,6.32/camera.aspect)-zoom*(a?.heavy?.68:.53))
 camera.lookAt(.32*focus*zoom,1.052+.05*zoom,0)
 renderer.render(scene,camera)
 if(a&&t>=.715){motion=null;a.finish()}
}
arena.addEventListener('exchange',e=>{
 if(renderer.getContext().isContextLost()||reduced.matches)return
 const spec=e.detail
 spec.claimed=true
 motion={...spec,t:spec.heavy?-.63:-.54}
 if(spec.kind==='counter'||spec.heavy){
  const next=motion
  motion={...spec,kind:'attack',pre:true,next,t:-.45,style:0,heavy:false,impact(){
   arena.querySelector('#banner').textContent=spec.heavy?'Смена удара':'Соперник отбил клинок'
  }}
 }
})
arena.addEventListener('rival',e=>{const i=e.detail;winner=null;rival.team.color.set([0x772419,0x324331,0x2b313c,0x551726][i])})
arena.addEventListener('victor',e=>{winner=e.detail?0:1;ready=clock})
canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;host.style.display='block';motion?.finish();motion=null})
host.after(canvas);host.style.display='none'
new ResizeObserver(resize).observe(canvas)
resize();arena.dispatchEvent(new Event('ready3d'));requestAnimationFrame(animate)
