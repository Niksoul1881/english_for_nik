// Source vocabulary, pronunciation and recordings are from lesson 01.
const sounds=[
 ['cat','Короткий открытый гласный, как в hat — «шляпа».'],
 ['dog','Послушай звонкий согласный в конце. Он звучит как в начале go — «идти».'],
 ['cake','В середине слышится название буквы A. Последняя e не произносится.'],
 ['hat','В начале лёгкий выдох. Сравни cat — «кошка», там в начале звук к.'],
 ['kite','Буква i читается как название буквы I, примерно «ай».'],
 ['ship','В середине короткий расслабленный гласный. Сравни sheep — «овца».'],
 ['sheep','Гласный длиннее и напряжённее, чем в ship — «корабль».'],
 ['thin','Поставь кончик языка между зубами и выдохни без голоса.'],
 ['then','Здесь th звучит с голосом. В thin — «тонкий» голоса в начале нет.'],
 ['west','Перед гласным округли губы. Зубы не касаются губы.'],
 ['vest','В начале верхние зубы слегка касаются нижней губы.'],
 ['phone','Начальное сочетание ph даёт звук ф.'],
 ['write','Первая буква w не произносится. Начинай сразу с r.'],
 ['table','Два слога. В первом слышится название буквы A.'],
 ['about','Ударение на втором слоге. Первый звук слабый, губы расслаблены.'],
 ['dot','Обрати внимание на последний глухой звук т.'],
 ['at','Один слог. Первый звук такой же, как гласный в cat — «кошка».']
]
const pairs=[[0,3,16,2],[1,15,12,0],[2,0,4,13],[3,0,16,7],[4,2,12,3],[5,6,7,9],[6,5,8,2],[7,8,5,6],[8,7,9,10],[9,10,8,7],[10,9,7,3],[11,1,13,16],[12,4,9,11],[13,2,14,4],[14,13,16,15],[15,1,16,9],[16,3,0,15]]
function phonetics(seen,fixed){
 const n=fixed??pick(sounds.map((_,j)=>j).filter(j=>!seen.includes('w'+j)))
 const [word,,,audio]=lexicon[n]
 const {pair,example,retry}=wordQuestion('r',n,pairs[n])
 const note=sounds[n][1]+(n===15||n===16?' В адресе почты at означает знак @, а dot — точку.':'')
 const reasonFor=pairs[n].filter(i=>i!==n).map(i=>[sounds[i][0],'Для сравнения, '+sounds[i][0]+' — «'+meaning(i)+'».'])
 return {key:'w'+n,type:'f',prompt:'Какое слово звучит?',target:word,word,audio,
  choices:shuffled(pairs[n].map(i=>sounds[i][0])),why:[pair,note,example].join(' · '),pair,note,example,reasonFor,retry}
}
// Compatibility for a previously saved question only. Live draws use courseDrill.
function assembly(n){
 const [sentence,word,why]=basics[n]
 const target=sentence.replace('___',word).replace(/[.?!]$/,'')
 const tokens=target.split(' ')
 let choices=shuffled(tokens)
 if(choices.join(' ')===target)choices.push(choices.shift())
 const prompt=why.split(/(?<=[.!?]) /)[0]
 const variants=[]
 for(const tail of ['yesterday','next week','now','on Monday','since 2022','at nine','when I click the button','because the file was missing']){
  if(target.endsWith(' '+tail))variants.push(tail+' '+target.slice(0,-tail.length-1))
 }
 if(n===35)variants.push('Usually he starts at nine','He starts at nine usually')
 if(n===36)variants.push('I am now checking the numbers')
 if(n===59)variants.push('The pipeline has twice failed')
 const item={key:'g'+n,type:'b',prompt,target,word,choices,why,retry:sentence,variants}
 // A correct alternative such as a fronted time expression must also be scrambled.
 for(let j=0;j<choices.length&&accepted(item,choices.join(' '));j++)choices.push(choices.shift())
 return item
}
function writtenForm(s,dictation=false){
 let v=norm(s).replace(/ё/g,'е').replace(/[«»“”"]/g,'').trim()
 if(dictation)v=v.replace(/\bim\b/g,'i am').replace(/\bi'm\b/g,'i am').replace(/\b(we|you|they)'re\b/g,'$1 are')
  .replace(/\b(can't|cannot)\b/g,'can not').replace(/\bwon't\b/g,'will not')
  .replace(/\b(does|do|did|is|was|were|are|has|have|had|could|would|should)n'?t\b/g,'$1 not')
  .replace(/[.,!?;:]/g,' ').replace(/'/g,'')
 else v=v.replace(/(\d),(\d)/g,'$1.$2').replace(/[,;:!?](?=\s|$)/g,' ')
 return v.replace(/\s+/g,' ').trim()
}
function accepted(q,answer){
 if(q.type==='input'){
  const value=writtenForm(answer,q.dictation)
  return [q.target,...q.variants].some(x=>value?writtenForm(x,q.dictation)===value:String(x).trim()===String(answer).trim()&&String(answer).trim()!=='')
 }
 if(q.symbols)return answer===q.target
 if(norm(q.target)===norm(answer))return true
 if(q.type!=='b')return false
 return q.variants.some(v=>norm(v)===norm(answer))
}
