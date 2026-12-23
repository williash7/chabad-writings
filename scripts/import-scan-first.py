"""Import r587 scan-first OCR archives without changing records or marking them proofed."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys,os
R=Path(__file__).resolve().parents[1]; cache=Path(sys.argv[1]); reports=Path(sys.argv[2]); witness=json.loads(Path(os.environ['R587_SCAN_WITNESS']).read_text()) if 'R587_SCAN_WITNESS' in os.environ else {};inventory=json.loads((R/'reports/reader-map.json').read_text())['rows'];result={}
for k in sys.argv[3:]:
 assert k.startswith(('igscan','igrayscan','rashab')); p=R/'content/books'/k;names=inventory[k]['load'];assert len(names)==1 and (p/'card.json').is_file() and not (p/'reader.json').exists();data=(cache/names[0]).read_bytes();rows=json.loads(gzip.decompress(data));assert len(rows)>=5 and all(isinstance(r['scanPage'],int) and isinstance(r['paras'],list) and r['scanUrl'].startswith('https://') for r in rows);entry=len({r['scanPage'] for r in rows})<len(rows)
 hosts={r['scanUrl'].split('/')[2] for r in rows};drive=hosts=={'drive.google.com'};png=k.startswith('igrayscan');assert drive or hosts<={'chabadpedia.co.il','www.770tv.org','beta.hebrewbooks.org'}
 label='לקובץ הסריקה, עמוד PDF' if drive else 'לסריקה, דף' if png else 'לסריקה, עמוד PDF'
 m={'kind':'pages','scanFirst':True,'folioMode':'entry' if entry else 'scan','source':'סריקה','proof':'טקסט לא מוגה','scanPageAnchor':not (png or drive),'scanPageLabel':label,'title':inventory[k]['title']}
 extra=witness.get(k,{}).get('extra',[]);assert (not k.startswith('rashab')) or len(extra)==1
 if extra:
  assert len(extra)==1 and extra[0][0]=='kit-callout kit-note' and extra[0][3]==[]
  m['bottomCallout']=extra[0][1:3]
 (p/'reader.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows));result[k]={'file':names[0],'sha256':sha256(data).hexdigest(),'records':len(rows),'firstPDF':rows[0]['scanPage'],'lastPDF':rows[-1]['scanPage']}
reports.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(reports.name,len(result),sum(x['records'] for x in result.values()),flush=True)
