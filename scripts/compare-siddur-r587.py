from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from hashlib import sha256
from playwright.async_api import async_playwright
import asyncio,gzip,json,sys
R=Path(__file__).resolve().parents[1];D=R/'dist';P=R/'proof/group-siddur';P.mkdir(parents=True,exist_ok=True);q=R/'content/books/orsiddur';report=json.loads((R/'reports/group-siddur.json').read_text()); raw=Path(sys.argv[1]).read_bytes();assert sha256(raw).hexdigest()==report['sha256'];source=json.loads(gzip.decompress(raw));rows=[json.loads(x) for x in (q/'records.jsonl').read_text().splitlines()];rmeta=json.loads((q/'reader.json').read_text()); assert source==rmeta['siddur']|{'leaves':{r['id']:r['source'] for r in rows}};
versions=json.loads((D/'asset-versions.json').read_text())
for name in ['reader.json','records.jsonl.gz']:
 key='books/orsiddur/'+name;bb=(D/key).read_bytes();assert sha256(bb).hexdigest()[:20]==versions[key];assert (gzip.decompress(bb) if name.endswith('.gz') else bb)==(q/name.removesuffix('.gz')).read_bytes()
class Server(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Server,directory=D));Thread(target=srv.serve_forever,daemon=True).start();L='https://williash7.github.io/chabad-writings/#/orsiddur';S=f'http://127.0.0.1:{srv.server_port}/#/orsiddur';
read='''()=>{const root=document.querySelector('.sid-test').cloneNode(true);root.querySelectorAll('style').forEach(n=>n.remove());root.querySelectorAll('input[style=""]').forEach(n=>n.removeAttribute('style'));root.normalize();function n(a){if(a.nodeType===3)return a.data;if(a.nodeType!==1)return null;return [a.localName,Object.fromEntries([...a.attributes].filter(v=>!['style'].includes(v.name)||v.value!=='').map(v=>[v.name,v.value]).sort()),[...a.childNodes].map(n).filter(v=>v!==null)];}return [n(root),document.querySelector('footer.kit-closing').textContent];}'''
async def goto(pair,search,css):
 await asyncio.gather(*(p.evaluate('search=>{location.hash="#/orsiddur"+search}',search) for p in pair));await asyncio.gather(*(p.locator(css).first.wait_for(timeout=6000) for p in pair));
async def match(pair,state):
 a,b=await asyncio.gather(*(p.evaluate(read) for p in pair));
 def diff(x,y,path=''):
  if type(x) is list and type(y) is list and len(x)==len(y):
   for i,(v,w) in enumerate(zip(x,y)):
    d=diff(v,w,path+'/'+str(i));
    if d:return d
   return None
  return None if x==y else (path,str(x)[:250],str(y)[:250]);
 assert a==b,(state,diff(a,b));
async def screens(pair,tag):
 for w in (360,1280):
  for p,label in zip(pair,('live','split')):
   await p.set_viewport_size({'width':w,'height':900});await p.evaluate('document.fonts.ready');await p.screenshot(path=P/f'{tag}-{w}-{label}.png',animations='disabled');
async def worker(b,items,behavior=False):
 a,p=await b.new_page(),await b.new_page();pair=[a,p];await asyncio.gather(a.goto(L,wait_until='domcontentloaded'),p.goto(S,wait_until='domcontentloaded'));await asyncio.gather(*(v.locator('[data-sid-supplement="1"]').wait_for() for v in pair));await match(pair,'base');done=0;pairScreens=0
 try:
  for n in items:
   row=source['leaves'][str(n)];index=row['area']=='subject-index';kind='index' if index else 'page' if row['area']=='body' else 'supplement';search=f'?{"index" if index else "page"}={n}';await goto(pair,search,f'[data-sid-{kind}="{n}"]');await match(pair,search);done+=1;
   if n in (1,2,8,104,207,311,388,396,402,403,414):await screens(pair,'page-'+str(n));pairScreens+=2
  checked=0
  if behavior:
   for id,ref in source['refs'].items():
    origin=ref['origin'];await goto(pair,f'?index={origin}&ref={id}',f'[data-sid-index="{origin}"]');await match(pair,'origin-'+id);
    for n in ref['pages']:
     search=f'?page={n}&ref={id}';await goto(pair,search,f'[data-sid-page="{n}"] [data-sid-back="{id}"]');await match(pair,search);checked+=1;
     if (id,n) in [('1',ref['pages'][0]),('37',ref['pages'][0])]:await screens(pair,'ref-'+id+'-'+str(n));pairScreens+=2
   for search in ('?index=1','?page=999','?page=5&page=6','?page=1&index=388','?page=8&ref=9','?foo=1','?ref=34&page=302'):
    await goto(pair,search,'[data-sid-invalid]');await match(pair,search)
   for v in pair:
    first=next((refid,r) for refid,r in source['refs'].items() if len(r['pages'])>1 and r['marks'].get(str(r['pages'][0])));rid,ref=first;n=ref['pages'][0];await v.evaluate('n=>{location.hash="#/orsiddur?index="+n}',ref['origin']);await v.locator(f'#sid-ref-{rid}').click();await v.wait_for_function('()=>document.activeElement?.hasAttribute("data-sid-matched")');await v.locator(f'[data-sid-range="{ref["pages"][-1]}"]').click();await v.locator(f'[data-sid-page="{ref["pages"][-1]}"]').wait_for();await v.locator(f'[data-sid-back="{rid}"]').click();await v.wait_for_function('rid=>document.activeElement?.id==="sid-ref-"+rid',arg=rid);
    inp=v.locator('#sid-jump');await inp.fill('415');await inp.press('Enter');await v.locator('.sid-jump [role=status]').wait_for();await inp.fill('414');await inp.press('Enter');await v.locator('[data-sid-supplement="414"]').wait_for();await v.locator('.sid-adjacent a').first.click();await v.locator('[data-sid-supplement="413"]').wait_for();
  return [done,pairScreens,checked]
 finally:await a.close();await p.close()
async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);values=await asyncio.gather(*(worker(b,range(i,415,4),i==1) for i in range(1,5)));await b.close();print(values);n,ss,ref=map(sum,zip(*values));assert n==414 and ref==64;print(n,'base leaf states; 40 origins;',ref,'reference target states;',ss,'paired screens');(R/'reports/group-siddur-runtime.json').write_text(json.dumps({'leaves':n,'origins':40,'targetStates':ref,'pairedScreens':ss,'invalidStates':7},indent=2)+'\n')
asyncio.run(main())
