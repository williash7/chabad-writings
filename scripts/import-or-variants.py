"""Build gzip-ready per-volume reading states without changing the exact r587 archives."""
from pathlib import Path
from hashlib import sha256
from html.parser import HTMLParser
import gzip,json,re,sys,collections
R=Path(__file__).resolve().parents[1];D=Path(sys.argv[1]);C=Path(sys.argv[2]);slug=sys.argv[3];P=json.loads((D/'route-plan.json').read_text());evidence=json.loads((D/'provenance.json').read_text());select=sys.argv[4:];assert select
CSS_SAFE=re.compile(r'(?i)url\s*\(|@import|expression\s*\(|\\|<!--|</style');
def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'
def read(f):
 g=(D/f).read_bytes();assert sha256(g).hexdigest()==evidence[f]['sha256'];return json.loads(gzip.decompress(g))
class Links(HTMLParser):
 def __init__(self):super().__init__();self.href=[];self.buttons=0
 def handle_starttag(self,t,attrs):
  if t=='a':self.href.extend(v for k,v in attrs if k=='href')
  if t=='button':self.buttons+=1

def one(k):
 plan=P[k];body=read(plan['body']);leaves={v['id']:v for f in plan['openings'] for v in read(f)['leaves'] if k!='chanukahor' or v['id']=='chanukah'};openings={f:read(f)['search'] for f in plan['openings']};
 capture={}
 for f in sorted(C.glob(k+'-*.jsonl')):
  for s in map(json.loads,f.open()):
   assert s['query'] not in capture,(k,s['query']);capture[s['query']]=s
 assert set(capture)==set(plan['states']),(k,len(capture),len(plan['states']),set(plan['states'])-set(capture));
 known=collections.defaultdict(list);csss=set();footers=set();seen_links=collections.Counter();possible={}; nav_transients=0
 for query,s in capture.items():
  csss.add(s['css']);footers.add(s['footer']);idx=s['choices']['index'] if s['choices'] else None
  if idx is not None:known[idx].append(s)
  links=Links();links.feed(s['markup']);assert links.buttons==len(s['controls']),(k,query,links.buttons,len(s['controls']));seen_links.update(links.href)
  assert bool(s['leaf'])!=bool(s['choices']),(k,query,'both or neither active');
  for step in s['nav'].values():
   assert step['changed'] and step['query']!=query and step['query'] in capture,(k,query,step);t=capture[step['query']];resolved=t['choices']['index'] if t['choices'] else None;
   if resolved!=step['index']:nav_transients+=1
   step['index']=resolved
  if s['choices']:
   for i,t in s['choices']['pages']:possible.setdefault(i,t);assert possible[i]==t,(k,query,i,t,possible[i])
 assert set(known)==set(range(len(body))) and len(csss)==len(footers)==1 and all(not CSS_SAFE.search(v) for v in csss),(k,len(known),len(body),len(csss),len(footers));
 metadata=capture['']['choices'];assert metadata and all(s['choices']['sections']==metadata['sections'] and s['choices']['labels']==metadata['labels'] for s in capture.values() if s['choices']);
 pref={};qbody={};search=[]
 for i,r in enumerate(body):
  def rank(s):
   target=s['permalink'];q=s['query'];return (0 if target==f'#/{k}?'+q else 1 if q.startswith('page=') and '&' not in q and q!='page=unavailable' else 2 if q=='pid='+r['pid'] else 3 if q.startswith('scan=') else 4)
  cand=sorted(known[i],key=rank)[0];assert cand['choices']['index']==i;pref[str(i)]=cand['query'];qbody[cand['query']]=i;search.append({'id':r['pid'],'sec':r['sec'],'pg':possible[i],'body':cand['body'],'legacyQuery':cand['query'],'source':r})
 for id,leaf in leaves.items():
  q='page='+id;s=capture[q];search.append({'id':id,'pg':s['heading'],'body':s['body'],'legacyQuery':q,'source':leaf});assert s['leaf']==id
 folders=collections.defaultdict(list);lookup={}
 for alias,s in capture.items():
  stats=plan['states'][alias];leaf=s.pop('leaf');s.pop('css');s.pop('footer');s.pop('body');s.pop('heading');choice=s['choices'];
  if choice:
   for name in ('sections','labels','summary'):choice.pop(name)
  volume=(int(body[choice['index']]['pid'][4])-5 if choice else (4 if leaf.startswith('iv-') else 3 if leaf.startswith('iii-') else 2 if leaf.startswith('ii-') else 1)) if k=='orvayikra' else 1;
  assert 1<=volume<=4,(k,alias,volume);part=str(volume);lookup[alias]=part;folders[part].append(s)
 folder=R/'content/books'/k;assert (folder/'card.json').exists();(folder/'variants').mkdir(exist_ok=True);(folder/'records.jsonl').write_text(''.join(map(dump,search)));(folder/'opening-search-source.jsonl').write_text(''.join(dump({'archive':f,'search':x}) for f,x in openings.items()));
 for part,states in folders.items():(folder/'variants'/f'{part}.jsonl').write_text(''.join(map(dump,states)))
 first={}
 for i in range(len(body)):first.setdefault(known[i][0]['choices']['section'],i)
 persisted=json.loads((C/f'{k}-00.jsonl').open().readline());assert persisted['query']=='';meta={'kind':'variants','wrapper':True,'css':next(iter(csss)),'footer':next(iter(footers)),'lookup':lookup,'byIndex':pref,'firstBySection':first,'sections':persisted['choices']['sections'],'labels':persisted['choices']['labels'],'summary':persisted['choices']['summary']};(folder/'reader.json').write_text(dump(meta));
 return {'rows':len(body),'leaves':len(leaves),'states':len(capture),'parts':{x:len(v) for x,v in folders.items()},'links':sum(seen_links.values()),'controls':sum(len(s['controls']) for s in capture.values()),'nav':sum(len(s['nav']) for s in capture.values()),'transientNavigationReads':nav_transients,'archives':{f:evidence[f] for f in [plan['body'],*plan['openings']]}}
G={k:one(k) for k in select};(R/f'reports/group-{slug}.json').write_text(json.dumps(G,ensure_ascii=False,indent=2)+'\n');print(G)
