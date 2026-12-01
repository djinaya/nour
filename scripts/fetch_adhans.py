"""Télécharge quelques adhans (voix seule) pour les notifications et l'écoute dans l'app."""
import json, os, re, subprocess, urllib.request, urllib.parse
OUT = 'public/adhan'; os.makedirs(OUT, exist_ok=True)
H = {'User-Agent': 'Mozilla/5.0'}
tok = os.environ.get('GITHUB_TOKEN')
cands = []
try:
    req = urllib.request.Request('https://api.github.com/repos/abodehq/Athan-MP3/git/trees/master?recursive=1', headers={**H, **({'Authorization': 'Bearer ' + tok} if tok else {})})
    tree = json.load(urllib.request.urlopen(req, timeout=30))['tree']
    for x in tree:
        if x['path'].lower().endswith('.mp3') and x.get('size', 0) > 100_000:
            cands.append(('https://raw.githubusercontent.com/abodehq/Athan-MP3/master/' + urllib.parse.quote(x['path']), os.path.basename(x['path'])[:-4]))
except Exception as e:
    print('liste GitHub indisponible', e)
for i in [1, 2, 4, 7, 9, 12]:
    cands.append((f'https://www.islamcan.com/audio/adhan/azan{i}.mp3', f'Adhan {i}'))
PREF = ['makkah', 'madina', 'mishary', 'abed', 'menshawy', 'fajer']
def rank(c):
    n = c[1].lower()
    for i, k in enumerate(PREF):
        if k in n: return i
    return 50 if 'github' in c[0] else 99
cands.sort(key=rank)
print('candidats:', [c[1] for c in cands])
out = []
for url, name in cands:
    if len(out) >= 6: break
    n = len(out) + 1; raw = f'/tmp/a{n}.mp3'
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60) as r, open(raw, 'wb') as f: f.write(r.read())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-map', '0:a:0', '-vn', '-t', '240', '-ac', '1', '-ar', '44100', '-b:a', '96k', f'{OUT}/adhan_{n}.mp3'], check=True)
        nice = re.sub(r'^athan\s*', '', re.sub(r'[_-]+', ' ', name), flags=re.I).strip().title() or name
        out.append({'id': str(n), 'name': nice, 'file': f'adhan_{n}.mp3', 'raw': f'adhan_{n}.mp3'})
        print('ok', nice)
    except Exception as e:
        print('échec', url, e)
json.dump(out, open(f'{OUT}/adhans.json', 'w'), ensure_ascii=False)
print(len(out), 'adhans')
