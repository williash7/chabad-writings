# בדיקת קישורים ללקו״ש, לתו״א, ללקו״ת (ק-37) ולאגרות קודש של הרבי מול שדות הרשומה ביעד (ק-33)
# צורות העמודה סע״א ורע״א נקראות לפי האות האחרונה (ק-43)
# "שם" (ק-45): אחרי שם הפרשה הוא לא משנה דבר; "שם דף,עמודה" צמוד לציטוט לקו״ת מקושר נבדק מול הפרשה של אותו ציטוט
# python3 check_note_pages.py <תיקיית הבנייה> <ספר>
import json,re,sys
tree,book=sys.argv[1:3]; B=f'{tree}/content/books/'
rd=lambda b:[json.loads(l) for l in open(f'{B}{b}/records.jsonl',encoding='utf8') if l.strip()]
G=dict(zip('אבגדהוזחטיכלמנסעפצקרשת',[*range(1,10),*range(10,100,10),100,200,300,400]))
gem=lambda s:sum(G.get(c,0) for c in s)
# שמות מקוצרים בהערות -> השם ברשומה (ק-37), ותיקונים שאומתו מול תוכן היעד: (רשומה מ־1, הערה מ־0) -> היעד (ק-38)
ALIAS={'שהש':'שיר השירים','ואתחנן':'ואתחנו','פ ראה':'ראה','בחוקותי':'בחקותי','חוקת':'חקת','הוספות לויקרא':'ספר ויקרא - הוספות','ברכה':'וזאת הברכה','פינחס':'פנחס','תבוא':'תבא',
 'הוספות לשמות':'ספר שמות - הוספה','הוספות לבמדבר':'ספר במדבר - הוספה','הוספות לשיר השירים':'שיר השירים - הוספות',
 # ק-40: אומתו מול תוכן היעד. בשמע״צ יש שני שמות אפשריים, לפי הדף
 'דרושים לשמעצ':('דרושים לשמ"ע','דרושים לסוכות ושמ"ע'),'דרושים ליוהכפ':'דרושים ליוה"כ','דרושים ליוהכם':'דרושים ליוה"כ',
 'דרושים לחהס':'דרושים לסוכות ושמ"ע','דרושים לחהם':'דרושים לסוכות ושמ"ע','דרושים לחהט':'דרושים לסוכות ושמ"ע'}
FIXED={('hemshech5666',368,2):'/lt?entry=341'}
rows=rd(book); nl=json.load(open(f'{B}{book}/note-links.json',encoding='utf8')); C={}
ok={}; bad=[]
for r,v in nl.items():
    for n,xs in v.items():
        t=rows[int(r)]['notes'][int(n)]
        for a,b,u in xs:
            m=re.match(r'^/(lksy(\d+)|torahor|lt|igscan(\d+))\?entry=(\d+)$',u)
            if not m: continue
            k=m.group(1); C.setdefault(k,rd(k)); q=C[k][int(m.group(4))-1]; s=t[a:b]; why=''
            if k=='torahor':
                f=lambda x:re.sub(r'[\s"״\'׳.]','',x)
                want=f((q.get('sec') or '')+(q.get('pg') or ''))
                got=f(re.sub(r'^\s*תו[״"]א','',s))
                if want!=got: why='הדף ביעד: '+want
                elif re.match(r'[א-ת]',t[b:b+1]): why='הקישור נגמר באמצע מילה'
            elif k=='lt':
                z=re.match(r'לקו[״"]ת\s+(.+?)(?:\s+שם)?\s+([א-ת]{1,4})\s*,\s*(?:(?:סע|רע)[״"]?)?([א-ד])$',s,re.S); p=(q.get('pg') or '').split()
                f=lambda x:re.sub(r'[\s"״\'׳.]','',x)
                y=re.search(r'(שם)\s+([א-ת]{1,4})\s*,\s*(?:(?:סע|רע)[״"]?)?([א-ד])$',s) if not z else None
                if y:
                    pv=[(b0,u0) for a0,b0,u0 in xs if b0<=a and u0.startswith('/lt?')]
                    b0,u0=max(pv) if pv else (0,'')
                    if not pv or not re.fullmatch(r'(?:[\s.,;:()\[\]״"]|ואילך|וראה|גם)*',t[b0:a+y.start()]): why='"שם" בלי ציטוט לקו״ת מקושר צמוד לפניו'
                    elif f(C['lt'][int(u0.split('=')[1])-1].get('sec') or '')!=f(q.get('sec') or ''): why='"שם" מוביל לפרשה אחרת: '+str(q.get('sec'))
                    elif len(p)!=2 or gem(y[2])!=gem(p[0]) or y[3]!=p[1]: why='הדף ביעד: '+str(q.get('pg'))
                    elif re.match(r'[א-ת]',t[b:b+1]): why='הקישור נגמר באמצע מילה'
                    if why: bad.append((int(r)+1,n,s.replace('\n',' ')+' | '+t[b:b+12].replace('\n',' '),u,why))
                    else: ok['lt']=ok.get('lt',0)+1
                    continue
                nm=re.sub(r'["״\'׳.]','',z[1]) if z else ''
                if FIXED.get((book,int(r)+1,int(n)))==u: pass
                elif not z or len(p)!=2 or gem(z[2])!=gem(p[0]) or z[3]!=p[1]: why='הדף ביעד: '+str(q.get('pg'))
                elif f(q.get('sec') or '') not in [f(x) for x in ((lambda a:a if isinstance(a,tuple) else (a,))(ALIAS.get(nm,nm)))]: why='השם ביעד (לבדוק ביד): '+str(q.get('sec'))
                elif z[2] in ('יה','יו'): why='טו וטז לא נכתבים יה ויו. כנראה טעות סריקה, למשל יח'
                elif re.match(r'[א-ת]',t[b:b+1]): why='הקישור נגמר באמצע מילה'
            else:
                w=re.search(r'ח([א-ת]?[״"]?[א-ת])(?=[\s.,:;])(.*)$',s,re.S)
                num=re.search(r'\d+',re.sub(r'\b7(?=\s*\.\s*\d)','',w.group(2))) if w else None
                if not w or gem(w.group(1))!=int(m.group(2) or m.group(3)): why='הכרך לא תואם'
                elif k.startswith('lksy'):
                    if not num: why='אין מספר עמוד בקישור'
                    elif re.match(r'\d',t[b:b+1]): why='מספר העמוד נחתך'
                    elif re.search(r'\s7$',s) and re.match(r'\s*\.\s*\d',t[b:]): why='ה־7 הוא סימן העמוד, והמספר בא אחריו'
                    elif int(num.group())!=int((re.search(r'\d+',q.get('pg') or '') or [0])[0]): why='העמוד ביעד: '+str(q.get('pg'))
                else:
                    p=re.findall(r'[א-ת]{1,4}',re.sub(r'ע[׳\']|ס[״"]ע','',w.group(2)))
                    top=' '.join(map(str,q['paras']))[:40]
                    if not p or p[0] not in re.findall(r'[א-ת]+',top): why='מספר העמוד לא נמצא בראש היעד (לבדוק ביד): '+top
            fam=re.sub(r'\d','',k); ok.setdefault(fam,0)
            if why: bad.append((int(r)+1,n,s.replace('\n',' ')+' | '+t[b:b+12].replace('\n',' '),u,why))
            else: ok[fam]+=1
print('תקינים:',ok); print('## לתיקון',len(bad))
for x in bad: print(*x,sep=' | ')
