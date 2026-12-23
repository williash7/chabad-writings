"""Store legacy query states and their exact local media without inventing URLs."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile
import json,re,sys
R=Path(__file__).resolve().parents[1];src=Path(sys.argv[1]);seeds=json.loads(Path(sys.argv[2]).read_text());report=Path(sys.argv[3]);stat={}
for k,params in seeds.items():
 p=R/'content/books'/k;assert (p/'reader.json').exists();dest=p/'query-leaves';dest.mkdir(exist_ok=True);media=p/'leaf-media';
 for q,ks in params.items():
  assert q in ('page','leaf','rear','catalog');f=src/(k+'-'+q+'.json');r=f.read_bytes();o=json.loads(r);assert o['route']=='/'+k and o['param']==q and [a['key'] for a in o['pages']]==ks,(k,q)
  images=set(re.findall(rb'@leaf-media/([a-f0-9]{64}\.png)',r));
  if images:media.mkdir(exist_ok=True)
  for img in images:
   name=img.decode();f=src/name;assert sha256(f.read_bytes()).hexdigest()+'.png'==name;copyfile(f,media/name)
  (dest/(q+'.jsonl')).write_text(''.join(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n' for x in o['pages']));stat['/'+k+'?'+q]={'variants':len(ks),'assets':len(images),'captureSha256':sha256(r).hexdigest()}
report.write_text(json.dumps(stat,ensure_ascii=False,separators=(',',':'))+'\n');print([(k,v['variants']) for k,v in stat.items()])
