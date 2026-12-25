import sys,json,collections,os
sys.path.insert(0,__import__('os').path.dirname(__file__)); from common import *
from playwright.sync_api import sync_playwright
R=sorted({r for r in json.load(open('g1/reports/reader-map.json'))['routes'] if r.count('/')==1 and len(r)>1}); k=int(sys.argv[1])
src=open('g1/src/scan-fallback.ts').read(); F=set(re.findall(r"'([a-z0-9]+)'",src))
J=[r+'?scan=99999' for r in R]+[f'/{b}{q}' for b in sorted(F) for q in ('?scan=abc','?scan=','?page=99999','?scan=99999&page=1','?scan=20')]
J=J[k::4]; C=collections.Counter()
M='הקישור לא מזהה עמוד בכרך הזה'
with sync_playwright() as p:
    b=p.chromium.launch(); L=b.new_page(viewport={'width':390,'height':844}); N=b.new_page(viewport={'width':390,'height':844}); er=[]
    N.on('pageerror',lambda e:er.append((N.url[-30:],str(e)[:90])))
    for r in J:
        try:
            a,c=go(L,8098,r),go(N,8101,r); m=(M in a,M in c); s='same' if norm(a)==norm(c) else 'diff'
            C[(s,)+m]+=1
            if s=='diff' or m[0]!=m[1]: print(s,m,r,'|',d1(a,c)[:260],flush=True)
            if r in('/orester?scan=99999','/ornach3?scan=99999','/orshemoti?scan=99999'):
                for n,g in(('L',L),('N',N)): g.evaluate('scrollTo(0,0)'); g.screenshot(path=f'shots/f_{r[1:9]}_{n}.png')
        except Exception as e: print('EXC',r,str(e)[:150],flush=True); C['exc']+=1
    print('TOTAL',dict(C),er); b.close()
