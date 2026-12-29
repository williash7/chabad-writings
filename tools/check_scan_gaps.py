# עמודי דפוס שחסרים בסריקה: python3 check_scan_gaps.py <תיקיית הבנייה> <ספר> [דף סריקה ראשון] [דף אחרון]
# קורא את מספר העמוד (באותיות) משורת הכותרת של כל דף, ומדפיס כל מקום שבו ההפרש בין מספר הדפוס לדף הסריקה משתנה לאורך שלושה דפים ומעלה.
# אלה רמזים, כי הכותרת הסרוקה לפעמים משובשת: צריך לקרוא את הכותרות של שני הדפים הסמוכים.
import json,re,sys,itertools,collections
V=dict(zip('אבגדהוזחטיכלמנסעפצקרשת',[*range(1,11),*range(20,100,10),100,200,300,400])); V.update({'ך':20,'ם':40,'ן':50})
R={r['scanPage']:r for r in map(json.loads,open(f'{sys.argv[1]}/content/books/{sys.argv[2]}/records.jsonl',encoding='utf8'))}
a=int(sys.argv[3]) if len(sys.argv)>3 else min(R); z=int(sys.argv[4]) if len(sys.argv)>4 else max(R)
C={}
for p in range(a,z+1):
    if p in R and R[p]['paras']: C[p]={sum(V.get(c,0) for c in t)-p for t in (re.sub('[^א-ת]','',t) for t in R[p]['paras'][0].split()) if 0<len(t)<=4}
T=collections.Counter(o for s in C.values() for o in s); m=T.most_common(1)[0][0]; ok={o for o,n in T.items() if n>=4 and abs(o-m)<=12 or n>=20 and abs(o-m)<=60} # רק הפרשים קרובים לנפוץ ביותר (עד 60: בכרך ז׳ חסרים 16 ברצף)
prev=None
for p in sorted(C):
    for o in sorted(C[p]&ok):
        run=[q for q in range(p,p+6) if o in C.get(q,())]
        if len(run)>=3 and o!=prev and (prev is None or prev not in C[p]):
            if prev is not None: print(f'דף סריקה {p}: ההפרש השתנה מ־{prev} ל־{o} ({o-prev:+d}) | לפניו: {R.get(p-1,{}).get("paras",["-"])[0][:45]} | כאן: {R[p]["paras"][0][:45]}')
            prev=o; break
