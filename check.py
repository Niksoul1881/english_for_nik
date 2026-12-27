from pathlib import Path
import json,re
root=Path(__file__).resolve().parent
app=root/'app'
seen=set()
totals=[0,0]
for n in range(1,71):
    c=json.loads((app/f'units/{n}.json').read_text('utf8'))
    assert c['week']==n and len(c['parts'])==8 and len(c['exercises'])==24,n
    for label in ('LESSON','AUDIO-LIST'):
        assert (root/f'materials/{label}-{n:02}.md').is_file()
    for i,k in enumerate(('audio','exercises')):
        for x in c[k]:
            key=(k,x['id'])
            assert key not in seen,key
            seen.add(key)
            totals[i]+=1
            if i==0:assert (app/'audio'/(x['id']+'.mp3')).stat().st_size>0,key
for f in app.rglob('*'):
    if not f.is_file():continue
    if f.name in {'.nojekyll','three-LICENSE.txt'}: continue
    assert not f.is_symlink() and f.suffix in {'.js','.mjs','.json','.html','.css','.mp3','.mp4','.pdf','.png','.webp'},f
    if f.suffix=='.webp':
        with f.open('rb') as asset:
            header=asset.read(12)
        assert header[:4]==b'RIFF' and header[8:]==b'WEBP',f
    if f.suffix not in {'.mp3','.mp4','.pdf','.png','.webp'}:
        assert not re.search(r'\b\d{7,}:AA[\w-]{25,}|-----BEGIN .*PRIVATE KEY|github_pat_|ghp_[A-Za-z0-9]{30,}',f.read_text('utf8')),f
print('70 lessons, %s audio, %s exercises'%tuple(totals))
