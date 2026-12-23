import json,re,collections
import calib
from calib import clean,nt,toks,flat,N,load
def build(path):
    T=json.load(open(path)); T.pop('_meta',None)
    idx=collections.defaultdict(set); vt={}
    for b,chs in T.items():
        for c,t in chs.items():
            for vi,v in enumerate(flat(t),1):
                tk=toks(v); vt[(b,c,vi)]=tk
                for i in range(len(tk)-N+1): idx[tuple(tk[i:i+N])].add((b,c,vi))
    return idx,vt
iM,vM=build('/tmp/tanakh_masorah.json')
H=json.load(open('/tmp/mm_hits_all.json')); rows=load('/downloads/pub/src/mm.zip')
C=[h for h in H if h['L']>=5 and len(h['keys'])==1 and h['n4']==1]
ok=[];bad=[]
for h in C:
    t=re.sub(r'⟦\d+⟧','',rows[h['ui']]['paras'][h['pi']]); tk=toks(t)
    span=tk[h['i']:h['i']+h['L']]
    key=tuple(h['keys'][0])
    g=tuple(span[:N]); cands=iM.get(g,set())
    # full-length matching verses in Masorah
    full=[k for k in cands if any(tuple(vM[k][j:j+len(span)])==tuple(span) for j in range(len(vM[k])-len(span)+1))]
    if len(cands)==1 and full==[key]: ok.append(h)
    else: bad.append((h,sorted(cands)[:4],full))
print('cross-text agree',len(ok),'disagree/ambiguous',len(bad))
for h,c,f in bad: print(h['ui'],h['pi'],tuple(h['keys'][0]),'L',h['L'],'masorah cands',c,'full',f,'|',h['txt'])
json.dump([dict(ui=h['ui'],pi=h['pi'],i=h['i']) for h in ok],open('/tmp/ok_keys.json','w'))
