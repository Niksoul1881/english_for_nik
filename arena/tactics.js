function stance(detail){
 arena.reading=detail
 arena.dispatchEvent(new CustomEvent('stance',{detail}))
}
function waitingPose(s){
 stance({range:s.field?.range??1,choices:['neutral','neutral'],tier:s.tier||0})
}
function accountBeat(l,i){
 if(!l)return ''
 const msg=!l.damage?(l.ok[i]?'Оба ответили верно':'Оба ошиблись'):(l.win===i?'врагу':'тебе')+' −'+l.damage+' HP'
 return '<div class="dispatch">'+msg+'</div>'
}
