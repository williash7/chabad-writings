from playwright.sync_api import sync_playwright
Q=['ברוריא','אנהרדעי','משובש','הצגת','הערה','הסריקה','5730','157','18','style','ocr','נחשון ונתנאל','מאלמים אלומים','לקו״ת ויקרא','שאז','להתמסר','דירה בתחתונים','ואהבת לרעך כמוך','18א','1960','זחזח','א','ל"ג בעומר','ופרצת','קוצו של יוד']
GET='''()=>{const m=document.querySelector('main');return m.innerText}'''
with sync_playwright() as p:
    b=p.chromium.launch(); er=[]
    P={}
    for n,port in(('L',8098),('N',8101)):
        g=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e,n=n:er.append((n,str(e)[:100]))); g.goto(f'http://127.0.0.1:{port}/#/'); g.locator('.chs-book').first.wait_for(); P[n]=g
    import re
    for q in Q:
        o={}
        for n,g in P.items():
            box=g.locator('input[type=search]').nth(1); box.fill(q); g.get_by_role('button',name='חיפוש',exact=True).click()
            last=None
            for i in range(60):
                g.wait_for_timeout(300); t=g.evaluate(GET); m=re.search(r'(?:([\d,]+) תוצאות.*|לא נמצא.*|לא ניתן.*|.*שגיאה.*)',t); c=(m and m[0][:60])
                if t==last and c and i>2: break
                last=t
            o[n]=c
            if q in('ברוריא','נחשון ונתנאל'): g.screenshot(path=f'shots/q_{Q.index(q)}_{n}.png'); 
        print(q,o,flush=True)
    print(er)
