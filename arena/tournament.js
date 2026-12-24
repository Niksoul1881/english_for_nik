actions.cup=async()=>{
 const {list}=await api('cupList')
 panel.innerHTML=title('Четыре участника','Кубок короны')+
 '<p>Два полуфинала до победы. Финал до двух побед. При ничьей играете ещё раз. У каждого свои темы, рейтинг сохраняется.</p>'+
 btn('weekly','Мой кубок недели','primary')+
 '<p>По понедельникам открывается новый кубок. Выберите одного ведущего, он отправит ссылку остальным. Старый турнир можно доиграть.</p>'+
 btn('cupCreate','Отдельный турнир')+
 '<h3>Мои турниры</h3>'+list.map(c=>btn('cupView:'+c.id,(c.week?'Кубок недели · ':'')+new Date(c.opened).toLocaleDateString('ru-RU')+' · '+(c.winner?'Чемпион — '+c.winner:c.n+' / 4'))).join('')+btn('home','В зал')
}
actions.weekly=async()=>openCup((await api('weekly')).id)
actions.cupCreate=async()=>openCup((await api('cupCreate')).id)
actions.cupView=id=>openCup(id)
actions.cupJoin=id=>openCup(id,'cupJoin')
async function openCup(id,op='cupView'){
 stop();code='';hash('cup-'+id);resetBoard();backdrop(1)
 $('#user').onclick=null
 $('h1').textContent='Кубок короны'
 const n=serial
 async function poll(){
  try{
   const c=await api(op,{id})
   op='cupView'
   if(n!==serial)return
   const key=JSON.stringify(c)
   if(key!==scene){
    scene=key
    const ix=c.members.findIndex(x=>x.id===me.id)
    under.innerHTML=title('Участники · '+c.members.length+' из 4','Состав')+c.members.map(person).join(' ')
    panel.innerHTML=title(c.week?'Кубок недели':'Турнир друзей',c.winner?(c.week?'Обладатель короны недели · ':'Чемпион — ')+c.winner.nick:c.ties.length?'Турнирная сетка':'Собери четвёрку')+
    (!c.joined?btn('cupJoin:'+id,'Занять место','primary'):c.members.length<4?'<label>Ссылка для друзей<input readonly id="invite"></label>'+btn('copy','Скопировать ссылку'):'')+
    c.ties.map((t,j)=>{
     const stat=c.stats[j]
     return '<section class="result"><small>'+(j===2?'Финал до двух побед':'Полуфинал '+(j+1))+'</small><p>'+t.pair.map(k=>esc(c.members[k].nick)).join(' — ')+'</p><strong>'+t.score.join(' : ')+'</strong>'+
     (stat?'<p>Ход '+stat.seq+' · '+stat.hp.join(' / ')+' HP</p>':'')+
     (t.current?(t.pair.includes(ix)?btn('open:'+t.current,'В бой','primary'):btn('watch:'+t.current,'Смотреть бой')):'')+
     (t.winner!=null?'<p>Победитель — '+esc(c.members[t.winner].nick)+'</p>':'')+'</section>'
    }).join('')+btn('home','В зал')
    if($('#invite'))$('#invite').value=location.href
   }
   if(!c.winner&&c.joined)timer=setTimeout(poll,3500)
  }catch(e){if(n===serial)panel.innerHTML=title('Турнир',e.message)+btn('cupView:'+id,'Обновить')+btn('home','В зал')}
 }
 await poll()
}
actions.watch=async roomCode=>{
 const id=location.hash.slice(5)
 stop();resetBoard();under.innerHTML=''
 const n=serial
 let seen=null
 $('h1').textContent='Трибуны'
 panel.innerHTML=title('Наблюдение','Подключаемся к бою')
 async function watch(){
  try{
   const s=await api('cupWatch',{id,code:roomCode})
   if(n!==serial)return
   backdrop(s.place);suit(s.players[0].kit,s.players[1].kit,s.players[0].marks,s.players[1].marks)
   arena.dispatchEvent(new CustomEvent('livery',{detail:s.players.map(x=>x.crest)}))
   const end=s.phase==='done'||s.phase==='closed'
   if(seen===null)seen=s.log.length
   while(seen<s.log.length){
    const h=s.log[seen++]
    await exchange(arena,{round:seen,kind:!h.damage?'block':h.win===0?'attack':'counter',tech:h.moves[h.win],damage:h.damage,lethal:end&&seen===s.log.length},()=>{if(n===serial)vitals({...s,...h,i:0})})
    if(n!==serial)return
   }
   vitals({...s,i:0})
   $('#combo').textContent='Серии '+s.combo.join(' / ')
   $('#banner').textContent=end?'Завершён':'В эфире'
   const label=s.phase==='closed'?'Бой отменён':s.outcome===2?'Ничья':end?'Победа · '+s.players[s.outcome].nick:s.phase==='wait'?'Ждём участников':s.phase==='save'?'Последний шанс':'Ход '+s.seq
   const key=s.phase+'/'+s.seq
   if(key!==scene){
    scene=key
    panel.innerHTML=title('Турнир · наблюдение',label)+s.players.map((m,i)=>'<div class="line">'+person(m)+'<b>'+s.hp[i]+' HP</b></div>').join('')+
    '<p>Видны удары и здоровье. Вопросы видят только бойцы.</p>'+btn('cupView:'+id,'Вернуться в турнир','primary')
   }
   if(end&&s.outcome<2)arena.dispatchEvent(new CustomEvent('victor',{detail:s.outcome===0}))
   if(!end)timer=setTimeout(watch,1500)
  }catch(e){if(n===serial)panel.innerHTML=title('Турнир',e.message)+btn('watch:'+roomCode,'Переподключиться')+btn('cupView:'+id,'В турнир')}
 }
 return watch()
}
