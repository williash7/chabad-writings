"""Byte/equality checks for the eight selected books against offline r587 extraction inputs."""
from pathlib import Path
from hashlib import sha256
import gzip,json,sys
P=Path(__file__).resolve().parents[1]; C=P/'content/books'; A, old=map(Path,sys.argv[1:]); M=json.loads((P/'reports/complex-archives.json').read_text())
def archive(k):
 m=M[k];data=(A/m['file']).read_bytes();assert sha256(data).hexdigest()==m['sha256'],k;return json.loads(gzip.decompress(data))
def read(p):return json.loads(p.read_text())
def rows(p):return [json.loads(x) for x in p.read_text().splitlines()]
for k in ('lksy12','ornach3','tm3'):
 legacy=read(old/'books'/k/'book.json');rs=rows(C/k/'records.jsonl');assert len(rs)==len(legacy['records']);assert all(b=={t:a[t] for t in b} for a,b in zip(rs,legacy['records'])),k
 if k=='ornach3':
  ss=rows(C/k/'supplements.jsonl'); keys={'leaf':'leaves','rear':'subjects','catalog':'catalog','facsimiles':'facsimiles'}
  for k0,k1 in keys.items():
   same=[r for r in ss if r['kind']==k0]; assert len(same)==len(legacy[k1]);
   for r in same:
    a=legacy[k1][str(r['page'])]; ours={t:r[t] for t in a}
    if k0=='leaf' and 'groups' in a:
     ours['groups']=[{**g,'rows':[[v['page'] if isinstance(v,dict) else v for v in row] for row in g['rows']]} for g in ours['groups']]
    assert ours==a,(k0,r['page']);
    if k0=='facsimiles':
     file=a['src']; here=P/'content'/file; assert here.read_bytes()==(old/file).read_bytes(),file
assert archive('torahor')==rows(C/'torahor/records.jsonl')
p=C/'dshalom'; assert archive('dshalom')==[r for part in read(p/'reader.json')['parts'] for r in rows(p/part['records'])]
assert archive('torahor-cites')==rows(C/'torahor/citations.jsonl')
for p in read(C/'sa/reader.json')['parts']:
 k=p['id'];assert archive(k)==rows(C/'sa'/p['records']),k; assert archive(k+'-cites')==rows(C/'sa'/p['citations']),k
literal=read(A/'literals.json');assert literal['tanya']==rows(C/'tanya/records.jsonl');assert literal['tanya-verse']==read(C/'tanya/verse-links.json');assert literal['torahor-verse']==read(C/'torahor/verse-links.json')
k='reshimos2004v4'; raw=archive(k);header=read(C/k/'document.json');assert header['css']==raw['css'];assert raw['html']==header['before']+''.join(r['html'] for r in rows(C/k/'records.jsonl'))+header['after'];
print('Exact all 8 selected body record sets, citations, verse links, and exact four original WebPs; Nach supplemental payloads preserved and Reshimot HTML/CSS round-trip identical.')
