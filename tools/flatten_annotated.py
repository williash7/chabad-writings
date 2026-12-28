# בונה עותק שבו הערות annotated הן טקסט רגיל, כדי להריץ עליו את check_note_links.py ואת check_note_pages.py:
# python3 flatten_annotated.py <תיקיית הבנייה> <תיקיית יעד חדשה> <ספרים...>
import json,os,sys
src,dst,*books=sys.argv[1:]; B=os.path.abspath(src)+'/content/books/'; D=dst+'/content/books/'; os.makedirs(D)
def piece(a):
    if isinstance(a,str): return a
    if isinstance(a,list): return ''.join(map(piece,a))
    if a.get('br'): return ''
    if a.get('to'): return a['label'] if a.get('label') is not None else a.get('text') or ''
    return a.get('text') or ''
flat=lambda n: n if isinstance(n,str) else '\n'.join(piece(p) for p in n.get('paragraphs') or [])
for b in os.listdir(B):
    if b not in books: os.symlink(B+b,D+b); continue
    os.makedirs(D+b); os.symlink(B+b+'/note-links.json',D+b+'/note-links.json')
    with open(D+b+'/records.jsonl','w') as o:
        for l in open(B+b+'/records.jsonl'):
            if l.strip(): r=json.loads(l); r['notes']=[flat(n) for n in r['notes']]; o.write(json.dumps(r,ensure_ascii=False)+'\n')
