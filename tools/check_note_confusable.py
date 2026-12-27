# קישורים שמספר העמוד שלהם כנראה נקרא לא נכון בסריקה: python3 check_note_confusable.py <תיקיית הבנייה> <ספר>
# 1. משווה את תוכן העמוד שבו ההערה לעמוד ביעד, ולעמודים שמתקבלים מהחלפת אות דומה (ב/כ/נ, ה/ח/ת, ד/ר ועוד).
#    מדפיס מקום שבו עמוד אחר מתאים הרבה יותר. זה רמז בלבד: צריך לקרוא את שני העמודים ולהחליט.
# 2. בכרך של כמה שנים: יעד שנמצא בחלק של שנה אחרת. גם זה רמז בלבד.
import collections, json, math, re, sys
G, book = sys.argv[1:3]
rd = lambda b: [json.loads(l) for l in open(f'{G}/content/books/{b}/records.jsonl', encoding='utf8') if l.strip()]
V = dict(zip('אבגדהוזחטיכלמנסעפצקרשת', [1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80,90,100,200,300,400]))
q = lambda s: re.sub(r'["\'׳״]', '', s)
W = r'[א-ת"׳״\']+'
LIKE = ['בכנ', 'החת', 'דר', 'וזנ', 'סמ', 'יו', 'גנ', 'עצ', 'טמ', 'לכ']
text = lambda r: ' '.join(map(str, r['paras']))
count = lambda r: collections.Counter(q(w) for w in re.findall(W, text(r)) if len(q(w)) > 2)
norm = lambda d: math.sqrt(sum(v * v for v in d.values())) or 1
src, T = rd(book), {}
def load(b):
    if b not in T:
        R = rd(b); t = [count(r) for r in R]; df = collections.Counter(w for c in t for w in c); N = len(R)
        T[b] = R, [{w: (1 + math.log(n)) * math.log(N / df[w]) for w, n in c.items() if df[w] < N * .3} for c in t], df, N
    return T[b]
def sim(b, i, k):
    _, vec, df, N = load(b)
    s = {w: (1 + math.log(n)) * math.log(N / df[w]) for w, n in count(src[i]).items() if w in df and df[w] < N * .3}
    return max([sum(v * d.get(w, 0) for w, v in s.items()) / norm(s) / norm(d) for d in vec[k - 1:k + 1]] or [0])
like, years = [], []
for i, notes in json.load(open(f'{G}/content/books/{book}/note-links.json')).items():
    for j, spans in notes.items():
        for s, e, u in spans:
            m = re.match(r'/([^?]+)\?entry=(\d+)$', u)
            if not m: continue
            b, k, t = m[1], int(m[2]), src[int(i)]['notes'][int(j)][s:e]
            w = [q(x) for x in re.findall(W, t)]; p = w[-1]
            if len(w) < 2 or any(c not in V for c in p): continue
            R, _, _, N = load(b); here = sim(b, int(i), k); best = (0, '', 0)
            for x, ch in enumerate(p):
                for c in {c for g in LIKE if ch in g for c in g if c != ch}:
                    k2 = k + V[c] - V[ch]
                    if abs(k2 - k) > 2 and 0 < k2 <= N: best = max(best, (sim(b, int(i), k2), p[:x] + c + p[x + 1:], k2))
            if best[0] > max(1.6 * here, here + .05): like.append((best[0] - here, int(i) + 1, int(j), t, u, round(here, 2), f'{best[1]} entry={best[2]}', round(best[0], 2)))
            y, sec = next(x for x in w if x not in ('סהמ', 'םהמ')), q(str(R[k - 1].get('sec', '')))
            if '-' in b and sec.startswith('ספר המאמרים') and y not in sec: years.append((int(i) + 1, int(j), t, u, sec))
print('## עמוד אחר מתאים יותר', len(like))
for r in sorted(like, reverse=True): print(*r[1:], sep=' | ')
print('## חלק של שנה אחרת', len(years))
for r in years: print(*r, sep=' | ')
