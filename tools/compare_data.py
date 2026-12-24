# independent check: records in the new tree vs original r587 archives (from main), no use of the bot's own scripts
import json,gzip,re,glob,os
js=open('/tmp/live/index-ae32fb1e.js',encoding='utf8').read(); L='/tmp/live/'
def arc(k):
    c=[a for a in set(re.findall(r'[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.zip',js)) if a[:-13]==k]; return c
def rows(p): return [json.loads(x) for x in open(p,encoding='utf8') if x.strip()]
for new,old in [('content/books/lksy12/records.jsonl','lksy12'),('content/books/ornach3/records.jsonl','ornach3'),('content/books/tm3/records.jsonl','tm3'),('content/books/torahor/records.jsonl','torahor'),('content/books/dshalom/records.jsonl','dshalom'),('content/books/reshimos2004v4/records.jsonl','reshimos2004v4-reviewed')]+[(f'content/books/sa/parts/{x}.jsonl','sa_'+x) for x in ['oh1','oh2','oh3','oh4','yd','hm','ko','ko2','ko3','ko4','ko5','ko6','mp']]:
    if not os.path.exists(new): print('NOFILE',new); continue
    a=arc(old); r=rows(new)
    for x in a:
        o=json.load(gzip.open(L+x)); 
        T=lambda d:re.sub(r'<[^>]+>|&[a-z#0-9]+;|[^א-ת0-9]','',json.dumps(d,ensure_ascii=False))
        same=(o==r) if isinstance(o,list) else None
        print(old,x,'records',len(r),len(o),'identical',same, '' if same else ('hebrew chars %d vs %d'%(len(T(r)),len(T(o)))), '' if same or not isinstance(o,list) else [sorted(set(r[0])^set(o[0]))])
