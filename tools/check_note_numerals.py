# מספרי עמוד שהאותיות שלהם אינן בסדר יורד (למשל שבז): python3 check_note_numerals.py <תיקיית הבנייה> <ספר>
import json, re, sys
G, book = sys.argv[1:3]
V = dict(zip('אבגדהוזחטיכלמנסעפצקרשתךםןףץ', [1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80,90,100,200,300,400,20,40,50,80,90]))
q = lambda s: re.sub(r'["\'׳״]', '', s)
d = f'{G}/content/books/{book}/'
rows = [json.loads(l) for l in open(d + 'records.jsonl', encoding='utf8') if l.strip()]
rank = lambda v: 0 if v >= 100 else 1 if v >= 10 else 2
bad = n = 0
for i, notes in json.load(open(d + 'note-links.json')).items():
    for j, spans in notes.items():
        t = rows[int(i)]['notes'][int(j)]
        for s, e, u in spans:
            n += 1; w = q(re.findall(r'[א-ת"׳״\']+', t[s:e])[-1]); v = [V[c] for c in w]
            hund, rest = [x for x in v if x >= 100], [x for x in v if x < 100]
            r = [rank(x) for x in rest]
            ok = hund == sorted(hund, reverse=True) and len(set(r)) == len(r) and (r == sorted(r)) and not any(rank(x) for x in v[:len(hund)])
            if not ok and rest not in ([9, 6], [9, 7]): bad += 1; print(int(i) + 1, j, '|', t[max(0, s - 20):e + 14].replace('\n', ' '), '|', t[s:e], '|', sum(v), '|', u)
print('נבדקו', n, 'חשודים', bad)
