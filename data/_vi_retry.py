# -*- coding: utf-8 -*-
"""Translate remaining strings using chrome client with rate limiting."""
import json, os, urllib.request, urllib.parse, time
BASE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(BASE,'_vi_cache.json')
cache = json.load(open(CACHE, encoding='utf-8'))

BASEURL='https://translate.googleapis.com/translate_a/single?client=chrome&sl=en&tl=vi&dt=t&q='

def fetch(q):
    req=urllib.request.Request(BASEURL+urllib.parse.quote(q),headers={'User-Agent':'Mozilla/5.0'})
    d=json.load(urllib.request.urlopen(req,timeout=15))
    return ''.join(x[0] for x in d[0] if x and x[0])

uniq=set()
for n in ['015','016','017','018','019','020','021','022','023']:
    for r in json.load(open(os.path.join(BASE,'src_'+n+'.json'),encoding='utf-8')):
        uniq.add(r['en'])
rem=[e for e in uniq if e not in cache]
print('remaining',len(rem),flush=True)
ok=fail=0
for idx,e in enumerate(rem):
    got=None
    for att in range(5):
        try:
            got=fetch(e); break
        except Exception as ex:
            time.sleep(1.5*(att+1))
    if got:
        cache[e]=got; ok+=1
    else:
        cache[e]=''; fail+=1
        print('FAIL',repr(e[:60]),flush=True)
    # gentle rate limit
    time.sleep(0.4)
    if (idx+1)%25==0:
        json.dump(cache,open(CACHE,'w',encoding='utf-8'),ensure_ascii=False)
        print('done',idx+1,'ok',ok,'fail',fail,flush=True)
json.dump(cache,open(CACHE,'w',encoding='utf-8'),ensure_ascii=False)
print('ALL DONE ok',ok,'fail',fail,flush=True)
