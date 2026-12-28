# קישורים בחלוניות ההערות של הרשימות (ReshimosClassic): python3 click_reshimos_links.py <תיקיית הבנייה> <כתובת חדשה> <כתובת להשוואה> <לחיצה על כל כמה קישורים> <ספר>
# פותח כל חלונית בכל רשומה שיש לה קישורים, ומשווה אותה לקישורים של ההערה שמספרה כתוב בחלונית (ק-52).
import json,re,sys
from playwright.sync_api import sync_playwright
tree,new,old,step,book=sys.argv[1:6]; step=int(step)
rd=lambda b:[json.loads(l) for l in open(f'{tree}/content/books/{b}/records.jsonl') if l.strip()]
R=rd(book); L=json.load(open(f'{tree}/content/books/{book}/note-links.json')); C={}; bad=[]; miss=[]; er=[]; nopop=[]; shown=panels=clicked=seq=0
norm=lambda s:re.sub(r'\s+',' ',s or '').strip()
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); o=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:er.append(str(e)[:120]))
    def op(q,port,r):
        with q.expect_response(lambda x:'note-links' in x.url,timeout=15000) if port==new else __import__('contextlib').nullcontext():
            q.goto('about:blank'); q.goto(f'{port}#/{book}?entry={r+1}')
        q.locator('[data-reshimos-page] section').first.wait_for(state='attached',timeout=30000); q.wait_for_timeout(150)
    OPEN='''s=>{const m=[...document.querySelectorAll('[data-reshimos-page] button.chs-mark')].filter(x=>!x.closest('.chs-panel'));const x=m[s];if(!x)return null;x.click();const p=document.querySelector('[data-reshimos-page] .chs-panel');if(!p)return null;
      const l=[...p.querySelectorAll('a.chs-link')].filter(a=>/entry=/.test(a.getAttribute('href'))).map(a=>[a.textContent,a.getAttribute('href').replace(/^#/,'')]);const c=p.cloneNode(true);c.querySelectorAll('a.chs-link').forEach(a=>{if(/entry=/.test(a.getAttribute('href')))a.replaceWith(...a.childNodes)});c.removeAttribute('data-linked');c.normalize();const over=document.documentElement.scrollWidth>innerWidth;const t=p.textContent;x.click();return {t,l,h:c.outerHTML,over}}'''
    for r in map(int,L):
        op(g,new,r); op(o,old,r); notes=R[r]['notes']; left={n:[[notes[int(n)][a:c],u] for a,c,u in x] for n,x in L[str(r)].items()}; seen=set()
        for v in R[r]['popups']:
            s=v['slot']; a=g.evaluate(OPEN,s); z=o.evaluate(OPEN,s)
            if not a or not z: bad.append(('nopanel',r+1,s,bool(a),bool(z))); continue
            panels+=1
            if a['h']!=z['h']: bad.append(('html',r+1,s))
            if a['over'] and not z['over']: bad.append(('overflow',r+1,s))
            m=re.match(r'\s*הערה\s*(\d+)',a['t']); num=m and m[1]
            body=lambda n:re.sub(r'\D','',''); sq=lambda t:re.sub(r'\s+','',t)
            own=[n for n in left if sq(re.sub(r'^\s*\d+\.\s*','',notes[int(n)])) in sq(a['t'])]
            want=[x for n in own for x in left[n]]; seen|=set(own); shown+=len(a['l'])
            if a['l']!=want: (miss if all(x in want for x in a['l']) else bad).append(('links',r+1,s,num,[x for x in want if x not in a['l']][:2],[x for x in a['l'] if x not in want][:2]))
            for k,(t,u) in enumerate(a['l']):
                seq+=1
                if seq%step: continue
                op(g,new,r); g.locator('[data-reshimos-page] button.chs-mark').nth(s).click(); g.locator('.chs-panel a.chs-link[href*="entry="]').nth(k).click(); clicked+=1
                tb,e=re.match(r'/([^?]+)\?entry=(\d+)',u).groups(); q=C.setdefault(tb,rd(tb))[int(e)-1]
                try: g.wait_for_function("([u,s])=>decodeURIComponent(location.hash)=='#'+u&&document.body.textContent.replace(/\\s+/g,' ').includes(s)",arg=[u,norm(q.get('pg'))],timeout=15000)
                except Exception: bad.append(('target',r+1,t,u))
                op(g,new,r)
        for n in left:
            if n not in seen: nopop.append((r+1,int(n),len(left[n])))
    b.close()
print(book,'רשומות',len(L),'חלוניות',panels,'קישורים בקובץ',sum(len(x) for v in L.values() for x in v.values()),'מוצגים',shown,'לחיצות',clicked)
print('תקלות',len(bad),*bad[:25],sep='\n '); print('חסרים בחלונית',len(miss),*miss[:15],sep='\n '); print('הערות בלי חלונית תואמת',len(nopop),sum(x[2] for x in nopop),nopop[:15]); print(er[:3])
