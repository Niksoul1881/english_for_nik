from pathlib import Path
src=Path('../app/duel/index.html').read_text('utf8')
scene=src[src.index('  <section class="arena"'):src.index('  <div class="route"')].replace('60 / 60','100 / 100').replace('value="60" max="60"','value="100" max="100"')
page="""<!doctype html>
<html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#101817"><meta name="referrer" content="no-referrer">
<title>Арена · Полевой английский</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="../duel/ui/arena.css"><link rel="stylesheet" href="../duel/ui/citadel.css?v=34">
<link rel="stylesheet" href="court.css?v=36">
<script type="module" src="court.mjs?v=35"></script></head>
<body><main id="court">
<header><a href="../">‹ Курс</a><a href="../duel/">С компьютером</a><button id="user">Мой профиль</button></header>
<div id="titles"><div><small>ПОЛЕВОЙ АНГЛИЙСКИЙ　 /　 XV ВЕК</small><h1>Арена</h1></div><div id="brand"></div></div>
<div id="inbox" hidden aria-live="polite"></div>
<div class="ring"><div class="view">
"""+scene+"""<div id="under"></div></div>
<section id="panel" class="task"><p>Открываем ворота…</p></section></div>
<div id="toast" role="status" hidden></div></main></body></html>"""
Path('../app/arena/index.html').write_bytes(page.encode())
for out,names in [('court.mjs','login.js hall.js fight.js replay.js tournament.js'),('court.css','theme.css match.css')]:
 Path('../app/arena',out).write_bytes(('\n'.join(Path(n).read_text('utf8') for n in names.split() if Path(n).exists())+'\n').encode())
