import json,re,sys,hashlib
from pathlib import Path
import mistune

p=Path(__file__).resolve().parent
def read(f): return (p/f).read_text('utf8')
def dump(o): return json.dumps(o,ensure_ascii=False,indent=2)
def split(s,pattern):return re.split(pattern,s,flags=re.M)
def sound(k):return f'<audio controls preload="none" src="../audio/{k}.mp3"></audio>'
def html(s):
    return re.sub(r'{{audio:([\w-]+)}}',lambda m:sound(m[1]),mistune.create_markdown(plugins=['table'])(s))
db=json.loads(read('../batch01/cambridge.json'))
def build(num):
    n=f'{num:02}'
    md=read(f'LESSON-{n}.md')
    assert all(x=='example.com' for x in re.findall(r'@([\w.-]+\.\w+)',md))
    assert not re.search(r'\d{7,}',md)
    header,*sections=split(md.split('## Для проверки')[0],r'^## (?=\d\. )')
    assert len(sections)==8
    title=header.splitlines()[0].split('. ',1)[1]
    audio={k:v for k,v in re.findall(r'^\| ([\w-]+)\.mp3 \| (.+?) \|',read(f'AUDIO-LIST-{n}.md'),re.M)}
    assert len(audio)==read(f'AUDIO-LIST-{n}.md').count('.mp3 |')
    for k in audio:
        path=p.parent.parent/'app/audio'/(k+'.mp3')
        assert path.stat().st_size>1000,k
    words=[]
    for i,(en,ipa,ru,eg) in enumerate(re.findall(r'^\| ([^|]+?) \| /([^/]+)/ \| (.*?) \| (.*?) \|',sections[2],re.M),1):
        key=en.replace('’','').replace("'","")
        if key not in db:key=en
        assert ipa in db.get(key,{}).get('uk',[]),(en,ipa)
        pos=i+int((num==2 and i==17) or (num==3 and i>=15))
        aid=re.search(r'{{audio:([\w-]+)}}',eg)[1] if num==1 else next(k for k in audio if k.startswith(f'{n}-word-{pos:02}'))
        words.append(dict(id=f'l{n}-w{i}',en=en,ipa=ipa,ru=ru,example=eg.split('{{')[0].strip(),audioId=aid,source=db[key]['url']))
    assert len(words)==17,len(words)
    rows=[row.split('|') for row in read(n+'.txt').splitlines()]
    exact={num:[x[1].replace('/','|') for x in rows[32:44]]}
    listen=[]
    for i,(q,en,ru,keys,why) in enumerate(rows[24:32],1):
        listen.append(dict(id=f'{n}-listen-{i}',prompt=q,script=en,translation=ru,explanation=why,accepted=keys.split('/')))
    ex=[]
    def add(t,q,a,aid=None,keys=None):
        assert q.strip() and a.strip() and (not aid or aid in audio)
        ex.append(dict(id=f'l{n}-e{len(ex)+1:02}',type=t,promptRu=q.strip(),audioId=aid,accepted=keys or [],options=[],hintRu='Прослушай ещё раз.' if t=='listen_type' else 'Сверь свой вариант с образцом после попытки.',feedbackRu=a.strip(),rubric=[] if keys else [a.strip()],question=html(q),solution=html(a)))
    for l in listen:
        assert audio[l['id']]==l['script'] and l['accepted'] and l['script'] not in l['prompt'],l
        assert l['script'].casefold() not in sections[3].casefold()
        assert all(x.strip() for x in l['accepted'])
        add('listen_type',l['prompt'],l['script']+' — '+l['translation']+'\n\n'+l['explanation'],l['id'],l['accepted'])
    assert len(ex)==8
    tasks=re.findall(r'^(\d+)\. (.*)',sections[5].partition('\n')[2],re.M)
    assert [int(i) for i,s in tasks]==list(range(1,13))
    for i,s in tasks:
        q=split(s,r'(?=\*\*(?:Ответ|Разбор))')[0]
        a=s[len(q):]
        assert 'Разбор' in a,(i,s)
        add('write',q,a,keys=exact[num][int(i)-1].split('|') if exact[num][int(i)-1] else None)
    for i,s in enumerate(split(sections[6],r'^(?=### (?:Письмо|Речь) [12]|\*\*[ПР][12]\.)')[1:]):
        m=re.search(r'^(?:Образец:|\*\*(?:Образец|Разбор|Вариант))',s,re.M)
        assert m,s[:120]
        add('write' if i<2 else 'speak',s[:m.start()],s[m.start():],None if num==1 else f'{n}-model-{i+1:02}')
    assert len(ex)==24
    ids=[e['id'] for e in ex]
    assert len(set(e['promptRu'] for e in ex))==24
    mission=sections[7].split('### Боевая задача')[1].strip()
    parts=[html('## '+s) if i not in (4,5,6) else '' for i,s in enumerate(sections)]
    if num in (50,52):
        import html as escapehtml
        transcript=''.join('<p lang="en">'+escapehtml.escape(a)+'</p><p>'+escapehtml.escape(b)+'</p>' for a,b in (line.split('|') for line in read(f'video{num}.txt').splitlines()))
        parts[7]='''<h2>Видео · итоговая попытка</h2><p>Посмотри ролик. Напиши своими словами, что заметили, что проверили и чем всё закончилось.</p><video preload="metadata" playsinline controls style="width:100%" src="./audio/50-story.mp4"></video><textarea aria-label="Пересказ" placeholder="Твой пересказ"></textarea><button type="button" id="reveal50">Сверить пересказ</button><div id="script50" hidden><h3>Разбор</h3><p>В отчёте не учли два дня. Проверь, назвал ли ты проблему, причину и действие аналитика. Переводить каждое предложение не требуется.</p>'''+transcript+'</div>'+parts[7]
        if num==52:parts[7]=parts[7].replace('50-story','52-story').replace('В отчёте не учли два дня.','На телефоне покупатели не видели дату доставки. Команда изменила письмо.')
    if num==48:
        parts[3]=read('48-scenes.html')+parts[3]
    if num==35:
        assert 'Заказы за рабочую неделю' in parts[3]
        chart='<svg role="img" aria-label="Заказы с понедельника по пятницу. 10, 15, 20, 15, 15" viewBox="0 0 320 210" width="100%" style="background:#fffaf0;border-radius:16px;color:#163b34"><g fill="currentColor" text-anchor="middle" font-size="12">'
        for i in range(5):
            y=170-35*i
            chart+=f'<path d="M32 {y}H300" stroke="#d3d5cb"/><text x="16" y="{y+4}">{i*5}</text>'
        points=[(40+62*i,170-7*v) for i,v in enumerate([10,15,20,15,15])]
        chart+='<polyline fill="none" stroke="#12685c" stroke-width="3" points="'+' '.join(f'{x},{y}' for x,y in points)+'"/>'
        for (x,y),label in zip(points,['Пн','Вт','Ср','Чт','Пт']):
            chart+=f'<circle cx="{x}" cy="{y}" r="5" stroke="#163b34" fill="#ffbf3f"/><text x="{x}" y="194">{label}</text>'
        parts[3]=parts[3].replace('Заказы за рабочую неделю','Заказы за рабочую неделю'+chart+'</g></svg>')
    for w in words:
        assert w['en'].casefold() in audio[w['audioId']].casefold(),w
    for k,line in audio.items():
        if '-example-' in k:
            parts[3]=parts[3].replace('<em>'+line+'</em>', '<em>'+line+'</em>'+sound(k),1)
    data=dict(id='l'+n,week=num,titleRu=title,skill=title,canDoRu=mission,prerequisites=[f'l{i:02}' for i in range(1,num)],study=[dict(text=sections[3],mistakes=sections[7].split('### Боевая задача')[0])],phrases=words,audio=[dict(id=k,scriptEn=v,speaker='UK' if num==6 else 'en_GB Alba',speed=.88 if num==6 else 1/1.1) for k,v in audio.items()],exercises=ex,modes=dict(quick=ids[:2],core=ids[:20],deep=ids),review=[w['id'] for w in words]+ids[:8],mission=mission,parts=parts)
    chapters=split(sections[3],r'^### (?=Глава )')[1:]
    data['study']=[dict(id=f'l{n}-ch{i}',text=s,example=next((x for x in s.splitlines() if ' — ' in x and re.search('[a-zA-Z]',x)),''),mistake=s.split('Разбор')[-1].strip()[:500]) for i,s in enumerate(chapters,1)]
    assert 4<=len(chapters)<=6
    assert set(data['review'])<=set(ids+[w['id'] for w in words])
    (p/f'LESSON-{n}.json').write_text(dump(data),'utf8')
    print(n,len(md),len(audio),'MP3',len(ex),'tasks')
    return data

for arg in sys.argv[1:]:build(int(arg))
