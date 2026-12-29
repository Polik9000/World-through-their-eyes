"""Run from repo root with four JSONL files, study before/after, control before/after."""
import sys, json, statistics as stats
from pathlib import Path
out=Path('docs/audits')
homes={z['id']:set(z['areaIds']) for z in json.load(open('public/data/settlement.json'))['zones']}
def read(path):
    with open(path) as f:
        return {(r['city'],r['offset'],r['classic'],r['role'],r['year']):r for r in map(json.loads,f)}
def table(header, rows):
    print('\n| '+' | '.join(header.split())+' |')
    print('|'+'---|'*len(header.split()))
    for row in rows: print('| '+' | '.join(map(str,row))+' |')
    print()
def pair(a,b): return f'{a} → {b}'
def avg(x): return f'{stats.mean(x):.2f}'
def graph(name,years,series):
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="960" height="360" viewBox="0 0 960 360" font-family="sans-serif" fill="#16304a"><rect width="100%" height="100%" fill="#fafbfc"/>']
    def label(x,y,msg,color='#16304a'):
        svg.append(f'<text x="{x}" y="{y}" fill="{color}" font-size="15">{msg}</text>')
    label(22,28,'Průměrný počet světadílů na pozorovatele  ·  '+name)
    for i,(l,r) in enumerate([(1800,2026),(1930,1970)]):
        start=48+i*520
        x=lambda y: start+(y-l)/(r-l)*(445 if i==0 else 355)
        for t in range(8):
            label(start-20,306-32*t,t)
            svg.append(f'<path d="M{start} {300-32*t} H{x(r)}" stroke="#dce4ec"/>')
        for y in ([1800,1850,1900,1950,2000,2026] if i==0 else [1930,1940,1950,1960,1970]):
            label(x(y)-17,328,y)
        for j,(line,color) in enumerate(zip(series,['#ac4e18','#006d79'])):
            if not i: label(48+j*185,56,['Před úpravou','Po úpravě'][j],color)
            coords=[(x(y),300-32*line[y]) for y in years if l<=y<=r]
            pts=' '.join(f'{a:.2f},{b:.2f}' for a,b in coords)
            svg.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="2.8"/>')
            for a,b in coords: svg.append(f'<circle cx="{a}" cy="{b}" r="2.6" fill="{color}"/>')
    label(568,56,'Detail změny zdrojů kolem roku 1950')
    (out/('global-'+name+'.svg')).write_text('\n'.join(svg+['</svg>\n']))
print('# Globalization 2.0 · měření\n\n[Metoda a zdroje](../GLOBALIZATION.md). Šipky ukazují původní a nový výsledek. Počítáme pouze platné pozorovatele. Grafy spojují vzorkované roky, mezilehlé hodnoty nejsou měření.')
for name,files in [('studie',sys.argv[1:3]),('kontrola',sys.argv[3:5])]:
    a,b=map(read,files)
    assert a.keys()==b.keys()
    assert all(a[k]['strict']==b[k]['strict'] and a[k].get('zone')==b[k].get('zone') for k in a)
    years=sorted({k[-1] for k in a})
    print(f'\n## {name.capitalize()}\n\n{len(a)} kombinací na verzi, {len(years)} let. Změny identifikátorů doložených tvrzení a změny zón mezi verzemi jsou nulové.\n')
    for classic in [False,True]:
        print('### '+('Výchozí režim' if classic else 'Experimentální přenos'))
        def keys(y): return [k for k in a if k[2]==classic and k[-1]==y and a[k].get('zone')]
        def edges(d,y):
            pairs=[(d[k],d[k[:-1]+(y+1,)]) for k in keys(y) if d[k[:-1]+(y+1,)].get('zone')]
            lost=[set(p['r'])-set(q['r']) for p,q in pairs]
            return [len(pairs),sum(p['zone']!=q['zone'] for p,q in pairs),sum(map(len,lost)),sum(len(l&homes[q['zone']]) for l,(_,q) in zip(lost,pairs)),sum(len(set(q['r'])-set(p['r'])) for p,q in pairs),sum(len(q['h'])-len(p['h']) for p,q in pairs),sum(q['firm']-p['firm'] for p,q in pairs),sum(len(q['h'])-len(p['h'])>=5 for p,q in pairs)]
        table('Rok N Změna_zóny Ztraceno Z_toho_doma Přibylo Δ_světadíly Δ_pravděpodobné Skok_≥5',[[y,*[pair(x,z) for x,z in zip(edges(a,y),edges(b,y))]] for y in [1800,1949]])
        if classic: continue
        def annual(d,y): return stats.mean(len(d[k]['h']) for k in keys(y))
        graph(name,years,[{y:annual(d,y) for y in years} for d in [a,b]])
        print(f'![Vývoj povědomí](global-{name}.svg)')
        def neighbours(d,y):
            pairs=[(d[k],d[k[:1]+(1,)+k[2:]]) for k in keys(y) if not k[1] and d[k[:1]+(1,)+k[2:]].get('zone')]
            return [len(pairs),sum(p['area']!=q['area'] for p,q in pairs),avg(abs(len(p['h'])-len(q['h'])) for p,q in pairs),sum(len(set(p['r'])^set(q['r'])) for p,q in pairs)]
        table('Rok Dvojice Různé_oblasti Průměr_absolutních_rozdílů_světadílů Regionální_neshody',[[y,*[pair(x,z) for x,z in zip(neighbours(a,y),neighbours(b,y))]] for y in [1800,1801,1900,1949,1950,1970,2026]])
        dates=[1800,1801,1850,1900,1920,1930,1940,1949,1950,1960,1970,1980,2000,2026]
        def role(d,y,r):return avg(len(d[k]['h']) for k in keys(y) if k[3]==r)
        table('Rok N Obyvatel Obchodník Cestovatel Úředník Učenec',[[y,len(keys(y)),*[pair(role(a,y,r),role(b,y,r)) for r in ['commoner','merchant','traveller','official','scholar']]] for y in dates])
        def continent(d,y,c):return sum(c in d[k]['h'] for k in keys(y))
        table('Rok Evropa Afrika Asie S.Amerika J.Amerika Oceánie Antarktida',[[y,*[pair(continent(a,y,c),continent(b,y,c)) for c in ['europe','africa','asia','north-america','south-america','oceania','antarctica']]] for y in dates])
        print('Příklady v centru místa. Počet světadílů v roce 1949 a 1950 v pořadí původní a nový model.')
        table('Místo Obyvatel_1949 Obyvatel_1950 Učenec_1949 Učenec_1950',[[k[0],*[pair(len(a[k[:3]+(r,y)]['h']),len(b[k[:3]+(r,y)]['h'])) for r in ['commoner','scholar'] for y in [1949,1950]]] for k in keys(1949) if not k[1] and k[3]=='commoner'])
if len(sys.argv)==7:
    print('## Dodatečný hraniční a roční test\n\nDvojice vzdálené nejvýše 0,125° na opačných stranách hranice. Průměrná absolutní mezera v počtu světadílů, počet rozdílů alespoň pět a maximum.')
    old,new=([json.loads(l) for l in open(file)] for file in sys.argv[5:])
    assert len(old)==len(new)
    for p,q in zip(old,new):
        for k in ('key','left','right','y','role','n'): assert p.get(k)==q.get(k)
    def stress(d,y):
        gaps=[abs(r['h'][1]-r['h'][0]) for r in d if r['y']==y and 'h' in r]
        return [len(gaps),avg(gaps),sum(x>=5 for x in gaps),max(gaps)]
    table('Rok N Průměr Rozdíl_≥5 Maximum',[[y,*[pair(x,z) for x,z in zip(stress(old,y),stress(new,y))]] for y in sorted({r['y'] for r in old if 'h' in r})])
    print('Celá školní vrstva bez kontaktů a paměti. Každý rok a všech pět rolí, '+str(old[-1]['n'])+' kombinací ročně. Pět největších ročních čistých přírůstků.')
    def annual_top(d,k):
        items={r['y']:r[k] for r in d if k in r}
        return sorted([(items[y]-items[y-1],y) for y in items if y>1870],reverse=True)[:5]
    table('Pořadí Povědomí_před Povědomí_po Pravděpodobné_před Pravděpodobné_po',[[i+1,*[f'{y} (+{delta})' for delta,y in changes]] for i,changes in enumerate(zip(*(annual_top(d,k) for k in ('count','firm') for d in (old,new))))])
print('Výklad výsledků a meze zobecnění uvádí [metodika](../GLOBALIZATION.md).')
