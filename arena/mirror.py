from pathlib import Path
import shutil
base=Path('../app')
target=Path('../../deploy-field-english/dist/client')
for name in ['index.html','school.js','sw.js','duel/index.html','duel/ui/main.mjs','duel/ui/combat.mjs','duel/ui/keep.mjs']:
 p=base/name
 t=p.read_text('utf8')
 if name=='index.html':t=t.replace('school.js?v=33','school.js?v=34')
 if name=='school.js':t=t.replace('./duel/?v=33','./arena/?v=34')
 if name=='sw.js':t=t.replace('field-combat-33','field-combat-34')
 if name=='duel/index.html':
  t=t.replace('ui/main.mjs?v=33','ui/main.mjs?v=34')
  if '../arena/' not in t:t=t.replace('<span>ПОЛЕВОЙ АНГЛИЙСКИЙ</span>','<a href="../arena/?v=34">Арена · с другом ↗</a>')
 if name=='duel/ui/main.mjs':t=t.replace('keep.mjs?v=33','keep.mjs?v=34').replace('combat.mjs?v=33','combat.mjs?v=34')
 if t!=p.read_text('utf8'):p.write_bytes(t.encode())
 shutil.copyfile(p,target/name)
shutil.copytree(base/'arena',target/'arena',dirs_exist_ok=True)
