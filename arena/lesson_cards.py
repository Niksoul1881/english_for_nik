"""Build the same topic-specific arena bank for the client and the room server."""
from pathlib import Path
import json
import re
from zlib import crc32

def clean(text):
    return ' '.join(text.replace('*','').replace("'",'’').split())

def identity(text):
    text=clean(text).lower().replace('i’m ','i am ').replace('you’re ','you are ').replace('don’t ','do not ')
    return re.sub(r'[^\w]+',' ',text).strip()

def seeds():
    data={}
    for line in Path('sentence-seeds.tsv').read_text('utf8').splitlines():
        if not line or line.startswith('#'): continue
        if line.startswith('['):
            lesson=int(line.strip('[]'))
            rows=data.setdefault(lesson,[])
        else:
            en,ru=line.split('\t')
            rows.append((en,ru))
    return data

def candidates(n,unit,custom):
    yield from custom.get(n,[])
    if n<=3: return
    for ch in unit['study']:
        for line in ch['text'].splitlines():
            if line.startswith('- ') and ' — ' in line:
                yield line[2:].split(' — ',1)
    if n>=11:
        for ph in unit['phrases']:
            if ' — ' in ph['example']:
                yield ph['example'].split(' — ',1)

def collect():
    decks=[]
    used=set()
    hints=set()
    seen={}
    custom=seeds()
    for n in range(1,71):
        unit=json.loads(Path(f'../app/units/{n}.json').read_text('utf8'))
        rows=[]
        if n==1:
            # All three extra words appear with a translation in the reading lesson.
            names={2:'торт',10:'майка',13:'стол',14:'о чём-то',15:'точка в адресе',16:'знак @ в адресе'}
            first=[(p['en'],names.get(i,p['ru'])) for i,p in enumerate(unit['phrases'])]
            first.extend([('tea','чай'),('think','думать'),('paper','бумага')])
            for i,(en,ru) in enumerate(first):
                rows.append([100+i,en,ru])
        for raw,translation in candidates(n,unit,custom):
            en,ru=clean(raw),clean(translation)
            if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9’ ,\-]*[.?!]?',en): continue
            if not 3<=len(en.split())<=13 or not re.search('[а-яА-Я]',ru): continue
            if not 3<=len(ru)<=106 or any(x in ru for x in ('**','→','http','@',' — «','(')): continue
            if not en[0].isupper() or en.count(',')>1: continue
            if identity(en) in used or identity(ru) in hints: continue
            if n==4 and not en.endswith('?'): continue
            if n==5 and not re.search(r'\b(one|two|three|four|five|ten|thirteen|thirty|fifteen|fifty|twenty|time)\b',en.lower()): continue
            if n in (6,7,8) and len(rows)>=22: continue
            # IDs derive from the English text so inserting an example does not
            # redirect previously recorded errors to a different exercise.
            key=1000+crc32(f'{n}/{identity(en)}'.encode())
            assert key not in seen,(n,en,seen.get(key))
            seen[key]=en
            used.add(identity(en))
            hints.add(identity(ru))
            rows.append([key,en,ru])
        decks.append(rows)
    return decks

def source():
    decks=collect()
    for n,rows in enumerate(decks,1):
        assert len(rows)>=20,(n,len(rows))
    return 'const lessonCards='+json.dumps(decks,ensure_ascii=False,separators=(',',':'))+'\n'

if __name__=='__main__':
    decks=collect()
    print('Topics',len(decks),'cards',sum(map(len,decks)))
    print('Under 20:',[(i,len(d)) for i,d in enumerate(decks,1) if len(d)<20])
