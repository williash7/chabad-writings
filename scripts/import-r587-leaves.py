"""Stage typed r587 route data and hashed local PNG originals, one file per leaf."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile
import json,os,re,sys
R=Path(__file__).resolve().parents[1];src=Path(sys.argv[1]);report=Path(sys.argv[2]);books=set(sys.argv[3:]);mp=json.loads((R/'reports/reader-map.json').read_text())['routes'];rows={}
footers=json.loads(Path(os.environ['WRITINGS_LEAF_FOOTERS']).read_text()) if os.environ.get('WRITINGS_LEAF_FOOTERS') else {}
for route in mp:
 p=route.split('/');
 if len(p)!=3 or p[1] not in books or ':' in p[2]:continue
 k,leaf=p[1:]; f=src/(k+'-'+leaf+'.json');reader=R/'content/books'/k;assert (reader/'reader.json').exists();raw=f.read_bytes();o=json.loads(raw);assert o['route']==route and o['pages'][0]['key']==''
 dest=reader/'leaves';dest.mkdir(exist_ok=True);assets=reader/'leaf-media';images=set(re.findall(rb'@leaf-media/([a-f0-9]{64}\.png)',raw));
 if images:assets.mkdir(exist_ok=True)
 for img in images:
  name=img.decode();p=src/name;b=p.read_bytes();assert sha256(b).hexdigest()+'.png'==name;copyfile(p,assets/name)
 with (dest/(leaf+'.jsonl')).open('w') as out:
  for a in o['pages']:
   if '/'+k in footers:a['globalFooter']=footers['/'+k]
   out.write(json.dumps(a,ensure_ascii=False,separators=(',',':'))+'\n')
 rows[route]={'variants':len(o['pages']),'assets':len(images),'captureSha256':sha256(raw).hexdigest()}
 assert len({a['key'] for a in o['pages']})==len(o['pages'])
report.write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n');print(len(rows),'routes and',sum(a['variants'] for a in rows.values()),'variants')
