"""One-time import of the five review books from r587. Does not publish anything."""
import gzip,json,re,urllib.request,concurrent.futures,hashlib
from pathlib import Path
from html.parser import HTMLParser
import sys
bundle,W,root=map(Path,sys.argv[1:]); s=bundle.read_text();W.mkdir(exist_ok=True)
base='https://williash7.github.io/chabad-writings/'
pat=r'\{key:"(.*?)",name:"(.*?)",units:(\d+),load:.*?new URL\("(sa_[^\"]+)".*?loadC:.*?new URL\("(sa_[^\"]+)"'
parts=re.findall(pat,s[s.index('$a=['):s.index('function k7(')]);assert len(parts)==13
ar={'torahor':'torahor-BTyO93b3.zip','torahor-cites':'torahor_c-DcLxQzME.zip','dshalom':'dshalom-Bbi0tQwK.zip','reshimos2004v4':'reshimos2004v4-reviewed-8ff63706.zip'}
for k,_,_,a,b in parts:ar[k]=a;ar[k+'-cites']=b
assert all(name in s for name in ar.values())
def fetch(item):
 k,name=item;p=W/name
 if not p.exists():p.write_bytes(urllib.request.urlopen(base+name,timeout=18).read())
 return k,json.loads(gzip.decompress(p.read_bytes())),name,hashlib.sha256(p.read_bytes()).hexdigest()
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as e: results=list(e.map(fetch,ar.items()))
archive={k:x for k,x,_,_ in results}
def item(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def write(p,x):p.write_text(item(x)+'\n')
def lines(p,rs):p.write_text(''.join(item(r)+'\n' for r in rs))
def start(k,reader,rows=None):
 p=root/'content/books'/k; assert p.is_dir(),k
 write(p/'reader.json',reader)
 if rows is not None:lines(p/'records.jsonl',rows)
 return p
pn='ספריית פנימי';proof='טקסט לא מוגה'; ls=json.loads((W/'literals.json').read_text());assert len(ls['tanya'])==119
p=start('tanya',dict(kind='chapters',proof=proof,source=pn,partTitles={'1':'ליקוטי אמרים'}),ls['tanya']);write(p/'verse-links.json',ls['tanya-verse'])
for k in ['torahor','dshalom']:
 p=start(k,dict(kind='sectioned',proof=proof,source=pn),archive[k]);
 if k+'-cites' in archive: assert len(archive[k+'-cites'])==len(archive[k]);lines(p/'citations.jsonl',archive[k+'-cites']);write(p/'verse-links.json',ls['torahor-verse'])
ps=[]
for k,name,c,a,b in parts:
 rs=archive[k]; cs=archive[k+'-cites'];assert len(rs)==len(cs)==int(c),(k,len(rs),len(cs),c)
 ps.append(dict(id=k,name=name,count=int(c),records=f'parts/{k}.jsonl',citations=f'parts/{k}-cites.jsonl'))
p=start('sa',dict(kind='sectioned',proof=proof,source=pn,parts=ps)); (p/'parts').mkdir(exist_ok=True)
for a in ps:
 k=a['id'];lines(p/a['records'],archive[k]);lines(p/a['citations'],archive[k+'-cites'])
K='reshimos2004v4'; x=archive[K]; dom=x['html']; css=x['css']
class Visible(HTMLParser):
 def __init__(self):super().__init__();self.buf=[]
 def handle_data(self,data):self.buf.append(data)
def text(h):z=Visible();z.feed(h);return ' '.join(z.buf)
rx=re.compile(r'<article\b[^>]*?\bid="(p\d+)"[^>]*>.*?</article>',re.S); rows=[dict(anchor=m[1],html=m[0],body=text(m[0]),label=m[1][1:]) for m in rx.finditer(dom)]
assert [r['anchor'] for r in rows]==[f'p{i}' for i in range(3,503)]
first=rx.search(dom).start();last=list(rx.finditer(dom))[-1].end();assert dom[first:last]==''.join(r['html'] for r in rows),repr(dom[first+len(rows[0]['html']):first+len(rows[0]['html'])+60]);
p=start(K,dict(kind='document',proof='הוגה מול הדפוס',source='קה״ת, ברוקלין, דפוס שלישי, תשס״ד (2004)'),rows);write(p/'document.json',{'before':dom[:first],'after':dom[last:],'css':css});
report={k:{'file':name,'sha256':h,'records':len(obj) if isinstance(obj,list) else None} for k,obj,name,h in results}; report['bundle']={'file':bundle.name,'sha256':hashlib.sha256(bundle.read_bytes()).hexdigest()};write(root/'reports/complex-archives.json',report)
print('Tanya',len(ls['tanya']),'SA',sum(a['count'] for a in ps),'Torah Or',len(archive['torahor']),'Divrei Shalom',len(archive['dshalom']),'Reshimot IV',len(rows))
