"""Create stable catalog and Hebrew search shards; Vite publishes them with a content revision."""
import json,re,sys,unicodedata
from pathlib import Path
from hashlib import sha256
from collections import defaultdict
P=Path(__file__).resolve().parents[1]; A=P/'app'; O=A/'public'; S=A/'src';(O/'shared').mkdir(parents=True,exist_ok=True)
write=lambda p,v:p.write_text(json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
# The first-party recovered TS files contain one JSON data literal each.
for name in ('data','tanya'):
 p=S/(name+'.ts')
 if p.is_file():write(O/'shared'/(name+'.json'),json.loads(p.read_text().split('=',1)[1].strip().removesuffix(';')));p.unlink()
for name in ('verseidx','vl'):
 p=S/(name+'.json')
 if p.is_file():p.rename(O/'shared'/(name+'.json'))
books={'lksy12':('pages','OCR לא מוגה','ארכיון הקריאה של r587'), 'ornach3':('scan','OCR לא מוגה; דפי העזר לפי מצבם ב־r587','קה״ת, ברוקלין, תשמ״ז (דף זכויות: 1986); סריקת HebrewBooks בחב״דפדיה'), 'tm3':('annotated','הטקסט והערות הדפוס נבדקו מול עותק הפרויקט','עותק הדפוס ששימש את r587')}
cards=[]
for g in json.loads((P/'reports/home-groups.json').read_text()):
 for href,title in g['links']:
  id=href.split('#/',1)[-1].split('?',1)[0].split('/',1)[0]; n=title.splitlines();m=re.search(r'[\d,]+',n[1]) if len(n)>1 else None
  cards.append(dict(id=id,href=href,name=n[0],author=g['author'],order=len(cards)+1,count=int(m.group().replace(',','')) if m else None,countLabel=n[1] if len(n)>1 else '',proof=books[id][1] if id in books else None,source=books[id][2] if id in books else None,kind=books[id][0] if id in books else None))
assert len(cards)==260 and len({x['id'] for x in cards})==260,(len(cards),len({x['id'] for x in cards}))
write(O/'catalog.json',cards)
D=O/'search';D.mkdir(exist_ok=True)
trans=str.maketrans('ךםןףץ','כמנפצ')
def words(s):
 s=''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c));return re.findall(r'[א-תa-z0-9]{2,}',re.sub('[׳״\'\"]','',s).translate(trans).lower())
def texts(o):
 if isinstance(o,str):yield o
 if isinstance(o,list):
  for a in o:yield from texts(a)
 if isinstance(o,dict):
  for k,v in o.items():
   if k not in {'id','to','back','src','scanUrl','scanPage','pid','n','edition','kind','label','role'}:yield from texts(v)
shards=defaultdict(lambda:defaultdict(list));pages=[]
for id in books:
 book=json.loads((O/'books'/id/'book.json').read_text()); rows=book['records']; card=next(a for a in cards if a['id']==id)
 for i,r in enumerate(rows):
  label=r.get('pg') or r.get('title'); url=f'/{id}?'+(f'scan={r["scanPage"]}' if id=='ornach3' else f'entry={i+1}')
  pages.append([card['name'],label,url]); ts=list(texts({k:r[k] for k in ['paras','notes','body','title'] if k in r}));
  for word in sorted(set(words(' '.join(ts)))):shards[f'{ord(word[0]):x}'][word].append(len(pages)-1)
 for kind,key in [('leaf','leaves'),('rear','subjects'),('catalog','catalog'),('facsimiles','facsimiles')]:
  for n, r in book.get(key,{}).items():
   url=f'/{id}?{kind}={n}' if kind!='facsimiles' else f'/{id}/facsimiles?page={n}';pages.append([card['name'],r.get('title') or r.get('folio') or f'PDF {n}',url]);
   for word in sorted(set(words(' '.join(texts(r))))):shards[f'{ord(word[0]):x}'][word].append(len(pages)-1)
for old in D.glob('*.json'):old.unlink()
write(D/'meta.json',{'pages':pages,'shards':sorted(shards)})
for key,post in sorted(shards.items()):write(D/(key+'.json'),post)
files=[p for p in O.rglob('*') if p.is_file() and p.name!='revision.json'];h=sha256()
for p in sorted(files):h.update(bytes(str(p.relative_to(O)),'utf8')+b'\0'+sha256(p.read_bytes()).digest())
write(O/'revision.json',{'version':h.hexdigest()[:16]}); print(len(cards),'cards;',len(pages),'pilot search destinations;',len(shards),'shards')
