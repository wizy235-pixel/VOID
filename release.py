#!/usr/bin/env python3
"""Publish a new VOID release in one command. version.json is the ONE place a version number lives.

  python3 release.py fix   "Fixed the search box"
  python3 release.py minor "New folder colours" "Faster startup"
  python3 release.py major "A brand new look"
  python3 release.py            re-stamp + re-hash the current release (run this after editing index.html)
  python3 release.py --check    verify everything is in sync, change nothing (exit 1 if not)

A release bumps the version (fix = 1.1.0 -> 1.1.1, minor -> 1.2.0, major -> 2.0.0), sets today's date and moves the
old release into the history. The version is then stamped into sw.js and into index.html (<meta name="void-version">),
and the SHA-256 of every shipped file is written to version.json. Upload ALL files (including the assets/ folder) to GitHub together."""
import hashlib, json, re, sys, pathlib, datetime
root = pathlib.Path(__file__).parent
vp, sp, hp = root / 'version.json', root / 'sw.js', root / 'index.html'
SEMVER = re.compile(r'^\d+\.\d+\.\d+$')
SW_RE = re.compile(r"(const VERSION = ')([^']*)(')")
META_RE = re.compile(r'(<meta name="void-version" content=")([^"]*)(">)')
SHIP = [('index.html', False), ('manifest.webmanifest', False), ('icon-192.png', True), ('icon-512.png', True), ('icon-maskable-512.png', True), ('apple-touch-icon.png', True)]
# every wallpaper, texture and effect under assets/ is a mandatory file: downloaded and SHA-256 verified before an update can be installed
SHIP += [(q.relative_to(root).as_posix(), False) for q in sorted((root / 'assets').rglob('*')) if q.is_file()]
man = json.loads(vp.read_text(encoding='utf-8'))
prev = {f['path']: f for f in man.get('files', [])}   # remembered hashes for files not present beside this script
args = sys.argv[1:]
check = args == ['--check']
if check: args = []
def fail(msg): sys.exit('release.py: ' + msg)
if not SEMVER.match(man.get('version', '')): fail('version.json has no valid "version"')
cur = man['version']
if args:
    kind, notes = args[0], args[1:]
    if kind not in ('major', 'minor', 'fix') or not notes: sys.exit(__doc__)
    a, b, c = (int(x) for x in cur.split('.'))
    new = f'{a+1}.0.0' if kind == 'major' else f'{a}.{b+1}.0' if kind == 'minor' else f'{a}.{b}.{c+1}'
    old = {k: man[k] for k in ('version', 'type', 'date', 'notes')}
    man.update(version=new, type=kind, date=datetime.date.today().isoformat(), notes=notes)
    man['history'] = [old] + man.get('history', [])
    cur = new
sw, html = sp.read_text(encoding='utf-8'), hp.read_text(encoding='utf-8')
if not SW_RE.search(sw): fail('sw.js has no "const VERSION = \'x\'" line')
if not META_RE.search(html): fail('index.html has no <meta name="void-version" content="..."> tag')
sw2, html2 = SW_RE.sub(lambda m: m.group(1) + cur + m.group(3), sw, 1), META_RE.sub(lambda m: m.group(1) + cur + m.group(3), html, 1)
files = []
for path, optional in SHIP:
    p = root / path
    data = html2.encode('utf-8') if path == 'index.html' else (p.read_bytes() if p.exists() else None)
    e = None
    if data is not None: e = {'path': path, 'sha256': hashlib.sha256(data).hexdigest()}
    elif not optional: fail(f'missing required file {path}')
    elif path in prev and prev[path].get('sha256'): e = {'path': path, 'sha256': prev[path]['sha256']}
    else: e = {'path': path}
    if optional: e['optional'] = True   # a missing icon must never block an update
    files.append(e)
man['files'] = files
out = json.dumps(man, indent=2, ensure_ascii=False) + '\n'
if check:
    bad = [n for n, ok in (('sw.js VERSION', sw == sw2), ('index.html void-version', html == html2), ('version.json hashes', vp.read_text(encoding='utf-8') == out)) if not ok]
    if bad: sys.exit('Out of sync: ' + ', '.join(bad) + '. Run: python3 release.py')
    print(f'OK. VOID {cur} is consistent across version.json, sw.js, index.html and file hashes.'); sys.exit(0)
sp.write_text(sw2, encoding='utf-8'); hp.write_text(html2, encoding='utf-8'); vp.write_text(out, encoding='utf-8')
print(f'Release {cur} ready ({man["type"]}, {man["date"]}). Upload every file to GitHub together.')
