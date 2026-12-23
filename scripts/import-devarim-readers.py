"""Stage the effective r587 reader rows, including the live printed/index treatments."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile
from urllib.parse import urlsplit,parse_qs
import gzip,json,os,re,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);rendered=Path(sys.argv[2]);report=Path(sys.argv[3]);stats={}
aliases=json.loads(Path(os.environ['WRITINGS_BODY_ALIASES']).read_text()) if os.environ.get('WRITINGS_BODY_ALIASES') else {}
def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'
for k in sys.argv[4:]:
 src=rendered/(k+'-routed.json');raw=src.read_bytes();q=json.loads(raw);m=q['meta'];arch=q['archive'];ap=(cache/arch['file']).read_bytes();assert sha256(ap).hexdigest()==arch['sha256'];archrows=json.loads(gzip.decompress(ap));assert len(archrows)==arch['rows'];p=R/'content/books'/k;assert (p/'card.json').is_file() and q['route']=='/'+k
 pid_mode=k in ('yahel','orbereishitiii');get_key=lambda r:r.get('pid',r.get('scanPage')) if pid_mode else r['scanPage'];archived={str(get_key(x)):x for x in archrows};new=[];seen=set();diff=0;added=[];proof={};css=q['pages'][0]['css']; stylesheet={'css':css} if css else {};images=set(re.findall(rb'@leaf-media/([a-f0-9]{64}\.png)',raw));
 if images:(p/'leaf-media').mkdir(exist_ok=True)
 for im in images:
  n=im.decode();f=rendered/n;assert sha256(f.read_bytes()).hexdigest()+'.png'==n;copyfile(f,p/'leaf-media'/n)
 for i,w in enumerate(q['pages']):
  if w['href']:
   v=urlsplit(w['href'][1:]); a=parse_qs(v.query);assert v.path=='/'+k and len(a)==1 and w['href'] not in seen,(k,i,w['href']);param,loc=next(iter(a.items()));assert param in ('page','scan','pid') and len(loc)==1 and re.fullmatch(r'[A-Za-z0-9-]+',loc[0]) and v.query==param+'='+loc[0],(k,i,loc);
   seen.add(w['href']);key=loc[0] if param=='scan' else str(get_key(archrows[i]))
  else:
   assert k in ('ordevarimvi','yahel') and w['hash']=='#/'+k;key=str(get_key(archrows[i]))
  body=archived.get(key);assert w['css']==css and w['nav']==(['הקודם'] if i else [])+(['הבא'] if i+1<len(q['pages']) else []),(k,i,w['nav']);
  if body is None:added.append(key)
  elif body['paras']!=w['paras'] or body['sec']!=w['sec']:diff+=1
  proof[w['proof']]=proof.get(w['proof'],0)+1
  count=w['paras']; layout=w['layout']; row={'ordinal':i,'sec':w['sec'],'pg':w['label'],'heading':w['heading'],'proof':w['proof'],('pid' if pid_mode and (k=='yahel' or key.startswith('23803')) else 'scanPage'):key if pid_mode and (k=='yahel' or key.startswith('23803')) else int(key),'paras':count,'prefix':w['prefix'],'layout':layout,'bottom':w['bottom'],'ocrOpen':w['open']}
  if 'topOverride' in w:row['topOverride']=w['topOverride']
  if w['href']:
   row['legacyQuery']=urlsplit(w['href'][1:]).query
   if row['legacyQuery'] in aliases.get(k,{}):row['legacyAliases']=a if isinstance(a:=aliases[k][row['legacyQuery']],list) else [a]
  new.append(row)
 assert len(added)==len(q['pages'])-len(archrows),(k,added)
 if pid_mode:assert not diff,(k,diff)
 assert [x[0] for x in m['toc']['options']]==list(dict.fromkeys(z['sec'] for z in new));reader={'kind':'captured-pages','title':m['title'],'top':m['top'],'toc':m['toc'],**stylesheet};
 if m.get('headerIndex'):reader['headerIndex']=m['headerIndex']
 if m.get('initialIndex'):reader['initialIndex']=m['initialIndex']
 if m.get('wrapper'):assert re.fullmatch(r'[a-z0-9 -]+',m['wrapper']);reader['wrapper']=m['wrapper']
 if k=='ordevarimv':reader['globalFooter']=json.loads((rendered/'footers.json').read_text())['/'+k]
 (p/'reader.json').write_text(dump(reader));(p/'records.jsonl').write_text(''.join(map(dump,new)))
 stats[k]={'archive':arch,'renderedSha256':sha256(raw).hexdigest(),'records':len(new),'effectiveDifferences':diff,'newLegacyScans':added,'legacyScanLinks':len(seen),'proof':proof}
report.write_text(dump(stats));print({k:(v['records'],v['effectiveDifferences'],v['newLegacyScans'],v['proof']) for k,v in stats.items()})
