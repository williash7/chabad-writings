"""R587 parity for standalone document menus, all archive pages and note links."""
from pathlib import Path
from hashlib import sha256
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.async_api import async_playwright,expect
from urllib.parse import parse_qs,urlsplit
import asyncio,gzip,json,sys
R=Path(__file__).resolve().parents[1];report=Path(sys.argv[1]);spec=json.loads(report.read_text());out=R/'proof'/report.stem;out.mkdir(parents=True,exist_ok=True);build=R/'dist';versions=json.loads((build/'asset-versions.json').read_text());live='https://williash7.github.io/chabad-writings/#/'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=build));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#/'
read=r'''([root,host])=>{const e=document.querySelector('['+root+']'),sr=e.querySelector('['+host+']')?.shadowRoot;const d=e.cloneNode(true);d.querySelectorAll('style').forEach(x=>x.remove());return {chrome:d.outerHTML,body:sr?[...sr.childNodes].filter(n=>n.localName!=='style').map(n=>n.outerHTML??n.textContent):[],text:sr?[...sr.childNodes].filter(n=>n.localName!=='style').map(n=>n.innerText??n.textContent).join('\n'):null,links:sr?[...sr.querySelectorAll('a')].map(a=>[a.textContent,a.getAttribute('href')]):[],ids:sr?[...sr.querySelectorAll('[id]')].map(x=>x.id):[]};}'''

async def check(b,k,m):
 bag=R/'content/books'/k; raw=(bag/'records.jsonl').read_bytes();compressed=build/'books'/k/'records.jsonl.gz';assert gzip.decompress(compressed.read_bytes())==raw and sha256(raw).hexdigest()==m['recordsSha256'];assert all(sha256(x.read_bytes()).hexdigest().startswith(versions[x.relative_to(build).as_posix()]) for x in compressed.parent.iterdir() if x.is_file());
 rows=[json.loads(l) for l in raw.splitlines()];assert m['pages']==len(rows);info=json.loads((bag/'reader.json').read_text());host=info['host'];root=host.removesuffix('-page')+'-reader';args=[root,host];a,p=await b.new_page(),await b.new_page();
 await asyncio.gather(p.goto(local+k,wait_until='domcontentloaded'),a.goto(live+k,wait_until='domcontentloaded'));await asyncio.gather(*(x.locator(f'[{root}] li a').first.wait_for() for x in [a,p]));x,y=await p.evaluate(read,args),await a.evaluate(read,args);assert x==y and x['chrome']==info['menu'],(k,'menu');n=len(rows);samples={0,n//4,n//2,3*n//4,n-1};notes=[];ids={};link_count=0;unique_menu=info.get('menuPages',{});assert len(unique_menu)==m.get('menuStates',0)
 if unique_menu:
  for key,shell in unique_menu.items():
   await asyncio.gather(*(q.evaluate('h=>{location.hash=h}',f'#/{k}?page={key}') for q in (a,p)));
   for q in (a,p):await q.wait_for_function('([r,markup])=>{const z=document.querySelector("["+r+"]")?.cloneNode(true);z?.querySelectorAll("style").forEach(n=>n.remove());return z?.outerHTML===markup}',arg=[root,shell],timeout=8000)
  samples.update(i for i,r in enumerate(rows) if r['id'] in ('body-438','index-431','index-482'))
 for i,r in enumerate(rows):
  key=r['id'];slot=f'[{host}="{key}"]';h=f'#/{k}?page={key}';
  await asyncio.gather(*(x.evaluate('u=>{location.hash=u}',h) for x in [a,p]));await asyncio.gather(*(x.wait_for_function('s=>document.querySelector(s)?.shadowRoot?.childNodes.length>1',arg=slot,timeout=8000) for x in [a,p]));x,y=await p.evaluate(read,args),await a.evaluate(read,args);assert x==y and x['text']==r['body'] and x['chrome']==r['shell'],(k,key,[e for e in x if x[e]!=y[e]]);ids[key]=set(x['ids']);assert r['anchorCount']==len(x['ids']);link_count+=len(x['links']);
  for caption,to in x['links']:
   if to.startswith('#/'):
    path=urlsplit(to[1:]);q=parse_qs(path.query);assert path.path=='/'+k and len(q.get('page',[]))==1,(k,key,to);notes.append((key,caption,q['page'][0],q.get('at',[None])[0],to))
  if i in samples:
   for width in (360,1280):
    for v,kind in [(a,'live'),(p,'split')]:
     await v.set_viewport_size({'width':width,'height':900});await v.evaluate('window.scrollTo(0,0)');await v.screenshot(path=str(out/f'{k}-{i}-{width}-{kind}.png'),animations='disabled');assert await v.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,key,width,kind)
 bad=[(f,t,at) for f,_,t,at,_ in notes if (t not in ids and t not in unique_menu) or at and at not in ids.get(t,set())];test=next(((f,t,at,to) for f,_,t,at,to in notes if at and t in ids and at in ids[t]),None)
 if test:
  f,t,at,to=test
  for v in (a,p):
   await v.evaluate('h=>{location.hash=h}',f'#/{k}?page={f}');await v.wait_for_function('s=>document.querySelector(s)?.shadowRoot?.childNodes.length>1',arg=f'[{host}="{f}"]');await v.locator(f'[{host}] a[href={json.dumps(to)}]').first.click();await v.wait_for_function('([s,id])=>document.querySelector(s)?.shadowRoot?.getElementById(id)?.hasAttribute("data-active")',arg=[f'[{host}="{t}"]',at]);
  if info['jump']:
   for v in (a,p):
    await v.evaluate('h=>{location.hash=h}',f'#/{k}');number='438' if unique_menu else '141';await v.locator('#'+info['jump']['field']).fill(number);await v.get_by_role('button',name='פתח עמוד',exact=True).click();await expect(v.locator(f'[{host}="body-{number}"]')).to_be_attached()
 await a.close();await p.close();print(k,n,'pages;',len(samples)*2,'paired screen states;',link_count,'internal links;',len(bad),'unresolved in r587 itself;',bool(test),'anchor click test',flush=True)
 return k,{'screens':len(samples)*2,'menuStates':len(unique_menu),'links':link_count,'sourceUnresolvedLinks':[list(x) for x in bad],'anchorClicked':bool(test)}

async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);res=await asyncio.gather(*(check(b,k,m) for k,m in spec.items()),return_exceptions=True);await b.close()
 for k,v in zip(spec,res):
  if isinstance(v,Exception):print(k,repr(v),flush=True)
 if any(isinstance(x,Exception) for x in res):raise SystemExit(1)
 print(sum(spec[k]['pages'] for k in spec),'pages',sum(m['screens'] for _,m in res),'pairs');
 if len(sys.argv)>2:Path(sys.argv[2]).write_text(json.dumps(dict(res),ensure_ascii=False,separators=(',',':'))+'\n')
asyncio.run(main())
