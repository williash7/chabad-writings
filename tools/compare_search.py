#!/usr/bin/env python3
"""compare_search.py <main clone> <build dir after npm run build>
Compares the dedicated r587 search files (search-*.zip) with dist/search, per page.
/tmp/live must exist (setup_r587.sh). Prints targets, words lost because a note number is glued to them, and other lost words."""
import sys,os,re,json,gzip,collections
from urllib.parse import unquote
R,B=sys.argv[1],sys.argv[2];D=B+'/dist/search'
js=open('/tmp/live/index-ae32fb1e.js',encoding='utf8').read()
files={re.sub(r'^\d+-','',f):f for f in sorted(os.listdir(R)) if re.match(r'\d+-search-',f)}
old={}
for n in dict.fromkeys(re.findall(r'"(?:\./)?(search-[A-Za-z0-9_-]+\.zip)',js)):
    if n not in files: continue
    for k,v in json.load(gzip.open(f'{R}/{files[n]}')).items():
        if not(isinstance(v,dict) and 'rows' in v): continue
        if n=='search-tm1-c0e95b75.zip': k='tm1-legacy'
        old[k]=v
pages=[p for i in range(len(os.listdir(D+'/pages'))) for p in json.load(open(f'{D}/pages/{i}.json'))]
book=[re.split(r'[/?#]',p[2])[1] for p in pages]
words=collections.defaultdict(set)
for f in os.listdir(D+'/postings'):
    for t,ids in json.load(gzip.open(f'{D}/postings/{f}')).items():
        for i in ids: words[i].add(t)
heb=re.compile('^[א-ת]{2,}$')
print('targets in new build',len(pages))
for k,v in sorted(old.items()):
    ids=[i for i in range(len(pages)) if book[i]==k]
    key={}
    for i in ids:
        m=re.search(r'page=([^&]+)',pages[i][2])
        if m: key[unquote(m[1])]=i
    rows=v['rows'];note='' if len(ids)==len(rows) else '  <<< targets'
    match=ids if len(ids)==len(rows) else [key.get(r['pg']) for r in rows]
    if None in match: match=None
    if match is None: print(k,len(rows),len(ids),note,'(rows not matched)');continue
    glued=other=0;pg=collections.Counter()
    base={i:{re.sub(r'\d+$','',w) for w in words[i]} for i in match}
    for w,ps in v['post'].items():
        if not heb.match(w): continue
        for p in ps:
            i=match[p]
            if w in words[i]: continue
            if w in base[i]: glued+=1
            else: other+=1;pg[rows[p]['pg']]+=1
    print(k,'r587',len(rows),'new',len(ids),'glued',glued,'other',other,[x for x in pg.most_common(4) if x[1]>=20],note)
print('r587 targets in dedicated files',sum(len(v['rows']) for v in old.values()))
