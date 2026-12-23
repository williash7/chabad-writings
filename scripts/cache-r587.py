"""Download only named route archives from the verified r587 reader map."""
import concurrent.futures,json,sys,urllib.request
from pathlib import Path
root=Path(__file__).resolve().parents[1];dest=Path(sys.argv[1]);dest.mkdir(exist_ok=True); all=json.loads((root/'reports/reader-map.json').read_text())['rows']
files={n for k in sys.argv[2:] for n in all[k]['load']+all[k]['citations']}
def get(n):
 p=dest/n
 if not p.exists():
  with urllib.request.urlopen('https://williash7.github.io/chabad-writings/'+n,timeout=25) as r:p.write_bytes(r.read())
 return p.stat().st_size
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as e: sizes=list(e.map(get,sorted(files)))
print('Cached',len(files),'pinned archives, total',sum(sizes),'bytes')
