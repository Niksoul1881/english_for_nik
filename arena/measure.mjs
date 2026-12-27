// Score the English answers first. Only the choreography depends on distance,
// the previous action and the rival's style. Ignore legacy clients' move fields.
function footing(s){
 // Keep the old fields for clients reconnecting from version 42.
 return s.field??={range:1,breath:[6,6],shield:[2,2]}
}
function exchangeResult(s){
 const [a,b]=s.answers.map(v=>v.ok)
 const solo=!!s.cpu
 const win=solo?(a?0:1):a===b?2:a?0:1
 // In a ten-question course fight everyone plays through the final turn.
 const courseCost=s.training?(a?10:(s.quest.step%6===5?24:16)):0
 const payable=s.training&&s.seq<10?Math.max(0,s.hp[1-win]-1):s.hp[1-win]
 const damage=win===2?0:Math.min(payable,courseCost||(a===b?10:20))
 const from=footing(s).range,round=s.history.length
 const actor=win===2?round%2:win
 const previous=s.history.at(-1)?.beat
 const chain=previous?.actor===actor?1:0
 const k=(round+(s.tier||0)*2)%8
 const [art,other,reason,to,contact='plate']=win===2
  ?(!a?['step','step','hesitate',2,'miss']:round%2?['thrust','guard','block',1,'shield']:['bind','bind','bind',1,'bind'])
  :[
   ['feint','guard','flank',0],
   from===0?['bash','guard','bash',1]:['thrust','press','intercept',0],
   ['riposte','thrust','parry',1],
   ['press','riposte','crush',0],
   ['riposte','press','evade',2],
   ['thrust','step','chase',1],
   ['feint','riposte','deceive',0],
   ['press','thrust','crowd',1]
  ][k]
 const variant=reason==='chase'?3:reason==='parry'?0:reason==='evade'?1:(round+from+chain)%4
 const beat={actor,other,chain,variant,art,contact,reason,from,to}
 s.field.range=to
 return {win,damage,beat}
}
