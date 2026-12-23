"""Import live r587 text with its captured page, inline-note and control states."""
from pathlib import Path
from hashlib import sha256
import gzip,json,re,sys
R=Path(__file__).resolve().parents[1]; LIVE,REND,ACT=map(Path,sys.argv[1:4]);G={};
def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'
for n in (1,2,3):
 k=f'reshimos2004v{n}';m=json.loads((REND/(k+'-capture-meta.json')).read_text()); gz=(LIVE/m['archive']).read_bytes();assert sha256(gz).hexdigest()==m['sha256']; canonical=json.loads(gzip.decompress(gz));rows=[json.loads(x) for x in (REND/(k+'-capture.jsonl')).open()];assert [r['source'] for r in rows]==canonical and len(rows)==m['records'];
 raw=(ACT/(k+'-controls.json'));actions=json.loads(raw.read_text()) if n!=1 else {}; count=0;cross=0;focus=0
 for i,r in enumerate(rows):
  assert all('parent' in popup for popup in r['popups']);a=actions.get(str(i),{'base':[],'panes':{}});assert set(a['panes'])=={str(v['slot']) for v in r['popups'] if v['buttonCount']};assert all(len(a['panes'].get(str(v['slot']),[]))==v['buttonCount'] for v in r['popups']);
  for v in a['base']+sum(a['panes'].values(),[]):
   count+=1;cross+=v['page']!=i;focus+=bool(v['focus']);assert 0<=v['page']<len(rows) and (v['page']!=i or v['focus']),(k,i,v)
  if str(i) in actions:r['controls']=a
  r['pg']=r.pop('label');r['sec']=r.pop('section');r.pop('odd');r['notes']=r['source'].get('notes',[])
 data=''.join(map(dump,rows)).encode();folder=R/'content/books'/k;assert (folder/'card.json').exists();(folder/'records.jsonl').write_bytes(data);(folder/'reader.json').write_text(dump({'kind':'reshimos-classic',**{x:m[x] for x in ('title','sections','labels','footer')}}));
 G[k]={x:m[x] for x in ('archive','sha256','records','popups')}|{'url':'https://williash7.github.io/chabad-writings/'+m['archive'],'controls':count,'crossPageControls':cross,'focusControls':focus,'tocSections':len(m['sections']),'recordsSha256':sha256(data).hexdigest()}
(R/'reports/group-reshimos-i-iii.json').write_text(json.dumps(G,ensure_ascii=False,indent=2)+'\n');print(G)
