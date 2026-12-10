"""Texte du Coran en lecture Warsh (édition ara-quranwarsh de fawazahmed0/quran-api). Sortie : public/data/warsh.json"""
import json, urllib.request
url = 'https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-quranwarsh.min.json'
js = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=120))
rows = js['quran']
out = [[] for _ in range(114)]
for r in sorted(rows, key=lambda r: (int(r['chapter']), int(r['verse']))):
    out[int(r['chapter']) - 1].append(r['text'].strip())
hafs = json.load(open('public/data/ar.json', encoding='utf8'))
diff = [(i + 1, len(h), len(w)) for i, (h, w) in enumerate(zip(hafs, out)) if len(h) != len(w)]
print('versets Warsh :', sum(map(len, out)), '· sourates numérotées autrement :', len(diff), diff[:10])
print('exemple 1:1', out[0][0], '| 2:2', out[1][1] if len(out[1]) > 1 else '')
assert all(out), 'sourate vide'
json.dump(out, open('public/data/warsh.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
