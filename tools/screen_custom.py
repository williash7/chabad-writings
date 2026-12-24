import json,sys,glob,gzip,re,os; sys.path.insert(0,__import__('os').path.dirname(__file__)); from common import *
from playwright.sync_api import sync_playwright
rd=lambda p:[json.loads(x) for x in open(p,encoding='utf8').read().split('\n') if x.strip()]
pick=lambda n,k: sorted({round(i*(n-1)/(k-1)) for i in range(k)})
def st(x,o):
    if isinstance(x,str): o.append(x)
    elif isinstance(x,list): [st(y,o) for y in x]
    elif isinstance(x,dict): [st(y,o) for y in x.values()]
    return o
LT=lambda x:re.sub(r'[^א-ת]','',re.sub(r'<[^>]+>|⟦[^⟧]*⟧','',' '.join(st(x,[]))))
def seltest(g,sec,j):
    g.evaluate('()=>document.querySelectorAll("details").forEach(d=>d.querySelector("select")&&(d.open=true))')
    s=g.locator('.chs-jumps select'); s.first.select_option(index=s.first.evaluate('e=>[...e.options].map(o=>o.value)').index(sec)); g.wait_for_timeout(150)
    s=g.locator('.chs-jumps select'); v=s.nth(1).evaluate('e=>[...e.options].map(o=>o.value)'); s.nth(1).select_option(index=v.index(str(j))); return settle(g,250)
with sync_playwright() as p:
    b=p.chromium.launch()
    for bk in sys.argv[1].split(','):
        L=b.new_page(viewport={'width':390,'height':844}); N=b.new_page(viewport={'width':390,'height':844}); er=[]; N.on('pageerror',lambda e:er.append(str(e)[:90]))
        d=f'g1/content/books/{bk}/'; rj=json.load(open(d+'reader.json')); r=rd(d+'records.jsonl'); k=rj['kind']; J=pick(len(r),7); extra=[]
        a=[f for f in glob.glob(f'/tmp/live/{bk}-*.zip') if 'opening' not in f]
        if k=='captured-pages' and a:
            o=json.load(gzip.open(a[0]))
            if isinstance(o,list) and len(o)==len(r):
                m=[i for i,x in enumerate(o) if any(len(LT(q))>=8 and LT(q) not in LT(r[i]) for q in x.get('paras',[]))]; extra=m[::max(1,len(m)//5)]
        jobs=[]
        if k in('pages','captured-pages','reshimos-classic'): jobs=[('sel',j) for j in sorted(set(J+extra))]
        elif k=='variants': jobs=[('url',f"/{bk}?{r[j]['legacyQuery']}") for j in pick(len(r),12)]
        elif k=='yiddish-pages': jobs=[('url',f"/read/{r[j]['id']}") for j in J]
        else: jobs=[('url',f"/{bk}?page={r[j]['id']}") for j in J]
        for f in sorted(glob.glob(d+'query-leaves/*.jsonl')):
            q=rd(f); jobs+=[('url',f"/{bk}?{f.split('/')[-1][:-6]}={q[j]['key']}") for j in pick(len(q),6)]
        for f in sorted(glob.glob(d+'leaves/*.jsonl')):
            q=rd(f); jobs+=[('url',f"/{bk}/{f.split('/')[-1][:-6]}?page={q[j]['key']}") for j in (pick(len(q),5) if len(q)>1 else [0])]
        same=0; out=[]; started=False
        for t,x in jobs:
            try:
                if t=='sel':
                    if not started: go(L,8098,'/'+bk); go(N,8101,'/'+bk); started=True
                    sec=r[x]['sec'] if k!='x' else ''; a1,c1=seltest(L,sec,x),seltest(N,sec,x)
                else: a1,c1=go(L,8098,x),go(N,8101,x); started=False
                ov=N.evaluate('document.documentElement.scrollWidth>innerWidth') and not L.evaluate('document.documentElement.scrollWidth>innerWidth'); im=N.evaluate('[...document.images].filter(i=>i.complete&&!i.naturalWidth).length')
                if norm(a1)==norm(c1) and not ov and not im: same+=1
                else: out.append(f'   {x} {len(a1)} {len(c1)} {"OVERFLOW" if ov else ""}{im or ""} | {d1(a1,c1)}')
                if (t,x) in (jobs[0],jobs[len(J)//2]):
                    for n,g in(('L',L),('N',N)): g.evaluate('scrollTo(0,0)'); g.screenshot(path=f'shots/s4_{bk}_{jobs.index((t,x))}_{n}.png')
            except Exception as e: out.append(f'   EXC {x} '+str(e)[:200].replace('\n',' ')); started=False
        print(bk,k,'extra',extra[:6],'same',same,'/',len(jobs),er[:2]); print('\n'.join(out[:6])) if out else None; sys.stdout.flush(); L.close(); N.close()
    b.close()
