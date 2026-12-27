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
route=[line.split('|') for line in read(src/'route.txt').splitlines()]
assert len(cards)==115 and len(transfer)==80 and len(route)==70
for number,lessons,cases in route:
 for rows,ids in ((cards,lessons),(transfer,cases)):
  for key in ids.split(',') if ids else []:
   rows[int(key)-1][0]=str(int(number))
path=['# Как устроены 70 уроков','','В каждом уроке шаги идут по порядку. После «Коротко» и «Зачем» разбери основу, послушай слова, пройди главы и слух. Задания из последнего столбца открываются в начале практики. Далее идут упражнения, письмо, речь и итог.','','В столбце с основами перечислены встроенные разборы и собственная тема урока. Прочерк в последнем столбце означает, что сразу начнутся 12 упражнений урока.','','| Урок | Основа и слова | Дополнительно в практике |','|---|---|---|']
topics=[line.split('|')[2] for line in read(src/'sequence.txt').splitlines()]
for number,lessons,cases in route:
 n=int(number)
 name=json.loads(read(app/'units'/f'{n}.json'))['titleRu']
 def menu(rows,ids):
  return [rows[int(k)-1][1] for k in ids.split(',') if k]
 path.append('| ['+number+' · '+name+'](https://niksoul1881.github.io/english_for_nik/?v=47&lesson='+str(n)+') | '+' → '.join(menu(cards,lessons)+[topics[n-1]])+' | '+(' → '.join(menu(transfer,cases)) or '—')+' |')
emit(src.parents[1]/'materials/LESSON-PATH.md','\n'.join(path)+'\n')
sounds=[]
for group,offset in ((cards,7),(transfer,5)):
 for n,r in enumerate(group,1):
  assert len(r)==offset+5 and all(x.strip() for x in r) and r[offset].count('___')==1 and r[-2]!=r[-3] and 1<=int(r[0])<=70,(n,r)
  if offset==7:sounds+=[(f'base-{n}-{i}',r[3+2*i]) for i in [0,1]]
  else:sounds.append((f'context-{n}',r[3]))
assert len(set(x[0] for x in sounds))==310
emit(src.parents[1]/'materials/AUDIO-LIST-GRAMMAR.md','# Озвучка грамматических разборов и практики\n\n| Файл | Текст |\n|---|---|\n'+''.join('| '+k+'.mp3 | '+v+' |\n' for k,v in sounds))
guided=read(src/'guided.js').replace('// Start of guided grammar practice','').replace('__TRANSFER__',asjs(transfer)).replace('card(en,ru))',"sample46(en,ru,'context-'+(level*10+question+1)))")
module=read(src/'foundation.js').replace('__FOUNDATION__',asjs(cards))+'\n'+guided
p=app/'school.js'
t=read(p)
if '// Start of guided grammar practice' in t:
 t=t[:t.index('// Start of guided grammar practice')]+t[t.index('function course(){'):]
t=t.replace('function course(){',module+'\nfunction course(){')
t=t.replace("render('Программа и грамматика',()=>panel('70 уроков","render('Грамматика для повторения',()=>panel('Повторение',baseMenu46()+btn('Все 115 тем',foundationMenu46)+btn('Практика по уровням',()=>guided46()))+panel('70 уроков")
t=t.replace("h(goal)+'</p>'+btn('Разбор'", "h(goal)+'</p>'+btn('Основа и слова',()=>lesson(n,2))+btn('Разбор'")
emit(p,t)
p=app/'school.css'
emit(p,read(p).split('/* guided styles */')[0].rstrip()+'\n/* guided styles */\n'+read(src/'guided.css'))
p=app/'index.html'
emit(p,re.sub(r'((?:school\.css|school\.js|desk\.js|pair\.js|account\.js)\?v=)\d+',r'\g<1>48',read(p)))
print('115 grammar topics, 80 transfer checks and 310 voice references')
