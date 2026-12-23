"""Move the exact r587 digital talks/letters, retaining reference and note metadata."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);witness=json.loads(Path(sys.argv[2]).read_text());reports=Path(sys.argv[3]);m=json.loads((R/'reports/reader-map.json').read_text())['rows'];result={}
for k in sys.argv[4:]:
 p=R/'content/books'/k; assert not (p/'reader.json').exists(); f,=m[k]['load']; raw=(cache/f).read_bytes();rows=json.loads(gzip.decompress(raw));w=witness[k];i=int(w['select'][1][0][0]);assert w['h']==rows[i]['sec']+' · '+rows[i]['pg']; assert all(r['sourceUrl'].startswith('https://www.chabadlibrary.org/books/') for r in rows)
 reader={'kind':'pages','folioMode':'entry','title':w['title'],'proof':w['proof'],'initialIndex':i,'bottomCallout':w['extra'][0][1:3],'openOcrProfile':{'sourceBefore':True,'annotated':True,'segments':['מקור: {edition}. ',['ספריית חב״ד ליובאוויטש','{sourceUrl}']]}}
 (p/'reader.json').write_text(json.dumps(reader,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows));result[k]={'file':f,'sha256':sha256(raw).hexdigest(),'records':len(rows),'initialIndex':i,'notes':sum(len(r['notes']) for r in rows),'looseNotes':sum(len(r['looseNotes']) for r in rows)}
reports.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(reports.name,len(result),sum(x['records'] for x in result.values()),sum(x['notes'] for x in result.values()),sum(x['looseNotes'] for x in result.values()),flush=True)
