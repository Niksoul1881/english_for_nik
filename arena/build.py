from pathlib import Path
import json
from lesson_cards import source
base=Path('../../deploy-field-english')
host=(base/'.openai/hosting.json').is_file()
for root in ([base,base/'dist'] if host else []):
 p=root/'.openai/hosting.json'
 d=json.loads(p.read_text('utf8'))
 d['d1']='DB'
 p.write_bytes((json.dumps(d,indent=2)+'\n').encode())
src=Path('base.txt').read_text('utf8').replace(' const u=new URL(request.url)',""" const u=new URL(request.url)
 if(u.pathname==='/api/arena')return arenaApi(request,env)""")
src+='\n'+source()
for n in ['db','profiles','bank','vocabulary','measure','game','extra','drills','formats','lobby','review','cups','dispatch']:
 p=Path(n+'.mjs')
 if p.exists():src+='\n'+p.read_text('utf8')+'\n'
if host:(base/'dist/server/index.js').write_bytes(src.encode())
Path('test-worker.mjs').write_bytes((src+'\nexport {initArena,updateBout,get,run,rows,settle,question,meaning,accepted,courseCards,lessonCards,startGame,lexicon,basics,thresholds,reviewArena};\n').encode())
