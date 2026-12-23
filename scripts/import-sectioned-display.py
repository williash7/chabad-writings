"""Import sectioned archive records with display facts independently captured from r587."""
from pathlib import Path
import json,gzip,hashlib,sys
R=Path(__file__).resolve().parents[1]; cache=Path(sys.argv[1]);report=Path(sys.argv[2]); stats={}
def write(p,m):p.write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n')
for k in sys.argv[3:]:
 snapshot=json.loads((cache/(k+'-display.json')).read_text()); m=snapshot['meta']; display=snapshot['display']; raw=(cache/m['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==m['sha256'];
 rows=json.loads(gzip.decompress(raw));assert len(rows)==len(display)==m['records'];p=R/'content/books'/k
 assert (p/'card.json').is_file() and not (p/'reader.json').exists()
 write(p/'reader.json',{'kind':'sectioned','proof':'טקסט לא מוגה','source':'ספריית פנימי וסריקת חב״דפדיה','bodyMode':'direct','headingMode':'deduplicate','legacyScan':True,'capturedDisplay':True})
 with (p/'records.jsonl').open('w') as f:
  for old,d in zip(rows,display):
   assert isinstance(d['proofStatus'],str) and d['sourceLinks'] and all(x[1].startswith('https://') for x in d['sourceLinks']);assert not d['ocrVisible'];
   sourceName='ספריית פנימי' if any('pnimi.org/page/' in x[1] for x in d['sourceLinks']) else 'ספריית חב״ד' if any('chabadlibrary.org/books/' in x[1] for x in d['sourceLinks']) else 'סריקה';
   r={**old,'heading':d['heading'],'proofStatus':d['proofStatus'],'sourceName':sourceName,'sourceLinks':d['sourceLinks'],'displayMarks':d['marks']};f.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
 stats[k]={**m,'capturedDisplay':True,'sourceCounts':{label:sum(any(domain in u for _,u in x['sourceLinks']) for x in display) for label,domain in [('pnimi','pnimi.org/page/'),('library','chabadlibrary.org/books/'),('scan','chabadpedia.co.il/')]}}
write(report,stats);print({x:v['records'] for x,v in stats.items()})
