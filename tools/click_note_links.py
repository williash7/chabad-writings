# לחיצה על כל הקישורים שבקובצי note-links.json: python3 click_note_links.py <תיקיית הבנייה> <כתובת בסיס> <ספר> [כל כמה רשומות]
import sys,json,re
from playwright.sync_api import sync_playwright
tree,base,book=sys.argv[1:4]; step=int(sys.argv[4]) if len(sys.argv)>4 else 1
rd=lambda b:[json.loads(l) for l in open(f'{tree}/content/books/{b}/records.jsonl',encoding='utf8') if l.strip()]
rows=rd(book); L=json.load(open(f'{tree}/content/books/{book}/note-links.json')); C={}
norm=lambda s:re.sub(r'\s+',' ',s or '').strip()
nrec=nl=0; bad=[]; err=[]
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:err.append(str(e)[:150]))
    def open_rec(r):
        g.goto('about:blank'); g.goto(f'{base}#/{book}?entry={r+1}')
        g.locator('#page-notes').wait_for(state='attached',timeout=40000)
        g.evaluate("document.querySelector('#page-notes').open=true"); g.locator('#page-notes a.chs-link').first.wait_for(timeout=40000)
    for r in list(L)[::step]:
        r=int(r); want=[(int(n),rows[r]['notes'][int(n)][a:c],u) for n,x in sorted(L[str(r)].items(),key=lambda q:int(q[0])) for a,c,u in x]
        open_rec(r); nrec+=1
        got=g.evaluate("[...document.querySelectorAll('#page-notes a.chs-link')].map(a=>[+a.closest('li').id.split('-').pop(),a.textContent,a.getAttribute('href').replace(/^#/,'')])")
        if [list(x) for x in want]!=got: bad.append(('render',r+1,want,got)); continue
        if g.evaluate('document.documentElement.scrollWidth>innerWidth'): bad.append(('overflow',r+1))
        for k,(n,t,u) in enumerate(want):
            if k: open_rec(r)
            g.locator('#page-notes a.chs-link').nth(k).click(); nl+=1
            tb,e=re.match(r'/([^?]+)\?entry=(\d+)',u).groups(); C.setdefault(tb,rd(tb)); q=C[tb][int(e)-1]
            body=norm(' '.join(map(str,q.get('paras') or [q.get('text') or ''])))
            snip=re.sub(r'[^א-ת]','',re.sub(r'<[^>]+>|⟦[^⟧]*⟧','',body))[:25]
            try:
                g.wait_for_function("([s,u])=>decodeURIComponent(location.hash)=='#'+u&&s.length>3&&(document.querySelector('main')||document.body).textContent.replace(/[^א-ת]/g,'').includes(s)",arg=[snip,u],timeout=20000)
                if norm(q.get('pg')) not in norm(g.evaluate("document.body.textContent")): bad.append(('pg',r+1,n,t,u))
            except Exception as x: bad.append(('target',r+1,n,t,u,snip,g.url))
    b.close()
print(book,'רשומות',nrec,'לחיצות',nl,'תקלות',len(bad),'שגיאות',len(err)); [print(x) for x in bad[:15]]; print(err[:3])
