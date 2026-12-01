"""Récupère le texte avec annotations de tajwid (API Quran.com) et le découpe en mots
alignés sur public/data/ar.json. Sortie : public/data/tajweed.json
Format : [sourate][verset] = liste de mots, chaque mot = liste de [classe, texte] (ou null si non aligné)."""
import json, re, urllib.request, html
H = {'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}
ar = json.load(open('public/data/ar.json', encoding='utf8'))
data = {}
for ch in range(1, 115):
    url = f'https://api.quran.com/api/v4/quran/verses/uthmani_tajweed?chapter_number={ch}'
    js = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60))
    for v in js['verses']:
        data[v['verse_key']] = v['text_uthmani_tajweed']
print('versets reçus', len(data))
AR = re.compile(r'[ء-يٱ]')
def words(h):
    h = re.sub(r'<span class=end>.*?</span>', '', h)
    toks = re.split(r'(<tajweed class=[^>]+>|</tajweed>)', h)
    cls, out, cur = '', [], []
    def flush():
        nonlocal cur
        if cur and any(AR.search(t) for _, t in cur): out.append(cur)
        cur = []
    for t in toks:
        if not t: continue
        m = re.match(r'<tajweed class=([a-z_]+)', t)
        if m: cls = m.group(1); continue
        if t == '</tajweed>': cls = ''; continue
        t = html.unescape(re.sub(r'<[^>]+>', '', t))
        parts = re.split(r'(\s+)', t)
        for p in parts:
            if not p: continue
            if p.isspace(): flush(); continue
            if cur and cur[-1][0] == cls: cur[-1][1] += p
            else: cur.append([cls, p])
    flush(); return out
norm = lambda w: re.sub(r'[^ء-ي]', '', w)
res, ok, bad = [], 0, 0
for s, verses in enumerate(ar, 1):
    sv = []
    for a, txt in enumerate(verses, 1):
        exp = [w for w in txt.split() if norm(w) or re.search(r'[ٱ]', w)]
        exp = [w for w in txt.split() if AR.search(w)]
        tw = words(data.get(f'{s}:{a}', ''))
        if len(tw) == len(exp): sv.append(tw); ok += 1
        else: sv.append(None); bad += 1
    res.append(sv)
json.dump(res, open('public/data/tajweed.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('alignés', ok, 'non alignés', bad)
