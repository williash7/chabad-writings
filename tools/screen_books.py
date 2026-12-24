import sys,json,re,difflib,collections,traceback
from playwright.sync_api import sync_playwright
tree,port,books=sys.argv[1],sys.argv[2],sys.argv[3].split(','); NP=5
rd=lambda p:[json.loads(x) for x in open(p,encoding='utf8').read().split('\n') if x.strip()]
W=lambda s:re.findall(r'[א-תa-zA-Z0-9]+',s)
pick=lambda n: sorted({round(k*(n-1)/(NP-1)) for k in range(NP)})
OPEN='()=>{for(const d of document.querySelectorAll("details"))if(!d.querySelector("select"))d.open=true}'
TXT='''()=>{const r=document.querySelector('main')||document.body;const c=[...r.querySelectorAll('.chs-contents,.chs-back,.chs-jumps,select,label')];const o=c.map(x=>x.style.display);c.forEach(x=>x.style.display='none');const t=r.innerText;c.forEach((x,i)=>x.style.display=o[i]);return t}'''
NT='''()=>[...document.querySelectorAll('details')].filter(d=>/הערות/.test(d.querySelector('summary')?.textContent||'')).map(d=>d.innerText.replace(/\\s+/g,' ').trim())'''
BD='''()=>[...document.querySelectorAll('.chs-body,[class$="-line"],[class*="-line "],[class$="-folio"]')].map(x=>x.innerText.replace(/\\s+/g,' ').trim()).filter(x=>x)'''
MK='''()=>[document.querySelectorAll('.chs-mark,[class$="-ref"] button').length,document.querySelectorAll('.chs-mark-missing').length]'''
LK='''()=>[...document.querySelectorAll('a[href^="http"]')].map(x=>decodeURIComponent(x.href))'''
def settle(g,first=250):
    last=None
    for i in range(80):
        g.wait_for_timeout(first if i==0 else 120); t=g.evaluate(TXT)
        if t==last and 'טוען' not in t: return t
        last=t
    return last
with sync_playwright() as p:
    b=p.chromium.launch()
    for bk in books:
      try:
        d=f'{tree}/content/books/{bk}/'; rj=json.load(open(d+'reader.json')); r=rd(d+'records.jsonl'); er=[]
        L=b.new_page(viewport={'width':390,'height':844}); N=b.new_page(viewport={'width':390,'height':844})
        for k,g in(('L',L),('N',N)): g.on('pageerror',lambda e,k=k:er.append((k,str(e)[:120])))
        L.goto(f'http://127.0.0.1:8098/#/{bk}'); ann=rj['kind']=='annotated'
        L.locator('select').first.wait_for(state='attached',timeout=30000); settle(L)
        res=[]; dif=collections.Counter(); ml=collections.Counter()
        for j in pick(len(r)):
            row=r[j]
            if ann:
                L.locator('select').first.select_option(index=j); q=f'?entry={j+1}'
            else:
                L.evaluate('()=>{for(const d of document.querySelectorAll("details"))if(d.querySelector("select"))d.open=true}')
                s=L.locator('.chs-jumps select'); s.first.select_option(row['sec']); L.wait_for_timeout(80); s.nth(1).select_option(index=[o for o in s.nth(1).evaluate('e=>[...e.options].map(o=>o.value)')].index(str(j))); 
                m=rj.get('folioMode'); q=f"?scan={row['scanPage']}" if m=='scan' else f"?pid={row['pid']}" if m=='pid' and row.get('pid') else f'?entry={j+1}'
            settle(L); L.evaluate(OPEN); a=settle(L)
            N.goto('about:blank'); N.goto(f'http://127.0.0.1:{port}/#/{bk}{q}'); N.locator('main h2').first.wait_for(timeout=20000); settle(N); N.evaluate(OPEN); c=settle(N)
            A,B=W(a),W(c)
            for g,i,k,x,y in difflib.SequenceMatcher(None,A,B,autojunk=False).get_opcodes():
                if g!='equal': dif[('-'+' '.join(A[i:k])[:110]+' +'+' '.join(B[x:y])[:110])]+=1
            for x in set(L.evaluate(LK))-set(N.evaluate(LK)): ml[x[:90]]+=1
            res.append((j+1,L.evaluate(BD)==N.evaluate(BD),len(N.evaluate(BD)),re.sub(' ','',str(L.evaluate(NT)))==re.sub(' ','',str(N.evaluate(NT))),L.evaluate(MK)==N.evaluate(MK),not N.evaluate('document.documentElement.scrollWidth>innerWidth'),len(A),len(B)))
            if j in(0,len(r)-1):
                for k,g in(('L',L),('N',N)): g.evaluate('scrollTo(0,0)'); g.screenshot(path=f'shots/s2_{bk}_{j}_{k}.png')
        ok=all(x[1] and x[3] and x[4] and x[5] for x in res) and not er
        gen=('https://pnimi.org/','https://chabadlibrary.org/books/3601330001','https://hebrewbooks.org/20661')
        print('OK ' if ok and not dif else 'ok~' if ok else 'BAD',bk,rj['kind'],'' if ok else [x for x in res if not all((x[1],x[3],x[4],x[5]))],'words',sum(x[6] for x in res),sum(x[7] for x in res),er[:2],dict(dif.most_common(5)) if dif else '','links-',[k for k in ml if k not in gen][:3])
        L.close();N.close()
      except Exception as e: print('EXC',bk,str(e)[:300].replace('\n',' '))
      sys.stdout.flush()
    b.close()
