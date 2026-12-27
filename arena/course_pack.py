"""Bundle the course exercises required for a full offline campaign."""
from pathlib import Path
import json,re
from lesson_cards import identity,clean

def plain(text):
    text=re.sub(r'^#+[^\n]*\n+','',text).strip()
    return clean(text.replace('- [ ]','•').replace('.. ','. ').replace('..','.' )).replace('• •','•')

def pack():
    stories=[row.split('|') for row in Path('situations.txt').read_text('utf8').splitlines() if row]
    assert len(stories)==70
    data=[]
    for n,story in enumerate(stories,1):
        assert len(story)==6 and len(set(story[3:]))==3,(n,story)
        unit=json.loads(Path(f'../app/units/{n}.json').read_text('utf8'))
        lines={}
        for chapter in unit['study']:
            for line in chapter['text'].splitlines():
                if ' — ' in line and not re.search('[а-яА-Я]',line.split(' — ')[0]):
                    en,ru=line.removeprefix('- ').split(' — ',1)
                    lines[identity(en)]=clean(ru)
        heard=[]
        for a in unit['audio']:
            code=a['id']
            if n==1 and '-letter-' in code and not code.endswith('-zee'):
                letter=code.split('-')[-1].upper()
                heard.append([code,letter,'Буква '+letter])
            elif '-example-' in code:
                en=clean(a['scriptEn'])
                ru=lines.get(identity(en))
                if ru and not (n==3 and en=='I am a developer.'):
                    heard.append([code,en,ru])
        ear=[]
        write=[]
        speaking=[]
        for e in unit['exercises']:
            prompt,notes=map(plain,[e['promptRu'],e['feedbackRu']])
            if e['type']=='speak':
                speaking.append([prompt,notes])
            elif e['accepted']:
                (ear if e['audioId'] else write).append([e['id'],prompt,e['accepted'],notes,e['audioId']])
        assert len(ear)==8 and len(write)>=6 and len(heard)>=10 and len(speaking)==2,(n,len(heard))
        # Spoken and written open tasks stay outside automatic scoring.
        open_tasks=[[plain(x['promptRu']),plain(x['feedbackRu'])] for x in unit['exercises'] if x['type']=='write' and not x['accepted']]
        models=[a['id'] for a in unit['audio'] if '-model-' in a['id']]
        audios=[x[0] for x in heard]+[x[4] for x in ear]+models
        for code in audios:
            assert Path('../app/audio',code+'.mp3').is_file(),code
        data.append(dict(ear=ear,write=write,heard=heard,story=story,voice=speaking,
                         free=open_tasks[-2:],models=models))
    return data

def course_source():
    return 'const practicePack='+json.dumps(pack(),ensure_ascii=False,separators=(',',':'))+'\n'

if __name__=='__main__':
    data=pack()
    print({k:sum(len(u[k]) for u in data) for k in ('heard','ear','write','voice','free','models')})
    print('bytes',len(course_source().encode()))
