from pathlib import Path
import json
from lesson_cards import source
from course_pack import course_source
src=Path('../app/duel/index.html').read_text('utf8')
scene=src[src.index('  <section class="arena"'):src.index('  <div class="route"')].replace('60 / 60','100 / 100').replace('value="60" max="60"','value="100" max="100"')
page="""<!doctype html>
<html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#101817"><meta name="referrer" content="no-referrer">
<title>Арена · Полевой английский</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="../duel/ui/arena.css"><link rel="stylesheet" href="../duel/ui/citadel.css?v=42">
<link rel="stylesheet" href="court.css?v=45">
<script type="module" src="court.mjs?v=45"></script></head>
<body><main id="court">
<header><a href="../">‹ Курс</a><a id="switch" href="#campaign">Прохождение</a><button id="user">Мой профиль</button></header>
<div id="titles"><div><small>ПОЛЕВОЙ АНГЛИЙСКИЙ　 /　 XV ВЕК</small><h1>Арена</h1></div><div id="brand"></div></div>
<div id="inbox" hidden aria-live="polite"></div>
<div class="ring"><div class="view">
"""+scene+"""<div id="under"></div></div>
<section id="panel" class="task"><p>Открываем ворота…</p></section></div>
<div id="toast" role="status" hidden></div></main></body></html>"""
Path('../app/arena/index.html').write_bytes(page.encode())
topics=[json.loads(Path(f'../app/units/{i}.json').read_text('utf8'))['titleRu'] for i in range(1,71)]
effects=[Path('../app/arena',f'contact-{name}.mp3') for name in ('swing','shield','plate')]
if any(p.exists() for p in effects) and not all(p.is_file() and p.stat().st_size>500 for p in effects):
 raise RuntimeError('Provide the three reviewed contact recordings together')
for out,names in [('court.mjs','login.js hall.js measure.mjs tactics.js fight.js replay.js tournament.js campaign.js route.js solo.js'),
                  ('opponent.mjs','bank.mjs vocabulary.mjs measure.mjs game.mjs extra.mjs drills.mjs formats.mjs ai.mjs journey.mjs path.mjs'),
                  ('court.css','theme.css match.css solo.css campaign.css choices.css fencing.css route.css')]:
 prefix='const topics='+json.dumps(topics,ensure_ascii=False)+'\n' +source()+course_source() if out=='opponent.mjs' else ''
 code=prefix+'\n'.join(Path(n).read_text('utf8') for n in names.split())+'\n'
 if out=='court.mjs' and effects[0].exists():
  code=code.replace('import {exchange}', 'import {exchange as combatExchange}',1)
  code=code.replace("const core=['./',","const core=['./',"+json.dumps([p.name for p in effects])[1:-1]+',',1)
  code=Path('weapons.mjs').read_text('utf8')+'\nconst exchange=withCombatAudio(combatExchange,armCombatAudio())\n'+code
 Path('../app/arena',out).write_bytes(code.encode())
# Use the course byte-range implementation for saved pronunciation clips.
sw=Path('../app/sw.js').read_text('utf8')
media=sw[sw.index('async function media'):sw.index("self.addEventListener('install'")]
Path('../app/arena/offline.js').write_bytes((media+Path('offline.js').read_text('utf8')).encode())
