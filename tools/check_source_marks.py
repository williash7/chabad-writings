# סימני ההערות בכרכים מספריית ליובאוויטש מול המקור: python3 check_source_marks.py <תיקיית הבנייה> <ספרים...>
# מריצים אחרי check_source_text.py, באותה תיקייה (קורא את src). בודק מספרים וכוכביות בגוף ובהערות, התאמה בכל עמוד, רווח אחרי מספר ההערה, וכותרות (h1) שזזו או נבלעו.
import json,re,html,sys,collections
strip=lambda h:html.unescape(re.sub(r'<[^>]+>','',h)); nc=lambda h:re.sub(r'<!--.*?-->','',h or '',flags=re.S)
he=lambda s:re.sub(r'[^א-ת]','',re.sub(r'⟦[^⟧]*⟧','',s)); lab=lambda n:(re.match(r'\s*([^\s)]*)\)',n) or [0,'?'])[1].replace('✱','*')
sep=lambda s:bool(re.fullmatch(r'[\s*✱]+',s)) and bool(s.strip()) # שורת הפרדה: * * * או *
for b in sys.argv[2:]:
    U=collections.OrderedDict(); C=collections.Counter(); ex=[]
    for l in open(f'{sys.argv[1]}/content/books/{b}/records.jsonl',encoding='utf8'):
        r=json.loads(l); U.setdefault(r['pid'],[]).append(r)
    for pid,rs in U.items():
        d=json.load(open(f'src/{pid}.json'))['content']['data']; d=d if isinstance(d,dict) else d[0]; t,h=nc(d.get('text')),nc(d.get('haoros'))
        A=lambda s,k:[re.sub(r'[\[\]()\s]','',strip(m[1])) for m in re.finditer(r'<a[^>]*href="#_'+k+r'\d+"[^>]*>(.*?)</a>',s,flags=re.S)]
        M=lambda s:[x or y.replace('✱','*') for x,y in re.findall(r'⟦([^⟧]*)⟧|(✱+)',s)]
        mk=M(' '.join(' '.join(r['paras']) for r in rs)); nl=[lab(n) for r in rs for n in r['notes']]
        for k,x,y in (('סימנים',A(t,'ftn'),mk),('הערות',A(h,'ftnref'),nl)):
            C[k]+=len(y)
            if x!=y: ex.append((k,pid,rs[0]['pg'],list((collections.Counter(x)-collections.Counter(y)).items())[:5],list((collections.Counter(y)-collections.Counter(x)).items())[:5]))
        x=[len(re.sub(r'\s','',strip(q))) for q in re.findall(r'<(?:p|h\d)\b.*?</(?:p|h\d)>',t,flags=re.S) if sep(strip(q))]; y=[len(re.sub(r'\s','',p)) for r in rs for p in r['paras'] if sep(p)]; C['שורות הפרדה במקור']+=len(x); C['שורות הפרדה בספר']+=len(y)
        if x!=y: ex.append(('שורות הפרדה',pid,rs[0]['pg'],len(x),len(y)))
        for r in rs:
            a,c=set(M(' '.join(r['paras']))),set(map(lab,r['notes']))
            if a!=c: ex.append(('עמוד',r['n'],r['pg'],sorted(a^c)))
            C['בלי רווח']+=sum(bool(re.match(r'\s*[^\s)]+\)[^\s)]',n)) for n in r['notes']); C['כוכבית בשם הסעיף']+='✱' in r['sec']
        body=he(' '.join(' '.join(r['paras']) for r in rs))
        for m in re.finditer(r'<h1.*?</h1>',t,flags=re.S):
            q,nx=he(strip(m[0])).removeprefix('בסד'),he(strip(re.sub(r'<h2.*?</h2>','',t[m.end():],flags=re.S)))[:25]
            if q+nx not in body: ex.append(('כותרת לא במקומה',pid,rs[0]['pg'],strip(m[0])[:70]))
    print('##',b,dict(C)); [print('  ',e) for e in ex[:20]]
