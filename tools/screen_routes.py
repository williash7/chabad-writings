import json,sys,collections; sys.path.insert(0,__import__('os').path.dirname(__file__)); from common import *
from playwright.sync_api import sync_playwright
R=sorted(json.load(open('g1/reports/reader-map.json'))['routes']); k=int(sys.argv[1]); R=R[k::3]
C=collections.Counter()
with sync_playwright() as p:
    b=p.chromium.launch(); L=b.new_page(viewport={'width':390,'height':844}); N=b.new_page(viewport={'width':390,'height':844}); er=[]
    N.on('pageerror',lambda e:er.append((N.url[-30:],str(e)[:90])))
    for r in R:
        try:
            a,c=go(L,8098,r),go(N,8101,r); ov=N.evaluate('document.documentElement.scrollWidth>innerWidth'); lov=L.evaluate('document.documentElement.scrollWidth>innerWidth')
            im=N.evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).length'); s='FALLBACK' if 'הנתיב לא הוסב' in c else 'same' if norm(a)==norm(c) else 'diff'
            C[s]+=1
            if s!='same' or (ov and not lov) or im: print(s,r,len(a),len(c),'OVERFLOW' if ov else '',im or '','|',d1(a,c),flush=True)
        except Exception as e: print('EXC',r,str(e)[:150],flush=True); C['exc']+=1
    print('TOTAL',dict(C),er); b.close()
