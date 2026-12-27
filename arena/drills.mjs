// g0..g70 are the original saved exercises. New IDs are stable across insertions.
const courseCards=new Map()
lessonCards.forEach((rows,i)=>rows.forEach(row=>courseCards.set(row[0],{level:i+1,row})))
const cleanToken=t=>t.toLowerCase().replace(/[,?!.)]+$/,'')
const sentenceText=en=>en.replace(/[.?!]$/,'')
const spellNotes=[
 'В cat буква a даёт короткий открытый звук. В конце пишем t.',
 'В dog между d и g стоит o. Не оглушай конечный g.',
 'Последняя e в cake не звучит. В середине слышно название буквы a.',
 'В hat начальный h произносится с лёгким выдохом.',
 'В kite буква i читается как название буквы, а последняя e молчит.',
 'В ship две буквы sh передают один звук, за ними идёт i.',
 'В sheep пишется двойная e. Сравни с ship — «корабль».',
 'В начале thin пишем th. Воздух проходит между языком и зубами без голоса.',
 'В then после th пишем e. В отличие от thin, в начале слышен голос.',
 'В west первая буква w. Начни с округлённых губ.',
 'В vest первая буква v. В начале верхние зубы касаются нижней губы.',
 'В phone сочетание ph звучит как ф. Последняя e молчит.',
 'В write начальная w не произносится, но обязательно пишется.',
 'В table первый гласный звучит как название буквы a. На конце стоит le.',
 'В about первый слог слабый. В середине сочетание ou читается слитно.',
 'Когда диктуешь адрес, точку читаешь dot. Между d и t стоит o.',
 'В адресе почты знак @ произносят at. Сначала a, затем t.',
 'В tea сочетание ea передаёт один протяжный гласный.',
 'В think сначала пишем th, в конце — nk.',
 'В paper две буквы p, между ними стоит a.'
]
function spelling([id,en,ru],type){
 const index=id-100
 const pos=[1,1,3,0,1,2,3,1,2,0,0,1,0,4,0,1,0,2,0,2][index]
 const letter=en[pos],gap=en.slice(0,pos)+'___'+en.slice(pos+1)
 const note=spellNotes[index],key='g'+id,word=en
 const pair=en+' — '+ru,why=pair+'. '+note
 const retry='Напиши слово целиком · '+ru+' · '+gap
 if(type==='g'){
  const group='aeiou'.includes(letter)?'aeiou':'vwhptskndrl'
  const choices=shuffled([letter,...shuffled([...group].filter(x=>x!==letter)).slice(0,3)])
  return {type,key,word,letters:true,context:ru,instruction:'Какая буква пропущена?',prompt:gap,target:letter,choices,why,pair,note,retry}
 }
 const target=[...en].join(' '),choices=shuffled([...en])
 if(choices.join(' ')===target)choices.push(choices.shift())
 return {type,key,word,letters:true,instruction:'Собери английское слово по буквам',prompt:ru,target,choices,why,pair,note,retry,variants:[]}
}

// The translation disambiguates tense, person and meaning. Distractors for a
// form belong to its own family, never a list of random dictionary definitions.
const formGroups=[
 'am is are be','was were am be','do does is are','have has having were',
 'did does doing was','don’t doesn’t isn’t aren’t','isn’t aren’t don’t doesn’t',
 'hasn’t haven’t isn’t aren’t','can does is are','could does is are','would does is are',
 'should does are am','will does are is','must does are is','may does are is',
 'i’m he’s we’re they’re','you’re he’s i’m they’re','it’s i’m they’re we’re',
 'what when where who','when what who how','where when who why','which when where why',
 'why where when who','how when where who','who how when where',
 'on at by in','in on at by','by in on from','at on in by','with from at of','from with during of',
 'to at of by','for of with into','of from during into','since until on by',
 'until by since from','than from of by','if so until from','because unless before until',
 'my his your their','your my his our','our my his their','its his our my',
 'a an am are','an a am is','the am is are','not no don’t doesn’t',
 'this these those they','these this that it','there they we she',
 'first last phone street','last first street phone','left right straight past','right left past straight',
 'much many where when','many much why when','some any every each'
]
const forms=new Map()
for(const x of formGroups){
 const a=x.split(' ')
 if(!forms.has(a[0]))forms.set(a[0],a)
}
for(const t of ['is','are','were','does','has','doesn’t','aren’t','haven’t']){
 const other=formGroups.map(s=>s.split(' ')).find(a=>a[1]===t||a[2]===t)
 forms.set(t,other)
}
const actionForms={
 work:'works working am',study:'studies studying am',write:'writes writing am',use:'uses using am',
 like:'likes liking am',need:'needs needing am',pay:'pays paying am',
 open:'opens opening am',find:'finds finding am',repeat:'repeats repeating am',
 check:'checks checking am',send:'sends sending am',help:'helps helping am',
 take:'takes taking am',look:'looks looking am',turn:'turns turning am',
 go:'goes going am',get:'gets getting am',make:'makes making am',call:'calls calling am',
 see:'sees seeing am',want:'wants wanting am',read:'reads reading am',leave:'leaves leaving am',
 mean:'means meaning am',show:'shows showing am',return:'returns returning am'
}
const numbers='one two three four five six seven eight nine ten thirteen fifteen twenty thirty fifty'.split(' ')
const formTips={
 the:'The ставят перед названием конкретного предмета или человека. В русском переводе отдельного слова для the часто нет.',
 can:'После can («могу», «можно») действие ставят в обычной форме без to. В вопросе can идёт перед тем, кто действует.',
 would:'После would («бы») идёт обычная форма глагола без to. Так можно описать действие в воображаемой ситуации.',
 was:'Was — форма be («быть») в прошлом для I, he, she, it или одного предмета.',
 were:'Were — форма be («быть») в прошлом для you, we, they или нескольких предметов.',
 have:'С I, you, we или they в настоящем времени используется have. После can или must также нужна форма have.',
 has:'С he, she, it или одним человеком в настоящем времени вместо have используй has.',
 who:'Who означает «кто» или «кого». Вопрос касается человека.',
 how:'How означает «как». Посмотри, о каком способе действия идёт речь.',
 of:'Of связывает две части сочетания. Например, a list of orders — «список заказов».',
 from:'From показывает, откуда что-то берётся или с чего начинается. Найди в переводе источник или начало.',
 may:'May перед действием обозначает возможность. Следующий глагол ставь в обычной форме без to.',
 this:'This означает «этот», «эта» или «это». В этой фразе речь об одном предмете.',
 these:'These означает «эти». Дальше речь о нескольких предметах или людях.',
 there:'There здесь значит «там» или «туда». Место уже понятно собеседнику.',
 our:'Our означает «наш», «наша» или «наши» и ставится перед названием того, что нам принадлежит.',
 'isn’t':'Isn’t означает is not. В короткой форме отрицание присоединяется к is.',
 'aren’t':'Aren’t — короткая форма are not. Отрицание уже входит в это слово.',
 'hasn’t':'Hasn’t — короткая форма has not. Она используется с he, she, it и одним предметом.',
 'haven’t':'Haven’t — короткая форма have not. Она используется с I, you, we и they.',
 am:'После I («я») для имени или роли нужна форма am. I am сокращается до I’m.',
 are:'С you, we, they и несколькими людьми или предметами в настоящем времени ставь are.',
 is:'Когда говоришь об одном предмете, имени или человеке, кроме I и you, нужна форма is.',
 'i’m':'I’m означает I am («я»). Второй глагол am после сокращения не нужен.',
 'you’re':'You’re — сокращение you are. По-русски это «ты» или «вы» с указанием роли.',
 'it’s':'It’s означает it is. Время можно назвать по схеме It’s + часы + минуты.',
 an:'Перед названием одного человека или предмета, которое начинается с гласного звука, ставь an.',
 a:'Перед названием одного человека или предмета, которое начинается с согласного звука, ставь a.',
 'don’t':'Don’t означает do not. После него используй обычную форму глагола без окончания.',
 'doesn’t':'С he, she, it в отрицании ставь doesn’t, затем обычную форму глагола без s.',
 'not':'Not отрицает действие. В do not частица not стоит после do, перед действием.',
 'did':'Вопрос о прошлом начинается с did или вопросительного слова и did. Дальше глагол без окончания прошедшего времени.',
 'does':'В вопросе с he, she, it или одним предметом используй does. У следующего глагола не будет s.',
 'could':'Вежливая просьба обычно начинается с Could you («Не могли бы вы»), затем идёт действие.',
 'where':'Where спрашивает о месте. Вопрос о действии продолжи словами do you и глаголом.',
 'when':'When означает «когда». Используй его, если спрашиваешь о времени события.',
 'which':'Which значит «какой из вариантов». За ним можно поставить название предмета, который выбираешь.',
 'what':'What здесь вводит вопрос «что» или «какой». Начни с него, затем построй вопрос.',
 'why':'Why значит «почему». В ответ собеседник объясняет причину.',
 my:'My значит «мой», «моя» или «моё». Оно стоит перед названием того, что мне принадлежит.',
 your:'Your означает «твой» или «ваш» и стоит перед названием предмета.',
 with:'With — «с». Сначала назови действие, затем с кем или с чем оно связано.',
 than:'Than вводит вторую часть сравнения. Перед ним стоит форма сравнения, после него — с чем сравнивают.',
 because:'После because («потому что») идёт причина.',
 if:'If означает «если». Оно вводит условие, от которого зависит результат.',
 first:'В сочетании first name речь об имени. Last name означает фамилию.',
 last:'Last name значит «фамилия». First name — это имя.',
 will:'Слово will показывает будущее. За ним идёт глагол без окончания и без to.',
 should:'После should ставь глагол без to. Так можно сказать, что стоит сделать.'
}
function slotFor(level,id,words){
 const tokens=words.map(cleanToken)
 if(level===3){
  if(tokens[1]==='do')return id%2?1:2
  if(tokens[1]==='don’t')return 1
  if(tokens[2]==='with'&&id%2===0)return 2
  return 1
 }
 if(level===2){
  if(tokens.includes('name'))return tokens.indexOf('is')
  if(tokens.includes('an'))return tokens.indexOf('an')
  if(tokens.includes('a')&&(!tokens.includes('are')||id%2===0))return tokens.indexOf('a')
 }
 const eligible=tokens.map((t,i)=>{
  let priority=forms.has(t)?2:0
  if(['an','a','the','this','there'].includes(t))priority=1
  if(['is','are','am','does','did','do','don’t','have','has','was','were','will','would','can','could','should','must','if','because','than'].includes(t))priority=3
  if(i===0&&['where','what','how','which','when','why','who'].includes(t))priority=4
  if(level===5&&numbers.includes(t))priority=5
  if(level===6&&['on','by','at','in'].includes(t))priority=5
  if(level===7&&['first','last'].includes(t))priority=5
  if(level===9&&['much','by','in'].includes(t))priority=5
  if(level===10&&['left','right'].includes(t))priority=5
  if(actionForms[t]&&(i===0||['i','we','you','they','please','to','don’t','doesn’t','let’s','can','will','should','would','must','could'].includes(tokens[i-1])))priority=2
  return priority
 })
 const top=Math.max(...eligible)
 const options=eligible.map((p,j)=>j).filter(j=>eligible[j]===top&&(top||tokens[j].length>2))
 return options.length?options[id%options.length]:0
}
function cloze(level,id,words){
 const i=slotFor(level,id,words)
 const target=words[i].replace(/,$/,'')
 const t=cleanToken(target),prev=cleanToken(words[i-1]||''),after=cleanToken(words[i+1]||'')
 const prompt=words.map((word,j)=>i===j?word.replace(target,'___'):word).join(' ')
 let formsHere=forms.get(t),note=formTips[t]
 if(t==='do')note=i!==0&&after!=='not'?'Здесь do означает «делать». После can или can’t действие ставят без to и без окончания.':after==='not'?'После I ставь do not и глагол действия. Короткая форма — don’t.':'В вопросе о действии с you, I, we или they используй do перед тем, о ком спрашиваешь.'
 if(t==='not'&&prev!=='do')note='Not добавляет отрицание. В этой фразе его место сразу после «'+words[i-1]+'».'
 if(t==='what'&&i>0)note='What здесь означает «что». Внутри высказывания оставь обычный порядок слов после what.'
 if(t==='would'&&i===0)note='В вежливом вопросе поставь Would перед тем, к кому обращаешься. После you назови действие.'
 if(t==='have'&&['may','should','will','would','could','might','to'].includes(prev))note='После «'+prev+'» здесь нужна форма have без окончания. Получается «'+prev+' have».'
 if(t==='to')note=['want','need','like','plan','how','able','going','ready','try','agree','time'].includes(prev)?
  'После «'+prev+'» в этом сочетании to соединяет его с действием. После to используй обычную форму глагола.':
  'Запомни сочетание «'+words.slice(Math.max(0,i-1),i+2).join(' ')+'» целиком. В нём одну часть с другой связывает to.'
 if(t==='at')note='Запомни сочетание «at '+after+'». At часто указывает на конкретную точку во времени или месте.'
 if(t==='in')note='Здесь нужно сочетание «in '+after+'». Проверь его смысл по переводу всей фразы.'
 if(t==='on'&&/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.test(after))note='On ставят перед названием дня недели. Получается «on '+words[i+1]+'».'
 if(t==='by'&&/^(monday|friday|five|ten|noon)$/.test(after))note='By здесь обозначает крайний срок. Действие нужно успеть выполнить к указанному времени.'
 if(t==='for'&&after)note='Запомни часть фразы «for '+words.slice(i+1,i+3).join(' ')+'». Переводи её целиком, чтобы выбрать предлог.'
 if(t==='where'&&!(after==='do'&&cleanToken(words[i+2]||'')==='you'))note='Where означает «где» или «куда». Так начинается вопрос о месте.'
 if(t==='this'&&['morning','week','afternoon','evening'].includes(after))note='This перед словом времени указывает на текущий период. Дополнительный предлог здесь не нужен.'
 if(level===5&&numbers.includes(t)){
  formsHere=[t,...shuffled(numbers.filter(x=>x!==t&&!['six','seven','eight','nine'].includes(x))).slice(0,3)]
  note=({thirteen:'Thirteen — 13, а thirty — 30.',thirty:'Thirty — 30, а thirteen — 13.',fifteen:'Fifteen — 15, а fifty — 50.',fifty:'Fifty — 50, а fifteen — 15.'})[t]||'Сверь число с переводом. В обозначении времени сначала идут часы, затем минуты.'
 }
 if(level===6)note=({on:'Перед названием дня недели ставь on. Если дальше часть дня, on остаётся.',by:'By означает «к сроку», то есть не позднее названного дня или часа.',at:'Перед точным временем ставь at. В адресе почты это же слово обозначает @.',in:'Для части дня используй in the и название части дня.'})[t]||note
 if(level===9&&t==='by')note='Pay by card — «платить картой». Для наличных говорят pay in cash.'
 if(level===9&&t==='in')note='Pay in cash — «платить наличными». Для карты говорят pay by card.'
 if(t==='could'&&after!=='you')note='После Could в просьбе ставь того, кто будет действовать, а затем сам глагол.'
 if(t==='with'&&prev==='work')note='Work with значит «работать с». После with назови предмет работы или человека.'
 if(t==='how'&&after==='much')note='How much означает «сколько». Так можно спросить о цене.'
 if(t==='how'&&after==='do')note='How означает «как». Для вопроса о способе действия ставь how do, затем того, кто действует.'
 if(['first','last'].includes(t)&&after!=='name')note=null
 if((t==='a'||t==='an')&&after==='')note=null
 if(t==='i’m'&&level!==2)note='I’m — это I am. После сокращения не добавляй ещё одно am.'
 if(t==='it’s'&&level!==5)note='It’s — это it is. За сокращением можно назвать свойство предмета.'
 if(!formsHere&&actionForms[t]){
  formsHere=[t,...actionForms[t].split(' ')]
  note=level===3?'После I («я») ставь действие без окончания. Здесь '+t+' уже обозначает действие, поэтому am не нужно.':
   (i===0||prev==='please')?'Начни просьбу или инструкцию с обычной формы глагола без окончания.':
   'Посмотри на слова перед пропуском. Здесь нужна обычная форма глагола '+t+' без окончания.'
 }
 const group=formsHere||[t,'is','are','the','at','with','they']
 const choices=[target,...group.filter(x=>x!==t).slice(0,3).map(x=>i===0?x[0].toUpperCase()+x.slice(1):x)]
 const fragment=words.slice(Math.max(0,i-1),i+2).join(' ')
 if(!note)note='Опирайся на перевод и соседние слова. Здесь они образуют сочетание «'+fragment+'».'
 return {i,prompt,target,choices:shuffled(choices),note}
}
function wordOrderHint(en){
 if(/^I (do not|don’t) /.test(en))return 'Сначала I, затем don’t или do not, потом действие без окончания. Не добавляй am.'
 if(/^I work with /.test(en))return 'Собери I work («я работаю»), затем with («с») и назови, с чем или с кем работаешь.'
 if(/^I (write|use|study) /.test(en))return 'Сначала I («я»), потом действие и то, на что оно направлено. В этой фразе am не нужен.'
 if(/^My name is /.test(en))return 'Сначала My name («моё имя»), затем is и имя. По-русски мы говорим «Меня зовут…».'
 if(/^(Hi|Hello),/.test(en))return 'Начни с приветствия. Дальше представься с помощью I’m, I am или my name is.'
 if(/^(I am|I’m|You are|You’re) /.test(en)){
  const role=/ an? /.test(en)
  return (en.startsWith('I')?'I am сокращается до I’m.':'You are сокращается до you’re.')+
   (role?en.includes(' an ')?' Перед гласным звуком в названии профессии ставь an.':' Перед согласным звуком в названии роли ставь a.':' Затем сразу назови имя.')
 }
 if(/^(What|Where|When|Which|How|Why) .*?\b(do|does|did)\b/.test(en))return 'Сначала вопросительное слово или группа слов. Затем do, does или did, тот, кто действует, и сам глагол без окончания.'
 if(/^Do you /.test(en))return 'Вопрос о действии начинай с Do you. Затем поставь глагол без окончания.'
 if(/^Could you /.test(en))return 'Сначала Could you («Не могли бы вы»), затем действие. Между you и глаголом не нужно to.'
 if(/^I’d like /.test(en))return 'I’d like значит «я хотел бы». Дальше назови желаемое или поставь to и действие.'
 if(/^It’s .*pounds/.test(en))return 'Сначала It’s, затем сумма и название валюты. После числа больше одного употребляй pounds.'
 if(/^It’s (one|two|three|four|five|ten) /.test(en)&&!en.includes('o’clock'))return 'Чтобы назвать время, скажи It’s, затем часы и минуты. Например, two fifteen — «два пятнадцать».'
 if(/ hours? and /.test(en))return 'Сначала количество часов, затем and («и») и количество минут. Для одного часа — hour, для нескольких — hours.'
 if(/^I need /.test(en)&&en.includes(' by '))return 'I need означает «мне нужно». Дальше назови, что нужно, а после by укажи крайний срок.'
 if(/^What’s your /.test(en))return 'What’s — короткая форма What is. Дальше your («ваш») и то, что хочешь узнать.'
 if(/^How much is /.test(en))return 'Чтобы спросить цену, начни с How much is («Сколько стоит»), затем назови предмет.'
 if(/^Can I /.test(en))return 'Чтобы попросить разрешения, начни с Can I («Можно мне»), затем поставь действие без to.'
 if(/^Can you /.test(en))return 'Для просьбы начни с Can you («Можешь» или «Можете»), затем поставь действие без to.'
 if(/^I would /.test(en))return 'I would означает «я бы». Дальше идёт обычная форма глагола без to, затем уточнения.'
 if(/^It’s .*o’clock/.test(en))return 'Сначала It’s, затем число и o’clock для целого часа.'
 if(/^There (is|are) /.test(en))return 'Начни с There is или There are, назови, что находится в этом месте, и затем укажи место.'
 if(en.endsWith('?'))return 'Начало вопроса — «'+en.split(' ').slice(0,2).join(' ')+'». Дальше уточни, о чём спрашиваешь.'
 const words=sentenceText(en).split(' ')
 if(/^(Please |Check |Open |Read |Go |Turn |Look |Click |Add |Select |Use |Describe |Let’s )/.test(en))return 'Начни с просьбы или действия «'+words[0]+'». Затем уточни, что именно нужно сделать.'
 const link=words.findIndex((w,i)=>i>0&&['if','after','because','when','before','whether','while','that'].includes(w))
 if(link>0&&link<words.length-1)return 'Сначала основная мысль «'+words.slice(0,link).join(' ')+'». Слово «'+words[link]+'» связывает её с уточнением «'+words.slice(link+1).join(' ')+'».'
 if(/^(I|He|She|We|You|They|It) /.test(en))return 'Сначала назови, о ком или о чём речь («'+words[0]+'»), затем поставь «'+words[1]+'». Остальная часть уточняет смысл фразы.'
 if(/^The /.test(en))return 'The относится к тому, о чём мы говорим. Собери начало «'+words.slice(0,2).join(' ')+'», затем добавь остальную часть фразы.'
 return 'Сначала собери «'+words.slice(0,2).join(' ')+'», затем добавь «'+words.slice(2).join(' ')+'».'
}
function otherOrders(en){
 const target=sentenceText(en),out=[]
 const end=target.match(/ (today|now|tomorrow|yesterday|every (?:day|week|morning)|next week|last week|this (?:morning|evening|week)|in the (?:morning|afternoon|evening)|on (?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?: morning)?|by (?:Monday|Friday|five|ten)|at (?:ten|five|nine))$/i)
 if(end&&target.split(end[0])[0].split(' ').length>1)out.push(end[1]+' '+target.slice(0,-end[0].length))
 if(target.startsWith('Please '))out.push(target.slice(7)+' Please')
 if(target.endsWith(', please'))out.push('please '+target.slice(0,-7))
 if(target==='I study English and Python')out.push('I study Python and English')
 if(target==='It’s cold and windy')out.push('It’s windy and cold')
 if(target==='My sister and brother are in the kitchen')out.push('My brother and sister are in the kitchen')
 if(/^I (?:write|study) .* with a colleague$/.test(target)){
  const words=target.split(' ')
  out.push('With a colleague '+words.slice(0,-3).join(' '))
 }
 return out
}
function courseDrill(type,id){
 const {level,row}=courseCards.get(id)
 if(level===1)return spelling(row,type)
 const [,en,ru]=row,key='g'+id
 const target=sentenceText(en),tokens=target.split(' ')
 const gap=cloze(level,id,tokens)
 const retry=gap.prompt+' · '+ru,word=gap.target
 if(type==='g'){
  const prompt=gap.prompt+en.slice(target.length)
  return {type,key,prompt,context:ru,word,target:word,choices:gap.choices,retry,
   instruction:'Вставь слово по переводу',why:ru+' '+gap.note,pair:en,note:gap.note,example:ru}
 }
 const variants=otherOrders(en)
 const choices=shuffled(tokens)
 const note=wordOrderHint(en)
 const item={type,key,prompt:ru,word,retry,target,choices,variants,why:ru+' '+note,note}
 for(let i=0;i<choices.length&&accepted(item,choices.join(' '));i++)choices.push(choices.shift())
 return item
}
function family(row){
 const en=row[1]
 if(/^I (do not|don’t) /.test(en))return 'negative'
 if(/^(Hi,|Hello,)/.test(en))return 'greeting'
 if(/^(Which|What|How|Where) /.test(en))return en.split(' ')[0]
 if(/ hours? and /.test(en))return 'duration'
 if(/pounds/.test(en))return 'price'
 if(/^The .* is (hot|cold|small)/.test(en))return 'description'
 if(en.startsWith('It’s ')&&/\b(one|two|three|four|five|ten)\b/.test(en))return 'time'
 if(/^I( am|’m) /.test(en))return 'I am'
 if(/^You( are|’re) /.test(en))return 'You are'
 return en.split(' ').slice(0,2).join(' ')
}
// Choose an unseen item before a replay. Vary sentence patterns and length
// within a topic. Recently exposed cards are the last to return.
function freshOrder(ids,recent,prefix){
 const age=id=>recent.lastIndexOf(prefix+id)
 return shuffled(ids).sort((a,b)=>age(a)-age(b))
}
function chooseDrill(level,seen,recent){
 const history=seen.filter(k=>k.startsWith('g')).map(key=>courseCards.get(Number(key.slice(1)))?.row).filter(Boolean)
 const used=history.map(family)
 const available=lessonCards[level-1].filter(row=>!seen.includes('g'+row[0]))
 const before=recent.filter(k=>k.startsWith('g')).map(k=>Number(k.slice(1)))
 const fresh=available.filter(row=>!before.includes(row[0]))
 if(!fresh.length)return freshOrder(available.map(r=>r[0]),recent,'g')[0]
 const size=row=>level===1?row[1].length:row[1].split(' ').length
 const cost=row=>{
  const count=used.filter(k=>k===family(row)).length
  const repeat=family(row)===used.at(-1)
  const target=level===1?3:level<=10?3:level<=27?4:level<=52?5:7
  const length=target+Math.min(3,Math.floor(history.length/2))
  return (repeat?30:0)+count*5+Math.abs(size(row)-length)+Math.random()*2.2
 }
 return fresh.map(r=>[cost(r),r[0]]).sort((a,b)=>a[0]-b[0])[0][1]
}
