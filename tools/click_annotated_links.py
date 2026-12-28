# לחיצה על כל הקישורים בהערות של ספר annotated, והשוואת טקסט ההערות והסגנונות לגרסה קודמת:
# python3 click_annotated_links.py <תיקיית הבנייה> <כתובת חדשה> <כתובת להשוואה> <ספר>
import json,re,sys
tree,new,old,book=sys.argv[1:5]
from playwright.sync_api import sync_playwright
rd=lambda b:[json.loads(l) for l in open(f'{tree}/content/books/{b}/records.jsonl')]
C={}
# קישור בפסקה שיש בה גם סגנון או הפניה לא מוצג בקורא הזה (ק-51). הוא נספר בנפרד, ולא נחשב לתקלה.
def piece(a): return a if isinstance(a,str) else ''.join(map(piece,a)) if isinstance(a,list) else '' if a.get('br') else (a.get('label') or a.get('text') or '') if a.get('to') else a.get('text') or ''
def shown(n,a,b):
    off=0
    for v in n['paragraphs']:
        k=len(piece(v))
        if a>=off and b<=off+k: return all(isinstance(x,str) for x in v)
        off+=k+1
    return False
norm=lambda s:re.sub(r'\s+',' ',s or '').strip()
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); o=b.new_page(viewport={'width':390,'height':844}); er=[];g.on('pageerror',lambda e:er.append(str(e)[:100]))
    L=json.load(open(f'{tree}/content/books/{book}/note-links.json'))
    N='''()=>document.querySelector('#printed-notes').innerText.replace(/\\s+/g,' ')'''
    S='''()=>[...document.querySelectorAll('#printed-notes button,#printed-notes strong,#printed-notes em,#printed-notes span,#printed-notes bdi,#printed-notes sup')].map(x=>x.tagName+x.className+x.textContent).join('|')'''
    def op(q,port,r):
        q.goto('about:blank'); q.goto(f'{port}#/{book}?entry={r+1}'); q.locator('#printed-notes summary').wait_for(timeout=30000); q.locator('#printed-notes summary').click(); q.wait_for_timeout(500)
    tot=ok=hid=0;bad=[]; R=rd(book)
    for r in map(int,L):
        op(g,new,r); op(o,old,r)
        if g.evaluate(N)!=o.evaluate(N): bad.append(('text',r+1))
        if g.evaluate(S)!=o.evaluate(S): bad.append(('style',r+1))
        if g.evaluate('document.documentElement.scrollWidth>innerWidth'): bad.append(('overflow',r+1))
        want=[u for n,x in sorted(L[str(r)].items(),key=lambda q:int(q[0])) for a,c,u in x if shown(R[r]['notes'][int(n)],a,c)]; hid+=sum(map(len,L[str(r)].values()))-len(want)
        got=g.evaluate("[...document.querySelectorAll('#printed-notes a.chs-link')].map(a=>[a.textContent,a.getAttribute('href').slice(1)])")
        if [x[1] for x in got]!=want: bad.append(('render',r+1,len(want),len(got))); continue
        for k,(t,u) in enumerate(got):
            if k: op(g,new,r)
            tot+=1; g.locator('#printed-notes a.chs-link').nth(k).click()
            tb,e=re.match(r'/([^?]+)\?entry=(\d+)',u).groups(); q=C.setdefault(tb,rd(tb))[int(e)-1]
            try: g.wait_for_function("([u,s])=>decodeURIComponent(location.hash)=='#'+u&&document.body.textContent.replace(/\\s+/g,' ').includes(s)",arg=[u,norm(q.get('pg'))],timeout=15000); ok+=1
            except Exception: bad.append(('target',r+1,t,u))
    print(book,'clicked',tot,'ok',ok,'hidden',hid,'bad',bad[:10],er[:3]); b.close()
