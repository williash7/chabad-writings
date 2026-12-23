"""Import r587 scan-first OCR archives without changing records or marking them proofed."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
R=Path(__file__).resolve().parents[1]; cache=Path(sys.argv[1]); reports=Path(sys.argv[2]); inventory=json.loads((R/'reports/reader-map.json').read_text())['rows'];result={}
for k in sys.argv[3:]:
 assert k.startswith(('igscan','igrayscan'));p=R/'content/books'/k;names=inventory[k]['load'];assert len(names)==1 and (p/'card.json').is_file() and not (p/'reader.json').exists();data=(cache/names[0]).read_bytes();rows=json.loads(gzip.decompress(data));assert len(rows)>=5 and all(isinstance(r['scanPage'],int) and isinstance(r['paras'],list) and r['scanUrl'].startswith('https://') for r in rows);assert len({r['scanPage'] for r in rows})==len(rows)
 label='לסריקה, דף' if k.startswith('igrayscan') else 'לסריקה, עמוד PDF'
 m={'kind':'pages','scanFirst':True,'folioMode':'scan','source':'סריקה','proof':'טקסט לא מוגה','scanPageAnchor':not k.startswith('igrayscan'),'scanPageLabel':label,'title':inventory[k]['title']}
 (p/'reader.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows));result[k]={'file':names[0],'sha256':sha256(data).hexdigest(),'records':len(rows),'firstPDF':rows[0]['scanPage'],'lastPDF':rows[-1]['scanPage']}
reports.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(reports.name,len(result),sum(x['records'] for x in result.values()),flush=True)
