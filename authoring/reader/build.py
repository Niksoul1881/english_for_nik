"""Embed one reader in the desktop / Telegram shell and in the standalone HTML."""
import json,re
from pathlib import Path
src=Path(__file__).parent.resolve()
app=src.parents[1]/'app'
def read(p):return p.read_text(encoding='utf8')
def emit(p,text):p.write_bytes(text.encode())
rows=[x.split('|') for x in read(src/'sequence.txt').splitlines()]
topics=read(src/'topics.txt').splitlines()
forms=[x.split('|') for x in read(src/'forms.txt').splitlines()]
assert all(len(x)==10 for x in forms)
goals=[x.split('|')[4].strip() for x in read(src.parents[1]/'materials/PROGRAM-70.md').splitlines() if re.match(r'^\| \d\d ',x)]
assert len(rows)==len(topics)==len(goals)==70
for n,row in enumerate(rows,1):
    assert len(row)==11 and int(row[0])==n and int(row[1])<n and row[6].count('___')==1 and row[8]!=row[9]
    cards=[x[1:] for x in forms if str(n) in x[0].split(',')]
    assert cards,n
    row.extend([topics[n-1],goals[n-1],cards])
module=read(src/'cases.js')+'\n'+read(src/'quiz.js').replace('__SEQUENCE__',json.dumps(rows,ensure_ascii=False))
def compiled(frame):
    if '/* reader:styles */' in frame:
        frame=frame.split('/* reader:styles */')[0]+frame[frame.index('</style>'):]
    frame=frame.replace('</style>', '/* reader:styles */\n'+read(src/'quiz.css')+'\n</style>',1)
    if '// reader:module' in frame:
        frame=frame[:frame.index('// reader:module')]+frame[frame.index('function sound(k)'):]
    frame=frame.replace('function sound(k)','// reader:module\n'+module+'\nfunction sound(k)',1)
    frame=frame.replace('async function show(i,j){\n','async function show(i,j){quiet46()\n')
    a=frame.index('if(j===2){M.')
    b=frame.index('if(j===3&&c.week',a)
    frame=frame[:a]+"""if(j===2){M.querySelector('table')?.remove();wordCards(c)}
if(j===0){
 const row=syllabus46[c.week-1]
 M.querySelector('h2').insertAdjacentHTML('afterend','<section class="bridge"><small>Цель урока</small><h3>'+html46(row[12])+'</h3><p>'+html46(row[11])+'</p><p>Сначала посмотри на образец и послушай слова. В теории попробуй собрать фразу. После этого пройди слух и практику. В конце скажи или напиши свой вариант без подсказки.</p></section>')
}
if(j===3)M.querySelector('h2').after(bridge46(c))
if(j===0||j===2||j===3)related46(c)
"""+frame[b:]
    a=frame.index('const tasks=j===4?')
    b=frame.index('if(j===7){M.',a)
    frame=frame[:a]+"""const tasks=j===4?c.exercises.slice(0,8):j===5?c.exercises.slice(8,20):j===6?c.exercises.slice(20):[]
if(tasks.length){practice(c,i,j,tasks);scrollTo(0,0);return}
"""+frame[b:]
    return frame.replace("data[i].week+'.json',{signal:", "data[i].week+'.json?v=46',{signal:").replace('Британская озвучка · с 07 · Piper Alba','Британская озвучка · <a href="https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_GB/cori/high">Piper Cori</a> · Piper Alba')
index=app/'school.js'
shell=read(index)
shell=shell.replace("})+btn(localStorage.linkCode?'Аккаунт · '+(localStorage.accountLabel||'Ученик'):'Войти',devices)+'</div><iframe", "})+btn('Программа',grammar)+'</div><iframe")
route=[[n+1,r[11],r[12]] for n,r in enumerate(rows)]
start=shell.index(" render(",shell.index("function grammar(){"))
stop=shell.index(" panel('40 тем",start)
shell=shell[:start]+""" render('Программа и грамматика',()=>panel('70 уроков · 3 этапа','<p>Открой разбор, послушай образец и проверь себя. На практику переходи, когда понимаешь, как построить собственную фразу.</p>'+
 ["""+json.dumps(route,ensure_ascii=False)+"""].map(list=>['С нуля к A2 · 01–27','К B1 · 28–52','К B2 · 53–70'].map((name,k)=>{
 const first=[1,28,53][k],last=[27,52,70][k]
 return '<details class="sheet" '+(position()>=first&&position()<=last?'open':'')+'><summary>'+name+'</summary>'+list.slice(first-1,last).map(([n,title,goal])=>'<section class="grammar-route"><h3>'+String(n).padStart(2,'0')+' · '+h(title)+'</h3><p>'+h(goal)+'</p>'+btn('Разбор',()=>lesson(n,3))+btn('Практика',()=>lesson(n,5))+'</section>').join('')+'</details>'
 }).join('')).join(''))+
"""+shell[stop:]
shell=shell.replace("render('Курс',()=>btn('Продолжить","render('Курс',()=>btn('Программа и грамматика',grammar)+btn('Продолжить")
shell=shell.replace("btn('Карта грамматики',grammar)+btn('Все боевые задачи'","btn('Все боевые задачи'")
shell=shell.replace("'EF SET · 50 мин'","'Внешний тест · по желанию'")
shell=shell.replace('<p>Заложи два часа на пять шагов. Выбери тест на 50 минут. Затем вернись сюда и введи результат.</p><a href="https://www.efset.org/ef-set-50/" target="_blank" rel="noopener">Открыть EF SET</a>', '''<p>Можешь сразу начать с первого урока. Для проверки здесь нажми «Дальше» без заполнения поля. Прочитай короткий текст, напиши фразу, послушай запись и попробуй представиться.</p>'+btn('Начать с урока 01',()=>lesson(1,0))+'<details><summary>Если хочешь пройти внешний тест</summary><p><a href="https://www.efset.org/quick-check/" target="_blank" rel="noopener">EF SET · 15 минут</a> или <a href="https://www.efset.org/ef-set-50/" target="_blank" rel="noopener">EF SET · 50 минут</a></p></details>''')
shell=shell.replace("if(i!==4&&!d[k]||skill&&!d[skill])","if(i>0&&i!==4&&!d[k]||skill&&!d[skill])")
marker=" f.srcdoc="
end=".replace('__PARAMS__'"
before,rest=shell.split(marker,1)
raw,after=rest.split(end,1)
inline=compiled(json.loads(raw))
emit(index,before+marker+json.dumps(inline,ensure_ascii=False)+end+after)
page=app/'full-course.html'
units=[json.loads(read(app/'units'/f'{n}.json')) for n in range(1,71)]
head,tail=read(page).split('const data=',1)
_,pos=json.JSONDecoder().raw_decode(tail)
emit(page,compiled(head+'const data='+json.dumps(units,ensure_ascii=False).replace('</script>',r'<\/script>')+tail[pos:]))
print('Built the embedded and standalone lesson readers')
import runpy
runpy.run_path(str(src/'assemble.py'))
