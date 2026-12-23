"""Move an open-OCR reader with witnessed per-edition source lines; preserve archive rows."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
R=Path(__file__).resolve().parents[1]; cache=Path(sys.argv[1]); witness=json.loads(Path(sys.argv[2]).read_text()); reports=Path(sys.argv[3]); inventory=json.loads((R/'reports/reader-map.json').read_text())['rows'];result={}
for k in sys.argv[4:]:
 p=R/'content/books'/k;names=inventory[k]['load'];assert len(names)==1 and (p/'card.json').is_file() and not (p/'reader.json').exists();data=(cache/names[0]).read_bytes();rows=json.loads(gzip.decompress(data));assert len(rows)>=5 and all(isinstance(r['scanPage'],int) and isinstance(r['paras'],list) for r in rows)
 w=witness[k];src=[a for a in w['blocks'] if a['cls']=='kit-p' and a['links']];assert len(src)==1 and len(src[0]['links'])==1 and len(w['extra'])==1 and w['proof']
 def line(text,links,page):
  assert len(links)==1;label,href=links[0];assert href.startswith('https://') and text.count(label)==1 and text.count(page)==1
  prefix,suffix=text.split(label);return [prefix.replace(page,'{page}'),label,href,suffix]
 m={'kind':'pages','openOcrProfile':{'primary':line(src[0]['text'],src[0]['links'],rows[0]['pg'])},'folioMode':'scan' if len({r['scanPage'] for r in rows})==len(rows) else 'entry','proof':w['proof'],'title':w['title'],'bottomCallout':w['extra'][0][1:3]}
 if 'alternative' in w:
  source=rows[0]['source'];alt=next(r for r in rows if r.get('source')!=source);m['openOcrProfile'].update(primaryKey=source,alternative=line(*w['alternative'],alt['pg']))
 (p/'reader.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows));result[k]={'file':names[0],'sha256':sha256(data).hexdigest(),'records':len(rows),'firstPDF':rows[0]['scanPage'],'lastPDF':rows[-1]['scanPage']}
reports.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(reports.name,len(result),sum(x['records'] for x in result.values()),flush=True)
