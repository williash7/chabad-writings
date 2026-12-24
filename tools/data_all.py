import json,gzip,os,sys,glob,re,hashlib,collections
root=sys.argv[1]; L='/tmp/live/'
H=lambda r:hashlib.md5(json.dumps(r,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
heb=lambda d:re.sub(r'<[^>]+>|&[a-z#0-9]+;|[^א-ת0-9]','',json.dumps(d,ensure_ascii=False))
A={}
for f in sorted(glob.glob(L+'*.zip')):
    b=open(f,'rb').read()
    try: o=json.loads(gzip.decompress(b))
    except Exception as e: print('ARCH?',os.path.basename(f),str(e)[:60],len(b)); continue
    A[os.path.basename(f)]=o
whole={H(o):k for k,o in A.items()}; idx=collections.defaultdict(set)
for k,o in A.items():
    if isinstance(o,list):
        for r in o: idx[H(r)].add(k)
used=set(); ok=0; bad=[]
only=sys.argv[2].split(',') if len(sys.argv)>2 else None
for d in sorted(glob.glob(root+'/content/books/*/')):
    b=d.split('/')[-2]
    if not os.path.exists(d+'reader.json') or (only and b not in only): continue
    for f in sorted(glob.glob(d+'**/*.jsonl',recursive=True)):
        rel=f[len(d):]; r=[json.loads(x) for x in open(f,encoding='utf8').read().split('\n') if x.strip()]
        sh=root+'/dist/books/'+b+'/'+rel+'.gz'; ship=os.path.exists(sh) and gzip.open(sh).read()==open(f,'rb').read()
        w=whole.get(H(r))
        if w: used.add(w); ok+=1; st='IDENT '+w
        else:
            c=collections.Counter(k for x in r for k in idx.get(H(x),()))
            for k,_ in c.most_common(1): used.add(k)
            st='PART match=%d/%d top=%s'%(sum(1 for x in r if H(x) in idx),len(r),[(k,n,len(A[k])) for k,n in c.most_common(2)]); bad.append((b,rel))
        if not w or not ship or only: print(b,rel,len(r),st,'' if ship else 'NOTSHIPPED')
print('files identical',ok,'other',len(bad)); print('archives unused',[ (k,len(o)) for k,o in A.items() if k not in used])
