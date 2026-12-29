"""python3 scripts/knowledge/spatial-report.py /tmp/b /tmp/a /tmp/seams"""
import sys,json
def rows(f):
    with open(f) as stream:return list(map(json.loads,stream))
old,new,seam=sys.argv[1:]
def compare(a,b,field='h'):
    assert len(a)==len(b)
    for p,q in zip(a,b):
        for k in ('key','left','right','y','role','strict','classic'):assert p.get(k)==q.get(k)
    for y in [1900,1930,1949,1950,1960,1970,2000,2026]:
        def stats(d,key):
            pairs=[r[key] for r in d if r['y']==y and key in r]
            diff=[abs(i-j) for i,j in pairs]
            return len(diff),round(sum(diff)/len(diff),3),sum(x>=5 for x in diff),max(diff),sum(map(sum,pairs))
        print(y,stats(a,field),stats(b,'h'))
    if 'classic' in b[0]:
        for key in ['classic','h','firm']:
            print(key,sum(abs(p[key][0]-p[key][1])>=5 for p in a),sum(abs(p[key][0]-p[key][1])>=5 for p in b))
        print('new firm increases',sum(i>j for p,q in zip(a,b) for i,j in zip(q['firm'],p['firm'])))
for suffix in ['', '3']:
    print('zone',suffix)
    compare(rows(old+suffix),rows(new+suffix))
s=rows(seam)
print('stat')
compare(s,s,'before')
homes={z['id']:set(z['areaIds']) for z in json.load(open('public/data/settlement.json'))['zones']}
for suffix in ['1','2']:
    a,b=rows(old+suffix),rows(new+suffix)
    for p,q in zip(a,b,strict=True):
        for k in ('city','offset','role','classic','year','zone','strict'):assert p.get(k)==q.get(k)
    for classic in [True,False]:
        for d in [a,b]:
            t={(r['city'],r['offset'],r['role'],r['year']):r for r in d if r['classic']==classic and r.get('zone')}
            for y in [1800,1949]:
                pairs=[(p,t[c,o,r,y+1]) for (c,o,r,z),p in t.items() if z==y and (c,o,r,y+1) in t]
                delta=[len(q['h'])-len(p['h']) for p,q in pairs]
                print(suffix,classic,y,len(pairs),'loss',sum(len(set(p['r'])-set(q['r'])-homes[q['zone']]) for p,q in pairs),'count',sum(len(p['h']) for p,q in pairs),'delta',sum(delta),'big',sum(v>=5 for v in delta),'drops',sum(v<0 for v in delta))
