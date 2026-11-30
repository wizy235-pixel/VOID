#!/usr/bin/env python3
"""Publish a new VOID release in one command. You never edit sw.js or version.json by hand.

  python3 release.py fix   "Fixed the search box"
  python3 release.py minor "New folder colours" "Faster startup"
  python3 release.py major "A brand new look"

It bumps the version (fix = 1.2.0 -> 1.2.1, minor -> 1.3.0, major -> 2.0.0), sets today's date,
moves the old release into the history, updates sw.js, and writes the SHA-256 of every file.
Then upload ALL the files (index.html, sw.js, version.json, manifest.webmanifest, icons) to GitHub together.
Run it with no arguments to only refresh the file hashes (use this after editing index.html)."""
import hashlib, json, re, sys, pathlib, datetime
root = pathlib.Path(__file__).parent
vp, sp = root / 'version.json', root / 'sw.js'
man = json.loads(vp.read_text(encoding='utf-8'))
sw = sp.read_text(encoding='utf-8')
cur = re.search(r"const VERSION = '([^']+)'", sw).group(1)
args = sys.argv[1:]
if args:
    kind, notes = args[0], args[1:]
    if kind not in ('major', 'minor', 'fix') or not notes: sys.exit(__doc__)
    a, b, c = (int(x) for x in cur.split('.'))
    new = f'{a+1}.0.0' if kind == 'major' else f'{a}.{b+1}.0' if kind == 'minor' else f'{a}.{b}.{c+1}'
    old = {k: man[k] for k in ('version', 'type', 'date', 'notes')}
    man.update(version=new, type=kind, date=datetime.date.today().isoformat(), notes=notes)
    man['history'] = [old] + man.get('history', [])
    sw = sw.replace(f"const VERSION = '{cur}'", f"const VERSION = '{new}'")
    sp.write_text(sw, encoding='utf-8'); cur = new
if cur != man['version']: sys.exit(f"sw.js VERSION {cur} does not match version.json {man['version']}")
files = []
for path, optional in [('index.html', False), ('manifest.webmanifest', False), ('icon-192.png', True), ('icon-512.png', True), ('icon-maskable-512.png', True), ('apple-touch-icon.png', True)]:
    p = root / path
    if p.exists(): files.append({'path': path, 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()})
    elif not optional: sys.exit(f'missing required file {path}')
    else: files.append({'path': path, 'optional': True})
man['files'] = files
vp.write_text(json.dumps(man, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
print(f'Release {cur} ready ({man["type"]}, {man["date"]}). Upload every file to GitHub together.')
