"""Copy the reviewed game client to the existing Sites checkout without editing sources."""
from pathlib import Path
import shutil

base = Path(__file__).resolve().parents[1] / 'app'
target = base.parents[1] / 'deploy-field-english/dist/client'
if not (target / 'index.html').is_file():
    raise SystemExit('Missing Sites checkout')
files = ['index.html', 'school.js', 'sw.js', 'duel/index.html']
files.extend('duel/ui/' + name for name in (
    'main.mjs', 'combat.mjs', 'keep.mjs', 'steel.mjs', 'film.mjs', 'citadel.css',
    'armour.png', 'hill.png', 'stone.png', 'motions/timing.mjs',
))
files.extend(p.relative_to(base) for p in (base / 'duel/ui/motions').glob('*.webp'))
files.extend(p.relative_to(base) for p in (base / 'arena').iterdir()
             if p.suffix in {'.js', '.mjs', '.css', '.html', '.png', '.mp3'})
for name in files:
    source, dest = base / name, target / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, dest)
    if source.read_bytes() != dest.read_bytes():
        raise ValueError(f'Copy mismatch: {name}')
print(f'Verified {len(files)} mirrored client files')
