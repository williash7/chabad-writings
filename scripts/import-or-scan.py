"""Copy exact scan-first r587 records, independently checking all display labels and links."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);report=Path(sys.argv[2]);mp=json.loads((R/'reports/reader-map.json').read_text());result={}

def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'

for k in sys.argv[3:]:
 p=R/'content/books'/k;assert (p/'card.json').is_file() and not (p/'reader.json').exists()
 f,=mp['rows'][k]['load']; raw=(cache/f).read_bytes(); rows=json.loads(gzip.decompress(raw))
 witness=json.loads((cache/(k+'-scan-display.json')).read_text());d=witness['meta'];pages=witness['pages'];assert len(rows)==len(pages)==len({r['scanPage'] for r in rows});nav=pages[0]['nav'][1:];labels={};warning=d['proof']+'. ה־OCR עשוי להיות משובש.'
 for r,y in zip(rows,pages):
  n=r['scanPage'];a=r['scanUrl'].split('#')[0]+'#page='+str(n);s='לסריקה, עמוד PDF '+str(n);assert y['scan']==[[s,a]] and y['nav'][0]==['','קישור קבוע לעמוד',f'#/{k}?scan={n}'] and y['nav'][1:]==nav
  assert y['callout']==f'לקריאה, פתחו את הסריקה המקורית\n{warning} {s}. {r["edition"]}.' and y['heading']==r['sec']+' · '+y['label'] and not r['notes'] and not y['marks'] and not y['open']
  if y['label']!=r['pg']:labels[n]=y['label']
 assert len(d['bottom'])==1 and not d['bottom'][0][2];assert all(cl=='kit-p' and u.startswith('#/'+k+'/') and u.split('?')[0][1:] in mp['routes'] for cl,t,u in nav)
 m={'kind':'pages','folioMode':'scan','scanFirst':True,'scanPageAnchor':True,'scanPageLabel':'לסריקה, עמוד PDF','scanPermalink':True,'scanLinksBefore':[[t,u] for cl,t,u in nav],'title':d['title'],'proof':d['proof'],'bottomCallout':d['bottom'][0][:2],'citationLabels':labels}
 (p/'reader.json').write_text(dump(m));(p/'records.jsonl').write_text(''.join(map(dump,rows)));result[k]={'file':f,'sha256':sha256(raw).hexdigest(),'records':len(rows),'linkedLeaves':len(nav),'citationLabels':len(labels)}
report.write_text(dump(result)); print({k:x['records'] for k,x in result.items()})
