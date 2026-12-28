# generator for a book note-links.json: python3 tools/gen_note_links.py <records.jsonl> <refmap-build.json> <years.json> <out.json>
import json,re,sys
V={'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400}
HV=[('ת',400),('ש',300),('ר',200),('ק',100),('צ',90),('פ',80),('ע',70),('ס',60),('נ',50),('מ',40),('ל',30),('כ',20),('י',10),('ט',9),('ח',8),('ז',7),('ו',6),('ה',5),('ד',4),('ג',3),('ב',2),('א',1)]
def strip_q(s): return re.sub(r'["\'׳״]','',s)
FINAL=set('םןףץך')
# תיקוני OCR מאומתים של אותיות מספר (כ״ף שנקראה בי״ת)
FIX={'קבג':'קכג','קבב':'קכב'}
# כתיבים רגילים שאינם בסדר יורד
ALLOW=set(['עדר','ערה','טו','טז'])
def gem(s):
    t=strip_q(s)
    if t in FIX: t=FIX[t]
    if t in ('יה','יו'): return None
    if any(c in FINAL for c in t): return None
    if not t or any(c not in V for c in t): return None
    vals=[V[c] for c in t]
    if t not in ALLOW and any(a<b for a,b in zip(vals,vals[1:])): return None
    n=sum(vals); return n if 0<n<1000 else None
def to_h(num,quotes=True):
    out=''
    for ch,val in HV:
        while num>=val: out+=ch; num-=val
    if not quotes or len(out)<2: return out
    return out[:-1]+'״'+out[-1]
M=json.load(open(sys.argv[2]))
COMPACT=not any('printPageToUnit' in (m or {}) for m in (M.get('books') or {}).values())
def _pages(e):
    if not COMPACT: return {int(k):v for k,v in (e.get('printPageToUnit') or {}).items()}
    miss=set(e.get('m') or [])
    out={int(k):v for k,v in (e.get('d') or {}).items()}
    lo,hi,off=e.get('lo'),e.get('hi'),e.get('o')
    if lo is not None and hi is not None:
        for pg in range(int(lo),int(hi)+1):
            if pg not in out and pg not in miss: out[pg]=pg+int(off or 0)
    # השלמת חורים: עמוד שאינו בטבלה מקבל את ההיסט אם שני העמודים הממופים הסמוכים מסכימים עליו
    ks=sorted(out)
    for pg in range(int(lo or 0),int(hi or -1)+1):
        if pg in out or pg in miss: continue
        low=[k for k in ks if k<pg]; high=[k for k in ks if k>pg]
        if not low or not high: continue
        dl=out[low[-1]]-low[-1]; dh=out[high[0]]-high[0]
        if dl==dh: out[pg]=pg+dl
    return out
MBOOKS=M.get('books') if not COMPACT else M.get('books')
BOOKS=MBOOKS
years={k:[b for b in v if not b.startswith('rayatzsichos')] for k,v in json.load(open(sys.argv[3])).items()}
years={k:v for k,v in years.items() if v}
# page -> unit via uploader's per-book table (offset + deviations, exact)
PAGE={b:_pages(m) for b,m in BOOKS.items()}
def unit(b,p): return PAGE.get(b,{}).get(p)
def norm_map(raw):
    raw=re.sub(r"(?<=[א-ת])'(?=\s|\d|$)", '׳', raw)
    out=[];idx=[];i=0;n=len(raw)
    while i<n:
        c=raw[i]
        if c in '\u200e\u200f': i+=1; continue
        if c in 'yY' and i>0 and raw[i-1] in ' \t([' and (i+1<n and (raw[i+1].isspace() or raw[i+1].isdigit() or '\u05d0'<=raw[i+1]<='\u05ea')):
            j=i+1
            while j<n and raw[j] in ' \t': j+=1
            run=0
            while j+run<n and '\u05d0'<=raw[j+run]<='\u05ea': run+=1
            if j<n and (raw[j].isdigit() or run>=2):
                for ch in 'ע׳': out.append(ch); idx.append(i)
            i+=1; continue
        if raw.startswith('םה״מ',i) or raw.startswith('םה"מ',i):
            for ch in 'סה״מ': out.append(ch); idx.append(i)
            i+=4; continue
        if c.isspace():
            j=i
            while j<n and raw[j].isspace(): j+=1
            out.append(' '); idx.append(i); i=j; continue
        out.append(c); idx.append(i); i+=1
    return ''.join(out),idx
YEAR=r'([א-ת][א-ת"׳״\']{1,6})'
PAGE_R=r'(\d{1,4}|[א-ת][א-ת"׳״\']{0,4})'
MARK=re.compile(r'(?:סה״מ|ספר המאמרים(?:\s+ל[א-ת]{1,4})?)\s*'+YEAR+r'(?:\s+(?:ע׳|עמ׳|עמוד|ס״ע|ס"ע)\s*\.?\s*'+PAGE_R+r')?')
CONT=re.compile(r'[\s.,;:)\]]{1,4}(?:(?:ואילך|וש״נ)[\s.,;:)\]]{1,4})*'+YEAR+r'(?:\s+(?:ע׳|עמ׳|עמוד|ס״ע|ס"ע)\s*\.?\s*|\s+)'+PAGE_R)
STOP=set(['ואילך','שם','עוד','גם','ראה','ועוד','וכן'])
def single_letter_then_number(tok, s, pos):
    if len(strip_q(tok))!=1: return False
    m2=re.match(r'\s+([א-ת][א-ת"׳״\']{1,5})', s[pos:] or '')
    if not m2: return False
    w=m2.group(1)
    return w not in STOP and gem(w) is not None
# תיקונים מפורשים שאומתו מול תוכן העמוד ביעד. (רשומה 0-based, הערה, אסימון) -> (ספר, יחידה) או None לבלי קישור
OVERRIDE={(493,1,'קבב'):('rayatz568283',119),   # ק-29: הטבלה חסרה את העמוד, ההיסט רציף
          (677,1,'קבג'):('rashab5677',123),      # ק-29: כ״ף שנקראה בי״ת
          (537,6,'קב'):('rashab5670',150),       # ק-30
          (162,13,'רב'):('rashab5646-5650',256), # ק-30
          (96,3,'יה'):('rashab5655-5656',18),    # ק-30
          (396,2,'כה'):('rashab5652-5653',28),   # ק-30
          (254,7,'קצה'):('rashab5679',198),      # ק-30
          (486,11,'קצה'):('rashab5678',204),     # ק-30
          (266,7,'קיב'):None}                    # ק-30: העמוד שייך לתער״ב, בלי קישור
def override(ri,ni,tok):
    k=(ri,ni,strip_q(tok or ''))
    return (True,OVERRIDE[k]) if k in OVERRIDE else (False,None)
def resolve(year,page):
    ys=years.get(strip_q(year))
    if not ys or not page: return None
    hits=[(b,unit(b,page)) for b in ys]; hits=[(b,u) for b,u in hits if u]
    if len(hits)==1: return hits[0]
    return None

# ---- תורה אור: פירוש + עמוד,עמודה -> יחידה (המיפוי נבנה מהספר עצמו) ----
import os
def _load_book(book):
    path=os.path.join('content','books',book,'records.jsonl')
    if not os.path.exists(path): return None
    return [json.loads(l) for l in open(path,encoding='utf8') if l.strip()]
def _pg_parts(pg):
    m=re.match(r'^\s*([א-ת]{1,4})\s*[,.]\s*([א-ד])\s*$', pg or '')
    if not m: return None
    return (gem(m.group(1)), m.group(2))
def build_folio_index(book):
    rows_= _load_book(book)
    if not rows_: return {}
    idx={}
    for i,r in enumerate(rows_):
        parts=_pg_parts(r.get('pg'))
        if not parts or not parts[0]: continue
        idx[(strip_q(r.get('sec') or ''), parts[0], parts[1])]=i+1
    return idx
TO_IDX=build_folio_index('torahor')
TO_PARSHA=sorted({k[0] for k in TO_IDX}, key=len, reverse=True)
TO_RE2=re.compile(r'תו[״"]א\s+(' + '|'.join(re.escape(x) for x in TO_PARSHA) + r')\s+([א-ת]{1,4})\s*,\s*([א-ד])(?![א-ת])') if TO_PARSHA else None


# ---- לקוטי שיחות: כרך + עמוד -> יחידה (המיפוי נבנה מהספר עצמו, pg="עמוד N") ----
def build_page_index(book):
    rows_=_load_book(book)
    if not rows_: return {}
    out={}
    for i,r in enumerate(rows_):
        m=re.match(r'^\s*עמוד\s*(\d{1,4})\s*$', r.get('pg') or '')
        if m: out[int(m.group(1))]=i+1
    return out
LSY={n:build_page_index('lksy%d'%n) for n in range(2,40)}
LSY={k:v for k,v in LSY.items() if v}
LKS_RE=re.compile(r'לקו[״"]ש\s+ח((?:[יכל]|ט)?[״"][א-ל])\s*[.,]?\s*(?:(?:ס[״"]ע|ע[׳\']|[yY]|7(?=\s*\.\s*\d))\s*[.,]?\s*)?(\d{1,4})(?!\d|\s*\.\d)')


# ---- אגרות קודש: "אגרות־קודש ... אדמו״ר זי״ע ח״<כרך> <עמוד>" -> igscan<NN>, רק אם המספר מופיע בכותרת העמוד ----
def _tokens(txt):
    return [strip_q(t) for t in re.findall(r'[א-ת]{1,5}', str(txt or ''))]
def build_head_index(book):
    rows_=_load_book(book)
    if not rows_: return {}
    idx={}
    for i,r in enumerate(rows_):
        paras=r.get('paras') or []
        head=' '.join(str(x) for x in paras[:1])
        toks=_tokens(head)
        for t in toks:
            idx.setdefault(t,[]).append(i+1)
        if toks: idx.setdefault('^'+toks[0],[]).append(i+1)
        if toks: idx.setdefault('$'+toks[-1],[]).append(i+1)
    return idx
IGS={n:build_head_index('igscan%02d'%n) for n in range(3,33)}
IGS={k:v for k,v in IGS.items() if v}
AGK_RE2=re.compile(r'אדמו[״"]ר\s+זי[״"]ע\s+ב?(?:אגרות[־\- ]?קודש|אג[״"]ק)\s+ח([יכלט]?[״"][א-ת])\s*(?:ע[׳\']|[yY]|7)?\s*\.?\s*([א-ת]{1,4}|\d{1,3})(?![א-ת])')
AGK_RE=re.compile(r'(?:אגרות[־\- ]?קודש|אג[״"]ק)\s+(?:כ״ק\s+)?אדמו[״"]ר\s+זי[״"]ע\s+ח([יכלט]?[״"][א-ת])\s*(?:ע[׳\']|[yY]|7)?\s*\.?\s*([א-ת]{1,4}|\d{1,3})(?![א-ת])')


# ---- לקוטי תורה: פירוש + עמוד,עמודה (pg בפורמט "א א") -> יחידה ----
def _pg_parts_space(pg):
    m=re.match(r'^\s*([א-ת]{1,4})\s+([א-ד])\s*$', pg or '')
    return (gem(m.group(1)), m.group(2)) if m else None
def build_lt_index():
    rows_=_load_book('lt')
    if not rows_: return {}, []
    idx={}
    for i,r in enumerate(rows_):
        parts=_pg_parts_space(r.get('pg'))
        if not parts or not parts[0]: continue
        idx.setdefault((strip_q(r.get('sec') or ''), parts[0], parts[1]), []).append(i+1)
    secs=sorted({k[0] for k in idx}, key=len, reverse=True)
    return idx, secs
LT_FIX={(367,2):('יה',341),(298,1):('שמע״צ',1007),(707,7):('ברכה ק,סע״ב',1089)}   # ק-37: "במדבר יה,ג" הוא דף יח (ט״ו נכתב טו); הדף מוכח מהתוכן
# ק-40: רשומה 299 הערה 1 — "דרושים לשמע״צ פא,א" מוצמד לדרושים לסוכות ושמ״ע (/lt?entry=1007)
# ההצמדה חלה רק על הציטוט שמכיל את המחרוזת, לא על כל ההערה
LT_IDX, LT_SECS = build_lt_index()
LT_ALIAS=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'lt-aliases.json'),encoding='utf8'))
LT_NAMES=sorted(set(list(LT_ALIAS)+LT_SECS), key=len, reverse=True)
# ק-41: צורות עמודה — „סע״ב” (סוף עמוד ב) ו„רע״א” (ראש עמוד א) נקראות כאות העמודה בלבד.
# כשבעמודה יש יותר מרשומה אחת הקישור לא נוצר (אין ניחוש בין שתי רשומות)
LT_RE=re.compile(r'לקו[״"]ת\s+(' + '|'.join(re.escape(x) for x in LT_NAMES) + r')(?:\s+שם)?\s+([א-ת]{1,4})\s*,\s*([א-ד]|סע[״"]?[א-ד]|רע[״"]?[א-ד])(?![א-ת])') if LT_SECS else None
# ק-44 כלל ב: "שם" צמוד אחרי ציטוט לקו״ת מקושר — אותו מדור; ביניהם רק ואילך/וראה (גם) ופיסוק
SHEM_CONT=re.compile(r'[\s.,;:()\[\]״"]{0,6}(?:(?:ואילך|וראה|גם)[\s.,;:()\[\]״"]{0,6})*(שם)\s+([א-ת]{1,4})\s*,\s*([א-ד]|סע[״"]?[א-ד]|רע[״"]?[א-ד])(?![א-ת])')
def col_of(tok):
    t=strip_q(tok)
    if len(t)==3 and t.startswith('סע'): return t[-1],'last'
    if len(t)==3 and t.startswith('רע'): return t[-1],'first'
    return t,None

# ספרים שסוג הקורא שלהם annotated שומרים הערות כאובייקטים (paragraphs/back).
# הטקסט לחישוב האופסטים = שרשור הקטעים הנראים בכל פסקה, פסקאות מופרדות ב-"\n".
# חובה לשמור על אותה הגדרה ב-src/readers.tsx (AnnotatedReader) — אחרת האופסטים לא נופלים במקום.
def piece_text(a):
    if isinstance(a,str): return a
    if a.get('br'): return ''
    if a.get('to'): return a.get('label') or a.get('text') or ''
    return a.get('text') or ''
def flatten_note(n):
    if isinstance(n,str): return n
    paras=n.get('paragraphs') or []
    out=[]
    for para in paras:
        stack=list(para) if isinstance(para,list) else [para]
        buf=[]
        while stack:
            a=stack.pop(0)
            if isinstance(a,list): stack=a+stack
            else: buf.append(piece_text(a))
        out.append(''.join(buf))
    return '\n'.join(out)
rows=[json.loads(l) for l in open(sys.argv[1]) if l.strip()]
links={}; total=0; cont_hits=0
for ri,row in enumerate(rows):
    for ni,note in enumerate(row.get('notes') or []):
        if not isinstance(note,str): note=flatten_note(note)
        s,idx=norm_map(note); spans=[]
        for m in MARK.finditer(s):
            page=None; hit,ov=override(ri,ni,m.group(2))
            if m.group(2) and not hit:
                tok=m.group(2); prev=s[max(0,m.start(2)-2):m.start(2)]
                if not (prev.endswith('ח״') or prev.endswith('ח"') or strip_q(tok) in ('ע','עמ','עמוד','כרך','ח','סע','יה','יו') or (re.search(r'[״"]',tok) and strip_q(tok).startswith('ח')) or re.match(r'^[א-ת][״"][א-ת]$',tok) or single_letter_then_number(tok, s, m.end())):
                    page=gem(tok)
            r=(ov if hit else (resolve(m.group(1),page) if page else None))
            if r:
                spans.append((idx[m.start()],idx[m.end()-1]+1,('/%s?entry=%d'%(r[0],r[1])) if r[1] else '/%s'%r[0]))
            # bare-year continuations that follow this marker
            pos=m.end()
            while True:
                c=CONT.match(s,pos)
                if not c: break
                p2=None; hit2,ov2=override(ri,ni,c.group(2))
                if c.group(2) and not hit2:
                    tok=c.group(2); prev=s[max(0,c.start(2)-2):c.start(2)]
                    if not (prev.endswith('ח״') or prev.endswith('ח"') or strip_q(tok) in ('ע','עמ','עמוד','כרך','ח','סע','יה','יו') or (re.search(r'[״"]',tok) and strip_q(tok).startswith('ח')) or re.match(r'^[א-ת][״"][א-ת]$',tok) or single_letter_then_number(tok, s, c.end())):
                        p2=gem(tok)
                r2=(ov2 if hit2 else (resolve(c.group(1),p2) if p2 else None))
                if r2:
                    spans.append((idx[c.start(1)],idx[c.end()-1]+1,('/%s?entry=%d'%(r2[0],r2[1])) if r2[1] else '/%s'%r2[0]))
                    cont_hits+=1
                pos=c.end()
        if LT_RE:
            for t in LT_RE.finditer(s):
                fix=LT_FIX.get((ri,ni))
                if fix and fix[0] in t.group(0):
                    spans.append((idx[t.start()],idx[t.end()-1]+1,'/lt?entry=%d'%fix[1])); continue
                page=gem(t.group(2))
                sec=LT_ALIAS.get(t.group(1).strip(), t.group(1))
                col,edge=col_of(t.group(3))
                hits=LT_IDX.get((strip_q(sec), page, col)) if page else None
                if hits and len(hits)==1:
                    spans.append((idx[t.start()],idx[t.end()-1]+1,'/lt?entry=%d'%hits[0]))
                    c2=SHEM_CONT.match(s,t.end())
                    if c2:
                        p2=gem(c2.group(2)); col2,_=col_of(c2.group(3))
                        h2=LT_IDX.get((strip_q(sec),p2,col2)) if p2 else None
                        if h2 and len(h2)==1: spans.append((idx[c2.start(1)],idx[c2.end()-1]+1,'/lt?entry=%d'%h2[0]))
        for rex in (AGK_RE,AGK_RE2):
            for t in rex.finditer(s):
                vol=gem(t.group(1)); page=strip_q(t.group(2))
                if not vol or not (3<=vol<=32): continue
                book=IGS.get(vol,{})
                first=book.get('^'+page) or []
                last=book.get('$'+page) or []
                hits=first if len(first)==1 else last if len(last)==1 else (book.get(page) or [])
                if len(hits)==1: spans.append((idx[t.start()],idx[t.end()-1]+1,'/igscan%02d?entry=%d'%(vol,hits[0])))
        for t in LKS_RE.finditer(s):
            if strip_q(t.group(2)) in ('ע','עמ','עמוד','כרך','ח','סע'): continue
            vol=gem(t.group(1)); page=int(t.group(2)) if t.group(2).isdigit() else gem(t.group(2))
            u=LSY.get(vol,{}).get(page) if vol and page else None
            if u: spans.append((idx[t.start()],idx[t.end()-1]+1,'/lksy%d?entry=%d'%(vol,u)))
        if TO_RE2:
            for t in TO_RE2.finditer(s):
                page=gem(t.group(2))
                u=TO_IDX.get((strip_q(t.group(1)), page, t.group(3))) if page else None
                if u: spans.append((idx[t.start()],idx[t.end()-1]+1,'/torahor?entry=%d'%u))
        if spans:
            spans.sort(key=lambda x:(x[0],-(x[1]-x[0])))
            kept=[]
            for sp in spans:
                if kept and sp[0] < kept[-1][1]: continue
                kept.append(sp)
            links.setdefault(str(ri),{})[str(ni)]=kept; total+=len(kept)
json.dump(links,open(sys.argv[4],'w'),ensure_ascii=False,separators=(',',':'))
print('records',len(rows),'records with links',len(links),'links',total,'from continuations',cont_hits)
# validate spans against raw text
bad=0; shown=0
for ri,notes in links.items():
    for ni,spans in notes.items():
        raw=rows[int(ri)]['notes'][int(ni)]
        if not isinstance(raw,str): raw=flatten_note(raw)
        for a,b,t in spans:
            frag=raw[a:b]
            if not frag.strip() or not re.search(r'[א-ת]',frag): bad+=1
            if shown<6: print(repr(frag),'->',t); shown+=1
print('suspicious spans',bad)
