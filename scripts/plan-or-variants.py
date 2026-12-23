"""Build address coverage from scoped r587 route tables and exact raw archives."""
from pathlib import Path
from hashlib import sha256
import re,json,gzip,sys
D=Path(sys.argv[1]);S=Path(sys.argv[2]);plan=Path(sys.argv[3]);j=S.read_text();assert sha256(S.read_bytes()).hexdigest()=='ae32fb1efad3bc8370005d66cd669ff7fdc391b098174e9bee17695e8ba53be4';base=json.loads((D/'provenance.json').read_text());
ids={'orbereishitv':('orbereishitv-BIvruLbz.zip',['orbereishitv-opening-c9a1b562.zip']),'chanukahor':('chanukahor-DiV0QD3T.zip',['orbereishitv-opening-c9a1b562.zip']),'orvayikra':('orvayikra-C9c6u-Xa.zip',['orvayikra-i-opening-f7828d71.zip','orvayikra-ii-opening-0cd58b24.zip','orvayikra-iii-opening-c8ffd6e6.zip','orvayikra-iv-opening-fb01c448.zip'])}
def get(p):
 b=(D/p).read_bytes();assert sha256(b).hexdigest()==base[p]['sha256'];return json.loads(gzip.decompress(b))
printV=json.loads(re.search(r'const OtVPrint=new Map\(Object.entries\((\{[^\n]+?\})\)\);',j)[1]);
for raw in re.findall(r'^for\(const \[k,v\] of Object.entries\((\{[^\n]+?\})\)\) OtVPrint.set\(k,v\);',j,re.M):printV.update(json.loads(raw));
non=set(json.loads(re.search(r'const Ot5NonBody=new Set\((\[[^\n]+\])\);',j)[1]));excludes=set(json.loads(re.search(r'leaf<1\|\|leaf>371\|\|(\[[^\]]+\])\.includes\(leaf\)',j)[1]));
def print5(p):
 n=int(p[5:]);return n+(1661 if n<=110 else 1662 if n<=295 else 1664 if n<=349 else 1666) if n>=8 and n<=371 and n not in non else None
result={}
for k,(body,opens) in ids.items():
 rows=get(body);leaves={p['id']:p for f in opens for p in get(f)['leaves'] if k!='chanukahor' or p['id']=='chanukah'};pid={r['pid']:i for i,r in enumerate(rows)};assert len(pid)==len(rows);
 prints=printV if k=='orvayikra' else {str(print5(p)):p for p in pid if print5(p) and (k!='chanukahor' or 1825<=print5(p)<=1938)};
 states={'':{},'page=unavailable':{'invalid':True},'page=title&page=opening':{'invalid':True}};
 for p in leaves:states['page='+p]={'leaf':p}
 for k2,p in prints.items():
  if k2 not in leaves:states['page='+k2]={'index':pid.get(p),'pid':p}
 for p,i in pid.items():
  invalid=k=='orbereishitv' and int(p[5:]) in excludes
  states['pid='+p]={'invalid':True,'sourceIndex':i} if invalid else {'index':i,'sourceIndex':i}
 if k=='orvayikra':
  scans={};
  for i,r in enumerate(rows):
   if r['pid'].startswith('23816') and isinstance(r.get('scanPage'),int) and r['scanPage']>0:scans.setdefault(r['scanPage'],i)
  for x,i in sorted(scans.items()):states[f'scan={x}']={'index':i}
  for sample in ('scan=999','pid=23816000999','pid=23817000999','pid=23818000999','pid=23819000999'):states[sample]={}
 else:states['scan=1']={'invalid':True}
 result[k]={'body':body,'openings':opens,'states':states,'rowCount':len(rows),'leafCount':len(leaves),'unmatchedPrint':{a:p for a,p in prints.items() if a not in leaves and p not in pid}};
 print(k,len(rows),'rows;',len(leaves),'opening leaves;',len(states),'query states;',sum('index' in x for x in states.values()),'index expectations;',len(result[k]['unmatchedPrint']),'canonical print keys without a raw matching PID',flush=True)
plan.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
