// Start of guided grammar practice
const levels46=['A1','A2.1','A2.2','B1.1','B1.2','B1.3','B1.4','B2.1']
const units46=__TRANSFER__
const references46=__REFERENCES__
function guided46(level=0,question=null){
 const pack=units46.slice(level*10,level*10+10)
 const saved='field-guided46-'+level
 const records=read(saved,{})
 const count=()=>pack.reduce((total,row,i)=>total+(records[i]===true?1:0),0)
 const remaining=()=>pack.findIndex((_,i)=>records[i]!==true)
 const jump=(l,q=null)=>guided46(l,q)
 const levelTitle=levels46[level]
 const close=()=>jump(level)
 const first=question===null
 const finish=question===10
 const page=()=>'<div class="level46">'+levels46.map((label,k)=>btn(label,()=>jump(k),k===level)).join('')+'</div>'
 const recap=()=>'<div class="recap46">'+pack.map((r,i)=>
  btn((records[i]===true?'✓ ':records[i]===false?'↻ ':'')+String(i+1).padStart(2,'0')+' · '+r[1],()=>jump(level,i))
 ).join('')+'</div>'
 if(first||finish){
  render('Грамматика по уровням',()=>page()+panel(levelTitle+' · '+count()+' из 10',
   (finish?'<p>'+(remaining()===-1?'Все ответы верны. Проверь себя без подсказок в новой ситуации.':'Вернись к пропущенным заданиям и исправь ошибки. Результат выше учитывает только верные ответы.')+'</p>':
    '<p>По 9 тем и одному повторению в каждом блоке. Открой объяснение, посмотри на перевод и подставь пропущенную часть. Начать можно без теста.</p>')+
   btn(remaining()===-1?'Повторить с начала':'Продолжить · '+(remaining()+1),()=>jump(level,Math.max(0,remaining())),true)+
   (finish&&level<7?btn('Следующий блок · '+levels46[level+1],()=>jump(level+1)):'')+
   recap()+'<small>Здесь виден последний результат по каждой теме на этом устройстве. Для проверки уровня нужны ещё слух, письмо и разговор.</small>')+
   btn('Программа и грамматика',grammar)+btn('Все уроки',course),4)
  return
 }
 const [lessonNumber,title,why,en,ru,stem,meaning,correct,other,detail]=pack[question]
 const choose=Math.random()<.5?[correct,other]:[other,correct]
 const section=question===9?'Повторение':'Практика'
 const card=(en,ru)=>'<div class="language46"><b lang="en">'+h(en)+'</b><span>'+h(ru)+'</span></div>'
 const header='<div class="levelnav46">'+btn('‹ '+levelTitle,close)+'<b>'+section+' · '+(question+1)+' из 10</b></div>'
 function answer(value){
  const ok=value===correct
  const feedback=el.querySelector('.answer46')
  if(!feedback||feedback.dataset.done)return
  records[question]=ok
  let stored=true
  try{localStorage.setItem(saved,JSON.stringify(records))}catch{stored=false}
  feedback.className='answer46 '+(ok?'good46':'wrong46')
  feedback.innerHTML='<b>'+(ok?'Верно':'Пока неверно. Выбери ещё раз.')+'</b>'+
   (ok?card(stem.replace('___',correct),meaning):'')+'<p>'+h(detail)+'</p>'+
   (stored?'':'<p>Не удалось сохранить результат в браузере.</p>')+
   (ok?btn(question===9?'Итог блока':'Следующая тема →',()=>jump(level,question+1),true):'')
  if(ok){
   feedback.dataset.done='true'
   el.querySelectorAll('.answers46 button').forEach(x=>x.disabled=true)
  }
  feedback.scrollIntoView({block:'nearest'})
 }
 render(title,()=>header+panel('Как это устроено','<p>'+h(why)+'</p>'+card(en,ru))+
   panel('Подставь пропущенную часть',card(stem,meaning)+'<div class="answers46">'+choose.map(x=>btn(x,()=>answer(x))).join('')+'</div><div class="answer46" role="status"></div>')+
   '<div class="levelnav46">'+btn('‹ Назад',()=>jump(level,question===0?null:question-1))+btn('Пропустить',()=>jump(level,question+1))+'</div>'+
   '<details><summary>Связь с основным курсом</summary><p>Близкая ситуация в уроке '+h(lessonNumber)+'. Глубина объяснения может отличаться.</p>'+btn('Открыть урок '+lessonNumber,()=>lesson(Number(lessonNumber),3))+'</details>',4)
}
// End of guided grammar practice
