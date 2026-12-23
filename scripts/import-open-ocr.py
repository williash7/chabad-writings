"""Move an open-OCR reader with witnessed per-edition source lines; preserve archive rows."""
from hashlib import sha256
from pathlib import Path
import gzip,json,re,sys
R=Path(__file__).resolve().parents[1]; cache=Path(sys.argv[1]); witness=json.loads(Path(sys.argv[2]).read_text()); reports=Path(sys.argv[3]); inventory=json.loads((R/'reports/reader-map.json').read_text())['rows'];result={}
for k in sys.argv[4:]:
 p=R/'content/books'/k;names=inventory[k]['load'];assert len(names)==1 and (p/'card.json').is_file() and not (p/'reader.json').exists();data=(cache/names[0]).read_bytes();rows=json.loads(gzip.decompress(data));assert len(rows)>=5 and all((isinstance(r.get('scanPage'),int) or re.fullmatch(r'\d+',str(r.get('pid','')))) and isinstance(r['paras'],list) for r in rows)
 w=witness[k];src=[a for a in w['blocks'] if a['cls']=='kit-p' and a['links']];assert len(src)==1 and len(w['extra'])==1 and w['proof']
 def line(text,links,page):
  assert len(links)==1;label,href=links[0];assert href.startswith('https://') and text.count(label)==1 and text.count(page)==1
  prefix,suffix=text.split(label);return [prefix.replace(page,'{page}'),label,href,suffix]
 m={'kind':'pages','openOcrProfile':{},'folioMode':'scan' if len({r.get('scanPage') for r in rows})==len(rows) else 'entry','proof':w['proof'],'title':w['title'],'bottomCallout':w['extra'][0][1:3]}
 if 'segments' in w:
  text,links=w['segments'];seed=rows[0];parts=[]
  def tokens(value):
   if seed.get('scanPage') is not None:
    value=re.sub(r'(PDF |#page=)'+str(seed['scanPage'])+r'(?!\d)',r'\g<1>{scan}',value)
   if seed.get('pid'):value=value.replace('/'+str(seed['pid']),'/'+ '{pid}')
   return value
  for label,href in links:
   assert label in text and href.startswith('https://');before,text=text.split(label,1);parts.extend([tokens(before),[tokens(label),tokens(href)]])
  parts.append(tokens(text));m['openOcrProfile']['segments']=parts
  href=w.get('knownPermalink') or '';m['scanPermalink']=bool(href);m['folioMode']='pid' if '?pid=' in href else m['folioMode'];assert m['folioMode']!='pid' or len({r['pid'] for r in rows})==len(rows)
 elif 'witnesses' in w:
  families={}
  for key,a in w['witnesses'].items():
   row=rows[a['index']];assert str(row.get('source',''))==key and row['scanPage']==a['scanPage'];text,links=a['source'];assert len(links)==1
   label,href=links[0];assert text.count(label)==1 and href.startswith('https://');prefix,suffix=text.split(label)
   page=str(row['scanPage']);prefix,n=re.subn(r'((?:עמוד|עמ׳) PDF )'+page+r'(?!\d)',r'\g<1>{scan}',prefix);assert n==1
   href=re.sub(r'((?:[?&]pgnum=|#page=))'+page+r'(?=[&?#]|$)',r'\g<1>{scan}',href)
   families[key]=[prefix,label,href,suffix]
  assert set(families)=={str(row.get('source','')) for row in rows}
  m['openOcrProfile']={'families':families};m['scanPermalink']=bool(w.get('verifiedLegacyScan'));assert not m['scanPermalink'] or m['folioMode']=='scan'
 else:
  m['openOcrProfile']['primary']=line(src[0]['text'],src[0]['links'],rows[0]['pg'])
 if w.get('scanOverrides'):m['scanOverrides']=w['scanOverrides']
 if w.get('citationLabels'):m['citationLabels']=w['citationLabels']
 if 'alternative' in w:
  source=rows[0]['source'];alt=next(r for r in rows if r.get('source')!=source);m['openOcrProfile'].update(primaryKey=source,alternative=line(*w['alternative'],alt['pg']))
 (p/'reader.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows));result[k]={'file':names[0],'sha256':sha256(data).hexdigest(),'records':len(rows),'firstPDF':rows[0].get('scanPage'),'lastPDF':rows[-1].get('scanPage')}
reports.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(reports.name,len(result),sum(x['records'] for x in result.values()),flush=True)
