import * as T from './three.mjs'
import {mergeGeometries} from './merge.mjs'
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.05,110)
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
const host=document.querySelector('.arena-scene')
const canvas=renderer.domElement
canvas.className='keep'
renderer.setPixelRatio(Math.min(2,Math.max(1.2,devicePixelRatio)))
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
const world=new T.Group();scene.add(world)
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
 const legs=[],arms=[]
 for(const s of [-1,1]){
 const leg=group(g,s*.112,0,-s*side*.213)
 legs.push(leg)
 const thigh=lathe(leg,iron,0,.48,0,[[.085,0],[.093,.025],[.112,.3],[.103,.4]],1.12)
 thigh.rotation.x=-.19+s*side*.41;thigh.position.z=.04
 ball(leg,gun,0,.468,.033,.091,.092,.099,2)
 ball(leg,iron,0,.466,.116,.088,.097,.04,2)
 for(let j=0;j<3;j++)band(leg,j===1?strap:gun,0,.4+j*.079,.023,.091,.024,1.16)
 lathe(leg,iron,0,.068,-.017,[[.063,0],[.052,.066],[.069,.18],[.081,.25],[.072,.321],[.082,.34]],1.2).rotation.x=.083
 for(const y of [.15,.34]){band(leg,strap,0,y,-.002,.072,.022,1.19);stud(leg,s*.075,y,0)}
 ball(leg,shoe,0,.055,.064,.073,.062,.166,2)
 ball(leg,gap,0,.026,.067,.078,.025,.165,2)
 for(let j=0;j<7;j++)ball(leg,j===6?gun:iron,0,.074-j*.004,.02+j*.028,.075,.061-j*.004,.054,2)
 for(let j=0;j<4;j++)stud(leg,s*.084,.52+j*.071,.081-j*.01)
 leg.rotation.y=-s*.24;leg.rotation.x=-s*side*.108
 combine(leg)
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
 const fore=tube(arm,iron,0,-.24,.207,.063,.085,.275,24);fore.rotation.x=1.44
 for(let j=0;j<3;j++)band(arm,j===1?strap:gun,0,-.252+.014*j,.121+.092*j,.088-.006*j,.023).rotation.x=pi/2
 ball(arm,shoe,0,-.224,.412,.068,.084,.085,2)
 for(let j=0;j<4;j++){
 ball(arm,iron,s*.029,-.172-j*.032,.422,.048,.025,.076,2)
 stud(arm,s*.069,-.172-j*.032,.422,.005)}
 if(s===1){
 arm.add(weapon);weapon.position.set(0,-.221,.408);weapon.scale.y=.94
 band(weapon,strap,0,0,0,.024,.259)
 for(let i=0;i<10;i++)band(weapon,gun,0,-.111+i*.023,0,.0245,.003)
 ball(weapon,iron,0,-.156,0,.041,.046,.048,2)
 box(weapon,iron,0,.119,0,.037,.026,.331)
 tube(weapon,edge,0,.551,0,.022,.044,.849,4)
 tube(weapon,edge,0,1.047,0,0,.022,.144,4)
 box(weapon,gun,0,.389,.004,.061,.503,.008)
 combine(weapon)
 }else{
 const shield=group(arm,0,-.231,.469);shield.rotation.y=foe?1.92:-.24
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
 combine(arm)
 }
 combine(body)
 g.rotation.y=-side*1.12
 return {g,body,head,arms,weapon,legs,team}
}
const hero=knight(-1),rival=knight(1)
const sparks=Array.from({length:18},()=>{const m=box(scene,new T.MeshBasicMaterial({color:rand()<.5?0xffdb73:0xff6f12}),0,0,0,.009,.055,.009);m.visible=false;m.castShadow=false;return [m,rand()*8-4,rand()*6-1,rand()*5-2]})
const flash=new T.PointLight(0xffb541,0,4);flash.position.set(0,1.43,.5);scene.add(flash)
let event='',started=-5,last=0,pan=0,winner=null
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
}
canvas.addEventListener('pointermove',e=>pan=(e.offsetX/canvas.clientWidth-.5)*.8)
canvas.onpointerleave=()=>pan=0
function animate(ms){
 requestAnimationFrame(animate)
 if(document.hidden||ms-last<(reduce?90:24))return
 last=ms
 const t=ms/1000,u=Math.min(1,(t-started)/.94)
 const strike=sin(pi*Math.min(1,u*1.06))**3,impact=Math.max(0,1-Math.abs(u-.49)*7)
 for(const [i,k] of [hero,rival].entries()){
 const attacking=i===0?event==='attack'||event==='miss':event==='hit'||event==='block'
 const block=i===0&&event==='block'
 const hurt=i===0?event==='hit':event==='attack'
 const lunge=attacking?strike:0,bump=hurt?impact:0
 k.g.position.x=(i?1:-1)*(1.14-lunge*.82+bump*.16)
 k.body.position.y=.92+(reduce?0:.023*sin(t*2.7+i))-.082*lunge
 k.body.rotation.x=.124+.26*lunge-.29*bump
 k.body.rotation.y=-.13-.25*lunge
 k.head.rotation.y=.27+sin(t*.9+i)*.04
 k.arms[1].rotation.x=-.14-.6*lunge-(winner===i?1.54:0)
 k.arms[0].rotation.x=.075-(block?.94*strike:0)
 k.arms[0].rotation.y=-.22+(block?.93*strike:0)
 k.weapon.rotation.x=1.07+.07*sin(2*t+i)+1.27*lunge
 k.weapon.rotation.z=-.12-.12*lunge
 k.legs[0].position.z=(i?.2:-.2)+lunge*.18;k.legs[1].position.z=(i?-.2:.2)-lunge*.24
 if(winner!==null&&winner!==i){k.g.position.y=-.38;k.head.rotation.x=.48;k.body.rotation.x=.39}
 else{k.g.position.y=0;k.head.rotation.x=-.1}
 }
 const dt=(u-.44)*.94
 for(const [m,vx,vy,vz] of sparks){
 m.visible=event!=='miss'&&dt>0&&dt<.5&&!!event
 m.position.set(vx*dt,1.33+vy*dt-6*dt*dt,.25+vz*dt)
 m.rotation.z=vx*dt*5;m.scale.setScalar(Math.max(0,1-dt*2))
 }
 flash.intensity=event==='miss'?0:impact*1.6
 camera.position.set(reduce?0:pan+sin(t*.32)*.18,1.20+(reduce?0:impact*.068),Math.max(4.08,5.95/camera.aspect)-(reduce?0:strike*.25))
 camera.lookAt(0,1.034,0)
 renderer.render(scene,camera)
}
const arena=document.querySelector('.arena')
arena.addEventListener('swing',e=>{event=e.detail;started=performance.now()/1000})
arena.addEventListener('rival',e=>{const i=e.detail;winner=null;rival.team.color.set([0x772419,0x324331,0x2b313c,0x551726][i])})
arena.addEventListener('victor',e=>winner=e.detail?0:1)
canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;host.hidden=false;host.style.display='block'})
host.after(canvas);host.style.display='none'
new ResizeObserver(resize).observe(canvas)
resize();arena.dispatchEvent(new Event('ready3d'));requestAnimationFrame(animate)

