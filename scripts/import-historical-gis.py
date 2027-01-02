"""Run from repo root with the extracted WTTE_HISTORICAL_GIS_RESEARCH directory."""
import sys, json, pathlib, hashlib, collections
root = pathlib.Path(sys.argv[1])
def read(name):
    return json.loads((root/name).read_text(encoding="utf8"))
sources = {r['id']:r['url'] for r in read('GIS_SOURCES.json') if r.get('url')}
excluded = {r['id'] for r in read('EXCLUDED_SEGMENTS.json')}
items = []
for name in ['VERIFIED_ROUTES','RECONSTRUCTED_ROUTES','HISTORICAL_NODES']:
    for f in read(name+'.geojson')['features']:
        p,g = f['properties'],f['geometry']
        if p['renderReady'] is not True or p['redistributionAllowed'] is not True:
            continue
        assert p['id'] not in excluded and p['validationStatus']=='screened'
        point = g['type']=='Point'
        assert point or g['type']=='LineString'
        coords = [g['coordinates']] if point else g['coordinates']
        assert len(coords) >= (1 if point else 2)
        assert all(-180<=x<=180 and -90<=y<=90 for x,y in coords)
        src = p['sourceIds'][0]
        link = sources.get(src) or p['attribution'].split(' ')[0]
        assert link.startswith('https://'), link
        props = p.get('sourceProperties',{})
        items.append(dict(id=p['id'],group=p['networkId'],name=p['nameEn'],path=coords,
            pointsOnly=point,stops=[0] if point else [],certain=p['geometryClass']=='A',
            source=src+' · '+' / '.join(p['sourceLocators']),url=link,related=p['relatedIds'],
            credit=p['attribution'],license=p['license'],bibliography=props.get('bibliography') or ''))
assert len(items)==len(set(i['id'] for i in items))==136
pathlib.Path('src/lib/screenedRoads.json').write_text('[\n'+',\n'.join(json.dumps(i,ensure_ascii=False,separators=(',',':')) for i in items)+'\n]\n')
print(collections.Counter((i['group'],i['pointsOnly']) for i in items))
