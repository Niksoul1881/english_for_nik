actions.cup=async()=>{
 const {list}=await api('cupList')
 panel.innerHTML=title('Четыре участника','Кубок короны')+
 '<p>Два полуфинала до победы. Финал до двух побед. При ничьей играете ещё раз. У каждого свои темы, рейтинг сохраняется.</p>'+
 btn('cupCreate','Создать турнир','primary')+
 list.map(c=>btn('cupView:'+c.id,new Date(c.opened).toLocaleDateString('ru-RU')+' · '+(c.winner?'Чемпион — '+c.winner:c.n+' / 4'))).join('')+btn('home','В зал')
}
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
    panel.innerHTML=title('Турнир друзей',c.winner?'Чемпион — '+c.winner.nick:c.ties.length?'Турнирная сетка':'Собери четвёрку')+
    (!c.joined?btn('cupJoin:'+id,'Занять место','primary'):c.members.length<4?'<label>Ссылка для друзей<input readonly id="invite"></label>'+btn('copy','Скопировать ссылку'):'')+
    c.ties.map((t,j)=>{
     const stat=c.stats[j]
     return '<section class="result"><small>'+(j===2?'Финал до двух побед':'Полуфинал '+(j+1))+'</small><p>'+t.pair.map(k=>esc(c.members[k].nick)).join(' — ')+'</p><strong>'+t.score.join(' : ')+'</strong>'+
     (stat?'<p>Ход '+stat.seq+' · '+stat.hp.join(' / ')+' HP</p>':'')+
     (t.current&&t.pair.includes(ix)?btn('open:'+t.current,'В бой','primary'):'')+
     (t.winner!=null?'<p>Победитель — '+esc(c.members[t.winner].nick)+'</p>':'')+'</section>'
    }).join('')+btn('home','В зал')
    if($('#invite'))$('#invite').value=location.href
   }
   if(!c.winner&&c.joined)timer=setTimeout(poll,3500)
  }catch(e){if(n===serial)panel.innerHTML=title('Турнир',e.message)+btn('cupView:'+id,'Обновить')+btn('home','В зал')}
 }
 await poll()
}
