actions.flag=async j=>{
 await api('flag',{code,seq:+j})
 say('Вопрос отправлен на проверку. Спасибо!')
}
actions.recap=()=>{
 const games=homeData.list.filter(g=>g.phase==='done')
 panel.innerHTML=title('Последние бои','История')+(games.length?games.map(g=>{
  const i=Number(g.b===me.id),other=homeData.board.find(x=>x.id===(i?g.a:g.b))
  return '<div class="line">'+person(other)+btn('open:'+g.code,(g.outcome===2?'Ничья':i===g.outcome?'Победа':'Поражение')+' · '+new Date(g.updated).toLocaleDateString('ru-RU'))+'</div>'
 }).join(''):'<p>Здесь появятся завершённые поединки.</p>')+btn('home','В зал')
}
let card
let redo=[]
actions.fix=()=>{
 redo=last.log.filter(l=>!l.ok[last.i])
 actions.revise()
}
actions.revise=()=>{
 if(!redo.length){
  panel.innerHTML=title('Повтор закончен','Все ошибки исправлены')+'<p>Следующее повторение появится завтра в разделе «Ошибки».</p>'+btn('home','В зал')
  return
 }
 const q=redo[0].question
 panel.innerHTML=title('Осталось · '+redo.length,q.prompt)+(q.audio?'<audio controls src="../audio/'+encodeURIComponent(q.audio)+'.mp3"></audio>':'')+
 '<div class="answers">'+q.choices.map((x,j)=>btn('redo:'+j,x)).reverse().join('')+'</div>'+btn('home','В зал')
}
actions.redo=j=>{
 const item=redo.shift(),value=item.question.choices[j],ok=value===item.question.target
 if(!ok)redo.push(item)
 const flags=item.ok.slice();flags[last.i]=ok
 panel.innerHTML=explanation({...item,mine:value,ok:flags})+btn('revise','Дальше','primary')+btn('home','В зал')
}
actions.study=async()=>{
 stop();code='';hash('');resetBoard();under.innerHTML=''
 card=await api('drill')
 panel.innerHTML=title('Отметки на щите · '+card.stars,card.count?'Возврат ошибок':'Нет ошибок на повтор')+
 (card.count?'<p>Осталось тем — '+card.count+'. '+(card.due?'Повтор '+(card.stage+1)+' из 3':'Ближайший повтор '+new Date(card.date).toLocaleString('ru-RU')+'. Сейчас можно поупражняться без изменения расписания.')+'</p><strong>'+esc(card.prompt)+'</strong><div class="answers">'+card.choices.map((x,j)=>btn('learn:'+j,x)).join('')+'</div>':'')+'<p>Вернись к ошибке через день, на третий и седьмой день. Три успешных повтора дают отметку на щите.</p>'+btn('home','В зал')
}
actions.learn=async j=>{
 if(posting)return
 posting=true
 try{
  const a=await api('learn',{problem:card.problem,stage:card.stage,value:card.choices[j]})
  panel.innerHTML=title(a.ok?'Верно':'Правильный ответ',a.target)+'<p>'+esc(a.why)+'</p>'+btn('study','К повторам')+btn('home','В зал')
 }finally{posting=false}
}
let ghost
actions.ghost=()=>{
 const s=last
 stop();code='';hash('');resetBoard();under.innerHTML=''
 $('h1').textContent='Призрак'
 ghost={log:s.log,i:s.i,hp:[100,100],players:s.players,combo:[0,0],index:0}
 ghostTurn()
}
function ghostTurn(){
 const g=ghost,h=g.log[g.index]
 if(!h||g.hp.includes(0)){
  const a=g.hp[g.i]-g.hp[1-g.i]
  panel.innerHTML=title('Тренировка · без RP',a>0?'Победа над записью':a<0?'Победила запись':'Ничья')+btn('recapEnd','К истории')+btn('home','В зал')
  return
 }
 const q=h.question
 g.sealed=false
 vitals({...g,seq:g.index+1})
 $('#round').textContent=(g.index+1)+' / '+g.log.length
 $('#banner').textContent='Запись соперника'
 panel.innerHTML=title('Без рейтинга · ход '+(g.index+1),q.prompt)+
 (q.audio?'<audio controls autoplay src="../audio/'+encodeURIComponent(q.audio)+'.mp3"></audio>':'')+
 '<div class="answers">'+q.choices.map((x,j)=>btn('echo:'+j,x)).join('')+'</div><p>У тебя исходное задание. У записи сохранены точность и время соперника.</p>'+btn('home','Закончить')
 g.at=performance.now()
 timer=setTimeout(()=>actions.echo(-1),q.type==='s'?20000:q.type==='g'?16000:13500)
}
actions.recapEnd=async()=>{await hall();actions.recap()}
actions.echo=async j=>{
 const g=ghost,i=g.i,b=1-i,h=g.log[g.index],q=h.question
 if(g.sealed)return
 g.sealed=true;clearTimeout(timer)
 const mine=q.choices[j],ok=mine===q.target,other=h.ok[b],diff=performance.now()-g.at-h.ms[b]
 const speed=ok&&other&&Math.abs(diff)>=1000&&q.type!=='s'
 const win=ok!==other?(ok?i:b):speed?(diff<0?i:b):2
 const damage=win===2?0:speed?5:20
 if(damage)g.hp[1-win]=Math.max(0,g.hp[1-win]-damage)
 g.index++;g.combo[i]=ok?g.combo[i]+1:0
 const n=serial
 panel.innerHTML=title('Запись · '+(h.ms[b]/1000).toFixed(1)+' с',other?'Соперник ответил верно':'Соперник ошибся')
 await exchange(arena,{round:g.index,kind:win===2?'block':win===i?'attack':'counter',damage},()=>vitals({...g,seq:g.index}))
 if(n!==serial)return
 panel.innerHTML+='<p>'+esc(mine||'Время вышло')+' · '+(ok?'верно':'нужно '+esc(q.target))+'</p><p>'+esc(q.why)+'</p>'+btn('ghostNext','Дальше','primary')
}
actions.ghostNext=ghostTurn
