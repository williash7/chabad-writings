# קישורים לא תקינים וקישורים תקינים (ראשון, אמצע, אחרון) בכל ספר, מול r587. screen_links.py <חלק> <מספר חלקים>
import sys,json,collections,os
sys.path.insert(0,os.path.dirname(__file__)); from common import *
from playwright.sync_api import sync_playwright
R=sorted({r for r in json.load(open('g1/reports/reader-map.json'))['routes'] if r.count('/')==1 and len(r)>1}); k,n=int(sys.argv[1]),int(sys.argv[2])
T=set(re.findall(r"'([a-z]+[0-9a-z-]*)'",open('g1/src/scan-fallback.ts').read()))-{'scan','pid','page','entry','react'}
J=[(r,q) for r in R for q in ('?scan=99999','?pid=99999','?page=99999','?entry=99999')]
J+=[('/'+b,q) for b in sorted(T) for q in ('','?entry=0','?entry=abc','?entry=1','?entry=2','?scan=abc','?scan=','?pid=','?scan=1&scan=2','?pid=99999&page=1','?entry=3&scan=99999','?scan=5','?scan=20')]
J=J[k::n]; C=collections.Counter(); M='הקישור לא מזהה עמוד בכרך הזה'
with sync_playwright() as p:
    b=p.chromium.launch(); L=b.new_page(viewport={'width':390,'height':844}); N=b.new_page(viewport={'width':390,'height':844}); er=[]
    N.on('pageerror',lambda e:er.append((N.url[-40:],str(e)[:90])))
    for r,q in J:
        try:
            a,c=go(L,8098,r+q),go(N,8101,r+q); s='same' if norm(a)==norm(c) else 'diff'; m=(M in a,M in c); C[(q,s)+m]+=1
            if s=='diff' or m[0]!=m[1]: print(s,m,r+q,'|',d1(a,c)[:300],flush=True)
        except Exception as e: print('EXC',r+q,str(e)[:150],flush=True); C['exc']+=1
    print('TOTAL',dict(C),er); b.close()
