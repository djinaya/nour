import json, re, urllib.request
src = open('src/i18n.js', encoding='utf8').read()
block = src[src.index('RECITERS=['):src.index('];', src.index('RECITERS=['))]
ids = re.findall(r"\['([^']+)','", block); ok = []
for r in ids:
    url = f'https://everyayah.com/data/{r}/001001.mp3'
    try:
        req = urllib.request.Request(url, method='HEAD', headers={'User-Agent': 'Mozilla/5.0'})
        code = urllib.request.urlopen(req, timeout=20).status
    except Exception as e:
        code = str(e)
    print(r, code)
    if code == 200: ok.append(r)
json.dump(ok, open('public/data/reciters_ok.json', 'w'))
print('OK:', len(ok), '/', len(ids))
