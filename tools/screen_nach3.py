import sys,json
sys.path.insert(0,__import__('os').path.dirname(__file__)); from common import *
from playwright.sync_api import sync_playwright
import glob
d='g1/content/books/ornach3/'; J=['/ornach3','/ornach3?scan=60','/ornach3?scan=246','/ornach3?scan=8']
for k in('leaf','rear','catalog'):
    for f in glob.glob(d+f'query-leaves/{k}.jsonl')+glob.glob(d+f'{k}.jsonl'):
        J+=[f"/ornach3?{k}={json.loads(x).get('key') or json.loads(x).get('page')}" for x in open(f) if x.strip()]
if len(J)<20: J+=[f'/ornach3?leaf={i}' for i in range(1,8)]+[f'/ornach3?rear={i}' for i in range(247,271)]+[f'/ornach3?catalog={i}' for i in range(271,312)]
J+=['/ornach3?rear=9999','/ornach3?catalog=1','/ornach3?leaf=99']+[f'/ornach3/facsimiles?page={i}' for i in range(312,316)]
LK='''()=>[...document.querySelectorAll('main a')].map(x=>[x.innerText.trim(),x.getAttribute('href'),x.getAttribute('aria-current'),getComputedStyle(x).fontWeight].join('|'))'''
import re as _r
with sync_playwright() as p:
    b=p.chromium.launch(); L=b.new_page(viewport={'width':390,'height':844}); N=b.new_page(viewport={'width':390,'height':844}); er=[]; ok=0
    N.on('pageerror',lambda e:er.append(str(e)[:90]))
    for r in J:
        a,c=go(L,8098,r),go(N,8101,r); la,lc=L.evaluate(LK),N.evaluate(LK); ov=N.evaluate('document.documentElement.scrollWidth>innerWidth')
        if norm(a)==norm(c) and la==lc and not ov: ok+=1
        else: print(r,norm(a)==norm(c),ov,d1(a,c)[:250] if norm(a)!=norm(c) else '',[x for x in zip(la,lc) if x[0]!=x[1]][:3],len(la),len(lc))
        if r[9:] in('rear=248','rear=247','catalog=272','leaf=7'):
            for n,g in(('L',L),('N',N)): g.evaluate('scrollTo(0,0)'); g.screenshot(path=f'shots/n_{r[9:]}_{n}.png')
    print('same',ok,'/',len(J),er)
