// The dictionary entry stays in the lesson. A quiz uses one meaning at a time.
// Indices are the permanent wN review keys (17 entries per lesson).
const shortMeanings={
 2:'торт',10:'майка',13:'стол',14:'о, об',15:'.',16:'@',
 18:'I ___ Max.',20:'You ___ Sam.',23:'My name ___ Alex.',33:'I’m ___ analyst.',
 19:'ты, вы',21:'мой',24:'здравствуйте',25:'привет',44:'язык программирования',
 48:'делать',50:'do not',52:'который',58:'тот самый',66:'не могли бы',67:'тот',
 81:'часы',84:'ровно',99:'в день недели',100:'к сроку',101:'в точное время',
 149:'много',154:'направо',193:'жар',197:'нездоровый',198:'начиная с',
 288:'писать печатными буквами',394:'имел',398:'приготовил',410:'собираюсь',
 521:'создал',561:'процент',588:'поднялся',624:'много',732:'уже',752:'буду',
 768:'приходится',913:'нет значения',985:'цепочка обработки',1012:'оценить примерно',
 1154:'краткий и ёмкий',1161:'базовый вариант',1162:'доля верных ответов',
 1163:'точность прогнозов',1164:'полнота',1170:'подтверждение',1172:'смещение'
}
const examplesForSlot=n=>({18:'Я Макс.',20:'Ты Сэм.',23:'Меня зовут Алекс.',33:'Я аналитик.'})[n]
const slots=[18,20,23,33]
const examples={
 0:'a cat — кошка',8:'and then — и затем',9:'the west — запад',
 10:'a vest — майка',11:'my phone — мой телефон',12:'write it — напиши это',
 13:'a table — стол',14:'about a cat — о кошке',
 15:'example dot com → example.com',16:'cat at example dot com → cat@example.com',
 33:'I’m an analyst. — Я аналитик.',48:'I do my work. — Я делаю свою работу.',
 52:'Which one? — Который из них?',67:'that file — тот файл',149:'much time — много времени',
 197:'I’m sick. — Я болен.',394:'I had a ticket. — У меня был билет.',
 398:'I made lunch. — Я приготовил обед.',521:'I made a chart. — Я создал диаграмму.',
 624:'many orders — много заказов',625:'much time — много времени'
}
const notes={
 2:'Здесь речь о торте. В другом контексте cake может означать и пирог.',
 10:'В британском английском vest — майка. В американском это слово обычно значит «жилет».',
 13:'Здесь речь о мебели. В отчёте table может означать «таблица».',
 15:'Когда диктуешь адрес электронной почты, точку читаешь как dot, а знак @ — как at.',
 16:'В адресе почты at означает знак @ («собака»). Слева от @ стоит имя, справа — адрес почтовой службы. Точку читают dot.',
 18:'После I («я») ставь am. I am можно сократить до I’m.',
 20:'После you («ты» или «вы») ставь are. You are можно сократить до you’re.',
 23:'My name значит «моё имя». Речь об одном имени, поэтому нужно is.',
 33:'В I’m уже есть am. Перед словом analyst слышен гласный звук, поэтому ставь an.',
 50:'Don’t — короткая форма do not. Она помогает сказать, что ты чего-то не делаешь.',
 58:'The показывает, что собеседники знают, о каком конкретном предмете идёт речь.',
 67:'That file — «тот файл», а this file — «этот файл». В просьбе Could you repeat that? слово that относится к уже сказанному. Перевод — «Не могли бы вы повторить это?»',
 99:'Перед названием дня недели ставь on.',100:'By означает, что нужно успеть к сроку.',
 101:'Перед точным временем ставь at. В адресе электронной почты то же слово читают на месте знака @.',
 1163:'Из всех случаев, которые модель назвала положительными, какая доля действительно положительная?',
 1164:'Какую долю всех положительных случаев модель нашла?'
}
const contexts={2:'Речь о десерте.',10:'Британский английский.',13:'Речь о мебели.',14:'Речь о теме разговора.',
 44:'В разговоре о программировании.',48:'Самостоятельный глагол.',
 58:'Речь об уже знакомом предмете.',66:'В вежливой просьбе.',81:'Предмет на стене.',
 83:'Речь о деньгах.',99:'Говорим о времени.',100:'Говорим о сроках.',101:'Говорим о времени.',
 197:'Речь о самочувствии.',410:'В сочетании с to.',732:'В вопросе.',768:'В сочетании с to.',
 902:'Речь о данных.',1163:'Для положительного класса.',1164:'Речь о качестве модели.'}
const meaning=n=>shortMeanings[n]??lexicon[n][1].split(/[,;(]/)[0].trim()
const mailSign=n=>n===15||n===16
const signLabels=['@','.','-','_']
function wordQuestion(type,n,pool){
 const [word,,eg,audio]=lexicon[n],reverse=type==='r',listen=type==='s'
 const mail=mailSign(n),slot=slots.includes(n),brief=meaning(n)
 const target=reverse?word:brief
 const selected=[n]
 let prompt=reverse?brief:word
 let instruction=reverse?'Выбери английское слово':'Выбери перевод'
 if(n===50)instruction=reverse?'Выбери сокращение':'Выбери полную форму'
 if(mail)instruction=reverse?'Как читают этот знак в адресе почты?':'Какой знак так читают в адресе почты?'
 if(slot)instruction=reverse?'Вставь слово в пропуск':'Куда подойдёт это слово?'
 if(listen){
  instruction='На слух'
  prompt=mail?'Какой знак назвали в адресе почты?':slot?'Куда подходит слово из записи?':'Что означает слово?'
 }
 let choices=[target]
 if(mail&&!reverse)choices=signLabels.slice()
 else if(slot)choices=slots.map(k=>reverse?lexicon[k][0]:meaning(k))
 else{
  // Reject alternatives that share a translation, even a secondary one.
  const parts=i=>[lexicon[i][0],meaning(i),...lexicon[i][1].split(/[,;(]/)].map(norm).filter(Boolean)
  const avoid=new Set(parts(n))
  // In reverse drills include the other sign taught in this lesson.
  for(const j of mail?[n===15?16:15,...pool]:pool){
   if(slots.includes(j)||mailSign(j)&&!reverse||parts(j).some(x=>avoid.has(x)))continue
   if((n===624&&j===625)||(n===625&&j===624))continue
   selected.push(j)
   parts(j).forEach(x=>avoid.add(x))
   choices.push(reverse?lexicon[j][0]:meaning(j))
   if(choices.length===4)break
  }
 }
 const example=examples[n]??eg.replace(/\s*\([^)]*подсказка\)/g,'')
 const note=notes[n]||''
 // Only included after an attempt. A wrong choice gets its own translation.
 const reasonFor=slot?slots.filter(j=>j!==n).map(j=>[reverse?lexicon[j][0]:meaning(j),'В другом предложении получится «'+meaning(j).replace('___',lexicon[j][0])+'». '+examplesForSlot(j)]):
  mail&&!reverse?[['-','Ты выбрал дефис. По-английски это hyphen.'],['_','Ты выбрал нижнее подчёркивание. По-английски это underscore.']]:selected.slice(1).map(j=>[reverse?lexicon[j][0]:meaning(j),'Для сравнения, '+lexicon[j][0]+' — «'+meaning(j)+'».'])

 const pair=slot?brief.replace('___',word):word+' — '+brief
 const why=[pair,note,example].filter(Boolean).join(' · ')
 const retry=slot?'Вставь пропущенное слово · '+brief:mail?'Напиши по-английски, как читают '+brief+' в адресе почты':'Напиши по-английски · '+brief
 return {key:'w'+n,type,prompt,instruction,context:listen?'':contexts[n],symbols:mail&&!reverse,
  target,choices:shuffled(choices),audio:listen?audio:null,why,word,retry,example,note,pair,brief,reasonFor}
}
