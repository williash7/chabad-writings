# עמודים על המסך ברוחב 390 בכרכים מספריית ליובאוויטש: python3 screen_source_pages.py <תיקיית הבנייה> <כתובת האתר, מסתיימת ב-/> <ספרים...>
# חמישה עמודים בכל ספר וכל עמוד שיש בו כוכבית: כל הטקסט מופיע, הקישור למקור נכון, אין גלישה, ולחיצה על כל סימון פותחת את ההערה שלו.
import json,re,sys
from playwright.sync_api import sync_playwright
HE=lambda s:re.sub(r'[^א-ת]','',s)
tot=0;bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for bk in sys.argv[3:]:
        R=[json.loads(l) for l in open(f'{sys.argv[1]}/content/books/{bk}/records.jsonl')]; N=len(R)
        S={0,N//4,N//2,3*N//4,N-1}|{i for i,r in enumerate(R) if any('✱' in x for x in r['paras']) or any(n.startswith('*') for n in r['notes'])}
        g=b.new_page(viewport={'width':390,'height':844}); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:120])); cl=0
        for i in sorted(S):
            r=R[i]; g.goto('about:blank'); g.goto(f'{sys.argv[2]}#/{bk}?entry={i+1}'); g.locator('.chs-body').first.wait_for(timeout=30000); g.wait_for_timeout(150)
            t=HE(g.evaluate("document.body.textContent"))
            for x in r['paras']+r['notes']:
                if HE(re.sub(r'⟦[^⟧]*⟧','',x)) not in t: bad.append((bk,i+1,'text',x[:50]))
            a=g.evaluate("[...document.querySelectorAll('a')].filter(a=>a.textContent.includes('העמוד באתר ספריית')).map(a=>a.href)")
            if a!=[r['sourceLinks'][0][1]]: bad.append((bk,i+1,'src',a))
            if g.evaluate('document.documentElement.scrollWidth>innerWidth'): bad.append((bk,i+1,'overflow'))
            m=g.locator('button.chs-mark'); lab=re.findall(r'⟦([^⟧]*)⟧',' '.join(r['paras']))
            if m.count()!=len(lab): bad.append((bk,i+1,'marks',m.count(),len(lab)))
            for k in range(m.count()):
                m.nth(k).click(); w=[n for n in r['notes'] if n.startswith(lab[k]+')')][0]; cl+=1
                pt=g.locator('.chs-inline-note').first.inner_text()
                if HE(re.sub(r'⟦[^⟧]*⟧','',w)) not in HE(pt): bad.append((bk,i+1,'panel',lab[k],pt[:60]))
        g.goto('about:blank'); g.goto(f'{sys.argv[2]}#/{bk}'); g.wait_for_timeout(1200)
        o=g.evaluate("[...document.querySelectorAll('select')].map(s=>[s.options.length,[...s.options].slice(0,3).map(o=>o.textContent)])")
        secs=len(dict.fromkeys(r['sec'] for r in R)); print(bk,'pages',len(S),'clicks',cl,'err',er[:2],'secs',secs,o); tot+=cl; g.close(); sys.stdout.flush()
    b.close()
print(tot,len(bad)); [print(x) for x in bad[:30]]
