"""Exact r587 scan records with captured fixed and per-page reader chrome."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys,re,collections
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);report=Path(sys.argv[2]);mp=json.loads((R/'reports/reader-map.json').read_text());result={}
def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'
for k in sys.argv[3:]:
 p=R/'content/books'/k;assert (p/'card.json').is_file() 
 f,=mp['rows'][k]['load'];raw=(cache/f).read_bytes();rows=json.loads(gzip.decompress(raw));display=(cache/(k+'-open-display.json')).read_bytes();w=json.loads(display);d=w['meta'];pages=w['pages'];assert len(rows)==len(pages)==len({r['scanPage'] for r in rows});labels={};choices=[];ix=[];perma=0
 for i,(r,a) in enumerate(zip(rows,pages)):
  n=r['scanPage'];assert r['paras']==[x[0] for x in a['body']],(k,i,'live body differs from raw archive');assert a['heading']==r['sec']+' · '+a['label'] and not r['notes'],(k,i,a['heading'],r['sec']); assert len(a['bottom'])<=1 and not any(x[2] for x in a['bottom']); variants={'proof':a['proof'],'bottom':a['bottom'][0][:2] if a['bottom'] else None}
  if a['label']!=r['pg']:labels[n]=a['label']
  for zone in ('before','after'):
   variants[zone]=[]
   for tag,cl,parts in a[zone]:
    assert tag=='p' and cl in ('','kit-p','chs-reader-tools'),(k,i,tag,cl)
    for j,z in enumerate(parts):
     if isinstance(z,str):continue
     text,url=z;assert isinstance(url,str) and (url.startswith('#/') or url.startswith('https://')),(k,i,z)
     if url.startswith('#/'):
      assert url.split('?')[0][1:] in mp['routes'],(k,i,url)
      if text=='קישור קבוע לעמוד':assert url==f'#/{k}?scan={n}',(k,i,url,n);url=f'#/{k}?scan={{scan}}';perma+=1
     elif zone=='after' and text.startswith('סריקת חב״דפדיה, עמוד PDF '):
      assert text==f'סריקת חב״דפדיה, עמוד PDF {n}' and url.endswith(f'#page={n}'),(k,i,text,url,n)
      text='סריקת חב״דפדיה, עמוד PDF {scan}';url=url.partition('#page=')[0]+'#page={scan}'
     parts[j]=[text,url]
    variants[zone].append([cl,parts])
  if variants not in choices:choices.append(variants)
  ix.append(choices.index(variants))
 assert len(d['bottom'])==1 and d['bottom'][0][2]==0;assert len(choices)<30,(k,len(choices))
 stats=collections.Counter(ix);primary=stats.most_common(1)[0][0];compare=[ix.index(n) for n in stats if n!=primary];compact={'variants':choices,**({'byIndex':{i:x for i,x in enumerate(ix) if x}} if len(choices)>1 else {})}
 m={'kind':'pages','folioMode':'scan','title':d['title'],'proof':d['proof'],'openOcrProfile':{'plainBody':True},'scanChrome':compact,'compareIndices':compare,'bottomCallout':d['bottom'][0][:2],'citationLabels':labels}
 if (p/'records.jsonl').exists():assert rows==[json.loads(x) for x in (p/'records.jsonl').read_text().splitlines() if x]
 (p/'reader.json').write_text(dump(m));(p/'records.jsonl').write_text(''.join(map(dump,rows)));result[k]={'file':f,'sha256':sha256(raw).hexdigest(),'displaySha256':sha256(display).hexdigest(),'records':len(rows),'variants':dict(stats),'permalinks':perma,'citationLabels':len(labels)}
report.write_text(dump(result));print({k:(x['records'],x['variants'],x['permalinks']) for k,x in result.items()})
