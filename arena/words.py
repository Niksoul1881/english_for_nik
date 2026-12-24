from pathlib import Path
import json,re
data=[]
for n in range(1,71):
 d=json.loads(Path('../app/units',str(n)+'.json').read_text('utf8'))
 assert len(d['phrases'])==17
 for w in d['phrases']:
  en,ru,eg,au=(w.get(k,'').strip() for k in ('en','ru','example','audioId'))
  assert en and ru and Path('../app/audio',au+'.mp3').is_file(),(n,en,au)
  data.append([en,ru,eg,au])
Path('bank.mjs').write_bytes(('const lexicon='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n').encode())
print(len(data),'words',Path('bank.mjs').stat().st_size)
