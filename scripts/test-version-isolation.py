"""A single text change invalidates the book asset and changed search shards only."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json,shutil,subprocess,sys
root=Path(__file__).resolve().parents[1]
with TemporaryDirectory() as tmp:
 p=Path(tmp);shutil.copytree(root/'content',p/'content');(p/'scripts').mkdir();shutil.copy(root/'scripts/build-data.py',p/'scripts')
 def versions():
  subprocess.run([sys.executable,str(p/'scripts/build-data.py')],cwd=p,check=True);return json.loads((p/'public/asset-versions.json').read_text())
 a=versions();f=p/'content/books/lksy12/records.jsonl';rows=f.read_text().splitlines();r=json.loads(rows[0]);r['paras'][0]+=' zzzassetisolationtest';rows[0]=json.dumps(r,ensure_ascii=False,separators=(',',':'));f.write_text('\n'.join(rows)+'\n');b=versions();changed={k for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}
 assert 'books/lksy12/records.jsonl.gz' in changed and len(changed)>1 and all(k=='books/lksy12/records.jsonl.gz' or k.startswith('search/') for k in changed),changed
 print('Per-asset versions isolated to',', '.join(sorted(changed)))
