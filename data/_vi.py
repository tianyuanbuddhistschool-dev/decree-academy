# -*- coding: utf-8 -*-
"""Translate unique English strings to Vietnamese with Google Translate, cache to disk."""
import json, os, urllib.request, urllib.parse, time
BASE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(BASE, '_vi_cache.json')
cache = json.load(open(CACHE, encoding='utf-8')) if os.path.exists(CACHE) else {}

def fetch(q):
    params = [('client','gtx'),('sl','en'),('tl','vi'),('dt','t'),('q',q)]
    url = 'https://translate.googleapis.com/translate_a/single?' + urllib.parse.urlencode(params)
    last = None
    for attempt in range(4):
        try:
            d = json.load(urllib.request.urlopen(url, timeout=15))
            return ''.join(x[0] for x in d[0] if x and x[0])
        except Exception as e:
            last = e
            time.sleep(0.6*(attempt+1))
    raise last

def main():
    uniq = []
    seen = set()
    for n in ['015','016','017','018','019','020','021','022','023']:
        for r in json.load(open(os.path.join(BASE,'src_'+n+'.json'), encoding='utf-8')):
            e = r['en']
            if e not in seen:
                seen.add(e); uniq.append(e)
    todo = [e for e in uniq if e not in cache]
    print('unique', len(uniq), 'todo', len(todo), flush=True)
    for idx, e in enumerate(todo):
        try:
            cache[e] = fetch(e)
        except Exception as ex:
            cache[e] = None
            print('FAIL', idx, repr(e[:60]), ex, flush=True)
        if (idx+1) % 50 == 0:
            json.dump(cache, open(CACHE,'w',encoding='utf-8'), ensure_ascii=False)
            print('done', idx+1, flush=True)
    json.dump(cache, open(CACHE,'w',encoding='utf-8'), ensure_ascii=False)
    print('ALL DONE', len(cache), flush=True)

if __name__ == '__main__':
    main()
