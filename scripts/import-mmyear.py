"""Structure-only migration. Copy the r587 maamarim records, do not edit OCR, notes or spelling."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);witness=json.loads(Path(sys.argv[2]).read_text());reports=Path(sys.argv[3]);inventory=json.loads((R/'reports/reader-map.json').read_text())['rows'];result={}
regular='הטקסט הופק בזיהוי אוטומטי של הסריקה ועשוי לכלול שיבושים. הקישור לעיל מפנה למספר הדף בסריקה, לא למספר העמוד המודפס.'
refreshed='דף זה עבר זיהוי תווים אוטומטי (OCR) מחדש מתוך הסריקה. הטקסט עשוי לכלול שיבושים. הקישור מצביע לדף המדויק בקובץ PDF.'
for k in sys.argv[4:]:
 assert k.startswith('mmyear');p=R/'content/books'/k;names=inventory[k]['load'];assert len(names)==1 and (p/'card.json').exists() and not (p/'reader.json').exists();data=(cache/names[0]).read_bytes();rows=json.loads(gzip.decompress(data));w=witness[k]
 assert all(isinstance(r['scanPage'],int) and r['scanUrl'].startswith('https://') for r in rows);assert len(w['select'])==2 and len(w['extra'])==1 and w['extra'][0][0]=='kit-callout kit-note'
 i=int(w['select'][1][0][0]);row=rows[i];assert w['h']==row['sec']+' · '+row['pg'] and w['extra'][0][2]==(refreshed if row.get('freshOCR') else regular)
 m={'kind':'pages','folioMode':'scan' if len({r['scanPage'] for r in rows})==len(rows) else 'entry','title':w['title'],'proof':w['proof'],'bottomCallout':[w['extra'][0][1],regular],'initialIndex':i}
 if any(a['cls']=='chs-ocr-normal' and a['open'] for a in w['blocks']):
  m['openOcrProfile']={'segments':['מקור הטקסט: {edition}. ',['סריקת חב״דפדיה, עמוד PDF {scan}','{scanUrl}#page={scan}'],'. טקסט לא מוגה.']};m['freshOcrCallout']=[w['extra'][0][1],refreshed];m['compareEditionVariants']=True
 else:
  assert any(a['cls']=='chs-ocr-fallback' and a['open']==False for a in w['blocks']);png=all(r['scanUrl'].split('/')[2]=='beta.hebrewbooks.org' for r in rows);m.update(scanFirst=True,scanPageAnchor=not png,scanPageLabel='לסריקה, דף' if png else 'לסריקה, עמוד PDF')
 if k=='mmyear5570':m.update(scanPageAnchor=True,scanPageLabel='לסריקה, עמוד PDF',closedEditionSubstring='קונטרס הוספות',scanWarning='ה־OCR בקונטרס משובש ואינו תחליף לסריקה.')
 (p/'reader.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows));result[k]={'file':names[0],'sha256':sha256(data).hexdigest(),'records':len(rows),'firstPDF':rows[0]['scanPage'],'lastPDF':rows[-1]['scanPage'],'initialIndex':i}
reports.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(reports.name,len(result),sum(x['records'] for x in result.values()),flush=True)
