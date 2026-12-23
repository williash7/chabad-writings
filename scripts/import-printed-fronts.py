"""Preserve source leaves and validated front display data under each book."""
import hashlib,json,re,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);report=Path(sys.argv[2]);e=json.loads(report.read_text());
def put(p,a):p.write_text(json.dumps(a,ensure_ascii=False,separators=(',',':'))+'\n')
for k in sys.argv[3:]:
 f=cache/(k+'.json');d=json.loads(f.read_text());p=root/'content/books'/k; out=p/'front';out.mkdir(exist_ok=True); meta=json.loads((p/'reader.json').read_text());meta['front']=True
 # The front/style data are scoped to this book and never execute JavaScript.
 css=d['captured']['title']['css']; assert css and not re.search(r'url\s*\(|@import|\\|expression\s*\(',css,re.I),k
 raw=''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in d['raw']);(p/'front-source.jsonl').write_text(raw)
 put(p/'front-style.json',{'css':css})
 for key,r in d['captured'].items():
  assert re.fullmatch('[a-z0-9-]+',key);put(out/(key+'.json'),{x:r[x] for x in ('header','body')})
 put(p/'reader.json',meta);e[k]['fronts']=len(d['raw']);e[k]['frontHash']=hashlib.sha256(raw.encode()).hexdigest();e[k]['frontQueries']=list(d['captured'])
put(report,e)
