const be='В русском можно сказать «Я Лена». В английском между человеком и именем нужен глагол «быть». Его форма зависит от того, о ком говоришь. Выбери одну пару.'
const forms=['I am — я','You are — ты или вы','She is — она','He is — он']
const articles=['a teacher — преподаватель','an analyst — аналитик','an engineer — инженер']
const article='Когда называешь профессию одного человека, перед ней ставь короткое слово a или an. Слушай начало следующего слова. Перед согласным звуком ставь a, перед гласным — an. Перед самим именем они не нужны.'
const name=['My name is Rita. — Меня зовут Рита.','I am Rita. — Я Рита.']
const names='В выражении My name («моё имя») речь об одном имени. Поэтому после name ставим is. Если начинаешь прямо с I («я»), выбирай am.'
const short='Апостроф ’ показывает, что в короткой записи пропущена буква. В I’m уже есть am. Например, разверни ошибочную фразу I’m is Lena в I am is Lena. Получились сразу две формы «быть». Оставь только одну — ту, которая подходит к I.'
const intro=['I am Lena. = I’m Lena. — Я Лена.','She is Lena. — Она Лена.','You are Lena. — Ты Лена.']
const sounds={
 cat:['cat — кошка','Смотри на последнюю букву t. В середине короткий открытый звук между русскими «а» и «э». Опусти челюсть, язык держи впереди.','hat — шляпа'],
 hat:['hat — шляпа','В начале мягко выдохни, как будто запотеваешь стекло. В середине тот же открытый гласный, что в cat.','cat — кошка'],
 dog:['dog — собака','Слушай края слова. В начале «д», в конце звонкий «г». Представь собаку, которая догоняет мяч. «Дог» поможет вспомнить значение.','cat — кошка'],
 cake:['cake — торт','В этом слове конечная e молчит, а буква a читается примерно «эй», как её название. В cat звук короткий и открытый.','cat — кошка'],
 ship:['ship — корабль','Начало sh звучит примерно как мягкое «ш». В ship гласный короткий, язык расслаблен. В sheep подними язык чуть выше и потяни звук.','sheep — овца'],
 sheep:['sheep — овца','Две e вместе дают один долгий звук. Слегка растяни губы и удержи звук. В ship он короче, язык чуть ниже.','ship — корабль']
}
export function guide(root,q,hint=false){
 let title='Как выбрать форму «быть»',text=be,lines=forms
 const target=q.answer_tokens?.length?q.answer_tokens.join(' '):q.options[q.correct_option]
 if(q.type==='listen'&&hint){
  title='На что обратить внимание'
  text=sounds[target]?'Сначала заметь начальный согласный. Затем прислушайся, тянется ли гласный и меняется ли он. В конце проверь последний звук.':'После представления слушай имя. Если дальше слышишь I’m («я») и a или an, обрати внимание на профессию.'
  lines=[]
 }else if(sounds[q.prompt_ru]||sounds[target]){
  const [a,b,c]=sounds[q.prompt_ru]||sounds[target]
  title='Как различить слова';text=b;lines=[a,c]
 }else if(target.includes('Lena')){
  title='Что спрятано в I’m'
  text=hint?'I’m — короткая запись I am. После неё сразу ставь имя. Слово is подходит к she («она») или he («он»).':short
  lines=hint?['I am Sasha. = I’m Sasha. — Я Саша.','He is Sasha. — Он Саша.']:intro
 }else if(q.prompt_ru.startsWith('My name')||target.startsWith('My name')||target.includes('Лили')){
  title='Два способа представиться';text=names;lines=name
 }else if(target==='an'||/parent|teacher|analyst|разработчик|инженер/.test(target)){
  title='Как назвать свою роль'
  text='Сначала выбери пару I am («я») или You are («ты», «вы»). I’m — сокращение I am. '+article
  lines=target.includes('parent')?['I am a parent. — Я родитель.','You are a parent. — Вы родитель.','I am an analyst. — Я аналитик.']:['I’m a developer. — Я разработчик.',...articles]
 }else if(q.prompt_ru.startsWith('You'))lines=[...forms,'You are Sasha. — Ты Саша.']
 const box=document.createElement('section')
 box.className='rule-card'
 const add=(tag,s)=>{const el=document.createElement(tag);el.textContent=s;box.append(el)}
 add('strong',title);add('p',text)
 for(const line of lines)add('div',line)
 root.append(box)
}
