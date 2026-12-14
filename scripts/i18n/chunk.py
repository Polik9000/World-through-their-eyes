#!/usr/bin/env python3
"""python3 scripts/i18n/chunk.py show [N chars]  -> prints next chunk of untranslated strings as a JSON array
   python3 scripts/i18n/chunk.py merge FILE      -> FILE is a JSON array of Czech strings for the last shown chunk"""
import json,sys,subprocess,os
os.chdir(os.path.join(os.path.dirname(__file__),'..','..'))
D='data/i18n/cs.json'; T='tmp/chunk.json'
dic=json.load(open(D))
if sys.argv[1]=='show':
    subprocess.run(['node','scripts/i18n/extract.mjs','--missing'],stdout=subprocess.DEVNULL,check=True)
    miss=json.load(open('tmp/i18n-missing.json')); lim=int(sys.argv[2]) if len(sys.argv)>2 else 14000
    out=[];n=0
    for s in miss:
        if n+len(s)>lim and out: break
        out.append(s);n+=len(s)
    json.dump(out,open(T,'w'),ensure_ascii=False)
    print(len(miss),'missing; chunk',len(out))
    for i,s in enumerate(out): print(i,json.dumps(s,ensure_ascii=False))
else:
    src=json.load(open(T)); cs=json.load(open(sys.argv[2]))
    assert len(src)==len(cs),(len(src),len(cs))
    import re
    for a,b in zip(src,cs):
        assert isinstance(b,str) and b.strip(),a
    dic.update(dict(zip(src,cs)))
    json.dump(dic,open(D,'w'),ensure_ascii=False,indent=0,sort_keys=True)
    print('merged',len(cs),'total',len(dic))
