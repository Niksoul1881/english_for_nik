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
 if(!scene.environment)scene.environment=tex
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
function armour(k){
 const gear=[]
 for(let i=1;i<=8;i++){
  const mount=group([null,k.body,k.head,k.shield,k.body,k.weapon,k.head,k.shield,k.body][i])
  if(i===1)band(mount,mail,0,-.146,0,.269,.055,.8)
  if(i===2)band(mount,brass,0,.091,.005,.154,.018,1.21)
  if(i===3)obj(mount,new T.TorusGeometry(.278,.009,6,40),brass,0,0,.043)
  if(i===4)for(let d of [-1,1])box(mount,brass,d*.069,.43,.179,.017,.19,.014).rotation.z=d*.7
  if(i===5)for(let d of [-1,1])ball(mount,brass,0,.12,d*.164,.023,.023,.022,2)
  if(i===6)for(let j=-2;j<3;j++){
   const crest=ball(mount,k.team,j*.018,.245,-.065,.017,.119,.034,2)
   crest.rotation.x=-.64;crest.rotation.z=j*.12
  }
  if(i===7)for(let j=0;j<8;j++){
   const a=j*pi/4
   box(mount,brass,.191*sin(a),.191*cos(a),.055,.013,.126,.015).rotation.z=-a
  }
  if(i===8)for(let j=-5;j<=5;j++)ball(mount,brass,.2*sin(j*.23),.51-.1*cos(j*.23),.201*cos(j*.23),.018,.021,.016)
  combine(mount);mount.visible=false;gear.push(mount)
 }
 return tier=>gear.forEach((g,i)=>g.visible=i<tier)
}
const dress=[armour(hero),armour(rival)]
const honours=[hero,rival].map(k=>Array.from({length:8},(_,j)=>{
 const a=pi*(j+.5)/4
 const mark=group(k.shield,.196*sin(a),.196*cos(a),.048)
 box(mark,brass,0,0,.01,.048,.048,.008).rotation.z=pi/4
 stud(mark,0,0,.017,.013)
 mark.visible=false
 return mark
}))
// A wool mantle anchored to the gorget. The free edge lags behind the hips.
for(const k of [hero,rival]){
 const cloth=new T.PlaneGeometry(1,1,12,16)
 const tabard=new T.Mesh(cloth,k.team.clone())
 tabard.material.side=T.DoubleSide
 tabard.castShadow=tabard.receiveShadow=true
 k.body.add(tabard);k.cloth=tabard
}
function mantle(k,stride,shock,angle){
 const geo=k.cloth.geometry,attr=geo.attributes.position
 for(let row=0;row<=16;row++)for(let col=0;col<=12;col++){
  const u=(col-6)/6,v=row/16
  const flutter=sin(clock*4.3+u*3-v*5+angle)*.027*v
  const sweep=stride*.255+shock*.12
  attr.setXYZ(row*13+col,u*(.158+v*.132)+v*v*(.05*sin(clock*2+angle)+sweep*.3),
   .603-v*(.81-sweep*.4)+flutter+.033*u*u*v,
   -.168-.166*v-.024*cos(u*13)-v*v*sweep+flutter*1.6)
 }
 attr.needsUpdate=true;geo.computeVertexNormals()
}
const sparks=Array.from({length:32},()=>{const m=box(scene,new T.MeshBasicMaterial({color:rand()<.5?0xffdb73:0xff6f12}),0,0,0,.008,.074,.008);m.visible=false;m.castShadow=false;return [m,rand()*8-4,rand()*6-1,rand()*5-2]})
const flash=new T.PointLight(0xffb541,0,4);flash.position.set(0,1.43,.5);scene.add(flash)
const arena=document.querySelector('.arena')
scene.environmentIntensity=1.28
const lights=[
 [0xffeed7,2.1,0xe0efff,2.3,1.28],
 [0xffe6bc,2.5,0xf5ebca,2.6,1.15],
 [0xd6ecff,1.85,0xf4f8ff,2.65,1.15],
 [0xffe4bc,2.45,0xffddb5,2.6,1.32],
 [0xffd69a,1.72,0xffdfae,2.88,1.19],
 [0xacd3ff,1.18,0xff9d49,3.8,.78],
 [0xffc690,2.05,0xff9053,3.2,1.05],
 [0xffe0b0,1.76,0xffbd66,2.33,1.48]
]
let setting=0,reflection,enterAt=-10
const air=new T.BufferGeometry(),flecks=new Float32Array(54*3)
air.setAttribute('position',new T.BufferAttribute(flecks,3))
const floating=new T.Points(air,new T.PointsMaterial({size:.012,color:0xffb455,transparent:true,opacity:.72,depthWrite:false}))
floating.frustumCulled=false;scene.add(floating)
arena.addEventListener('salute',()=>{enterAt=clock})
const brazier=new T.PointLight(0xff9f40,0,6)
brazier.position.set(-2,1.2,1.7);scene.add(brazier)
function changePlace(n){
 if(setting===n||!lights[n])return
 setting=n
 const src=n?new URL('../../arena/place-'+n+'.png',import.meta.url).href:new URL('yard.png',import.meta.url).href
 canvas.style.backgroundImage='url("'+src+'")'
 const [sun,power,back,power2,ambient]=lights[n]
 daylight.color.set(sun);daylight.intensity=power
 rim.color.set(back);rim.intensity=power2
 scene.environmentIntensity=ambient
 if(reflection){reflection.dispose();reflection=null}
 scene.environment=plate
 if(n)new T.TextureLoader().load(src,tex=>{
  if(n!==setting){tex.dispose();return}
  tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping
  reflection=tex;scene.environment=tex
 })
}
arena.addEventListener('place',e=>changePlace(e.detail))
changePlace(Number(arena.dataset.place||0))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const up=new T.Vector3(0,1,0),V=T.Vector3
const S=x=>Math.max(0,Math.min(1,x))
const ramp=(t,a,b)=>{const x=S((t-a)/(b-a));return x*x*(3-2*x)}
const pulse=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d)
const touch=new V(),aim=new V(),grip=new V(),q=new T.Quaternion(),mixQ=new T.Quaternion()
let motion=null,last=0,pan=0,winner=null,fall=0,clock=0,ready=0
// The hip is the pivot. As the cuirass tips over, slide the heels ahead of it.
// Equipment leaves the hand in world space with the orientation from the release frame.
let knocked=false
const drops=[]
function resetFinish(){
 winner=null;fall=0;knocked=false
 for(const d of drops)scene.remove(d.mesh)
 drops.length=0
 for(const k of [hero,rival]){
  k.weapon.visible=k.shield.visible=true
  k.cloth.visible=true
 }
}
function disarm(k,shield){
 const held=shield?k.shield:k.weapon
 if(!held.visible)return
 const mesh=held.clone()
 held.getWorldPosition(mesh.position);held.getWorldQuaternion(mesh.quaternion)
 held.getWorldScale(mesh.scale);scene.add(mesh);held.visible=false
 const to=new V(shield?1.31*k.side:.87*k.side,shield?.055:.043,shield?.57:.83)
 const end=shield?new T.Quaternion().setFromEuler(new T.Euler(-pi/2,0,k.side*.65)):
  new T.Quaternion().setFromEuler(new T.Euler(0,-k.side*.22,k.side*pi/2,'YXZ'))
 drops.push({mesh,from:mesh.position.clone(),q:mesh.quaternion.clone(),to,end,shield,side:k.side,at:clock})
}
function tumble(){
 for(const d of drops){
  const u=reduced.matches?1:S((clock-d.at)/(d.shield?.72:.87))
  const f=Math.min(1,u/.76)
  const {mesh}=d
  mesh.position.lerpVectors(d.from,d.to,1-(1-u)**1.56)
  mesh.position.y=d.to.y+(d.from.y-d.to.y)*(1-f*f)+.59*f*(1-f)
  mesh.quaternion.copy(d.q).slerp(d.end,ramp(u,.02,.72))
  if(u<.76){
   mesh.rotateOnWorldAxis(up,d.side*(d.shield?2:1)*2*pi*f)
   if(d.shield)mesh.rotateX(2*pi*f)
  }else if(u<1){
   const b=sin(pi*(u-.76)/.24)
   mesh.position.y+=b*(d.shield?.064:.096)
   mesh.rotateY(b*.29)
  }
 }
}
function finalPose(k,i,age){
 const defeated=winner!==i
 const d=-k.side
 const ageIn=reduced.matches?4:age
 const fade=ramp(ageIn,.12,1.05)
 const approach=(v,t,p=fade)=>v+(t-v)*p
 if(!defeated){
  // Let the sword continue its cut before recovering to a quiet high guard.
  const salute=ramp(ageIn,.52,1.48)
  k.g.position.x=approach(k.g.position.x,-d*.94)
  k.body.rotation.x=approach(k.body.rotation.x,.065)
  k.body.rotation.y=approach(k.body.rotation.y,.12*d)
  k.head.rotation.x=approach(k.head.rotation.x,.33)
  k.arms[1].rotation.x=approach(k.arms[1].rotation.x,-.33,salute)
  k.arms[1].rotation.z=approach(k.arms[1].rotation.z,.3,salute)
  k.weapon.rotation.set(approach(k.weapon.rotation.x,1.42,salute),.05,approach(k.weapon.rotation.z,-.24,salute))
  k.arms[0].rotation.x=approach(k.arms[0].rotation.x,.65)
  return
 }
 const bend=ramp(ageIn,.08,.54)
 const topple=knocked?ramp(ageIn,.29,1.04):0
 const crush=pulse(ageIn,.025,.165,.22,.52)
 const rebound=pulse(ageIn,1.01,1.12,1.14,1.35)
 const collapse=knocked?topple:bend
 const sway=sin(ageIn*pi*2)*.1*(1-fade)
 k.g.position.x=approach(k.g.position.x,-d*(knocked?.66:1.04),collapse)-d*.32*crush
 k.g.position.z=approach(k.g.position.z,-.065,fade)
 k.g.rotation.y=approach(k.g.rotation.y,d*(knocked?1.39:1.13),fade)
 k.body.position.y=approach(k.body.position.y,.483,bend)-.284*topple+.044*rebound
 k.body.rotation.order='XYZ'
 k.body.rotation.x=approach(k.body.rotation.x,knocked?-.28:.65,bend)-.53*crush-1.255*topple+.093*rebound
 k.body.rotation.y=approach(k.body.rotation.y,.09*d,fade)+sway
 k.body.rotation.z=approach(k.body.rotation.z,knocked?-.085*d:.12*d,fade)
 k.head.rotation.set(approach(k.head.rotation.x,knocked?.08:.66,fade)-.28*crush+.18*rebound,
  approach(k.head.rotation.y,.52*d,fade),approach(k.head.rotation.z,-.15*d,fade))
 k.cloth.visible=topple<.85
 for(const leg of k.legs){
  const lead=leg.s===d
  const planted=knocked?(lead?.755:.605):(lead?.396:-.385)
  const offset=approach(leg.foot.position.z,planted,bend)+(knocked?.126*topple:0)
  const lift=sin(pi*bend)*(lead?.08:.14)+.012*topple
  plant(k,leg,offset,lift)
  leg.foot.rotation.x-=1.29*topple
  leg.foot.rotation.z+=leg.s*.36*topple
 }
 for(const [j,arm] of k.arms.entries()){
  const sign=j?1:-1
  arm.rotation.x=approach(arm.rotation.x,knocked?.31:j?.32:.56,fade)
  arm.rotation.y=approach(arm.rotation.y,-sign*.27,fade)
  arm.rotation.z=approach(arm.rotation.z,sign*(knocked?.8:.25),fade)+sign*crush*.38
  k.elbows[j].rotation.x=approach(k.elbows[j].rotation.x,knocked?1.54:.32,fade)
 }
 if(!knocked){
  k.weapon.rotation.x=approach(k.weapon.rotation.x,1.08,fade)
  k.shield.rotation.y=approach(k.shield.rotation.y,i?1.36:-.32,fade)
 }
 if(ageIn>.16)disarm(k,false)
 if(knocked&&ageIn>.31)disarm(k,true)
}
function victory(blue){
 const victor=blue?0:1,ko=arena.dataset.ending==='knockout'
 if(winner===victor&&ko===knocked)return
 resetFinish()
 winner=victor;knocked=ko;ready=clock
}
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
const blur=new T.Mesh(fan,new T.MeshBasicMaterial({color:0xfff8de,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}))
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
 const low=active&&a?.style===3
 const sway=reduced.matches?0:sin(clock*2.7+i*2.9)
 const shuffle=reduced.matches?0:pulse((clock+i*2.7)%6,.3,1,1.9,2.7)
 const brace=guard?pulse(t,-.38,-.045,.13,.61):0
 const feint=active&&a?.tech==='feint'?pulse(t,-.6,-.38,-.3,-.08):0
 const slip=active&&a?.tech==='riposte'?pulse(t,-.54,-.265,-.17,.085):0
 const braceStep=active&&a?.tech==='press'?pulse(t,-.485,-.265,-.15,.025):0
 const pivot=active?pulse(t,-.4,-.115,.1,.61):0
 const wind=active?pulse(t,-.52,-.245,-.205,-.015):0
 const drive=active?pulse(t,-.295,-.005,.112,.72):0
 const recover=active?pulse(t,.055,.18,.21,.6):0
 const recoil=!active&&a?pulse(t,.016,.17,.22,.71)*(guard?.4:1):0
 const reach=heavy?.884:guard?.595:thrust?.895:.805
 const base=1.145-.077*shuffle
 const center=drive*reach-wind*.136+feint*.295-recoil*(heavy?.442:.354)
 k.g.position.x=direction*(center-base)
 k.g.position.z=.06*sin(clock*1.52+i)*Number(!reduced.matches)+.285*pivot-.43*slip+.185*recoil
 k.g.rotation.y=direction*(1.23+.23*pivot-.22*slip+.09*recoil)
 k.body.position.y=.883+.018*sway-.092*drive-.042*wind-.09*recoil-.138*feint-.158*slip
 mantle(k,drive+.7*feint,recoil,i)
 k.body.rotation.set(.135+.043*sway+.29*drive-.195*wind-.71*recoil+.24*feint,
   direction*.19+.08*sway-.73*wind+.52*drive-.46*brace-.48*recoil,
   -.035*sway+.17*wind-.16*drive+.18*recoil)
 k.head.rotation.set(-.088-.18*drive+.14*wind-.31*recoil,
   direction*.25-k.body.rotation.y*.83,.066*sway+.2*recoil)
 for(const leg of k.legs){
  const lead=leg.s===direction
  const forward=lead?.225:-.205
  const phase=active?pulse(t,lead?-.33:-.18,lead?-.066:.06,lead?.31:.14,lead?.71:.55):0
  const retreat=active?0:pulse(t,lead?.11:0,lead?.32:.155,lead?.39:.44,lead?.62:.714)
  const offset=phase*(lead?reach+.08:reach-.16)-retreat*.275+feint*(lead?.38:.17)
  const lift=sin(phase*pi)*.113+sin(retreat*pi)*.075+sin(feint*pi)*.082
  plant(k,leg,forward+offset-center*.94,lift)
 }
 // Elbow flexion is independent of the shoulder windup.
 const [left,right]=k.arms
 right.rotation.set(-.11-.047*sway-(thrust?.26:1.04)*wind-.97*drive-.43*feint+.31*recoil,
  -.25+wind*.22-.34*drive+.14*recoil,.16+.52*wind+.16*drive)
 k.elbows[1].rotation.x=-.07-.38*wind+.83*drive+.32*recover
 left.rotation.set(.16+.075*sway-.97*brace+.32*drive+.55*recoil,
   -.1+.58*brace-.55*drive-.72*recoil,-.08-.41*drive)
 k.elbows[0].rotation.x=-.12+.55*brace+.24*recoil
 k.shield.rotation.z=0
 k.shield.rotation.y=(i?1.92:-.24)*(1-brace)
 k.shield.rotation.x=.18*recoil-.06*sway
 left.rotation.x-=1.17*braceStep
 k.shield.rotation.y*=1-braceStep
 if(guard&&a?.tech==='guard'){
  k.body.position.y-=.036*brace
  k.body.rotation.y-=.33*brace
 }
 k.weapon.rotation.set(1.02+.18*sway-(thrust?.4:1.59)*wind+.35*feint+.45*recoil,
   .06,.09+.48*wind-.36*drive)
 if(active){
  const cut=high?0:thrust?0:wind
  const follow=pulse(t,.001,.155,.205,.515)
  if(low){
   k.body.position.y-=.196*drive
   k.body.rotation.x+=.26*drive
   right.rotation.x+=.43*drive
   right.rotation.z+=.45*drive
  }
  if(high){
   k.body.rotation.x+=.24*follow
   right.rotation.x+=.51*follow
  }else if(!thrust){
   k.body.rotation.y+=.61*follow
   right.rotation.y+=.53*follow
  }
  k.body.rotation.y-=.53*cut
  right.rotation.z+=.84*cut
  right.rotation.x-=high?1.1*wind:0
  k.weapon.rotation.x-=high?.54*wind:0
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
 const dt=Math.max(0,Math.min(motion||winner!==null?.115:.055,(ms-last)/1000))
 last=ms;clock+=dt
 brazier.intensity=[5,6,7].includes(setting)?3+.32*sin(clock*11)+.24*cos(clock*27):0
 floating.visible=!reduced.matches&&setting>=4
 if(floating.visible){
  const warm=setting===5||setting===6
  floating.material.color.set(warm?0xff9838:0xffdf8d)
  floating.material.size=warm?.013:.007
  for(let j=0;j<54;j++){
   const y=((clock*(warm?.44:.08)+j*3.13)%2.9)
   flecks[3*j]=(j%2?1:-1)*(warm?1.95:.3)+sin(17*j+clock*.69)*.46+cos(j*3)*.51
   flecks[3*j+1]=warm?y:2.9-y
   flecks[3*j+2]=.87*cos(j*.33)-.19
  }
  air.attributes.position.needsUpdate=true
 }
 if(winner!==null)fall=reduced.matches?1:ramp(clock-ready,.12,1.3)
 let a=motion
 if(a){
  if(a.pre && a.t>.62){
   motion=a=a.next; a.t=-.43
  }
  const prev=a.t
  const slow=a.lethal&&a.t>-.17&&a.t<.15&&!a.pre
  a.t+=dt*(slow?.48:a.heavy?.86:1)
  if(prev<0&&a.t>=0)a.t=0
 }
 const freeze=a?.lethal&&!a.pre?.144:a?.heavy?.099:.061
 const t=a?Math.min(0,a.t)+Math.max(0,a.t-freeze):2
 const blue=a?.kind==='attack',block=a?.kind==='block'||a?.pre
 const attacker=blue?hero:rival,defender=blue?rival:hero
 const left=pose(hero,0,t,a),right=pose(rival,1,t,a)
 if(winner!==null){
  finalPose(hero,0,clock-ready);finalPose(rival,1,clock-ready);tumble()
 }
 const kick=a&&t>=0?Math.exp(-t*14):0
 if(a){
  // Aim the blade at the moving shield boss or pauldron at contact.
  if(t<=0){
   if(block)defender.shield.localToWorld(touch.set(0,.04,.11))
   else defender.body.localToWorld(touch.set(-.04,a.style===3?.166:a.style===1?.59:.405,.222))
  }
  const weapon=attacker.weapon
  weapon.getWorldPosition(grip)
  aim.copy(touch).sub(grip)
  const arc=pulse(t,-.262,-.006,.17,.57)
  if(t>0){aim.y+=(block?.66:a.style===3?.62:a.style===1?-.86:-.46)*ramp(t,0,.21);aim.z+=(a.style===0?-.92:a.style===3?.95:.24)*ramp(t,0,.25)}
  const path=sin(pi*ramp(t,-.21,0))
  if(a.style===0){aim.z+=1.17*path;aim.y+=.23*path}
  if(a.style===3){aim.z-=1.29*path;aim.y-=.62*path}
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
 streak(attacker,a&&a.style!==2&&t>-.201&&t<.16)
 const elapsed=a?a.t:2
 for(const [m,vx,vy,vz] of sparks){
  m.visible=elapsed>=0&&elapsed<.42
  if(!m.visible)continue
  m.position.copy(touch);m.position.x+=vx*elapsed*.61;m.position.y+=vy*elapsed*.52-5*elapsed**2;m.position.z+=vz*elapsed*.48
  m.rotation.z=vx*elapsed*4;m.scale.setScalar((1-elapsed/.42)*(a?.heavy?1.41:1))
 }
 flash.position.copy(touch);flash.position.z+=.18;flash.intensity=(a?.heavy?3.5:2.1)*kick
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
 const grounded=winner!==null&&knocked&&!reduced.matches?clock-ready-.91:2
 if(grounded>=0&&grounded<.95){
  motes.visible=true
  const side=winner===0?1:-1
  for(let n=0;n<50;n++){
   const u=grounded*(.69+(n%7)*.23)
   grit[3*n]=side*(.8+cos(n*7.37)*(.65+.4*u))
   grit[3*n+1]=Math.max(0,u*(.35+n%9*.23)-u*u*2.7)
   grit[3*n+2]=.04+sin(n*3.23)*(.23+.52*u)
  }
  motes.material.opacity=.86*(1-grounded/.95)
  dust.attributes.position.needsUpdate=true
 }
 const zoom=a?pulse(t,-.47,-.02,.087,.72):0
 const drift=reduced.matches?0:sin(clock*.52)*.19*(1-fall)
 const focus=blue?1:-1
 const intro=reduced.matches||a||winner!==null?0:1-ramp(clock-enterAt,0,2.1)
 camera.position.set((reduced.matches?0:pan)+drift+focus*(a?.lethal?.97:a?.style===3?-.71:.62)*zoom+.076*kick*cos(clock*108),
   1.24-(a?.style===3?.4:.215)*zoom+.068*kick*sin(clock*143)+fall*.39,Math.max(4.14,6.32/camera.aspect)-zoom*(a?.heavy?.94:.75)+.21*fall)
 camera.position.x-=intro*1.14;camera.position.y-=intro*.61;camera.position.z-=intro*.7
 camera.lookAt(.29*focus*zoom-.8*intro,1.052+(a?.style===3?-.19:.05)*zoom+.13*intro-.119*fall,0)
 renderer.render(scene,camera)
 if(a&&t>=.715&&!a.pre&&(!a.lethal||clock-ready>1.55)){motion=null;a.finish()}
}
arena.addEventListener('exchange',e=>{
 if(renderer.getContext().isContextLost()||reduced.matches)return
 const spec=e.detail
 spec.claimed=true
 motion={...spec,t:spec.heavy||spec.tech==='feint'?-.63:-.54}
 if(!spec.lethal&&(spec.kind==='counter'||spec.heavy||spec.tech==='riposte')){
  const next=motion
  motion={...spec,kind:spec.kind==='attack'?'hit':'attack',pre:true,next,t:-.45,style:0,heavy:false,impact(){
   arena.querySelector('#banner').textContent=spec.tech==='riposte'?'Отбив клинка':spec.heavy?'Смена удара':'Соперник отбил клинок'
  }}
 }
})
arena.addEventListener('rival',e=>{const i=e.detail;motion=null;resetFinish();rival.team.color.set([0x772419,0x324331,0x2b313c,0x551726][i])})
arena.addEventListener('livery',e=>{
 for(const [i,k] of [hero,rival].entries()){
  k.team.color.set([0x205861,0x954531,0x545584,0x536329,0x772945,0x395680][e.detail[i]])
  k.cloth.material.color.copy(k.team.color)
 }
})
arena.addEventListener('kit',e=>dress.forEach((fn,i)=>fn(e.detail[i]||0)))
arena.addEventListener('honours',e=>honours.forEach((marks,i)=>marks.forEach((m,j)=>m.visible=j<e.detail[i])))
arena.addEventListener('victor',e=>victory(e.detail))
if(arena.dataset.fallen)victory(arena.dataset.fallen==='enemy')
canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;host.style.display='block';motion?.finish();motion=null;import('./film.mjs?v=41').catch(()=>{})},{once:true})
host.after(canvas);host.style.display='none'
new ResizeObserver(resize).observe(canvas)
resize();arena.dispatchEvent(new Event('ready3d'));requestAnimationFrame(animate)
