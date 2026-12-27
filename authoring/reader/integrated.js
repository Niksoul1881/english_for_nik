// The only path through a lesson. Review has its own cursor and never drives this one.
const route47=__PATH47__
const marker47=(i,j)=>'field-path47-'+(i+1)+'-'+j
function stepState47(i,j,total){
 const key=marker47(i,j),state=load46(key,null)
 const data=state&&Number.isInteger(state.at)&&state.at>=0&&state.at<=total?state:{at:0}
 const save=()=>store46(key,JSON.stringify(data))
 const move=at=>{data.at=at;delete data.draft;save();show(i,j)}
 return {data,save,move}
}
function strip47(name,at,total){
 return '<div class="strip47"><span>'+html46(name)+'</span><span>'+(at+1)+' из '+total+'</span></div><progress value="'+(at+1)+'" max="'+total+'" aria-label="'+html46(name)+'"></progress>'
}
function stepControls47(back,next,label){
 const nav=document.createElement('nav')
 nav.className='step46 pathNav'
 nav.innerHTML=button46('← Назад','back')+(next?button46(label,'next','primary46'):'')
 nav.firstChild.onclick=back
 if(next)nav.lastChild.onclick=next
 M.append(nav)
}
function sample47([en,ru,id]){
 return '<div class="sample47">'+example46(en,ru)+(id?preview46(id,'Послушать',en):'')+'</div>'
}
function wordSteps47(c){
 const [lead,base]=route47[c.week-1]
 const [, ,title,rule,en,ru,...tail]=syllabus46[c.week-1]
 const list=base.map(([id,title,rule,e1,r1,e2,r2,...test])=>({
  id:'base-'+id,title,rule,samples:[[e1,r1,'base-'+id+'-0'],[e2,r2,'base-'+id+'-1']],test
 }))
 const audio='model-'+String(c.week).padStart(2,'0')
 list.push({id:audio,title,rule,samples:[[en,ru,audio]],test:tail.slice(0,5)})
 if(c.week===2)list.push(...introduction47())
 list.push({id:'recall-'+c.week,title:c.week===1?'Повтори пару слов':'Собери образец по памяти',rule,en,ru,audio})
 list[0].lead=lead
 return list
}
function contextSteps47(c){
 return route47[c.week-1][2].map(([n,title,rule,en,ru,...test])=>({
  id:'context-'+n,title,rule,samples:[[en,ru,'context-'+n]],test
 }))
}
function explanation47(step){
 if(step.id!=='base-1')return '<p>'+html46(step.rule)+'</p>'
 return '<p>'+html46(step.rule.split(' С I ')[0])+'</p>'+
 '<div class="forms47"><b>I</b><span>я</span><strong>am</strong><b>he, she, it</b><span>он, она, оно или одно имя</span><strong>is</strong><b>you, we, they</b><span>ты, вы, мы, они</span><strong>are</strong></div><p>При переводе сама связка обычно исчезает.</p>'
}
// Every prompt is checked locally. Progress within a rule is separate from the graded lesson.
function before47(c,i,j){
 const steps=j===2?wordSteps47(c):contextSteps47(c)
 if(!steps.length)return false
 const {data,move,save}=stepState47(i,j,steps.length)
 const k=data.at,step=steps[k]
 if(!step)return false
 const next=()=>move(k+1),prev=()=>k?move(k-1):show(i,j-1)
 const label=k+1<steps.length?'Дальше →':j===2?'К словам урока →':'К упражнениям →'
 const done=ok=>{
  data.results??={}
  data.results[step.id]=ok
  save()
 }
 const area=document.createElement('section')
 area.className='bridge path47'
 area.dataset.step=step.id
 area.innerHTML=strip47(j===2?(c.week===1?'Перед чтением':'Основа урока'):'Применяем в другой ситуации',k,steps.length)+
  (step.lead?'<p class="lead47">'+html46(step.lead)+'</p>':'')+'<h2>'+html46(step.title)+'</h2>'
 M.replaceChildren(area)
 if(step.test){
  const [sentence,meaning,yes,no,why]=step.test
  const opts=mix46([yes,no])
  area.insertAdjacentHTML('beforeend',explanation47(step)+step.samples.map(sample47).join('')+
   '<div class="task47"><small>'+(i===0?'Проверь себя':'Выбери пропущенную часть')+'</small>'+example46(sentence,meaning)+
   '<div class="pair46">'+opts.map((value,index)=>button46(value,index,'option46')).join('')+'</div></div><div role="status"></div>')
  const respond=answer=>{
   const ok=answer===yes
   data.draft=answer
   done(ok)
   area.querySelectorAll('.option46').forEach(b=>b.setAttribute('aria-pressed',String(opts[+b.dataset.do]===answer)))
   const result=at46(area,'[role=status]')
   result.innerHTML='<div class="notice '+(ok?'good':'wrong')+'"><strong>'+html46(ok?'Верно · '+yes:'Твой ответ · '+answer)+'</strong><p>'+html46(why)+'</p>'+
    (ok?'':'<p>Попробуй ещё раз.</p>')+'</div>'+(ok?button46(label,'continue','primary46'):'')
   const skip=M.querySelector('.skip47')
   if(skip)skip.hidden=ok
   if(ok)at46(result,'button').onclick=next
  }
  at46(area,'.pair46').onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   respond(opts[+b.dataset.do])
   at46(area,'[role=status]').scrollIntoView({block:'nearest'})
  }
  if(opts.includes(data.draft))respond(data.draft)
 }else rebuild47(area,step,data,save,done,label,next)
 stepControls47(prev)
 const skip=document.createElement('button')
 skip.className='skip47 sub'
 skip.textContent='Пропустить без зачёта'
 skip.hidden=!!area.querySelector('[data-do=continue]')
 skip.onclick=next
 at46(M,'nav').append(skip)
 scrollTo(0,0)
 return true
}
function rebuild47(area,step,data,save,done,label,next){
 const target=step.en.replace(' · ',' '),parts=target.split(' ')
 let draft=data.draft
 if(!draft||!Array.isArray(draft.pile)||!Array.isArray(draft.picked)||
    [...draft.pile].sort().join(' ')!==[...parts].sort().join(' ')){
  draft=data.draft={pile:mix46(parts,true),picked:[]}
  save()
 }
 const {pile,picked}=draft
 const task=document.createElement('div')
 area.insertAdjacentHTML('beforeend','<p>Скажи вслух и нажми на части в нужном порядке. Чтобы вернуть часть, нажми на неё ещё раз.</p><p><strong>'+html46(step.ru)+'</strong></p>'+
  preview46(step.audio,'Послушать','образец'))
 area.append(task)
 const item=n=>button46(pile[n],n,'option46')
 function draw(){
  task.innerHTML='<div class="ordered">'+(picked.length?picked.map(item).join(''):'Здесь появится твой ответ')+'</div><div class="loose46">'+pile.map((x,n)=>picked.includes(n)?'':item(n)).join('')+'</div>'+
   '<div class="action46">'+button46('Проверить','check','primary46')+'</div><div role="status"></div><details><summary>Вспомнить образец</summary>'+example46(step.en,step.ru)+'<p>'+html46(step.rule)+'</p></details>'
  const skip=M.querySelector('.skip47')
  if(skip)skip.hidden=false
  if(draft.checked){
   const missed=parts.findIndex((x,n)=>clean46(x)!==clean46(pile[picked[n]]??''))
   const ok=picked.length===pile.length&&missed<0
   done(ok)
   if(skip)skip.hidden=ok
   at46(task,'[role=status]').innerHTML='<div class="notice '+(ok?'good':'wrong')+'"><strong>'+(ok?'Верно':picked.length<pile.length?'Собери все части.':'Проверь часть № '+(missed+1)+'. Верни её вниз и попробуй снова.')+'</strong><p>'+html46(step.rule)+'</p></div>'+(ok?button46(label,'continue','primary46'):'')
  }
 }
 task.onclick=e=>{
  const b=e.target.closest('[data-do]');if(!b)return
  const cmd=b.dataset.do
  if(cmd==='continue')return next()
  draft.checked=cmd==='check'
  if(!draft.checked){
   const n=+cmd,p=picked.indexOf(n)
   if(p<0)picked.push(n);else picked.splice(p,1)
  }
  save();draw()
 }
 draw()
}
function revisit47(c,i,j){
 const size=j===2?wordSteps47(c).length:contextSteps47(c).length
 if(!size)return show(i,j-1)
 return stepState47(i,j,size).move(size-1)
}
function chapter47(c,i){
 // Keep every authored node, including technical articles and the US / UK notes.
 const groups=[[]]
 for(const node of [...M.children]){
  if(node.tagName==='H3')groups.push([])
  groups.at(-1).push(node)
 }
 const {data,move}=stepState47(i,3,groups.length-1)
 const at=data.at
 const nodes=groups[at]
 M.innerHTML=strip47('Теория',at,groups.length)
 M.append(...nodes)
 if(!at){
  const cards=syllabus46[c.week-1][13]
  for(const [name,summary,e1,r1,e2,r2,e3,r3,tip] of cards)
   M.insertAdjacentHTML('beforeend','<section class="bridge"><h3>'+html46(name)+'</h3><p>'+html46(summary)+'</p>'+
    example46(e1,r1)+example46(e2,r2)+example46(e3,r3)+'<p class="tip46">'+html46(tip)+'</p></section>')
 }else{
  // Some answers share the paragraph with their question in lesson 01.
  const key=[...M.querySelectorAll('p > strong')].find(x=>x.textContent.trim()==='Разбор.')
  if(key){
   const p=key.parentNode,solution=document.createElement('details')
   solution.className='answer47'
   solution.innerHTML='<summary>Сравнить с разбором</summary>'
   p.after(solution)
   const range=document.createRange()
   range.setStartAfter(key);range.setEnd(p,p.childNodes.length)
   const text=document.createElement('p')
   text.append(range.extractContents());key.remove();solution.append(text)
   if(!p.textContent.trim())p.remove()
  }
 }
 const firstChapter=groups.findIndex(nodes=>nodes[0]?.textContent.startsWith('Глава 1.'))
 if(firstChapter>1&&at>=firstChapter&&i>=52){
  const example=document.createElement('details')
  example.innerHTML='<summary>Открыть материал к главе</summary>'
  for(const group of groups.slice(1,firstChapter))example.append(...group)
  nodes[0].after(example)
 }
 const last=at===groups.length-1
 if(c.week>1&&c.week<=5&&at){
  const translations={'Fifteen minutes.':'Пятнадцать минут.','Fifty minutes.':'Пятьдесят минут.'}
  for(const a of c.audio.filter(a=>a.id.includes('-example-'))){
   const el=[...M.querySelectorAll('li,p')].find(x=>x.textContent.includes(a.scriptEn))
   if(el)el.insertAdjacentHTML('beforeend',' '+preview46(a.id,'Пример',a.scriptEn))
   else if(c.week===5&&at===1&&translations[a.scriptEn])M.insertAdjacentHTML('beforeend',sample47([a.scriptEn,translations[a.scriptEn],a.id]))
  }
 }
 stepControls47(()=>at?move(at-1):show(i,2),()=>last?show(i,4):move(at+1),last?'К заданиям на слух →':'Дальше →')
 scrollTo(0,0)
}
