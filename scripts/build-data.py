"""Build the catalog, asset versions and search from the content directory."""
from pathlib import Path
import gzip,html as htmllib,json,re,shutil,unicodedata
from hashlib import sha256
from collections import defaultdict
P=Path(__file__).resolve().parents[1]; C=P/'content';O=P/'public'; O.mkdir(exist_ok=True)
if (O/'books').exists():shutil.rmtree(O/'books')
if (O/'shared').exists():shutil.rmtree(O/'shared')
if (O/'search').exists():shutil.rmtree(O/'search')
shutil.copytree(C/'shared',O/'shared'); (O/'books').mkdir();(O/'search').mkdir()
def put(p,x):p.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def read(p):return json.loads(p.read_text(encoding='utf8'))
def lines(p):return [json.loads(l) for l in p.read_text(encoding='utf8').splitlines() if l]
trans=str.maketrans('ךםןףץ','כמנפצ')
# Inline formatting tags may sit inside a word; replacing them with a space would cut the word in two.
inline_tags={'em','strong','b','i','u','span','small','sub','sup','mark','abbr','wbr','bdi','code'}
def visible(s):
 """Text a reader actually sees: no tags, attributes, styles or hidden blocks."""
 s=re.sub(r'(?is)<(script|style)\b.*?</\1>',' ',s)
 s=re.sub(r'(?s)<!--.*?-->',' ',s)
 s=re.sub(r'(?is)<([a-zA-Z][\w-]*)\b[^>]*\bhidden\b[^>]*>.*?</\1>',' ',s)
 s=re.sub(r'(?is)<([a-zA-Z][\w-]*)\b[^>]*style="[^"]*(?:display\s*:\s*none|visibility\s*:\s*hidden)[^"]*"[^>]*>.*?</\1>',' ',s)
 def sep(m):
  name=m.group(2).lower();before=s[m.start()-1:m.start()];after=s[m.end():m.end()+1]
  if name in inline_tags and re.match(r'[א-ת]',before or ' ') and re.match(r'[א-ת]',after or ' '):return ''
  return ' '
 s=re.sub(r'<(/?)([a-zA-Z][\w-]*)\b[^>]*>',sep,s)
 return htmllib.unescape(s)
loading_marks=('טוען את העמוד','טוען את הטקסט','טוען את דפי','טוען את הקטלוג')
def assert_stored(id,where,obj):
 s=obj if isinstance(obj,str) else json.dumps(obj,ensure_ascii=False)
 for mark in loading_marks:
  assert mark not in s,f'{id} {where}: stored page still holds the loading placeholder {mark!r}'
def words(s):
 s=''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c));s=re.sub('[׳״\'\"]','',s).translate(trans).lower()
 out=[]
 for run in re.findall(r'[א-תa-z0-9]+',s):
  if len(run)<2 and not run.isdigit():continue
  out.append(run)
  if re.search('[0-9]',run) and re.search('[א-תa-z]',run):out.extend(re.findall(r'[א-תa-z]{2,}|[0-9]{1,4}',run))
 return out
def texts(x):
 if isinstance(x,str):yield x
 if isinstance(x,list):
  for a in x:yield from texts(a)
 if isinstance(x,dict):
  for k,v in x.items():
   if k not in {'id','to','back','src','scanUrl','scanPage','sourceLinks','pid','n','edition','kind','label','role'}:
    if k=='markup' and isinstance(v,str):yield visible(v)
    else:yield from texts(v)
shards=defaultdict(lambda:defaultdict(list));pages=[];cards=[];by_url={}
def index(caption,label,url,obj):
 i=by_url.get(url)
 if i is None:i=len(pages);pages.append([caption,label,url]);by_url[url]=i
 for word in sorted(set(words(' '.join(texts(obj))))):
  shards[f'{ord(word[0]):x}'][word].append(i)
for folder in sorted((C/'books').glob('*/')):
 id=folder.name; assert re.fullmatch(r'[a-z0-9-]+',id);card=read(folder/'card.json');assert card['id']==id
 reader=folder/'reader.json';card['available']=reader.is_file();cards.append(card)
 if not reader.is_file():continue
 m=read(reader);leaves=sorted((folder/'leaves').glob('*.jsonl'));
 if leaves:card['localLeaves']=[leaf.stem for leaf in leaves]
 query_leaves={leaf.stem:lines(leaf) for leaf in sorted((folder/'query-leaves').glob('*.jsonl'))}
 if query_leaves:card['queryLeaves']={q:[r['key'] for r in arr] for q,arr in query_leaves.items()}
 dest=O/'books'/id;shutil.copytree(folder,dest,ignore=shutil.ignore_patterns('*.jsonl'))
 for file in sorted(folder.rglob('*.jsonl')):
  target=dest/(file.relative_to(folder).as_posix()+'.gz');target.parent.mkdir(parents=True,exist_ok=True)
  with target.open('wb') as out:
   with gzip.GzipFile(filename='',fileobj=out,mode='wb',mtime=0,compresslevel=6) as compressed:
    with file.open('rb') as original:shutil.copyfileobj(original,compressed)
 folio_file=C/'folio-search'/f'{id}.json.gz'
 folio=json.loads(gzip.decompress(folio_file.read_bytes())) if folio_file.exists() else None
 sources=[(a['id'],folder/a['records']) for a in (m.get('parts',[]) if m['kind']=='sectioned' else [])] or [(None,folder/'records.jsonl')]
 for part,file in sources:
  for i,r in enumerate(lines(file)):
   label=r.get('pg') or r.get('title') or r.get('label') or str(i+1)
   label=m.get('citationLabels',{}).get(str(r.get('scanPage')),label)
   if r.get('sec'):label=r['sec']+' · '+label
   url=f'/{id}?entry={i+1}' if not part else f'/{id}?part={part}&entry={i+1}'
   if m.get('legacyPage'):
    from urllib.parse import urlencode
    params={'page':r['start']}; special=r.get('part') or m.get('partForUnit',{}).get(r['id'])
    if special:params['part']=special
    url=f'/{id}?'+urlencode(params)
   if m.get('folioMode')=='scan':url=f'/{id}?scan={r["scanPage"]}'
   if m.get('folioMode')=='pid':url=f'/{id}?pid={r["pid"]}'
   if m['kind']=='chapters':url=f'/{id}/{r["n"]}'
   if m['kind']=='captured-pages' and r.get('legacyQuery'):url=f'/{id}?'+r['legacyQuery']
   if m['kind']=='yiddish-pages':url=f'/read/{r["id"]}'
   if m['kind']=='variants':url='/'+id+('?' +r['legacyQuery'] if r['legacyQuery'] else '')
   if m['kind']=='siddur':url=f'/{id}?'+('index=' if r['source']['area']=='subject-index' else 'page=')+r['id']
   if m['kind']=='standalone':url=f'/{id}?page={r["id"]}'
   if m['kind']=='document':url=f'/{id}?page={r["anchor"]}'
   if not folio or folio.get('mode')!='replace':index(card['name'],label,url,{k:r[k] for k in ('paras','notes','igNotes','looseNotes','body','markup','title','biur') if k in r})
 if folio:
  # Folio-level destinations rebuilt from the published r587 search index; text is that folio's own term set.
  from urllib.parse import quote
  texts_by_row=['']*len(folio['rows'])
  for term,ids in folio['post'].items():
   for n in ids:
    if 0<=n<len(texts_by_row):texts_by_row[n]+=' '+term
  for n,(pg,title,part) in enumerate(folio['rows']):
   index(card['name'],f'{title} · {pg}',f'/{id}?page={quote(pg)}'+('&part='+quote(part) if part else ''),{'t':texts_by_row[n]})
 for leaf in leaves:
  leaf_pages=lines(leaf);indexed={a['text'] for a in leaf_pages if a['key']}
  for a in leaf_pages:assert_stored(id,leaf.stem,a)
  for a in leaf_pages:
   if not a['key'] and a['text'] in indexed:continue
   index(card['name'],a['heading'] or a['title'],f'/{id}/{leaf.stem}'+(f'?page={a["key"]}' if a['key'] else ''),a['text'])
 for q,arr in query_leaves.items():
  for r in arr:
   if not r.get('unavailable'):assert_stored(id,f'{q}={r["key"]}',r)
   if not r.get('unavailable'):index(card['name'],r['heading'] or r['title'],f'/{id}?{q}={r["key"]}',r['text'])
 if (folder/'legacy-source.jsonl').exists():
  for j,a in enumerate(lines(folder/'legacy-source.jsonl'),1):
   index(card['name']+' · נוסח האתר הקודם',a['sec']+' · '+a['pg'],f'/{id}-legacy?unit={j}',{k:a[k] for k in ('paras','notes','looseNotes') if k in a})
 if (folder/'front-source.jsonl').exists():
  for a in lines(folder/'front-source.jsonl'):
   from urllib.parse import urlencode
   index(card['name'],a['title'],f'/{id}?'+urlencode({'front':a['id']}),a.get('rows',[]))
 if (folder/'supplements.jsonl').exists():
  for a in lines(folder/'supplements.jsonl'):
   k=a['kind'];n=a['page'];url=f'/{id}/facsimiles?page={n}' if k=='facsimiles' else f'/{id}?{k}={n}'
   index(card['name'],a.get('title') or a.get('folio') or f'PDF {n}',url,a)
assert len(by_url)==len(pages),(len(by_url),len(pages))
put(O/'catalog.json',sorted(cards,key=lambda c:c['order']))
chunk=128; (O/'search/pages').mkdir();(O/'search/postings').mkdir()
for i in range(0,len(pages),chunk):put(O/f'search/pages/{i//chunk}.json',pages[i:i+chunk])
# Inclusive last term per lexical block. A query only fetches its terms' blocks.
# Keep blocks small before decompression too; a single term is never split.
max_postings_bytes=512*1024
bounds={}
for letter,postings in sorted(shards.items()):
 limits=[];entries=[];size=3
 def emit():
  raw=b'{'+b','.join(item for _,item in entries)+b'}\n'
  (O/f'search/postings/{letter}-{len(limits)}.json.gz').write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))
  limits.append(entries[-1][0])
 for term,ids in sorted(postings.items()):
  ids=sorted(set(ids));assert len(ids)==len(set(ids)),term
  prop=json.dumps(term,ensure_ascii=False).encode('utf8')+b':'+json.dumps(ids,separators=(',',':')).encode('ascii')
  n=len(prop)+(1 if entries else 0)
  if entries and size+n>max_postings_bytes:
   emit();entries=[];size=3;n=len(prop)
  entries.append((term,prop));size+=n
 if entries:emit()
 bounds[letter]=limits
put(O/'search/index.json',{'pageChunkSize':chunk,'postingsBounds':bounds})
manifest={p.relative_to(O).as_posix():sha256(p.read_bytes()).hexdigest()[:20] for p in sorted(O.rglob('*')) if p.is_file() and p.name!='asset-versions.json'}
put(O/'asset-versions.json',manifest)
print(f'{len(cards)} cards; {sum(c["available"] for c in cards)} local books; {len(pages)} search destinations; {sum(map(len,bounds.values()))} search postings shards')
