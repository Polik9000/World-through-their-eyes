"""Rebuild from the January 2027 GIS archive's OPTIONAL/roads.ndjson.gz."""
import gzip, json, re, sys, pathlib, hashlib
src = pathlib.Path(sys.argv[1])
assert hashlib.sha256(src.read_bytes()).hexdigest() == 'd9bc631f3b67287c0007ed2c79904f838b262513400177c0dbe44e1ddbd3136f'
blocked = {13722,27578,28985,31576,31777,31776,31774,31770,31771,31756,31754}
rows = []
for line in gzip.open(src):
    f = json.loads(line)
    p = f['properties']
    period = p['constructionPeriod'] or ''
    match = re.search(r'\((?:\d+(?: (?:BCE?|CE|AD))?-)?(\d+) (BCE?|CE|AD)\)$', period)
    if not match or f['id'] in blocked: continue
    year = int(match[1]) * (-1 if match[2].startswith('BC') else 1)
    if not year or not -300 <= year <= 400: continue
    coords = f['geometry']['coordinates']
    assert len(coords)>1 and all(-180<=x<=180 and -90<=y<=90 for x,y in coords)
    rows.append(dict(id='it-'+str(f['id']),name=p['name'] or str(f['id']),path=coords,
        stops=[],source='Itiner-e #'+str(f['id'])+' · '+period+' · '+p['segmentCertainty'],
        url='https://itiner-e.org/about',license='CC BY 4.0',bibliography=p['bibliography'] or '',
        credit='Itiner-e © 2024 Brughmans, Pažout, de Soto & Bjerregaard Vahlstrup · '+(p['author'] or ''),
        years=[year,400]))
assert len(rows)==len(set(r['id'] for r in rows))
print(len(rows))
pathlib.Path('public/dated-roads-v1.bin').write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),mtime=0))
