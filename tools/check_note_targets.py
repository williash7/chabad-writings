# בדיקת יעדי הקישורים בהערות: python3 check_note_targets.py <תיקיית הבנייה> <ספר>
# מפרק מחדש כל הפניה (שנה ועמוד), ומשווה את העמוד למספר הדפוס שבראש העמוד ביעד.
# מדפיס: קישור בלי עמוד, מספר שלא תואם, והפניה שאחריה או בסופה יש סימן כרך או מספר נוסף.
import json, re, sys
G, book = sys.argv[1:3]
rd = lambda b: [json.loads(l) for l in open(f'{G}/content/books/{b}/records.jsonl', encoding='utf8') if l.strip()]
V = dict(zip('אבגדהוזחטיכלמנסעפצקרשתךםןףץ', [1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80,90,100,200,300,400,20,40,50,80,90]))
q = lambda s: re.sub(r'["\'׳״]', '', s)
g = lambda s: sum(V[c] for c in q(s)) if q(s) and all(c in V for c in q(s)) else None
W = r'[א-ת"׳״\']+'
cache, rows, ok = {}, rd(book), 0
out = {'בלי עמוד': [], 'מספר לא תואם': [], 'סימן כרך או מספר נוסף': []}
def head(r, p):
    for x in r['paras'][:2]:
        w = re.findall(W, str(x))
        if w and len(str(x)) < 90 and p in (g(w[0]), g(w[-1])): return True
for i, notes in json.load(open(f'{G}/content/books/{book}/note-links.json')).items():
    for j, spans in notes.items():
        n = rows[int(i)]['notes'][int(j)]
        for s, e, u in spans:
            rec = (int(i) + 1, int(j), n[s:e], n[e:e + 14], u); m = re.match(r'/([^?]+)\?entry=(\d+)$', u)
            w = [t for t in re.findall(W, n[s:e]) if t not in ('סה״מ', 'םה״מ')]
            if not m or len(w) < 2: out['בלי עמוד'].append(rec); continue
            if re.search(r'[חה][״"][א-ד]$', n[s:e]) or re.match(r'\s+[א-ת]{2,3}\.', n[e:]): out['סימן כרך או מספר נוסף'].append(rec); continue
            B = cache.setdefault(m[1], None) or rd(m[1]); cache[m[1]] = B; k = int(m[2])
            if 0 < k <= len(B) and head(B[k - 1], g(w[-1])): ok += 1
            else: out['מספר לא תואם'].append(rec)
print('תואמים:', ok)
for k, v in out.items():
    print('##', k, len(v))
    for r in v: print(*r, sep=' | ')
