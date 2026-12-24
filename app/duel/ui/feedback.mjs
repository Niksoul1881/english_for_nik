import {guide} from './guide.mjs'
import {normalize} from '../engine/checker.mjs'

const pairs = {cat:'кошка',dog:'собака',cake:'торт',hat:'шляпа',ship:'корабль',sheep:'овца',analyst:'аналитик',developer:'разработчик',student:'студент',engineer:'инженер',teacher:'преподаватель'}
const word = ru => Object.keys(pairs).find(k=>pairs[k]===normalize(ru).replace(/^я /,''))
const rules = {
 am:'В русском можно сказать «Я родитель» без глагола. В английском при представлении после I нужно am. Сравни «I am» и «You are».',
 are:'В этой фразе «вы» — You. С ним ставим are. Форму am оставь для I, а is — для he или she («он» или «она»).',
 is:'My name означает «моё имя». Речь об одном имени, поэтому нужно is. Слово my («моё») отличается от I («я»).',
 a:'Называешь одного человека. Перед словом, которое начинается с согласного звука, поставь a.',
 an:'Называешь одного человека. Перед словом, которое начинается с гласного звука, поставь an.',
 "i'm":'Здесь нужна короткая форма. Соедини I и am в I’m. Вторая часть уже внутри, добавлять am ещё раз не нужно.',
 i:'Начни с того, кто говорит. «Я» — I. Для полной формы поставь am отдельно после I.',
 you:'Сначала назови собеседника — You («ты» или «вы»), потом добавь are.',
 my:'Сначала скажи, чьё имя. My — «моё», name — «имя». Вместе My name — «моё имя».',
 name:'После My («моё») назови предмет — name («имя»). Затем идут is и само имя.'
}
function contrast(q,g,t){
 if(q.type==='cloze')return rules[t]
 if(q.type==='build')return rules[normalize(t)]
 const a=word(g)||normalize(g), b=word(t)||normalize(t)
 if(pairs[a]&&pairs[b]){
  const hint=[a,b].includes('sheep')&&[a,b].includes('ship')?' В ship гласный короткий и расслабленный, в sheep — более долгий и напряжённый.': ''
  return a+' — «'+pairs[a]+'», а '+b+' — «'+pairs[b]+'».'+hint
 }
 if(t.includes(',')){
  const [name,job]=g.split(', ')
  return (name==='Джо'?'Имя Джо ты услышал верно. ':'Первое имя — Joe (Джо). ')+
  'Ты выбрал «'+job+'» ('+word(job)+'). В записи an engineer — «инженер».'
 }
 if(t.startsWith('Меня зовут'))return 'Слушай последнее слово после My name is («Меня зовут»). Имя в записи — Lily (Лили), ты выбрал «'+g.split(' ').pop()+'».'
 return q.explanation_ru
}

// Align both lines, retaining gaps so a missing article does not mark the entire suffix.
function align(a,b){
 const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j))
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
  d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(normalize(a[i-1])!==normalize(b[j-1])))
 let i=a.length,j=b.length
 const rows=[]
 while(i||j){
  const same=i&&j&&normalize(a[i-1])===normalize(b[j-1])
  if(i&&j&&d[i][j]===d[i-1][j-1]+Number(!same))rows.unshift([a[--i],b[--j],!same])
  else if(i&&d[i][j]===d[i-1][j]+1)rows.unshift([a[--i],null,true])
  else rows.unshift([null,b[--j],true])
 }
 return {rows,cost:d[a.length][b.length]}
}
export function analyse(q,g,target){
 if(g==='Время вышло')return {rows:[[null,target,true]],reason:'Ты не успел ответить. '+q.explanation_ru}
 if(q.type==='cloze')return {rows:q.prompt_ru.split(' ').map(w=>w==='___'?[g,target,true]:[w,w,false]),reason:'В пропуске нужно '+target+'. '+contrast(q,g,target)}
 if(q.type!=='build')return {rows:[[g,target,true]],reason:contrast(q,g,target)}
 const words=g?g.split(' '):[]
 const {rows}=[q.answer_tokens,...(q.accepted_variants||[])].filter(x=>x.length).map(x=>align(words,x)).sort((a,b)=>a.cost-b.cost)[0]
 const first=rows.findIndex(r=>r[2])
 if(first<0)return {rows,reason:q.explanation_ru}
 const [x,y]=rows[first], pos=first+1
 const move=y&&words.some(w=>normalize(w)===normalize(y))
 const place=first?'После «'+rows[first-1][1]+'»':'В начале'
 const detail=move?'Переставь «'+y+'» на место № '+pos+'.':!x?place+' пропущено «'+y+'».':!y?'Убери лишнее слово «'+x+'» на месте № '+pos+'.':'Слово № '+pos+' — вместо «'+x+'» нужно «'+y+'».'
 const rule=rules[normalize(y)]||q.explanation_ru
 return {rows,reason:detail+' '+rule}
}
export function feedback(root,{item,answer,target}){
 const {rows,reason}=analyse(item,answer,target)
 for(let i=0;i<2;i++){
  if(!i&&answer==='Время вышло')continue
  const p=document.createElement('p'),label=document.createElement('small')
  p.className=i?'solution':'mistake'
  label.textContent=i?'Как правильно':'Твой ответ'
  p.append(label)
  for(const row of rows){
   if(i&&!row[i])continue
   const part=document.createElement(row[2]?'mark':'span')
   part.textContent=row[i]||'___'
   p.append(part,' ')
  }
  root.append(p)
 }
 const why=document.createElement('p')
 why.className='diagnosis'
 why.textContent=reason
 root.append(why)
 guide(root,item)
}
