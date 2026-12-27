import {trajectory} from './steel.mjs?v=42'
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
const iron=steel(0xacb5b8,.37),edge=steel(0xe7ebed,.21),gun=steel(0x474441,.43),brass=steel(0xc8a469,.35)
const wear=document.createElement('canvas')
wear.width=wear.height=512
const patina=wear.getContext('2d')
patina.fillStyle='#ccc';patina.fillRect(0,0,512,512)
for(let i=0;i<5200;i++){
 const x=rand()*512,y=rand()*512
 patina.beginPath();patina.moveTo(x,y);patina.lineTo(x+rand()*55,y+rand()*(i%7?3:28))
 patina.lineWidth=.2+rand();patina.strokeStyle=i%4?'#fff5':'#16140f58';patina.stroke()
}
const scuffs=new T.CanvasTexture(wear)
scuffs.wrapS=scuffs.wrapT=T.RepeatWrapping;scuffs.anisotropy=4
for(const mat of [iron,gun,edge,brass]){mat.bumpMap=scuffs;mat.bumpScale=.003;mat.roughnessMap=scuffs}
// Surface textures. UV windows sample the four swatches without image processing.
const atelier=[]
const atlas=new T.TextureLoader().load(new URL('armour.png',import.meta.url).href,()=>{
 for(const t of atelier)t.needsUpdate=true
})
function swatch(u,v){
 const t=new T.Texture()
 t.source=atlas.source
 t.offset.set(.01+u*.5,.01+v*.5);t.repeat.set(.48,.48)
 t.anisotropy=4;t.colorSpace=T.SRGBColorSpace
 atelier.push(t)
 return t
}
const scaleSteel=swatch(0,1),leather=swatch(1,1),damask=swatch(0,0),chasing=swatch(1,0)
const tooled=new T.MeshStandardMaterial({map:chasing,bumpMap:chasing,bumpScale:.0025,color:0xd9e1eb,metalness:.49,roughness:.48})
function wool(c){
 const m=new T.MeshStandardMaterial({map:damask,bumpMap:damask,bumpScale:.0026,color:c,roughness:.96})
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   float weave = texture2D(map, vMapUv).r;
   diffuseColor.rgb *= .32 + weave * 2.45;
  `)
 }
 return m
}
const gap=0x100e0c
const hide=(c,r)=>new T.MeshStandardMaterial({color:c,map:leather,bumpMap:leather,bumpScale:.003,roughness:r})
const shoe=hide(0x98675c,.8),strap=hide(0xf7debe,.62)
iron.map=scaleSteel;iron.color.set(0xf5f7fb);iron.metalness=.69;iron.roughness=.38
gun.map=scaleSteel;gun.color.set(0x778391);gun.metalness=.64
const paving=new T.TextureLoader().load(new URL('stone.png',import.meta.url).href)
paving.colorSpace=T.SRGBColorSpace
paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(3.2,3.2);paving.anisotropy=8
const slabs=new T.MeshStandardMaterial({map:paving,bumpMap:paving,bumpScale:.019,roughness:.83,metalness:.015,color:0xbac7d3,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:1})
slabs.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  diffuseColor.a *= 1. - smoothstep(1.95, 4.9, length(vMapUv-vec2(1.6))*3.75);
  #include <opaque_fragment>
 `)
}
const pavingMesh=obj(scene,new T.PlaneGeometry(12,12,10,10),slabs,0,-.013,0)
pavingMesh.rotation.x=-pi/2;pavingMesh.castShadow=pavingMesh.receiveShadow=false;pavingMesh.renderOrder=-5
pavingMesh.visible=false
const glint=new T.DirectionalLight(0xffdfaa,1.81)
glint.position.set(1.7,1.8,-2.8)
scene.add(glint)
const fresnel=new T.DirectionalLight(0xd0e6ff,.83)
fresnel.position.set(-2.2,1.3,1.8);scene.add(fresnel)
function trim(p,c,points,r=.006){
 return obj(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x))),20,r,5,false),c,0,0,0)
}
const mailTex=document.createElement('canvas');mailTex.width=mailTex.height=256
const ct=mailTex.getContext('2d')
ct.fillStyle='#181919';ct.fillRect(0,0,256,256)
for(let i=0;i<32;i++)for(let j=-1;j<17;j++){
 ct.beginPath();ct.ellipse(j*16+(i%2)*8,i*8,7,5,.3,.2,6)
 ct.strokeStyle=i%2?'#73736e':'#91908b';ct.lineWidth=2;ct.stroke()
}
const rings=new T.CanvasTexture(mailTex);rings.colorSpace=T.SRGBColorSpace;rings.anisotropy=4
rings.wrapS=rings.wrapT=T.RepeatWrapping;rings.repeat.set(3.2,1.12)
const mail=new T.MeshStandardMaterial({map:rings,color:0x9ca6ab,metalness:.41,roughness:.5,bumpMap:rings,bumpScale:.0018})
function lathe(p,c,x,y,z,profile,depth=1){
 const geo=new T.LatheGeometry(profile.map(([r,a])=>new T.Vector2(r,a)),40)
 // Preserve weave scale along bands of different heights.
 if(c===mail){
  const uv=geo.attributes.uv
  const circumference=profile.reduce((sum,[r])=>sum+r,0)*2*pi/profile.length
  for(let j=0;j<uv.count;j++){
   uv.setXY(j,uv.getX(j)*circumference*1.15,profile[j%profile.length][1]*3.45)
  }
 }
 const part=obj(p,geo,c,x,y,z);part.scale.z=depth;return part
}
function band(p,m,x,y,z,r,h,d=1){
 const b=tube(p,m,x,y,z,r,r,h,40);b.scale.z=d;return b
}
function stud(p,x,y,z,r=.008){ball(p,brass,x,y,z,r,r,r,1)}
// Curved armour is built from successive asymmetric cross sections. Radii, heights in metres.
function plateShell(parent,material,rows){
 const coords=[],uv=[],ix=[],N=48
 rows.forEach(([h,r,front,back,lip=0,tail=0,ridge=0],j)=>{
  for(let n=0;n<=N;n++){
   const angle=2*pi*n/N,c=cos(angle),s=sin(angle)
   coords.push(r*s,h-lip*Math.max(0,c)**3-tail*Math.max(0,-c)**3,c*(c>0?front:back)+ridge*Math.max(0,c)**24)
   uv.push(n/N,j/(rows.length-1))
   const a=j*(N+1)+n
   if(n<N&&j)ix.push(a-N-1,a-N,a,a-N-1,a,a-1)
  }
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 return obj(parent,geo,material,0,0,0)
}
// The visor and skull are different shells. Vent holes follow the projecting face.
function helm(k,guard){
 const rim=guard?brass:edge
 const tail=guard?.151:.128
 // Pointed bascinet or low, ridged skull with pivoted brow.
 const peak=guard?.146:.18
 plateShell(k,gun,[[-.101,.086,.084,.093],[.001,.101,.112,.114],[.049,.101,.111,.111],[.099,.071,.091,.087]])
 plateShell(k,guard?gun:iron,[[.016,.107,.115,tail,0,.086],[.033,.108,.122,tail,0,.082],
   [.069,.103,.109,.114,0,.022,.004],[.112,.083,.086,.09,0,0,.006],
   [peak-.023,guard?.065:.038,.042,.053,0,0,.005],[peak,.002,.001,.005]])
 plateShell(k,rim,[[.013,.11,.119,tail+.003,0,.085],[.02,.11,.12,tail+.003,0,.086]])
 trim(k,rim,[[0,.03,.127],[0,.099,.098],[0,peak,.003],[0,.116,-.086],[0,.031,-tail]],.0028)
 for(const dir of [-1,1]){
  trim(k,guard?brass:gun,[[dir*.106,.018,-.021],[dir*.089,.079,-.04],[dir*.058,.123,-.028],[0,peak,-.003]],.0022)
  if(guard)trim(k,brass,[[dir*.101,.023,.051],[dir*.083,.084,.049],[dir*.064,.119,.021],[0,peak,.002]],.002)
 }
 plateShell(k,gap,[[-.024,.103,.134,.112],[.042,.104,.131,.116]])
 const brow=guard?.153:.133
 plateShell(k,iron,[[.019,.111,brow,.115,.013,.018,.006],[.041,.108,.13,.114,.014,.017,.007],[.069,.102,.107,.109,.009,.017,.002]])
 plateShell(k,rim,[[.016,.112,brow+.002,.116,.013,.018,.006],[.022,.112,brow+.002,.116,.013,.018,.006]])
 const rise=guard?.042:.014
 const mask=iron
 plateShell(k,mask,[[-.109,.078,.099,.096,.011],[-.088,.091,.115,.098,.014,0,.012],
  [-.038,.106,.133,.107,.007,0,rise],[.005,.111,.135,.109,.014,0,.012]])
 plateShell(k,rim,[[-.111,.079,.102,.097,.012],[-.105,.082,.107,.097,.012]])
 plateShell(k,rim,[[.001,.111,.137,.109,.014,0,.013],[.006,.112,.137,.109,.014,0,.013]])
 trim(k,edge,[[0,-.013,.15],[0,-.046,.134+rise],[0,-.104,.126],[0,-.119,.105]],.002)
 for(const s of [-1,1]){
  const hinge=box(k,gun,s*.108,.015,0,.012,.056,.028)
  hinge.rotation.x=-.45
  for(const [x,r,c] of [[.109,.022,gun],[.115,.016,rim],[.119,.007,brass]])ball(k,c,s*x,.039,.006,.005,r,r,2)
  for(let j=1;j<=6;j++){
   const a=j*.159
   for(let h=0;h<4;h++){
    const vent=ball(k,gap,s*(.109-.003*h)*sin(a),-.021-h*.016,(.136-.0026*h)*cos(a)+(.012+(rise-.012)*(h===1?.92:.55))*cos(a)**24,.0039,guard?.007:.0048,.004)
    vent.rotation.z=s*.31
   }
   stud(k,.109*s*sin(a),.037,.132*cos(a)+.008*cos(a)**24,.0028)
  }
 }
}
// A raised fluted edge and rolled hem on a sheet of plate.
// Sections go from the inner edge of the armour outwards around the limb.
function lame(p,c,rows,side=1,edging=gun){
 const N=32,pos=[],uv=[],ix=[],hem=[]
 for(let j=0;j<rows.length;j++){
  const [y,rx,rz,x,width,fall]=rows[j]
  for(let n=0;n<=N;n++){
   const a=(n/N-.5)*width,v=cos(a),u=sin(a)
   const point=[side*(x+rx*v),y-fall*v,rz*u]
   pos.push(...point);uv.push(n/N,j/(rows.length-1))
   if(j===rows.length-1)hem.push(point)
   const i=j*(N+1)+n
   if(n&&j) ix.push(i-N-2,i-1,i,i-N-2,i,i-N-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(side===1?ix.reverse():ix);geo.computeVertexNormals()
 obj(p,geo,c,0,0,0)
 trim(p,edging,hem,.004)
 for(const n of [4,28])stud(p,...hem[n],.005)
}
function heraldry(n){
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=512
 const pen=stamp.getContext('2d')
 pen.fillStyle='#efe5cf';pen.fillRect(0,0,512,512)
 pen.fillStyle=['#093a4d','#862313','#332967','#304021','#701c39','#233861'][n]
 pen.fillRect(0,0,512,512)
 pen.save()
 pen.globalAlpha=.24;pen.fillStyle='#180f0c';pen.fillRect(256,0,256,512)
 pen.restore()
 pen.fillStyle='#e6c688'
 // Field marks echo the six profile devices.
 const signs=['M223 56H289V159H421V222H289V410H223V222H91V159H223Z',
 'M55 231L256 64L457 231V312L256 155L55 312ZM139 313L256 217L373 313V382L256 292L139 382Z',
 'M76 98L176 189L256 68L336 189L436 98L380 274H132ZM138 291H374V324H138Z',
 'M256 53L404 190L256 379L108 190ZM256 132L170 190L256 288L342 190Z',
 'M0 0L490 382V490L0 108ZM118 0L512 300V322L92 0Z',
 'M122 95H177V142H224V95H288V142H335V95H390V199L349 216V328H287V244H225V328H163V216L122 199Z']
 pen.fill(new Path2D(signs[n]),'evenodd')
 for(let j=0;j<3900;j++){
  const x=rand()*512,y=rand()*512
  pen.fillStyle=rand()<.52?'#26180550':'#ffeebc40'
  pen.fillRect(x,y,rand()*3,rand()*4)
 }
 for(let j=0;j<84;j++){
  pen.beginPath();const x=rand()*512,y=rand()*512
  pen.moveTo(x,y);pen.lineTo(x+rand()*65,y-rand()*75)
  pen.strokeStyle=j%3?'#dac79350':'#20160080';pen.lineWidth=rand()*2;pen.stroke()
 }
 const map=new T.CanvasTexture(stamp);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0018,roughness:.71,metalness:.15})
}
const devices=Array.from({length:6},(_,n)=>heraldry(n))
function escutcheon(shield,foe){
 const vertices=[],uv=[],ix=[],N=24
 function point(u,v){
  const half=.285*(1-.018*v-.98*v**3.25)
  return new T.Vector3(half*u,.285-.652*v-.037*(1-v)*(1-u*u),.054-.077*u*u*(1-v**3)-.021*v)
 }
 for(let j=0;j<=N;j++)for(let n=0;n<=N;n++){
  const a=j*(N+1)+n,p=point(n*2/N-1,j/N)
  vertices.push(...p.toArray());uv.push(.5+p.x/.574,1-j/N)
  if(j&&n)ix.push(a-N-2,a-1,a,a-N-2,a,a-N-1)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(ix);geo.computeVertexNormals()
 const face=obj(shield,geo,devices[foe?1:0],0,0,0)
 shield.device=face
 const reverse=geo.clone()
 reverse.setIndex(ix.slice().reverse());reverse.computeVertexNormals()
 obj(shield,reverse,strap,0,0,-.028)
 const rim=[]
 for(let a=0;a<N;a++)rim.push(point(2*a/N-1,0))
 for(let a=0;a<N;a++)rim.push(point(1,a/N))
 for(let a=N;a>=0;a--)rim.push(point(-1,a/N))
 for(let j=0;j<rim.length;j+=2){
  const v=rim[j].clone().multiplyScalar(.935)
  stud(shield,v.x,v.y,v.z+.015,.006)
 }
 for(const [z,r,c] of [[-.009,.018,gun],[.004,.008,brass]]){
  obj(shield,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),88,r,6,true),c,0,0,z)
 }
 for(const x of [-.107,.107]){
  trim(shield,strap,[[x,-.21,.001],[x,-.08,-.059],[x,.066,-.072],[x,.226,-.012]],.019)
  stud(shield,x,.205,-.015,.009)
  stud(shield,x,-.18,.002,.009)
 }
 combine(shield)
 return [...shield.children].find(m=>devices.includes(m.material))
}
function knight(side){
 const foe=side===1,team=wool(foe?0x912921:0x125165)
 const g=group(scene,side*1.12,0,0),body=group(g,0,.917,0),head=group(body,0,.728,.043)
 const legs=[],arms=[],elbows=[];let shield
 for(const s of [-1,1]){
 const foot=group(g),shin=group(g),upper=group(g)
 legs.push({foot,shin,upper,s})
 lathe(upper,foe?gun:iron,0,0,0,[[.085,0],[.093,.025],[.112,.3],[.103,.43]],1.12)
 for(let j=0;j<4;j++)stud(upper,s*.086,.06+j*.076,.07)
 band(upper,strap,0,.132,0,.104,.036,1.14)
 box(upper,brass,s*.101,.134,0,.01,.03,.046)
 // Tapered greaves and sabatons. The raised centre of each poleyn follows the shin.
 lathe(shin,iron,0,0,0,[[.063,0],[.052,.068],[.059,.17],[.078,.257],[.071,.317],[.067,.395]],1.18)
 for(const y of [.054,.29,.353]){band(shin,y<.35?strap:gun,0,y,0,y<.1?.058:.077,.016,1.18);stud(shin,s*(y<.1?.058:.077),y,0,.005)}
 trim(shin,edge,[[0,.023,.071],[0,.141,.069],[0,.264,.094],[0,.362,.083]],.003)
 ball(shin,mail,0,.412,0,.082,.094,.084,3)
 const knee=group(shin,0,.414,0)
 plateShell(knee,iron,[[-.073,.076,.087,.055,.022],[-.025,.094,.101,.061,.014,0,.016],
  [.009,.093,.104,.068,.015,0,.024],[.054,.083,.095,.051,.003,0,.01],[.072,.081,.088,.048]])
 lame(knee,foe?gun:iron,[[.081,.031,.042,.051,3.54,.024],[.007,.054,.084,.057,3.98,.006],[-.053,.035,.041,.045,4.14,.017]],s)
 stud(knee,s*.111,.007,.013,.009)
 trim(knee,edge,[[0,-.094,.088],[0,-.019,.126],[0,.058,.103]],.0028)
 combine(knee)
 ball(foot,shoe,0,.047,.061,.071,.047,.159,2)
 ball(foot,gap,0,.026,.067,.078,.025,.165,2)
 for(let j=0;j<7;j++)ball(foot,j===6?gun:iron,0,.086-j*.005,.024+j*.027,.078-j*.001,.065-j*.004,.051,2)
 upper.scale.set(.86,1,.87);shin.scale.set(.84,1,.88);foot.scale.set(.84,1,.96)
 combine(upper);combine(shin);combine(foot)
 }
 // Short mail skirt. A fitted, pointed waist carries two crossing leather belts.
 lathe(body,mail,0,0,0,[[.22,-.164],[.219,-.151],[.202,-.04],[.154,.197]],.78)
 lathe(body,team,0,0,0,[[.226,-.104],[.207,.026],[.169,.165],[.197,.34],[.218,.47],[.142,.605]],.73)
 for(let j=0;j<3;j++){
  const r=.208-j*.015,y=.048+j*.042
  lathe(body,foe?gun:iron,0,y,0,[[r,0],[r,.009],[r-.018,.062]],.77)
  band(body,gun,0,y,0,r+.001,.005,.77)
 }
 plateShell(body,foe?gun:iron,[[.185,.161,.129,.114,.035,0,.013],[.245,.164,.141,.129,.046,0,.021],
   [.341,.189,.162,.137,.03,0,.028],[.424,.215,.176,.143,.019,0,.028],[.488,.217,.165,.141,.006,0,.025],
   [.549,.194,.134,.128,0,0,.012],[.591,.15,.111,.111,0,0,.005],[.598,.118,.098,.098]])
 plateShell(body,gun,[[.186,.163,.133,.119,.034,0,.019],[.202,.167,.138,.12,.038,0,.021]])
 trim(body,edge,[[0,.165,.156],[0,.32,.196],[0,.409,.205],[0,.489,.19],[0,.591,.11]],.002)
 for(const leg of legs){
  const tasset=group(leg.upper,0,.418,.089)
  tasset.rotation.y=leg.s*.27;tasset.rotation.z=-leg.s*.065
  tasset.rotation.x=-.04
  const leaf=group(tasset)
  leaf.rotation.y=-pi/2
  lame(leaf,iron,[[.054,.101,.091,0,2.38,.009],[-.015,.119,.099,.001,2.37,0],
   [-.126,.108,.122,.001,2.3,.005],[-.19,.114,.132,0,2.22,.011],[-.206,.119,.133,.001,2.23,.007]],1,foe?brass:gun)
  for(const z of [-1,1]){
   const frog=box(leaf,strap,.094,.035,z*.054,.017,.111,.03);frog.rotation.z=.12
   stud(leaf,.105,.061,z*.054,.007)
   trim(leaf,gun,[[.096,-.027,z*.061],[.088,-.111,z*.075],[.085,-.196,z*.091]],.0025)
   stud(leaf,.09,-.033,z*.05,.005)
  }
  combine(leaf)
 }
 for(let j of [-1,1]){
  const h=j*.12
  trim(body,gun,[[h,.545,.11],[h*.76,.464,.154],[h*.44,.378,.166],[h*.11,.231,.151]],.0025)
  trim(body,gun,[[h,.547,-.106],[h*.9,.446,-.13],[h*.65,.348,-.127],[h*.31,.205,-.116]],.005)
  box(body,strap,.187*j,.127,.046,.048,.095,.089).rotation.z=j*.17
  stud(body,.209*j,.15,.066,.007)
 }
 for(const s of [-1,1]){
  const sash=group(body,0,s===1?.146:.116,0)
  sash.rotation.z=s*.206
  band(sash,strap,0,0,0,.195,s===1?.049:.044,.855)
  for(const h of [-.018,.018])band(sash,shoe,0,h,0,.197,.003,.86)
  for(let n=-6;n<=6;n++)stud(sash,.196*sin(n*.22),0,.169*cos(n*.22),.0042)
  if(s===1){
   box(sash,gun,0,0,.17,.071,.044,.014)
   for(const e of [-1,1]){
    box(sash,brass,e*.033,0,.178,.007,.049,.008)
    box(sash,brass,0,.022*e,.178,.067,.006,.008)
   }
   box(sash,brass,.019,0,.182,.047,.005,.005)
  }
  combine(sash)
 }
 // The coif joins the bevor and cuirass, leaving the chin clear on a turn.
 lathe(body,mail,0,0,0,[[.203,.538],[.166,.578],[.111,.609],[.091,.656],[.094,.714]],.94)
 lathe(body,gun,0,0,0,[[.172,.567],[.167,.575],[.116,.608],[.108,.622]],.96)
 band(body,edge,0,.621,0,.11,.005,.96)
 helm(head,foe)
 combine(head)
 const weapon=group(body)
 for(const s of [-1,1]){
 const arm=group(body,s*.216,.528,0)
 arms.push(arm)
 ball(arm,mail,0,-.131,.011,.077,.213,.082,3)
 lathe(arm,mail,0,0,0,[[.075,-.29],[.081,-.174],[.087,-.101],[.093,-.012],[.074,.042]],1.05)
 // A single sloping shoulder cap with articulated lower leaves.
 const cap=foe?gun:iron
 for(let j=0;j<(foe?3:2);j++){
  const y=-.086+j*.037
  lame(arm,j===1?tooled:iron,[[y+.054,.088,.097,0,4.64,.019],[y+.011,.094,.107,.009,4.63,.023],[y-.015,.101,.112,.009,4.6,.026]],s)
 }
 ball(arm,cap,0,.032,0,.097,.063,.104,3)
 lame(arm,cap,[[.099,.009,.014,-.028,4.45,0],[.095,.043,.058,-.017,4.67,.008],[.079,.089,.092,-.008,4.81,.019],
  [.044,.109,.12,.004,4.66,.018],[.005,.128,.126,.003,4.58,.027],[-.002,.132,.128,.004,4.53,.031]],s,foe?brass:edge)
 for(const z of [-1,1]){
  trim(arm,foe?brass:gun,[[-s*.016,.092,z*.04],[s*.075,.06,z*.06],[s*.105,.013,z*.067],[s*.116,-.023,z*.068]],.0023)
  stud(arm,s*.124,-.012,z*.048,.005)
 }
 band(arm,strap,0,-.196,0,.081,.025,1.09)
 band(arm,iron,0,-.222,0,.078,.021,1.08)
 for(const a of [-.6,0,.6])stud(arm,s*.082*cos(a),-.197,.089*sin(a),.0045)
 ball(arm,gun,0,-.301,.034,.072,.077,.081,2)
 lame(arm,iron,[[-.238,.075,.069,0,4.41,0],[-.291,.098,.099,0,4.47,.012],[-.345,.063,.076,0,4.02,.014]],s)
 stud(arm,s*.099,-.298,.012,.007)
 const elbow=group(arm,0,-.302,.041);elbows.push(elbow)
 const lower=group(elbow,0,.26,-.048)
 const fore=tube(lower,iron,0,-.24,.207,.063,.085,.275,24);fore.rotation.x=1.44
 for(let j=0;j<3;j++)band(lower,j===1?strap:gun,0,-.252+.014*j,.121+.092*j,.088-.006*j,.023).rotation.x=pi/2
 ball(lower,shoe,0,-.224,.412,.067,.082,.076,3)
 band(lower,tooled,0,-.231,.266,.081,.099,1.05).rotation.x=pi/2
 for(let j=0;j<4;j++){
  const y=-.176-j*.033
  ball(lower,gun,-s*.041,y,.443,.026,.019,.042,2)
  ball(lower,iron,-s*.023,y,.479,.03,.018,.019,2)
 }
 ball(lower,iron,s*.033,-.156,.446,.034,.027,.063,2).rotation.z=.62*s
 for(let j=0;j<4;j++){
 ball(lower,iron,s*.029,-.172-j*.032,.422,.048,.025,.076,2)
 stud(lower,s*.069,-.172-j*.032,.422,.005)}
 if(s===1){
 lower.add(weapon);weapon.position.set(0,-.221,.408);weapon.scale.y=.94
 band(weapon,strap,0,0,0,.024,.259)
 for(let i=0;i<10;i++)band(weapon,gun,0,-.111+i*.023,0,.0245,.003)
 ball(weapon,iron,0,-.156,0,.041,.046,.048,2)
 box(weapon,iron,0,.119,0,.029,.022,.286)
 tube(weapon,edge,0,.551,0,.016,.029,.849,4)
 tube(weapon,edge,0,1.047,0,0,.016,.144,4)
 box(weapon,gun,0,.389,.004,.024,.503,.017)
 for(const sign of [-1,1]){ball(weapon,brass,0,.102,sign*.143,.016,.021,.014);box(weapon,edge,0,.114,sign*.116,.022,.018,.072).rotation.x=.25*sign}
 ball(weapon,brass,0,-.158,.032,.026,.028,.019)
 combine(weapon)
 }else{
 shield=group(lower,0,-.231,.469);shield.rotation.y=foe?1.92:-.24
 shield.device=escutcheon(shield,foe)
 }
 combine(lower)
 for(const m of lower.children)if(m.isMesh){m.geometry.translate(0,.224,-.411).scale(.772,.83,.956).translate(0,-.224,.411)}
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
  if(i===1)band(mount,mail,0,-.145,0,.222,.011,.79)
  if(i===2)band(mount,brass,0,.033,.005,.111,.009,1.21)
  if(i===3)for(let s of [-1,1])box(mount,brass,s*.232,.222,.005,.028,.081,.013).rotation.z=s*.62
  if(i===4)for(let d of [-1,1])box(mount,brass,d*.064,.43,.165,.017,.19,.014).rotation.z=d*.7
  if(i===5)for(let d of [-1,1])ball(mount,brass,0,.12,d*.164,.023,.023,.022,2)
  if(i===6)for(let j=-2;j<3;j++){
   const crest=ball(mount,k.team,j*.011,.171,-.065,.017,.119,.034,2)
   crest.rotation.x=-.64;crest.rotation.z=j*.12
  }
  if(i===7)for(let j=0;j<5;j++){
   const a=j*pi/2.5
   stud(mount,.082*sin(a),.08*cos(a),.057,.011)
  }
  if(i===8)for(let j=-5;j<=5;j++)ball(mount,brass,.2*sin(j*.23),.51-.1*cos(j*.23),.201*cos(j*.23),.018,.021,.016)
  combine(mount);mount.visible=false;gear.push(mount)
 }
 return tier=>gear.forEach((g,i)=>g.visible=i<tier)
}
const dress=[armour(hero),armour(rival)]
// Local occlusion keeps a boot grounded when the sun is behind the fighter.
const pad=document.createElement('canvas')
pad.width=pad.height=128
const pen=pad.getContext('2d')
const pool=pen.createRadialGradient(64,64,1,64,64,64)
pool.addColorStop(0,'rgba(24,16,8,0.68)');pool.addColorStop(1,'rgba(24,16,8,0)')
pen.fillStyle=pool;pen.fillRect(0,0,128,128)
const shadowTex=new T.CanvasTexture(pad)
const footShadows=[]
for(const k of [hero,rival])for(const leg of k.legs){
 const shadow=obj(k.g,new T.PlaneGeometry(.38,.57),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}),0,.003,0)
 shadow.rotation.x=-pi/2;shadow.castShadow=shadow.receiveShadow=false
 footShadows.push([leg.foot,shadow])
}
const honours=[hero,rival].map(k=>Array.from({length:8},(_,j)=>{
 const a=pi*(j+.5)/4
 const mark=group(k.shield,.157*sin(a),.177*cos(a),.063-.027*sin(a)**2)
 box(mark,brass,0,0,.01,.048,.048,.008).rotation.z=pi/4
 stud(mark,0,0,.017,.013)
 mark.visible=false
 return mark
}))
// Woven livery. A faded linen pale and embroidered kestrel are shaded by the
// same damask relief as the rest of the cloth. No baked light on moving folds.
function embroidery(colour,foe) {
 const cloth=wool(colour)
 const make=cloth.onBeforeCompile
 const clothMap=document.createElement('canvas')
 clothMap.width=512;clothMap.height=1024
 const c=clothMap.getContext('2d')
 c.fillStyle='#ccc1a3'
 c.fillRect(foe?283:92,0,137,1024)
 const gold='#bb904d',white='#e1d6b8',ink='#4d3222'
 function diamond(x,y,r,paint){
  c.fillStyle=paint;c.beginPath();c.moveTo(x,y-r*1.7)
  c.lineTo(x+r,y);c.lineTo(x,y+r*1.7);c.lineTo(x-r,y);c.fill()
 }
 for(const x of [18,foe?285:92,foe?422:229,494]){
  c.fillStyle=gold;c.fillRect(x-5,0,10,1024)
  c.fillStyle=ink;c.fillRect(x-2,0,4,1024)
  for(let j=0;j<20;j++)diamond(x,24+j*52,6,gold)
 }
 for(let y=42;y<980;y+=78){
  for(const x of [foe?351:161,foe?136:362]){
   const tone=x===(foe?351:161)?ink:gold
   c.fillStyle=tone
   c.save();c.translate(x,y)
   c.fill(new Path2D('M0 -25Q-11 -7 -3 7Q-12 -16 -18 -3Q-21 7 -12 7Q-18 -3 -12 1L-4 9L-11 13L-3 13L0 21L3 13L11 13L4 9L12 1Q18 -3 12 7Q21 7 18 -3Q12 -16 3 7Q11 -7 0 -25'))
   c.restore()
  }
 }
 c.save();c.translate(256,279)
 c.strokeStyle=ink;c.lineWidth=3.5
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  for(let n=0;n<6;n++){
   c.fillStyle=n%2?gold:'#d5b169'
   c.rotate(.154)
   const f=new Path2D('M6 -24 Q86 -22 162 -131 Q153 -48 24 -7 L12 30Z')
   c.fill(f);c.stroke(f)
  }
  c.restore()
 }
 const bird=new Path2D('M-16 -23L-33 -52L-49 -57Q-47 -78 -21 -78L19 -64L14 -23L37 4L15 69L42 116L0 104L-42 116L-14 69L-37 4Z')
 c.fillStyle=gold;c.fill(bird);c.stroke(bird);diamond(-20,-66,3,ink)
 for(let j=0;j<5;j++)diamond(0,-24+j*24,7,white)
 c.restore()
 c.fillStyle=gold;c.fillRect(0,979,512,5);c.fillRect(0,1008,512,2)
 for(let x=0;x<512;x+=18)diamond(x,995,5,gold)
 // Vary the thread coverage without changing the combat random stream.
 let fibre=97
 const fleck=()=>((fibre=fibre*48271%2147483647)/2147483647)
 for(let j=0;j<38500;j++){
  const x=fleck()*512,y=fleck()*1024
  c.fillStyle=j%3?'#1d130d35':'#fff2c923';c.fillRect(x,y,fleck()*3,1+fleck()*3)
  if(j%7===0)c.clearRect(x,y,1,1+fleck()*7)
 }
 const stitch=new T.CanvasTexture(clothMap)
 stitch.colorSpace=T.SRGBColorSpace;stitch.anisotropy=4
 cloth.onBeforeCompile=shader=>{
  make(shader)
  shader.uniforms.stitch={value:stitch}
  shader.fragmentShader='uniform sampler2D stitch;\n'+shader.fragmentShader.replace(
    'diffuseColor.rgb *= .32 + weave * 2.45;',`
     vec4 thread=texture2D(stitch,(vMapUv-vec2(.01))/.48);
     diffuseColor.rgb=mix(diffuseColor.rgb,thread.rgb,.89*thread.a)*(.28+weave*2.35);
    `)
 }
 return cloth
}
// Shoulder corners wrap over the cuirass. A close drape at the waist spreads
// below the belt. The hem responds to the stride later than the shoulder.
const warps=42,wefts=44
for(const k of [hero,rival]){
 const cloth=new T.PlaneGeometry(1,1,warps,wefts)
 const tabard=new T.Mesh(cloth,embroidery(k.team.color,k===rival))
 tabard.material.side=T.DoubleSide
 tabard.castShadow=tabard.receiveShadow=true
 k.body.add(tabard);k.cloth=tabard
}
function mantle(k,stride,shock,angle){
 const geo=k.cloth.geometry,attr=geo.attributes.position
 const time=reduced.matches?0:clock
 const force=.18*stride+.083*shock
 for(let row=0;row<=wefts;row++)for(let col=0;col<=warps;col++){
  const u=col*2/warps-1,v=row/wefts
  const drape=ramp(v,0,.155),hem=ramp(v,.36,1)
  const flutter=sin(time*3.1+u*3-v*5+angle)*.018*hem
  const edge=u*u
  const width=.165+.059*drape-.019*sin(v*pi)+.104*hem
  const tuck=(.028+.057*edge)*(1-drape)
  const folds=cos(u*12.7+sin(time*2.4-5*v)*hem*.57)*(.014+.019*v)+.008*sin(u*22.5-v*2)
  const hang=1.074+.046*angle-force*.54
  attr.setXYZ(row*(warps+1)+col,u*width+hem*(.037*sin(time*1.73+angle)+force*.32),
   .6-v*hang+flutter+edge*(.031*hem-.046*(1-drape))+.012*sin(col*11)*v**9,
   -.177-.124*v-.076*hem+tuck-folds-.017*drape+edge*.045*(1-hem)-hem*force+flutter*2.3)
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
 [0xffe4bc,2.15,0xffdfad,3.75,1.16],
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
 pavingMesh.visible=[0,2,3].includes(n)
 glint.intensity=n===3?2.45:1.04
 const src=n===3?new URL('hill.png',import.meta.url).href:n?new URL('../../arena/place-'+n+'.png',import.meta.url).href:new URL('yard.png',import.meta.url).href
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
 // Release velocity follows the impulse, with a shorter flight for the shield.
 const kick=Math.min(1.25,fallVector.length()*.18)
 const side=k.side
 const to=new V((shield?1.14:.79)*side+side*.08*kick,shield?.058:.046,(shield?.55:.78)+.054*fallVector.z)
 const end=shield?new T.Quaternion().setFromEuler(new T.Euler(-pi/2,0,side*(.4+.12*kick))):
  new T.Quaternion().setFromEuler(new T.Euler(0,-side*(.17+.12*kick),side*pi/2,'YXZ'))
 const vy=(shield?.53:.91)+kick*.27
 const speed=Math.sqrt(vy*vy+19.62*Math.max(.01,mesh.position.y-to.y))
 const flight=(vy+speed)/9.81
 const bounce=speed*(shield?.15:.21)
 drops.push({mesh,from:mesh.position.clone(),q:mesh.quaternion.clone(),to,end,shield,side,at:clock,flight,bounce,vy})
}
function tumble(){
 for(const d of drops){
  const age=reduced.matches?2:clock-d.at
  const {mesh,flight,bounce,vy}=d
  const spin=S(age/flight)
  const rest=Math.max(0,age-flight)
  mesh.position.lerpVectors(d.from,d.to,.87*spin+.13*(1-(1-S(rest/.35))**2))
  mesh.quaternion.copy(d.q).slerp(d.end,ramp(spin,0,.92))
  if(age<flight){
   mesh.rotateOnWorldAxis(up,d.side*(d.shield?2:1)*2*pi*spin)
   if(d.shield)mesh.rotateX(2*pi*spin)
   const arc=d.from.y+vy*age-4.905*age*age
   const axis=(d.shield?axisShield:up).clone().applyQuaternion(mesh.quaternion)
   const support=d.shield?.32*Math.sqrt(Math.max(0,1-axis.y**2)):Math.max(-1.052*axis.y,.195*axis.y)
   mesh.position.y=Math.max(arc,d.to.y+support)
  }else{
   const lift=Math.max(0,bounce*rest-4.905*rest*rest)
   mesh.position.y=d.to.y+lift
   mesh.rotateY(lift*2)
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
 k.g.rotation.y=approach(k.g.rotation.y,d*(knocked?1.39+Math.max(-.25,Math.min(.25,fallVector.z*.08)):1.13),fade)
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
 foot.position.set(.147*s,lift,step)
 foot.rotation.set(.18*lift,s*(step>0?.043:.49),0)
 const ankle=shin.position.copy(foot.position);ankle.y+=.066
 const hip=new V(.11*s,k.body.position.y-.022,0)
 const axis=hip.clone().sub(ankle),span=axis.length()
 axis.normalize()
 const forward=new V(s*(step>0?.19:.51),0,1)
 forward.addScaledVector(axis,-forward.dot(axis)).normalize()
 const bend=Math.sqrt(Math.max(.0006,.432**2-span**2/4))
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
 k.shield.position.set(0,-.231,.469)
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
// Two-bone arm solver. The upper arm and forearm keep their actual mesh lengths.
// The wrist is constrained by shoulder reach, the elbow bends down and out.
const axisShield=new V(0,0,1)
function reachFor(k,j,p,axis){
 const arm=k.arms[j],joint=k.elbows[j],held=j?k.weapon:k.shield
 const shoulder=arm.getWorldPosition(new V())
 const bone=joint.position
 const local=new V(0,.039,j?.36:.364)
 if(!j)p=p.clone().addScaledVector(axis.clone().normalize(),-.119)
 const a=bone.length(),b=local.length()
 const dir=p.clone().sub(shoulder)
 const len=Math.max(Math.abs(a-b)+.02,Math.min(a+b-.003,dir.length()))
 dir.normalize()
 const along=(a*a+len*len-b*b)/(2*len)
 const pole=new V(k.side*.48,-1,k.side*(j?1:-1)*.33)
 pole.addScaledVector(dir,-pole.dot(dir)).normalize()
 const elbow=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 const wrist=dir.multiplyScalar(len).sub(elbow)
 function place(node,rest,target){
  const inv=node.parent.getWorldQuaternion(new T.Quaternion()).invert()
  node.quaternion.setFromUnitVectors(rest.clone().normalize(),target.clone().applyQuaternion(inv).normalize())
 }
 place(arm,bone,elbow)
 place(joint,local,wrist)
 place(held,j?up:axisShield,axis)
 if(!j){
  const normal=axis.clone().normalize()
  const vertical=up.clone().addScaledVector(normal,-normal.y).normalize()
  const basis=new T.Matrix4().makeBasis(vertical.clone().cross(normal),vertical,normal)
  held.quaternion.setFromRotationMatrix(basis).premultiply(held.parent.getWorldQuaternion(new T.Quaternion()).invert())
  held.position.set(0,-.221,.412).add(new V(0,0,.119).applyQuaternion(held.quaternion))
 }
}
let reading=arena.reading||null,injured=-1,fallVector=new V(1,0,0)
arena.addEventListener('stance',e=>{reading=e.detail;injured=-1})
const blends=(a,b,u)=>a+(b-a)*u
function fencePose(k,i,t,a){
 const d=-k.side,track=a?.track,active=track&&a.blue===(i===0),f=reading||{}
 const def=track&&!active,style=i?f.tier||0:0
 const intent=f.choices?.[i]||'neutral'
 const stagger=injured===i||f.weak?.[i]
 const span=[1.74,2.13,2.52][f.range]||2.13
 const breathe=reduced.matches?0:sin(clock*(2.45+style*.33)+i*2.7)
 const shuffle=reduced.matches?0:pulse((clock+i*2.9)%5.1,.4,1.05,1.51,2.22)
 const hold=track?track.sample(t):null
 const fade=track?ramp(t,-.69,-.39)*(1-ramp(t,.28,.76)):0
 const base=track?blends(track.width,track.end,ramp(t,.24,.73)):span
 const gait=[.033,.149,.081,.098][style]
 const drift=track?0:shuffle*gait*(style===1?-1:1)
 const passive=track&&['wait','hesitate'].includes(a.beat.reason)
 const pos=passive?-base*.5-.19*fade:track?(active?hold.ax:-hold.dx):-base*.5+drift
 const impact=track?track.impulse:0
 const hit=pulse(t,.001,.153,.215,.64)*impact
 const recoil=def?hit:0
 const release=active?pulse(t,0,.115,.2,.58):0
 const drive=active&&!passive?hold.body*fade:0
 const drawn=active&&!passive?hold.wind*fade:0
 const guard=def&&track.block?hold.brace*fade:intent==='guard'?(1-fade):0
 const lev=active?hold.turn*fade:0
 const lean=stagger?.24:({press:-.11,bash:.28,step:-.14,thrust:.12,feint:.06})[intent]||0

 const advance=blends(-base*.5,pos,fade)-recoil*.26-.055*release
 const low=stagger?.17:style===1?.064:style===3?.038:intent==='bash'?.085:0
 const flank=active&&track.art==='feint'?-.16*drive:0
 k.g.position.set(d*advance,0,flank+.104*recoil+(style===1?-.083:0)*(1-fade))
 k.g.rotation.y=d*(1.34+.16*drive-.16*drawn)
 k.body.position.y=.896+.008*breathe-low*(1-fade)-drive*.079-drawn*.052-.105*recoil-.023*guard-.058*lev
 k.body.rotation.set(.09+lean*(1-fade)+.024*breathe+.194*drive-.15*drawn-.41*recoil+.23*lev,
  -.19*d+(d>0?.31:-.86)*drive-.24*drawn-.18*guard-.26*recoil,.058*drawn-.044*drive+(.048+.09*impact)*recoil)
 k.head.rotation.set(-.037-.16*drive+.18*recoil+.18*Number(!!stagger)-lean*.76*(1-fade),d*.2-k.body.rotation.y*.82,.04*breathe+.17*recoil)
 mantle(k,drive+.44*lev,recoil,i)
 for(const leg of k.legs){
  const lead=leg.s===d
  const forward=(lead?.26:-.223)*[1,1.31,1.08,1.22][style]
  const diff=track?((active?track.at.ax:-track.at.dx)+track.width*.5):0
  const ahead=diff>=0?lead:!lead
  const landing=ramp(t,ahead?-.61:-.37,ahead?-.14:.04)
  const recover=ramp(t,ahead?.4:.21,ahead?.76:.59)
  const back=def?pulse(t,lead?.079:0,lead?.32:.163,.42,.71):0
  const origin=track?-track.width*.5:-base*.5
  const shift=track?blends(diff*landing,(track.width-track.end)*.5,recover):drift*(lead?.78:1.04)
  const foot=origin+shift-.25*back*impact
  const step=Math.min(.395,Math.max(-.386,forward+foot-advance))
  const lift=track?(sin(pi*landing)+sin(pi*recover))*.104*Math.min(1,Math.abs(diff)*5+.2)+sin(pi*back)*.07:style&&lead?.06*sin(pi*shuffle):0
  plant(k,leg,step,lift)
 }
 const show=f.draw?'rest':stagger?'weak':intent
 // grip XYZ and blade elevation. These are also the visible tells before the answer.
 const posture={
  press:[.15,1.65,-.175,1.77],thrust:[.39,1.17,-.16,.22],step:[.16,1.06,-.22,.64],
  feint:[.29,1.39,-.16,1.09],guard:[.2,1.16,-.31,1.12],riposte:[.31,1.15,-.21,.53],
  bash:[.14,.99,-.26,.39],rest:[.28,.88,-.25,-.66],weak:[.26,.8,-.25,-.58],
  neutral:[.31,1.23,-.17,.76]
 }[show]||[.32,1.22,-.18,.79]
 const h=posture[3]+.042*breathe+[0,-.116,.165,.089][style]
 const hand=new V(k.g.position.x+d*posture[0],posture[1]+.016*breathe,posture[2]*d)
 const blade=new V(d*cos(h),sin(h),show==='riposte'?.87*d:.13*d).normalize()
 const centre=new V(k.g.position.x+d*(.405+guard*.084),stagger?.82:1.095+.23*guard-.018*breathe,d*(.367-.258*guard))
 const normal=new V(d*(.86+.12*guard),.085,.404-.304*guard).normalize()
 if(style===1){hand.x+=d*.078*(1-fade);centre.y-=.139*(1-fade)}
 if(style===2){hand.y+=.084*sin(clock*2.83)*(1-fade)*Number(!reduced.matches);centre.z+=.083*(1-fade)}
 if(style===3){hand.y+=.08*(1-fade);centre.y+=.07*(1-fade)}
 if(track&&!['wait','hesitate'].includes(a.beat.reason)){
  const at=v=>new V(v.x*(a.blue?1:-1),v.y,v.z*(a.blue?1:-1))
  const near=at(hold.hand),swing=at(hold.blade)
  if(active){
   if(track.shove){
    centre.lerp(near,fade);normal.lerp(new V(d,0,0),fade)
    hand.y+=.21*drive
   }else{
    near.y+=release*(track.block||track.clash?.13:-.09)
    near.x-=d*release*.092
    hand.lerp(near,fade)
    swing.y+=release*(track.block||track.clash?.76:track.empty?-1.38:track.art==='press'?-.41:.24)
    swing.z+=d*release*(track.clash?.84:.19)
    blade.lerp(swing.normalize(),fade)
    centre.x-=d*.16*drive;centre.y-=.165*drive;centre.z+=.157*drive*d
   }
  }else if(track.clash){
   hand.lerp(at(hold.cross),fade)
   blade.lerp(at(hold.second),fade)
   blade.z+=.63*hit;centre.y-=.13*fade
  }else if(track.block){
   centre.lerp(at(hold.shield),fade)
   centre.x-=recoil*.16*d;centre.y-=recoil*.14
   normal.lerp(new V(d,.08+recoil*.41,.05),fade)
   hand.y-=.06*fade
   blade.lerp(new V(d*.22,.72,-.66*d),fade)
  }else{
   const trick=track.art==='feint'
   centre.x-=d*(trick?.01:.185)*fade
   centre.z+=d*.154*fade;centre.y+=(trick?.45:-.19)*fade
   hand.x-=d*.156*fade;hand.y-=.28*recoil
   blade.lerp(new V(-d*.23,.71,-.68*d),fade)
  }
 }
 reachFor(k,0,centre,normal)
 reachFor(k,1,hand,blade)
 return {drive,brace:guard,wind:drawn}
}
let perspective
const eyeProbe=new V()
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
  if(a.pre && a.t>(a.track?.empty?.41:.52)){
   motion=a=a.next; a.t=a.track?-.69:-.43
  }
  const prev=a.t
  const slow=a.lethal&&a.t>-.17&&a.t<.15&&!a.pre
  a.t+=dt*(slow?.48:a.heavy?.86:1)
  if(prev<0&&a.t>=0)a.t=0
 }
 const freeze=a?.track?.empty?0:a?.lethal&&!a.pre?.144:a?.heavy?.099:.061
 const t=a?Math.min(0,a.t)+Math.max(0,a.t-freeze):2
 const blue=a?.track?a.blue:a?.kind==='attack',block=a?.kind==='block'||a?.pre
 const attacker=blue?hero:rival,defender=blue?rival:hero
 if(a?.track||!a&&reading&&winner===null){
  fencePose(hero,0,t,a);fencePose(rival,1,t,a)
 }else{pose(hero,0,t,a);pose(rival,1,t,a)}
 if(winner!==null){
  finalPose(hero,0,clock-ready);finalPose(rival,1,clock-ready);tumble()
 }
 const force=a?.track?.impulse??1
 const kick=a&&t>=0?force*Math.exp(-t*14):0
 if(a?.track){
  const tr=a.track
  touch.copy(tr.impact);if(!blue){touch.x*=-1;touch.z*=-1}
  if(t===0&&!a.landed){
   a.landed=true
   fallVector.copy(tr.velocity);if(!blue){fallVector.x*=-1;fallVector.z*=-1}
   const actual=(tr.shove?attacker.shield:attacker.weapon).getWorldPosition(grip)
   const tip=tr.shove?attacker.shield.localToWorld(new V(0,0,.09)):attacker.weapon.localToWorld(new V(0,1.119,0))
   const miss=new T.Line3(actual,tip).closestPointToPoint(touch,true,new V()).distanceTo(touch)
   arena.dataset.reach=actual.distanceTo(touch).toFixed(3)
   arena.dataset.offset=miss.toFixed(3)
   arena.dataset.force=force.toFixed(3)
   arena.dataset.surface=tr.empty?'miss':tr.clash?'blade':tr.block?'shield':'plate'
   arena.dataset.technique=tr.label
   a.impact()
  }
 }else if(a){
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
 streak(attacker,!a?.track&&a&&a.style!==2&&t>-.201&&t<.16)
 const elapsed=a?a.t:2
 for(const [m,vx,vy,vz] of sparks){
  m.visible=force>0&&elapsed>=0&&elapsed<.32
  if(!m.visible)continue
  m.position.copy(touch);m.position.x+=(vx*.45+fallVector.x*.15)*elapsed;m.position.y+=vy*elapsed*.52-5*elapsed**2;m.position.z+=vz*elapsed*.48
  m.rotation.z=vx*elapsed*4;m.scale.setScalar((1-elapsed/.42)*Math.min(force,1))
 }
 flash.position.copy(touch);flash.position.z+=.18;flash.intensity=(a?.heavy?2.45:1.55)*kick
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
 // Keep the eye on the hero's rear quarter. The opponent remains on the
 // right, even when attacking. Move out over the shield to see incoming steel.
 const tr=a?.track
 const high=reading?.choices?.includes('press')||tr?.art==='press'||(!tr&&a?.style===1)
 const lifting=high&&winner===null?(reading?.choices?.[0]==='press'||tr?.art==='press'&&blue?1:.53)*(1-ramp(t,-.31,-.04)+ramp(t,.28,.7)):0
 const extend=reading?.range===2||tr?.from===2?1:0
 const sway=reduced.matches?0:.03*sin(clock*.38)+pan*.14
 const sweep=a?pulse(t,-.63,-.07,.15,.75):0
 const incoming=a&&!blue?1:0
 const open=(tr?.shove||tr?.clash)?.12:tr?.art==='feint'?.075:0
 const action=sweep*(1-fall)
 const turn=-.987+sway+(.183+.147*incoming+open)*action+.252*fall
 const extra=Math.max(0,1.76-camera.aspect)
 const distance=3.09+extra*1.52+.26*extend+1.16*lifting+.53*action+1.23*fall
 const focusX=(tr?.found?touch.x:0)*.24*action
 const aimX=-.062+focusX+.12*fall
 const height=1.159+.265*lifting-.097*action-.29*fall
 const shoulder=1.399+.323*lifting+.132*action+.53*fall
 const tremor=reduced.matches?0:kick*.039
 // Resolve framing in view space, including the other blade at a parry.
 // Preserve the angle when a long blade gets close to the camera. Leave
 // the foreground hero cropped at the thigh between passes.
 const target={turn,distance,aimX,shoulder,height}
 const reset=clock<.125||reduced.matches||!perspective
 if(reset)perspective={...target,room:0}
 for(const key in target)perspective[key]=blends(perspective[key],target[key],1-Math.exp(-dt*12))
 const c=perspective
 camera.position.set(c.aimX+c.distance*sin(c.turn)+tremor*cos(clock*102),c.shoulder+tremor*sin(clock*117),c.distance*cos(c.turn))
 camera.lookAt(c.aimX,c.height,0)
 camera.updateMatrixWorld()
 let wanted=0
 const fov=Math.tan(camera.fov*pi/360)*.913
 function contain(node,x,y,z){
  const pt=node.localToWorld(eyeProbe.set(x,y,z)).applyMatrix4(camera.matrixWorldInverse)
  wanted=Math.max(wanted,pt.z+Math.max(Math.abs(pt.x)/camera.aspect,Math.abs(pt.y))/fov)
 }
 for(const fighter of [hero,rival]){
  contain(fighter.head,0,.19,0)
  if(fighter.weapon.visible)contain(fighter.weapon,0,1.119,0)
  if(fall>.66)for(const leg of fighter.legs)contain(leg.foot,0,0,.225)
 }
 c.room=reset?wanted:Math.max(wanted,c.room*Math.exp(-dt*4.3))
 camera.translateZ(c.room)
 for(const [foot,shadow] of footShadows){
  shadow.position.set(foot.position.x,.003,foot.position.z+.055)
  shadow.material.opacity=.78*(1-S(foot.position.y*6))
 }
 renderer.render(scene,camera)
 if(a&&t>=.76&&!a.pre&&(!a.lethal||clock-ready>1.55)){
  if(a.stagger)injured=a.blue?1:0
  if(a.track)reading={...reading,range:a.beat.to,choices:['neutral','neutral']}
  motion=null;a.finish()
 }
}
arena.addEventListener('exchange',e=>{
 if(renderer.getContext().isContextLost()||reduced.matches)return
 const spec=e.detail
 spec.claimed=true
 if(spec.beat){
  const b=spec.beat
  const main={...spec,track:trajectory(spec),blue:b.blue,t:-.69}
  motion=main
  const parry=b.reason==='parry',slip=b.reason==='evade'
  if((parry||slip)&&!spec.decider){
   const opening={...b,blue:!b.blue,art:parry?'bind':b.other,contact:parry?'bind':'miss',to:b.from,variant:parry?1:0}
   motion={...spec,track:trajectory({...spec,beat:opening}),blue:!b.blue,beat:opening,lethal:false,pre:true,next:main,t:-.69,impact(){
    arena.querySelector('#banner').textContent=parry?'Отбив клинка':'Шаг назад · промах'
    arena.dispatchEvent(new CustomEvent('precontact',{detail:{parry}}))
   }}
  }
  return
 }
 motion={...spec,t:spec.heavy||spec.tech==='feint'?-.63:-.54}
 if(!spec.lethal&&(spec.kind==='counter'||spec.heavy||spec.tech==='riposte')){
  const next=motion
  motion={...spec,kind:spec.kind==='attack'?'hit':'attack',pre:true,next,t:-.45,style:0,heavy:false,impact(){
   arena.querySelector('#banner').textContent=spec.tech==='riposte'?'Отбив клинка':spec.heavy?'Смена удара':'Соперник отбил клинок'
  }}
 }
})
arena.addEventListener('rival',e=>{const i=e.detail;motion=null;reading=arena.reading=null;injured=-1;resetFinish();rival.team.color.set([0x772419,0x324331,0x2b313c,0x551726][i])})
arena.addEventListener('livery',e=>{
 for(const [i,k] of [hero,rival].entries()){
  k.team.color.set([0x205861,0x954531,0x545584,0x536329,0x772945,0x395680][e.detail[i]])
  k.shield.device.material=devices[e.detail[i]]||devices[i];k.cloth.material.color.copy(k.team.color)
 }
})
arena.addEventListener('kit',e=>dress.forEach((fn,i)=>fn(e.detail[i]||0)))
arena.addEventListener('honours',e=>honours.forEach((marks,i)=>marks.forEach((m,j)=>m.visible=j<e.detail[i])))
arena.addEventListener('victor',e=>victory(e.detail))
if(arena.dataset.fallen)victory(arena.dataset.fallen==='enemy')
canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;host.style.display='block';motion?.finish();motion=null;import('./film.mjs?v=42').catch(()=>{})},{once:true})
host.after(canvas);host.style.display='none'
new ResizeObserver(resize).observe(canvas)
resize();arena.dispatchEvent(new Event('ready3d'));requestAnimationFrame(animate)
