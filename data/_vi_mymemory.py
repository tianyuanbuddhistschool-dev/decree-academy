# -*- coding: utf-8 -*-
"""Translate remaining strings via MyMemory API."""
import json, os, urllib.request, urllib.parse, time
BASE=os.path.dirname(os.path.abspath(__file__))
CACHE=os.path.join(BASE,'_vi_cache.json')
cache=json.load(open(CACHE,encoding='utf-8'))

def fetch(q):
    u='https://api.mymemory.translated.net/get?q='+urllib.parse.quote(q[:490])+'&langpair=en|vi'
    req=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'})
    d=json.load(urllib.request.urlopen(req,timeout=15))
    t=d.get('responseData',{}).get('translatedText','')
    if t and 'MYMEMORY WARNING' not in t.upper():
        return t
    return ''

uniq=set()
for n in ['015','016','017','018','019','020','021','022','023']:
    for r in json.load(open(os.path.join(BASE,'src_'+n+'.json'),encoding='utf-8')):
        uniq.add(r['en'])
rem=[e for e in uniq if e not in cache or not cache[e]]
print('remaining',len(rem),flush=True)
ok=fail=0
for idx,e in enumerate(rem):
    got=''
    for att in range(3):
        try:
            got=fetch(e)
            if got: break
        except Exception:
            pass
        time.sleep(1+att)
    if got:
        cache[e]=got; ok+=1
    else:
        fail+=1; print('FAIL',repr(e[:60]),flush=True)
    time.sleep(0.15)
    if (idx+1)%25==0:
        json.dump(cache,open(CACHE,'w',encoding='utf-8'),ensure_ascii=False)
        print('done',idx+1,'ok',ok,'fail',fail,flush=True)
json.dump(cache,open(CACHE,'w',encoding='utf-8'),ensure_ascii=False)
print('ALL DONE ok',ok,'fail',fail,flush=True)
