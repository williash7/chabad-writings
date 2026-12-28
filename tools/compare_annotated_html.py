# השוואה מלאה של כל הרשומות בספרי annotated (tm1–tm52) בין שתי גרסאות, ולחיצה על מדגם מהקישורים (ק-52):
# python3 compare_annotated_html.py <תיקיית הבנייה> <כתובת חדשה> <כתובת להשוואה> <לחיצה על כל כמה קישורים, 0 = בלי> <ספרים...>
# פותח את כל ההערות, מסיר את עטיפת הקישורים, ומשווה את ה-HTML של הדף כולו.
# כל קישור שבקובץ אמור להופיע פעם אחת, בהערה שלו ועם הטקסט שלו. מה שלא הופיע נרשם ב"חסרים".
import json,re,sys
from playwright.sync_api import sync_playwright
tree,new,old,step,*books=sys.argv[1:]; step=int(step)
rd=lambda b:[json.loads(l) for l in open(f'{tree}/content/books/{b}/records.jsonl') if l.strip()]
def piece(a): return a if isinstance(a,str) else ''.join(map(piece,a)) if isinstance(a,list) else '' if a.get('br') else (a.get('label') or a.get('text') or '') if a.get('to') else a.get('text') or ''
flat=lambda n:'\n'.join(map(piece,n.get('paragraphs') or []))
norm=lambda s:re.sub(r'\s+',' ',s or '').strip()
HTML='''()=>{const c=document.querySelector('main,#root').cloneNode(true);c.querySelectorAll('#printed-notes a.chs-link,.printed-page-notes a.chs-link').forEach(a=>a.replaceWith(...a.childNodes));c.normalize();return c.innerHTML}'''
LINKS='''()=>[...document.querySelectorAll('#printed-notes a.chs-link,.printed-page-notes a.chs-link')].map(a=>[a.closest('li').dataset.noteOrigin||a.closest('li').id,a.textContent,a.getAttribute('href').replace(/^#/,'')])'''
C={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for book in books:
        R=rd(book); L=json.load(open(f'{tree}/content/books/{book}/note-links.json')); er=[]; bad=[]; miss=[]; shown=clicked=0; seq=0
        g=b.new_page(viewport={'width':390,'height':844}); o=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:er.append(str(e)[:120]))
        def op(q,port,r,n):
            q.goto('about:blank'); q.goto(f'{port}#/{book}?entry={r+1}'); q.locator('article.printed-reading').first.wait_for(timeout=40000)
            if R[r]['notes']:
                q.locator('#printed-notes summary,.printed-page-notes summary').first.click()
                if n:
                    try: q.wait_for_function('document.querySelector("#printed-notes a.chs-link,.printed-page-notes a.chs-link")',timeout=8000)
                    except Exception: pass
            q.wait_for_timeout(60 if n else 250)
        for r in range(len(R)):
            want=[[R[r]['notes'][int(n)]['id'],flat(R[r]['notes'][int(n)])[a:c],u,int(n)] for n,x in L.get(str(r),{}).items() for a,c,u in x]
            op(g,new,r,len(want)); op(o,old,r,0)
            if g.evaluate(HTML)!=o.evaluate(HTML): bad.append(('html',r+1))
            if g.evaluate('document.documentElement.scrollWidth>innerWidth'): bad.append(('overflow',r+1))
            got=g.evaluate(LINKS); rest=[list(x) for x in got]; shown+=len(got)
            for w in want:
                if w[:3] in rest: rest.remove(w[:3])
                else: miss.append((r+1,w[3],w[1],w[2]))
            if rest: bad.append(('extra',r+1,rest[:3]))
            for k,(_,t,u) in enumerate(got):
                seq+=1
                if not step or seq%step: continue
                op(g,new,r,1); g.locator('#printed-notes a.chs-link,.printed-page-notes a.chs-link').nth(k).click(); clicked+=1
                tb,e=re.match(r'/([^?]+)\?entry=(\d+)',u).groups(); q=C.setdefault(tb,rd(tb))[int(e)-1]
                try: g.wait_for_function("([u,s])=>decodeURIComponent(location.hash)=='#'+u&&document.body.textContent.replace(/\\s+/g,' ').includes(s)",arg=[u,norm(q.get('pg'))],timeout=15000)
                except Exception: bad.append(('target',r+1,t,u))
        print(book,'רשומות',len(R),'קישורים',sum(len(x) for v in L.values() for x in v.values()),'מוצגים',shown,'חסרים',len(miss),miss[:12],'לחיצות',clicked,'תקלות',len(bad),bad[:8],er[:2],flush=True); g.close(); o.close()
    b.close()
