import * as T from './three.mjs'
import {mergeGeometries} from './merge.mjs'
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.05,110)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const host=document.querySelector('.arena-scene')
const canvas=renderer.domElement
canvas.className='keep'
renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.28
const fog=0xeab596
scene.fog=new T.FogExp2(fog,.036)
scene.background=new T.Color(fog)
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
const sky=obj(scene,new T.SphereGeometry(88,32,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;void main(){vec3 p=normalize(v);float a=distance(p,normalize(vec3(-.14,.2,-1.)));vec3 col=mix(vec3(1.,.67,.43),vec3(.125,.22,.35),smoothstep(.01,.56,p.y));col+=vec3(.75,.49,.17)*exp(-a*6.)+vec3(1.,.88,.5)*(1.-smoothstep(.056,.058,a));gl_FragColor=vec4(col,1.);}`}),0,0,0)
sky.castShadow=false
const sun=new T.DirectionalLight(0xffda9b,3.8)
sun.position.set(-5,7,-4);scene.add(sun)
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:23})
sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.018
scene.add(new T.HemisphereLight(0xc8e3ff,0xd39872,1.65))
const fill=new T.DirectionalLight(0xaccdff,1.85);fill.position.set(3,5,5);scene.add(fill)
const stone=[0x635768,0x89787a,0x736477,0x736776,0x948387],dark=0x241e29,wood=0x57342a
const pick=a=>a[Math.floor(rand()*a.length)]
for(let i=0;i<55;i++){
 const x=rand()*96-48,z=-22-rand()*34
 const h=5+rand()*9
 tube(world,pick([0x4c556c,0x465564,0x606580]),x,h/2-3,z,.06,6+rand()*7,h,6).rotation.z=rand()*.45-.23
 tube(world,0xe3cdca,x,h*.89-3,z,.01,1.8,h*.22,6)
}
const flags=[]
function banner(x,y,z,color){
 const pole=tube(world,wood,x,y,z,.034,.045,3.3,8)
 ball(world,0xc38942,x,y+1.68,z,.08,.14,.08)
 const cloth=obj(scene,new T.PlaneGeometry(1.8,.72,12,4),new T.MeshStandardMaterial({color,side:T.DoubleSide}),x,y+1.12,z)
 cloth.geometry.translate(.9,0,0);flags.push(cloth)
}
function tower(x,z,h,r,roof){
 tube(world,0x686072,x,h/2,z,r,r*1.12,h,12)
 for(let i=0;i<12;i++){
 const a=pi*i/6
 const batt=box(world,pick(stone),x+r*sin(a),h+.28,z+r*cos(a),r*.31,.7,r*.24)
 batt.rotation.y=a
 for(let j=0;j<2;j++){
 const y=h-1.6-j*2.15
 if(y<0)continue
 const slit=box(world,i%4===0?0xc57942:dark,x+r*1.03*sin(a),y,z+r*1.03*cos(a),.16,.83,.14);slit.rotation.y=a
 }}
 for(let y=.4;y<h;y+=1.02)tube(world,0x514958,x,y,z,r*(1.15-.12*y/h),r*(1.15-.12*y/h),.085,12)
 tube(world,0x978181,x,h-.18,z,r*1.17,r*1.12,.4)
 if(roof){tube(world,0x243146,x,h+1.68,z,.02,r*1.22,3.6);banner(x,h+3.1,z,0xaa2738)}
 else banner(x,h+1,z,0xb32c31)
}
for(const side of [-1,1]){
 tower(side*6.8,-10,6.6,1.7,true);tower(side*12,-15,6,2.1,false)
 tower(side*3.6,-14,5,1.28,false)
 box(world,0x564f5d,side*10,1.6,-12,14,4,2)
 for(let i=0;i<13;i++)box(world,0x746579,side*(3.6+i),3.88,-11.35,.61,.8,.69)
 for(let i=0;i<38;i++){
 const x=side*(rand()*15+1.8),z=-5-rand()*4,h=rand()*3+.6
 for(let k=0;k<3;k++)tube(world,pick([0x233d40,0x1d343b,0x293d45]),x,h*(.45+k*.23),z,0,h*(.31-k*.05),h*.82,7)
 }
}
box(world,0x473b43,0,-.42,0,18,.66,11)
for(let i=-9;i<=9;i++)for(let j=-6;j<=6;j++){
 const x=(i+(j%2)*.5)*.8,z=j*.57
 box(world,pick(stone),x,-.084-rand()*.021,z,.787,.17,.55).rotation.y=(rand()-.5)*.026
}
for(const r of [2.28,2.38]){
 const ring=obj(world,new T.RingGeometry(r,r+.026,72),0xd2a86d,0,.01,0);ring.rotation.x=-pi/2
}
for(let j=0;j<4;j++)for(let i=-9;i<=9;i++){
 const x=i*.87+(j%2)*.435
 if(j===3&&i%2===0)continue
 box(world,pick(stone),x,j*.36+.17,-3.15,.85,.35,.76)
}
const fires=[]
for(const side of [-1,1]){
 const x=side*3.28,z=-2.15
 banner(side*4.05,2,-3,side<0?0x086c81:0xb72831)
 box(world,wood,x,.7,z,.17,1.4,.17)
 tube(world,dark,x,1.43,z,.31,.14,.35)
 for(let j=0;j<6;j++)tube(world,0x171217,x+.28*sin(j*pi/3),1.65,z+.28*cos(j*pi/3),.025,.034,.48)
 const f=group(scene,x,1.58,z)
 for(let j=0;j<5;j++)ball(f,new T.MeshBasicMaterial({color:j?0xff8224:0xffeda1}),.11*sin(j*3),.24,.1*cos(j*3),.12,.21+rand()*.31,.11,0)
 const light=new T.PointLight(0xff791c,7,5);f.add(light);fires.push(f)
 for(let j=0;j<65;j++)ball(world,pick(stone),side*(2.5+rand()*3),.03,rand()*4-2,.1*rand(),.08*rand(),.09*rand(),0)
}
combine(world)
const metal=(color,m=.55)=>new T.MeshStandardMaterial({color,metalness:m,roughness:.36,flatShading:true})
const gold=metal(0xffbb4e,.42),iron=metal(0x9eaabe),edge=metal(0xdce9fb,.32),joint=metal(0x354151),black=0x100f16
function knight(side){
 const foe=side===1,team=metal(foe?0xab2033:0x00778c,.1)
 const g=group(scene,side*1.35,0,0),body=group(g,0,.92,0),head=group(body,0,.95,.03)
 const legs=[],arms=[]
 for(const s of [-1,1]){
 const leg=group(g,s*.16,.89,s*.21*-side)
 legs.push(leg)
 leg.rotation.z=s*.12
 ball(leg,joint,0,-.18,0,.136,.285,.148)
 ball(leg,iron,0,-.42,.07,.14,.145,.145)
 tube(leg,iron,0,-.61,0,.138,.093,.37,8)
 tube(leg,gold,0,-.47,0,.145,.144,.035,8)
 ball(leg,joint,0,-.785,.065,.132,.113,.215)
 for(let i=0;i<3;i++)box(leg,iron,0,-.77,.12+i*.055,.224,.109,.047)
 combine(leg)
 }
 tube(body,team,0,.06,0,.3,.405,.48)
 tube(body,gold,0,-.16,0,.41,.42,.045)
 box(body,team,0,.08,.314,.27,.54,.04)
 box(body,gold,0,.04,.34,.055,.35,.025)
 tube(body,joint,0,.39,0,.33,.287,.57)
 ball(body,iron,0,.493,0,.377,.365,.303)
 for(let i=0;i<3;i++)tube(body,i===0?gold:iron,0,.23+i*.074,0,.346,.352,.062)
 tube(body,wood,0,.17,0,.354,.356,.09)
 box(body,gold,0,.17,.354,.135,.11,.029)
 tube(body,team,0,.776,0,.258,.33,.154)
 const cape=box(body,team,0,.247,-.311,.65,1.08,.063);cape.rotation.x=.22
 for(let i=-2;i<3;i++){const m=box(body,i===0?gold:team,i*.128,.23,-.342,.054,1.12,.064);m.rotation.x=.22}
 ball(head,iron,0,.132,0,.286,.31,.272,2)
 tube(head,iron,0,.027,0,.27,.207,.32,10)
 box(head,black,0,.12,.233,.439,.093,.091)
 box(head,gold,0,.18,.24,.49,.038,.101)
 box(head,iron,0,.107,.301,.048,.161,.044)
 for(let i=-2;i<=2;i++)box(head,black,i*.054,-.032,.246,.019,.101,.027)
 for(const s of [-1,1])ball(head,gold,s*.264,.11,0,.048,.079,.077)
 for(let i=0;i<9;i++)ball(head,team,0,.455+.16*sin(.49*i),.08-i*.066,.078,.115,.109)
 const crown=group(head,0,.29,0)
 tube(crown,gold,0,0,0,.264,.26,.061)
 for(let i=0;i<8;i++)tube(crown,gold,.24*sin(i*pi/4),.088,.24*cos(i*pi/4),.001,.088,.178,4)
 crown.visible=false;combine(crown);combine(head)
 const weapon=group(body,0,0,0)
 for(const s of [-1,1]){
 const arm=group(body,s*.414,.646,0)
 arms.push(arm)
 ball(arm,joint,0,-.167,0,.13,.245,.144)
 for(let j=0;j<3;j++)tube(arm,j===1?gold:iron,0,.015-j*.074,0,.18-j*.012,.211-j*.01,.099,9)
 ball(arm,iron,0,.092,0,.199,.122,.193)
 ball(arm,gold,s*.185,0,.04,.036,.048,.049)
 ball(arm,joint,0,-.32,.19,.132,.125,.254)
 for(let j=0;j<3;j++){const guard=tube(arm,j===2?gold:iron,0,-.312,.13+.089*j,.124,.139,.085,8);guard.rotation.x=pi/2}
 ball(arm,wood,0,-.32,.435,.115,.123,.123)
 if(s===1){
 arm.add(weapon);weapon.position.set(0,-.32,.435);weapon.scale.y=.81
 tube(weapon,wood,0,0,0,.038,.039,.41)
 ball(weapon,gold,0,-.24,0,.071,.085,.071)
 box(weapon,gold,0,.18,0,.13,.069,.45)
 tube(weapon,edge,0,.81,0,.051,.092,1.2,4)
 tube(weapon,edge,0,1.522,0,0,.051,.23,4)
 box(weapon,joint,0,.637,.011,.106,.844,.017)
 combine(weapon)
 }else{
 const shield=group(arm,0,-.27,.55)
 shield.rotation.y=foe?1.64:-.53
 for(const [color,r,d] of [[gold,.436,0],[team,.396,.026]]){
 const part=tube(shield,color,0,0,d,r,r,.074,10);part.rotation.x=pi/2
 }
 for(let i=0;i<10;i++)ball(shield,gold,.345*sin(i*pi/5),.345*cos(i*pi/5),.08,.023,.023,.023,0)
 for(const a of [0,pi/2])box(shield,gold,0,0,.082,.076,.57,.047).rotation.z=a+(foe?pi/4:0)
 ball(shield,edge,0,0,.109,.119,.119,.069)
 combine(shield)
 }
 combine(arm)
 }
 combine(body)
 g.rotation.y=-side*1.08
 return {g,body,head,arms,weapon,legs,team,crown}
}
const hero=knight(-1),rival=knight(1)
const sparks=Array.from({length:28},()=>{const m=box(scene,new T.MeshBasicMaterial({color:rand()<.5?0xffdb73:0xff6f12}),0,0,0,.028,.095,.028);m.visible=false;m.castShadow=false;return [m,rand()*8-4,rand()*6-1,rand()*5-2]})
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
 k.g.position.x=(i?1:-1)*(1.36-lunge*.97+bump*.16)
 k.body.position.y=.92+(reduce?0:.023*sin(t*2.7+i))-.082*lunge
 k.body.rotation.x=.026+.26*lunge-.29*bump
 k.body.rotation.y=-.13-.32*lunge
 k.head.rotation.y=.27+sin(t*.9+i)*.04
 k.arms[1].rotation.x=-.26-.6*lunge-(winner===i?1.54:0)
 k.arms[0].rotation.x=-.1-(block?.94*strike:0)
 k.arms[0].rotation.y=-.22+(block?.93*strike:0)
 k.weapon.rotation.x=.47+.07*sin(2*t+i)+2.17*lunge
 k.weapon.rotation.z=-.12-.12*lunge
 k.legs[0].rotation.x=-lunge*.32;k.legs[1].rotation.x=lunge*.28
 if(winner!==null&&winner!==i){k.g.position.y=-.38;k.head.rotation.x=.48;k.body.rotation.x=.39}
 else{k.g.position.y=0;k.head.rotation.x=0}
 }
 for(const f of flags){
 const p=f.geometry.attributes.position
 for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,.15*x*sin(4*x-4*t+p.getY(i)))}
 p.needsUpdate=true
 }
 fires.forEach((f,i)=>f.scale.y=1+.14*sin(t*12+i)+.1*sin(t*21))
 const dt=(u-.44)*.94
 for(const [m,vx,vy,vz] of sparks){
 m.visible=event!=='miss'&&dt>0&&dt<.5&&!!event
 m.position.set(vx*dt,1.54+vy*dt-6*dt*dt,.25+vz*dt)
 m.rotation.z=vx*dt*5;m.scale.setScalar(Math.max(0,1-dt*2))
 }
 flash.intensity=event==='miss'?0:impact*8
 camera.position.set(reduce?0:pan+sin(t*.32)*.18,1.55+(reduce?0:impact*.068),Math.max(5.48,7.63/camera.aspect)-(reduce?0:strike*.25))
 camera.lookAt(0,1.39,0)
 renderer.render(scene,camera)
}
const arena=document.querySelector('.arena')
arena.addEventListener('swing',e=>{event=e.detail;started=performance.now()/1000})
arena.addEventListener('rival',e=>{const i=e.detail;winner=null;rival.team.color.set([0xc72830,0x43763c,0x653ca3,0x87132c][i]);rival.crown.visible=i===3})
arena.addEventListener('victor',e=>winner=e.detail?0:1)
canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;host.hidden=false;host.style.display='block'})
host.after(canvas);host.style.display='none'
new ResizeObserver(resize).observe(canvas)
resize();arena.dispatchEvent(new Event('ready3d'));requestAnimationFrame(animate)

