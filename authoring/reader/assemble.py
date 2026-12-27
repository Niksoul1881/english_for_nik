"""Assemble the independent grammar and application tracks into the course shell."""
import json,re
from pathlib import Path
src=Path(__file__).parent.resolve()
app=src.parents[1]/'app'
def read(p):return p.read_text('utf8')
def emit(p,text):p.write_bytes(text.encode())
def asjs(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
cards=[line.split('|') for f in sorted(src.glob('foundation-*.txt')) for line in read(f).splitlines()]
transfer=[line.split('|') for line in read(src/'transfer.txt').splitlines()]
refs=[line if line!='0' else '' for line in read(src/'murphy.txt').splitlines()]
assert len(cards)==115 and len(transfer)==80 and len(refs)==70
sounds=[]
for group,offset in ((cards,7),(transfer,5)):
 for n,r in enumerate(group,1):
  assert len(r)==offset+5 and all(x.strip() for x in r) and r[offset].count('___')==1 and r[-2]!=r[-3] and 1<=int(r[0])<=70,(n,r)
  if offset==7:sounds+=[(f'base-{n}-{i}',r[3+2*i]) for i in [0,1]]
  else:sounds.append((f'context-{n}',r[3]))
assert len(set(x[0] for x in sounds))==310
emit(src.parents[1]/'materials/AUDIO-LIST-GRAMMAR.md','# Озвучка грамматических разборов и практики\n\n| Файл | Текст |\n|---|---|\n'+''.join('| '+k+'.mp3 | '+v+' |\n' for k,v in sounds))
guided=read(src/'guided.js').replace('// Start of guided grammar practice','').replace('__TRANSFER__',asjs(transfer)).replace('__REFERENCES__',asjs(refs)).replace('card(en,ru))',"sample46(en,ru,'context-'+(level*10+question+1)))")
module=read(src/'foundation.js').replace('__FOUNDATION__',asjs(cards))+'\n'+guided
p=app/'school.js'
t=read(p)
if '// Start of guided grammar practice' in t:
 t=t[:t.index('// Start of guided grammar practice')]+t[t.index('function course(){'):]
t=t.replace('function course(){',module+'\nfunction course(){')
t=t.replace("render('Курс',()=>btn('Программа и грамматика',grammar)","render('Курс',()=>baseMenu46()+btn('Программа и грамматика',grammar)+btn('Тренировка A1–B2.1',()=>guided46())")
t=t.replace("render('Программа и грамматика',()=>panel('70 уроков","render('Программа и грамматика',()=>panel('Сначала основа',baseMenu46()+btn('Все 115 тем',foundationMenu46)+btn('Практика по уровням',()=>guided46()))+panel('70 уроков")
t=t.replace("h(goal)+'</p>'+btn('Разбор'", """h(goal)+'</p>'+(references46[n-1]?'<small>Основы · '+references46[n-1]+'</small><div>'+btn('К основе',()=>foundationLesson46(Number(references46[n-1].split(',')[0])))+'</div>':'')+btn('Разбор'""")
t=t.replace("panel('Мой день',list.map", "baseMenu46()+panel('Мой день',list.map") if "baseMenu46()+panel('Мой день'" not in t else t
t=t.replace("if(query.has('account'))devices();else if(query.has('phonetics'))phonics();else if(db.ready", """if(query.has('account'))devices();else if(query.has('phonetics'))phonics();else if(query.has('base')||query.has('level')){
 active=1;desk.select(1)
 if(query.has('level'))guided46(Math.max(0,levels46.indexOf(query.get('level'))))
 else foundationLesson46(Number(query.get('base')))
}else if(db.ready""")
if 'e.data?.openBase46' not in t:
 t=t.replace(" let {lesson,block,attempt,oral}=e.data||{}",''' const requested=e.data?.openBase46
 if(Number.isInteger(requested)&&requested>=2&&requested<=70)return foundationLesson46(Number(references46[requested-1].split(',')[0]))
 let {lesson,block,attempt,oral}=e.data||{}''')
emit(p,t)
p=app/'school.css'
emit(p,read(p).split('/* guided styles */')[0].rstrip()+'\n/* guided styles */\n'+read(src/'guided.css'))
p=app/'index.html'
emit(p,read(p).replace('href="school.css"','href="school.css?v=46"').replace('desk.js?v=40','desk.js?v=46'))
p=app/'desk.js'
t=read(p)
if 'api.baseMenu46' not in t:t=t.replace("${api.button(localStorage.fullCoursePoint?", "${api.baseMenu46()}${api.button(localStorage.fullCoursePoint?")
emit(p,t)
p=app/'school.js'
emit(p,read(p).replace('fieldDesktop({pos:', 'fieldDesktop({baseMenu46,pos:'))
print('115 grammar topics, 80 transfer checks and 310 voice references')
