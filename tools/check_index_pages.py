# עמודים שחסרים במפתחות שבסוף הכרך: python3 check_index_pages.py <תיקיית הבנייה> <ספר>
# check_scan_gaps.py דורש שלושה דפים שבהם ההפרש זהה, ולכן הוא לא מוצא חוסר בתוך מפתח קצר.
# כאן מודפסים לכל דף במפתחות כל ההפרשים האפשריים בין מספר הדפוס לדף הסריקה. מקום שבו ההפרש הנפוץ משתנה צריך לבדוק בתמונה.
import json,re,sys
V=dict(zip('אבגדהוזחטיכלמנסעפצקרשת',[*range(1,11),*range(20,100,10),100,200,300,400])); V.update({'ך':20,'ם':40,'ן':50})
for r in map(json.loads,open(f'{sys.argv[1]}/content/books/{sys.argv[2]}/records.jsonl',encoding='utf8')):
    if 'מפתח' not in r['sec'] or not r['paras']: continue
    W=re.sub('[()]',' ',' '.join(r['paras'][:2])[:90]).split()+r['paras'][-1].split()[-3:]
    W=[w for w in (re.sub('[^א-ת]','',w) for w in W) if 1<len(w)<=4]
    c=sorted({o for o in (sum(V.get(x,0) for x in w)-r['scanPage'] for w in W) if abs(o)<75})
    print(r['scanPage'],r['sec'],c,'|',r['paras'][0][:45],'|','חסר מסומן' if 'חסר' in r['edition'] else '')
