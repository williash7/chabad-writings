# בדיקת קובץ note-links.json: python3 check_note_links.py <תיקיית הבנייה> <ספר>
# מדפיס גם קישורים שמתחילים בפיסוק, ב"ואילך", ב"וש״נ" או ב"וראה" (ק-45).
# מדפיס קישורים כפולים, קישורים שבהם סימן העמוד או הכרך נקרא כמספר עמוד, וקישורים לספר בלבד.
import json, re, sys
root, book = sys.argv[1:3]
d = f'{root}/content/books/{book}/'
links = json.load(open(d + 'note-links.json'))
rows = [json.loads(l) for l in open(d + 'records.jsonl') if l.strip()]
seen, out = set(), {'כפול': [], 'סימן עמוד נקרא כמספר': [], 'כרך נקרא כעמוד': [], 'לספר בלבד': [], 'הקישור מתחיל לפני ההפניה': []}
for i, notes in links.items():
    for j, spans in notes.items():
        n = rows[int(i)]['notes'][int(j)]
        for s, e, u in spans:
            rec = (int(i) + 1, int(j), n[s:e], u, n[e:e + 14])
            if (i, j, e) in seen: out['כפול'].append(rec); continue
            seen.add((i, j, e))
            if re.search(r"(?:ע['׳]|ס[״\"]ע)$", n[s:e]): out['סימן עמוד נקרא כמספר'].append(rec)
            elif re.search(r'ח״[א-ד]$', n[s:e]): out['כרך נקרא כעמוד'].append(rec)
            if re.match(r'[\s.,;:)\]]|ואילך|וש״נ|וראה', n[s:e]): out['הקישור מתחיל לפני ההפניה'].append(rec)
            if '?' not in u and u.count('/') == 1: out['לספר בלבד'].append(rec)
print('קישורים שונים:', len(seen))
for k, v in out.items():
    print('##', k, len(v))
    for r in v: print(*r, sep=' | ')
