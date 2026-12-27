const moves=Object.fromEntries(Object.entries(arts).map(([m,a])=>[m,a[0]]))
const tells={
 guard:['Прячет корпус за щитом','Выбери «Финт», затем ответь. Удар пройдёт под щитом.'],
 press:['Заводит меч над плечом','Отступи. Когда меч уйдёт вниз, отвечай.'],
 thrust:['Опускает остриё и подаётся вперёд','Отбей клинок в сторону и сразу коли.'],
 riposte:['Держит клинок поперёк','Обмани отбив финтом или ударь сверху.'],
 feint:['Дёргает плечом перед ложным замахом','Останови финт быстрым выпадом.'],
 bash:['Прижал локоть к щиту и присел','Сделай шаг назад, чтобы он потерял опору.'],
 step:['Перенёс вес на заднюю ногу','Достань его на отходе длинным выпадом.']
}
const resolutions={
 bind:'Клинки встретились на равных',wait:'Оба удержали дистанцию',hesitate:'Оба ошиблись и разошлись',
 gap:'Ошибка при сбитом щите оставила бок открытым',error:'Ошибка оставила бок открытым',exposed:'Замешкался с ответом и пропустил выпад',
 chase:'Длинный выпад достал на отходе',evade:'Шаг назад, промах и ответ по открытой руке',
 bash:'Щит сбил стойку соперника и открыл защиту',flank:'Ложный замах поднял щит, клинок прошёл снизу',
 pressure:'Щит выдержал удар сверху. Ещё один такой удар откроет защиту',
 break:'Второй тяжёлый удар отбросил щит',block:'Щит остановил остриё',
 parry:'Отбив отвёл остриё в сторону и открыл путь для ответа',
 crush:'Тяжёлый удар продавил отбив',deceive:'Ложный замах выманил отбив, удар прошёл под ним',
 interrupt:'Выпад прервал финт',cleave:'Удар сверху опередил обманное движение',
 crowd:'Вплотную нет места для выпада, прошёл удар сверху',intercept:'Выпад встретил удар ещё на замахе',
 finish:'Защита была раскрыта. Клинок прошёл за щит'
}
function accountBeat(l,i){
 if(!l?.beat)return ''
 const b=l.beat
 return '<div class="dispatch"><small>'+esc(moves[l.moves[i]]||'Пауза')+'　×　'+esc(moves[l.moves[1-i]]||'Пауза')+'</small><div>'+resolutions[b.reason]+' · <b>'+(l.damage?(l.win===i?'врагу':'тебе')+' −'+l.damage+' HP':'без урона')+'</b></div></div>'
}
function stance(detail){
 arena.reading=detail
 arena.dispatchEvent(new CustomEvent('stance',{detail}))
}
function tactics(s){
 const {i,field:f}=s,j=1-i
 const intention=tells[s.intent],past=moves[s.previous?.[j]]
 const name=intention?.[0]||(past?'Прошлый приём соперника · '+past:'Выберите приёмы одновременно')
 const tip=!f.shield[j]&&f.range!==2?'Щит соперника сбит на ход. Выпад надёжен, удар сверху сильнее, но от него можно уйти.':
 !f.shield[i]?'Твоя защита раскрыта на ход. Отход спасёт от тяжёлого удара.':
 f.range===2?'До соперника достанет только выпад. Отбив поймает остриё.':s.intent==='guard'&&f.breath[i]<2?'Мало сил для финта. Выпад пополнит силы, а щит даст отдохнуть.':s.intent==='thrust'&&f.breath[i]===0?'Нет сил на отбив. Закройся щитом, чтобы отдохнуть.':s.intent==='riposte'&&f.breath[i]<2?'На атаку не хватает сил. Прикройся и восстанови их.':intention?.[1]||'До обмена твой выбор виден только тебе.'
 const mark=h=>h===0?'открыт':'щит '+h+'/2'
 return '<section class="fence"><div class="pace"><b>'+['Вплотную','В шаге','Далеко'][f.range]+'</b><span>Силы · '+f.breath[i]+'/6 · '+mark(f.shield[i])+'</span><span>Враг · '+f.breath[j]+'/6 · '+mark(f.shield[j])+'</span></div>'+
 '<strong>'+esc(name)+'</strong><p>'+esc(tip)+'</p><div class="techniques"></div><div class="risk" aria-live="polite"></div><input id="move" type="hidden"></section>'
}
function chooseArt(s){
 const {field:f,i}=s,enemy=1-i,el=$('.techniques'),input=$('#move')
 const attack=['thrust','press','feint'],defence=['guard','riposte','step']
 const special=f.range===0?['bash','step','press']:f.range===2?['thrust','riposte','guard']:['thrust','riposte','step']
 const groups=[special,attack,defence],names=['Дистанция','Атака','Защита']
 if(f.range!==2&&(s.intent==='guard'||!f.shield[enemy])){
  groups[0]=[...attack]
  if(f.range===0)groups[1]=['thrust','bash','feint']
 }else if(f.range===0)groups[0]=['thrust','bash','step']
 if(f.range===2)groups[1]=['thrust','step','guard']
 let tab=0
 function update(m){
  input.value=m
  const cost=x=>({step:'+3',guard:'+2',thrust:'+1'})[x]||'−'+arts[x][1]
  el.innerHTML='<div class="stance-tabs">'+names.map((name,k)=>'<button data-row="'+k+'" aria-pressed="'+(k===tab)+'">'+(k?name:'По ситуации')+'</button>').join('')+'</div>'+
  '<div class="stances">'+groups[tab].map(key=>{
   const disabled=forbidden(f,i,key)
   return '<button data-art="'+key+'" aria-pressed="'+(m===key)+'" '+(disabled?'disabled':'')+'>'+moves[key]+'<small>'+(disabled||'силы '+cost(key))+'</small></button>'
  }).join('')+'</div>'
  $('.risk').innerHTML='<b>'+moves[m]+'</b> · '+arts[m][2]
  stance({range:f.range,choices:[m,s.intent||'neutral'],tier:s.tier,weak:[!f.shield[i],!f.shield[enemy]],pulse:s.combo[i]})
 }
 el.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.dataset.row!=null)tab=+b.dataset.row
  update(b.dataset.art||input.value)
 }
 update(groups[0].includes('thrust')?'thrust':groups[0].find(m=>!forbidden(f,i,m))||'thrust')
}
function fieldGuide(){
 return '<details class="guide"><summary>Приёмы и урон</summary><p>Выбери приём до ответа. Если оба правы, решают дистанция и приёмы. При одной ошибке удар проходит у того, кто прав. Скорость не влияет на урон.</p>'+
 '<table><thead><tr><th>Приём</th><th>Дальность и силы</th><th>Когда работает</th></tr></thead><tbody>'+
 [
  ['Выпад','Любая · +1','Догоняет отход (14), ловит финт (16). Отбив перехватит его.'],
  ['Сверху','До шага · −3','Ломает щит за два удара (0, затем 9). На отходе рискуешь потерять 22.'],
  ['Финт','До шага · −2','Обходит щит (21) и отбив (19). Уступает выпаду.'],
  ['Толчок','Вплотную · −1','Сбивает защиту (12). Можно отойти и ответить (14).'],
  ['Щит','Любая · +2','Останавливает выпад. Не спасёт от финта или толчка.'],
  ['Отбив','Любая · −1','Отведи меч при выпаде и сразу ответь (18). Сверху щит не прикроет (22).'],
  ['Отход','Любая · +3','Возвращает деление щита. Наказывает замах, но уступает выпаду.']
 ].map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+
 '</tbody></table><p>Цифры в скобках — урон в HP при целой защите. Сбитый щит оставляет тебя открытым на ход. Выпад нанесёт 18, удар сверху — 32, если от него не уйти. Остальные успешные ответы получают ещё 4 урона. Максимум сил — 6.</p>'+
 '<p>Если ошибся только соперник, наноси от 12 до 28 урона в зависимости от приёма. Две ошибки в дружеском бою дают паузу, в соло ты теряешь 12 HP. После десятого обмена побеждает боец с большим запасом здоровья.</p></details>'
}
