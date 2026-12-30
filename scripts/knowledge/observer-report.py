"""Compare two complete matrix runs. See docs/audits/OBSERVER_ATLAS.md. Python 3.10+."""
import json
import sys
from pathlib import Path

prefixes = sys.argv[1:]
assert len(prefixes) == 2

def rows(suffix):
    return [list(map(json.loads, Path(p + suffix).read_text().splitlines())) for p in prefixes]

def aligned(a, b, fields):
    for x, y in zip(a, b, strict=True):
        for k in fields.split():
            assert x.get(k) == y.get(k), (k, x.get(k), y.get(k))

def summary(pairs):
    diffs = [abs(x-y) for x,y in pairs]
    return len(pairs), sum(d >= 5 for d in diffs), round(sum(diffs)/len(pairs), 3), sum(map(sum, pairs))

print("Spatial: pairs, |change| >=5, mean |change|, sum of both endpoints")
for suffix in ("", "3", "4"):
    a,b = rows(suffix)
    aligned(a,b,"key left right y role strict")
    for metric in (["h","classic","firm"] if suffix == "3" else ["h"]):
        def stats(data, year=None):
            return summary([r[metric] for r in data if "key" in r and year in (None,r["y"])])
        print(suffix or "study",metric,stats(a),stats(b))
        if metric == "h":
            for y in sorted(set(r["y"] for r in a if "key" in r)):
                print(y,stats(a,y),stats(b,y))
    if suffix == "4":
        print("main",summary([r["before"] for r in a]))

def time_stats(seq):
    delta = [y-x for x,y in seq]
    return len(seq),sum(d >= 5 for d in delta),sum(d < 0 for d in delta),sum(delta)

print("1949→50: pairs, +5 or more, declines, net. Later: seven / all, by year")
for suffix in ("1","2"):
    a,b = rows(suffix)
    aligned(a,b,"city offset classic role year zone strict")
    for classic in (True,False):
        for data in (a,b):
            t = {(r['city'],r['offset'],r['role'],r['year']):len(r['h']) for r in data
                 if r['classic']==classic and r.get('zone')}
            seq = [(n,t[c,o,r,1950]) for (c,o,r,y),n in t.items() if y==1949 and (c,o,r,1950) in t]
            def seven(year):
                h = [n for (c,o,r,y),n in t.items() if y==year and r=='commoner']
                return h.count(7),len(h)
            print(suffix,classic,time_stats(seq),seven(2000),seven(2026))

a,b = [json.loads(Path(p+'5').read_text()) for p in prefixes]
aligned(a["out"], b["out"], "city role classic strict")
aligned(a["paths"], b["paths"], "a b lat lon angle")
for p,q in zip(a["paths"],b["paths"]):
    aligned(p["series"],q["series"],"year classic role")
    for x,y in zip(p["series"],q["series"]):
        assert [v is None for v in x["h"]] == [v is None for v in y["h"]]

print("Reserved paths",len(a["paths"]),". Center = steps touching the midpoint. Last column = mean symmetric difference.")
for classic in (True,False):
    for data in (a,b):
        counts = [r["counts"] for r in data["out"] if r["classic"]==classic]
        print("reserved 1949→50",classic,time_stats([c[4:6] for c in counts if None not in c[4:6]]))
        for center in (True,False):
            pairs = [(x,y) for p in data["paths"] for s in p["series"] if s["classic"]==classic
                     for i,(x,y) in enumerate(zip(s["h"],s["h"][1:]))
                     if ((i in (10,11))==center) and x is not None and y is not None]
            print(classic,center,summary([(len(x),len(y)) for x,y in pairs]),
                  round(sum(len(set(x)^set(y)) for x,y in pairs)/len(pairs),4))
