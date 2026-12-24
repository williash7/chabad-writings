import json,gzip,glob,sys,collections,os,re
root=sys.argv[1]
rd=lambda p:[json.loads(x) for x in open(p,encoding='utf8').read().split('\n') if x.strip()]
for d in sorted(glob.glob(root+'/content/books/lksy*/')):
    b=d.split('/')[-2]
    if not os.path.exists(d+'records.jsonl'): continue
    n=rd(d+'records.jsonl'); o=json.load(gzip.open([f for f in glob.glob('/tmp/live/%s-*.zip'%b)][0]))
    onlyold=collections.Counter(); onlynew=collections.Counter(); diff=collections.Counter(); ex={}
    for x,y in zip(o,n):
        for k in x.keys()-y.keys(): onlyold[k]+=1; ex.setdefault('-'+k,str(x[k])[:70])
        for k in y.keys()-x.keys(): onlynew[k]+=1; ex.setdefault('+'+k,str(y[k])[:70])
        for k in x.keys()&y.keys():
            if x[k]!=y[k]: diff[k]+=1; ex.setdefault('~'+k,(str(x[k])[:150],str(y[k])[:150]))
    print(b,len(o),len(n),'old',dict(onlyold),'new',dict(onlynew),'DIFF',dict(diff)); 
    if b in('lksy12','lksy13','lksy10'): print(ex)
