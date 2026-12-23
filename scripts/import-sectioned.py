"""Import one agreed group of ordinary sectioned readers from the r587 route map."""
import argparse,concurrent.futures,gzip,hashlib,json,urllib.request
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('cache',type=Path);p.add_argument('evidence',type=Path);p.add_argument('books',nargs='+');a=p.parse_args()
R=Path(__file__).resolve().parents[1];M=json.loads((R/'reports/reader-map.json').read_text());a.cache.mkdir(exist_ok=True)
base='https://williash7.github.io/chabad-writings/'
def get(name):
 f=a.cache/name
 if not f.exists():
  with urllib.request.urlopen(base+name,timeout=18) as x:f.write_bytes(x.read())
 g=f.read_bytes();return json.loads(gzip.decompress(g)),{'file':name,'sha256':hashlib.sha256(g).hexdigest()}
def put(f,x):f.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n')
def lines(f,rs):
 with f.open('w') as o:
  for x in rs:o.write(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n')
def run(k):
 assert M['routes']['/'+k]=={'component':'y','id':k}
 cfg=M['rows'][k];assert len(cfg['load'])==1 and len(cfg['citations'])<=1
 rs,source=get(cfg['load'][0]);assert rs and all(isinstance(r['paras'],list) and isinstance(r.get('notes',[]),list) for r in rs)
 f=R/'content/books'/k;assert (f/'card.json').is_file();assert not (f/'reader.json').exists(),k
 put(f/'reader.json',{'kind':'sectioned','proof':'טקסט לא מוגה','source':'ספריית פנימי','bodyMode':'direct','headingMode':'deduplicate','sourceText':{'prefix':'מקור: ','suffix':'. טקסט לא מוגה.'}})
 source['records']=len(rs);lines(f/'records.jsonl',rs)
 if cfg['citations']:
  c,source['citations']=get(cfg['citations'][0]);assert len(c)==len(rs);lines(f/'citations.jsonl',c)
 return k,source
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool: results=dict(pool.map(run,a.books))
put(a.evidence,results);print({k:x['records'] for k,x in results.items()})
