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
const replayOK=(q,v)=>[q.target,...(q.variants||[])].some(a=>a.toLowerCase()===v?.toLowerCase())
actions.fix=()=>{
 redo=last.log.filter(l=>!l.ok[last.i])
 actions.revise()
}
actions.revise=()=>{
 if(!redo.length){
  panel.innerHTML=title('Повтор закончен','Все ошибки исправлены')+(last.solo?btn('again','Реванш','primary'):'<p>Следующее повторение появится завтра в разделе «Ошибки».</p>')+btn('home','В зал')
  return
 }
 const q=redo[0].question
 panel.innerHTML=title('Осталось · '+redo.length,q.prompt)+(q.audio?'<audio controls src="../audio/'+encodeURIComponent(q.audio)+'.mp3"></audio>':'')+
 answers(q,'redo')+btn('home','В зал')
 if(q.type==='b')tiles(q,v=>actions.redo(-1,v))
}
actions.redo=(j,input)=>{
 const item=redo.shift(),value=j===-1?input:item.question.choices[j],ok=replayOK(item.question,value)
 if(!ok)redo.push(item)
 const flags=item.ok.slice();flags[last.i]=ok
 panel.innerHTML=explanation({...item,mine:value,ok:flags})+btn('revise','Дальше','primary')+btn('home','В зал')
}
actions.study=async(after='')=>{
 stop();code='';hash('');resetBoard();under.innerHTML=''
 const n=serial,data=await api('drill',{after})
 if(n!==serial)return
 card=data
 panel.innerHTML=title('Отметки на щите · '+card.stars,card.count?'Возврат ошибок':'Нет ошибок на повтор')+
 (card.count?'<p>Осталось тем — '+card.count+'. '+(card.due?'Повтор '+(card.stage+1)+' из 3':'Ближайший повтор '+new Date(card.date).toLocaleString('ru-RU')+'. Сейчас можно поупражняться без изменения расписания.')+'</p><strong>'+esc(card.prompt)+'</strong><div class="answers">'+card.choices.map((x,j)=>btn('learn:'+j,x)).join('')+'</div>':'')+'<p>Вернись к ошибке через день, на третий и седьмой день. Три успешных повтора дают отметку на щите.</p>'+btn('home','В зал')
}
actions.learn=async j=>{
 if(posting)return
 posting=true
 try{
  const n=serial,a=await api('learn',{problem:card.problem,stage:card.stage,revision:card.revision,value:card.choices[j]})
  if(n!==serial)return
  const label=!a.due?'Разминка · расписание сохранено':!a.ok?'Повтор завтра':card.stage===2?'Новая отметка на щите':'Повтор '+(card.stage+1)+' из 3 засчитан'
  panel.innerHTML=title(a.ok?'Верно':'Правильный ответ',a.target)+'<p>'+esc(a.why)+'</p><p>'+label+'</p>'+btn('study:'+card.problem,'Следующая карточка')+btn('home','В зал')
 }finally{posting=false}
}
let ghost
actions.ghost=()=>{
 const s=last
 stop();code='';hash('');resetBoard();under.innerHTML=''
 $('h1').textContent='Призрак'
 ghost={history:[],field:footing({}),log:s.log,i:s.i,hp:[100,100],players:s.players,combo:[0,0],index:0,source:s.cup?null:s.code}
 backdrop(s.place);suit(s.players[s.i].kit,s.players[1-s.i].kit,s.players[s.i].marks,s.players[1-s.i].marks)
 arena.dispatchEvent(new CustomEvent('livery',{detail:[s.players[s.i].crest,s.players[1-s.i].crest]}))
 ghostTurn()
}
function ghostTurn(){
 const g=ghost,h=g.log[g.index]
 if(!h||g.hp.includes(0)){
  const a=g.hp[g.i]-g.hp[1-g.i]
  panel.innerHTML=title('Тренировка · без RP',a>0?'Победа над записью':a<0?'Победила запись':'Ничья')+
   (g.source?btn('returnFight','Вызвать на реванш · '+g.players[1-g.i].nick,'primary'):'')+btn('recapEnd','К истории')+btn('home','В зал')
  return
 }
 const q=h.question
 g.sealed=false
 vitals({...g,seq:g.index+1})
 $('#round').textContent=(g.index+1)+' / '+g.log.length
 $('#banner').textContent='Запись соперника'
 panel.innerHTML=title('Без рейтинга · ход '+(g.index+1),q.prompt)+
 (q.audio?'<audio controls autoplay src="../audio/'+encodeURIComponent(q.audio)+'.mp3"></audio>':'')+
 answers(q,'echo')+'<p>У тебя исходное задание. У записи сохранены точность и время соперника.</p>'+btn('home','Закончить')
 panel.insertAdjacentHTML('afterbegin',tactics(g));chooseArt(g)
 if(q.type==='b')tiles(q,v=>actions.echo(-2,v))
 g.at=performance.now()
 timer=setTimeout(()=>actions.echo(-1),['s','b','f'].includes(q.type)?32000:26000)
}
actions.recapEnd=async()=>{await hall();actions.recap()}
actions.echo=async(j,v)=>{
 const g=ghost,i=g.i,b=1-i,h=g.log[g.index],q=h.question
 if(g.sealed)return
 g.sealed=true;clearTimeout(timer)
 const mine=j===-2?v:q.choices[j],ok=replayOK(q,mine),other=h.ok[b]
 const recorded=h.moves[b]||'thrust'
 const rip=forbidden(g.field,b,recorded)?'thrust':recorded
 g.answers=[]
 g.answers[i]={ok,move:$('#move').value}
 g.answers[b]={ok:other,move:rip}
 const {win,damage,beat}=exchangeResult(g)
 g.history.push({beat})
 g.previous=g.answers.map(v=>v.move)
 if(damage)g.hp[1-win]=Math.max(0,g.hp[1-win]-damage)
 g.index++;g.combo[i]=ok?g.combo[i]+1:0
 const n=serial
 panel.innerHTML=title('Запись · '+(h.ms[b]/1000).toFixed(1)+' с',other?'Соперник ответил верно':'Соперник ошибся')
 await exchange(arena,{round:g.index,beat:{...beat,blue:beat.actor===i},lethal:g.hp.includes(0),tech:beat.art,kind:win===2?'block':win===i?'attack':'counter',damage},()=>vitals({...g,seq:g.index}))
 if(n!==serial)return
 panel.innerHTML+=accountBeat({beat,moves:g.previous,win,damage},i)+'<p>'+esc(mine||'Время вышло')+' · '+(ok?'верно':'нужно '+esc(q.target))+'</p><p>'+esc(q.why)+'</p>'+btn('ghostNext','Дальше','primary')
}
actions.ghostNext=ghostTurn
actions.returnFight=async()=>openRoom((await api('again',{code:ghost.source})).goto)
