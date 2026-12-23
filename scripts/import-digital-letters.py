"""Migrate digital-library letters with edition notes as separate exact content."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
root=Path(__file__).resolve().parents[1]; cache=Path(sys.argv[1]); baseline=json.loads(Path(sys.argv[2]).read_text()); report=Path(sys.argv[3]); books=json.loads((root/'reports/reader-map.json').read_text())['rows']; result={}
for k in sys.argv[4:]:
 assert k in ('igreb1','igreb2','igray14','igray16','igray17'); plan=books[k]; f,=plan['load'];p=root/'content/books'/k; assert not (p/'reader.json').exists()
 raw=(cache/f).read_bytes();rows=json.loads(gzip.decompress(raw));w=baseline[k];assert len(rows)>=5 and all(r['libUrl'].startswith('https://www.chabadlibrary.org/books/') and not r['notes'] for r in rows); assert len(w['extra'])==1 and w['select'][1][0][0]=='0'
 m={'kind':'pages','folioMode':'entry','title':w['title'],'proof':w['proof'],'bottomCallout':w['extra'][0][1:3],'openOcrProfile':{'sourceBefore':True,'plainBody':True,'segments':['מקור: {edition}. ',['האיגרת באתר המקור','{libUrl}'],'. טקסט לא מוגה.']}}
 (p/'reader.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows));result[k]={'file':f,'sha256':sha256(raw).hexdigest(),'records':len(rows),'editionNotes':sum(len(r['igNotes']) for r in rows)}
report.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(report.name,len(result),sum(x['records'] for x in result.values()),sum(x['editionNotes'] for x in result.values()),flush=True)
