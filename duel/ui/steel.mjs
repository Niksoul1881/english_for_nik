// Metres, seconds. Local +X runs from the initiator to the receiver.
// Plan an exchange once at fixed time steps. Playback samples that track,
// so a GPU dropping the frame at first contact cannot change the encounter.
import {Vector3 as V} from './three.mjs'
const clamp=x=>Math.min(1,Math.max(0,x)),lerp=(x,y,t)=>x+(y-x)*t
const ramp=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const pi=Math.PI,sin=Math.sin,cos=Math.cos
// [label, target height, target depth, elevation on entry, yaw on entry,
//  elevation at touch, yaw at touch, distance of the edges, step, effective mass]
const paths={
 thrust:[
 ['Укол в кирасу',1.23,0,.36,-.16,.06,.12,1.76,.46,1.32],
 ['Выпад в плечо',1.43,-.13,-.31,-.42,.24,-.05,1.73,.54,1.48],
 ['Укол снизу',1.04,.07,-.59,.48,-.17,.23,1.72,.44,1.25],
 ['Догоняющий выпад',1.35,.03,.13,.22,.11,.21,1.79,.65,1.64]],
 press:[
 ['Рубящий сверху',1.54,.02,1.88,-.18,.27,.12,1.49,.49,2.52],
 ['С плеча наискось',1.47,.15,1.27,1.36,.18,.38,1.38,.47,2.34],
 ['Обратный с плеча',1.45,-.13,1.44,-1.27,.14,-.13,1.46,.38,2.28],
 ['С шагом под щит',1.27,.09,1.04,1.54,.01,.25,1.5,.57,2.68]],
 feint:[
 ['Обман сверху',.97,.1,-.58,1.33,-.28,.27,1.5,.44,1.53],
 ['Смена линии',1.12,-.09,-.45,-1.3,-.08,-.03,1.53,.39,1.46],
 ['Обход снаружи',1.02,.16,.12,1.61,-.18,.36,1.43,.51,1.63],
 ['Подсечка клинком',.86,-.05,-.96,-1.21,-.24,.05,1.43,.48,1.46]],
 riposte:[
 ['Ответ из-под руки',1.17,.05,-.65,-.34,-.03,.22,1.68,.45,1.37],
 ['Ответ на отходе',1.39,-.07,.62,-.89,.19,.05,1.68,.6,1.68],
 ['Скользящий срез',1.49,.1,.79,1.09,.22,.29,1.49,.35,1.55],
 ['Возврат по руке',1.25,-.14,.13,-1.4,.04,-.04,1.53,.49,1.58]],
 bash:[
 ['В кромку',1.18,.02,0,0,0,0,.91,.26,6.1],
 ['С плеча',1.36,.07,0,0,0,0,.92,.35,7.4],
 ['Снизу вверх',1.25,-.03,0,0,0,0,.89,.34,6.6]],
 bind:[
 ['Высокий крест',1.64,0,1.48,.65,.61,.12,1.86,.34,1.58],
 ['Отвод в сторону',1.27,-.04,-.24,-.63,.02,.17,1.96,.29,1.34],
 ['Скольжение стали',1.47,.1,1.13,-.96,.4,.32,1.84,.3,1.42]]
}
function line(a,b,f){return a.clone().lerp(b,f)}
const point=(p,a,b)=>{const d=b.clone().sub(a);return a.clone().addScaledVector(d,clamp(p.clone().sub(a).dot(d)/(d.lengthSq()||1)))}
function close(a,b,c,d){
 const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c)
 const A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w)
 const s=clamp((B*E-C*D)/(A*C-B*B||1))
 const q=point(line(a,b,s),c,d)
 return [point(q,a,b),q]
}
const distance=[1.74,2.13,2.52]
const vector=(pitch,yaw)=>new V(cos(pitch)*cos(yaw),sin(pitch),cos(pitch)*sin(yaw))
export function trajectory(spec){
 const {beat:b,round}=spec
 const clash=b.contact==='bind',block=b.contact==='shield',empty=b.contact==='miss'
 const art=clash?'bind':paths[b.art]?b.art:'thrust'
 const shove=art==='bash',cut=art==='press',fake=art==='feint'
 const variety=b.variant??(b.reason==='chase'?3:b.reason==='parry'?0:b.reason==='evade'?1:(round-1+b.from+(b.chain||0))%paths[art].length)
 const [label,y,z,windPitch,windYaw,pitch,yaw,separation,stride,mass]=paths[art][variety%paths[art].length]
 const gap=separation+(block&&cut?.215:0)
 const width=distance[b.from],end=distance[b.to]
 const centre=empty?0:Math.min(stride,Math.max(0,width-gap)*.64)*.6
 const near=centre-gap*.5,far=centre+gap*.5
 const guardX=far-.49
 const target=new V(clash?centre:block?guardX-.06:far-.185,block?cut?1.435:1.32:y,block?0:z)
 const axis=vector(pitch,yaw)
 const reach=shove?.09:clash?.695:block?.625:Math.min(1.038,(gap-.76)/axis.x)
 const finalGrip=target.clone().addScaledVector(axis,-reach)
 finalGrip.x=Math.max(near+.23,Math.min(near+.616,finalGrip.x))
 const speed=cut?.51:fake?.42:shove?.33:.38
 function sample(t){
  const u=ramp(t,-speed,.035),body=ramp(t,-speed-.064,.002)
  const wind=ramp(t,-.69,-speed+.03)*(1-u)
  const turn=fake?sin(pi*ramp(t,-.73,-.31)):0
  const forward=ramp(t,-speed-.14,0),brace=ramp(t,-.53,-.075)
  const slide=b.reason==='evade'||b.reason==='chase'
  const lean=(cut?.12:.08)*body-.074*wind
  const restA=-width/2,restD=width/2
  const ax=lerp(restA,near,forward)-.08*wind+.125*turn
  const dx=lerp(restD,empty?Math.max(restD+.36,far+.5):far,slide?ramp(t,-.61,-.08):forward)
  const hand=new V(ax+.37,1.22,-.18)
  const take=new V(ax+(shove?.19:cut?.23:.29),cut?1.65:fake?.99:1.16,windYaw*.14-.17)
  hand.lerp(take,wind);hand.y+=turn*.34
  hand.lerp(finalGrip,u)
  const a=lerp(1.34,windPitch,ramp(t,-.69,-speed+.03))+turn*.8
  const c=lerp(.04,windYaw,ramp(t,-.69,-speed+.03))
  const blade=vector(lerp(a,pitch,u),lerp(c,yaw,u))
  const tip=hand.clone().addScaledVector(blade,shove?.095:1.052)
  const offset=new V(dx-far,0,0)
  const rise=ramp(t,-.35,-.06)
  const shield=new V(dx-.26-.23*rise,1.14+.18*rise,.49*(1-rise))
  const cross=new V(dx-.41,1.06,.21)
  const second=new V(-.14,.91,.36).lerp(target.clone().add(offset).sub(cross).normalize(),ramp(t,-.31,-.015)).normalize()
  const back=cross.clone().addScaledVector(second,1.052)
  return {ax,dx,hand,blade,tip,shield,cross,second,back,lean,wind,body,brace,turn}
 }
 function distanceTo(p){
  const base=shove?p.hand:line(p.hand,p.tip,.132)
  if(clash){
   const [a,c]=close(base,p.tip,p.cross,p.back)
   return [a.distanceTo(c)-.041,line(a,c,.5)]
  }
  if(block){
   // Capsule against the padded face of a finite shield, including its rim.
   const centre=p.shield.clone();centre.x-=.056
   const impact=point(centre,base,p.tip)
   impact.x=Math.min(p.tip.x,Math.max(base.x,centre.x))
   const u=clamp((impact.x-base.x)/(p.tip.x-base.x||.001)),hit=line(base,p.tip,u)
   const gap=Math.max(0,Math.hypot(hit.y-centre.y,hit.z-centre.z)-.266)
   return [Math.hypot(hit.x-centre.x,gap)-.035,hit]
  }
  // Hull of torso, upper arm and bevor, represented as three padded capsules.
  const surfaces=[[.98,1.41,0,.209],[1.37,1.46,Math.sign(z)*.157,.143],[1.51,1.69,0,.137],[.78,1.02,0,.184]]
  let hit=Infinity,at
  for(const [low,high,depth,r] of surfaces){
   const [a,c]=close(base,p.tip,new V(p.dx,low,depth),new V(p.dx,high,depth))
   const d=a.distanceTo(c)-r-(shove?.101:.021)
   if(d<hit){hit=d;at=a}
  }
  return [hit,at]
 }
 // Continuous sweep subdivided at 240 Hz, then bisect the first crossing.
 let time=.03,found=false,closest=Infinity,impact
 for(let n=-148;n<=8;n++){
  let t=n/240
  const [gap,where]=distanceTo(sample(t))
  if(gap<closest){closest=gap;impact=where;time=t}
  if(gap>0||empty)continue
  let low=t-1/240
  for(let k=0;k<8;k++){
   const h=(low+t)/2
   if(distanceTo(sample(h))[0]>0)low=h;else t=h
  }
  time=t;found=true;impact=distanceTo(sample(t))[1];break
 }
 if(empty)time=.005
 const at=sample(time),prev=sample(time-.012)
 const ratio=clamp(at.hand.distanceTo(impact)/(shove?.095:1.052))
 const velocity=line(at.hand,at.tip,ratio).sub(line(prev.hand,prev.tip,ratio)).divideScalar(.012)
 const resistance=block?.56:clash?.44:1
 const impulse=empty||!found?0:Math.min(1.6,Math.max(.32,mass*velocity.length()*.112))*resistance
 return {label,art,variety,impact,time,found,gap:closest,impulse,velocity,shove,clash,block,empty,
  sample:t=>sample(time+Math.min(t,0)),width,end,at}
}
