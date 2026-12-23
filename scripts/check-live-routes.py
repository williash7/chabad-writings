"""Browser census of the 342 explicit r587 routes, without counting a fallback as migration."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
import asyncio,json,sys
R=Path(__file__).resolve().parents[1];root=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]);route_map=json.loads((R/'reports/reader-map.json').read_text())['routes'];routes=sorted(route_map);assert len(routes)==342; local_only='--local-only' in sys.argv[3:];subset=next((x.split('=',1)[1] for x in sys.argv[3:] if x.startswith('--recheck=')),None)
batch=next((x.split('=',1)[1] for x in sys.argv[3:] if x.startswith('--routes=')),None);workers=next((int(x.split('=',1)[1]) for x in sys.argv[3:] if x.startswith('--workers=')),8)
if batch:
 chosen=Path(batch).read_text().splitlines();assert all(r in routes for r in chosen) and len(set(chosen))==len(chosen);routes=chosen
if subset:routes=[r for r,v in json.loads(Path(subset).read_text()).items() if not v['localReader']]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root));Thread(target=server.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{server.server_port}/#';live='https://williash7.github.io/chabad-writings/#'
read='''()=>{const m=document.querySelector('main')?.querySelector('main')??document.querySelector('main');if(!m)return {status:'no-main'};const h=e=>e?.textContent.trim()??null;const embedded=m.querySelector('[data-document-reader],[data-r4-reader]')?.shadowRoot,host=embedded??m;const ready=host.querySelector('.kit-group,.chs-body,section,article,.kit-callout,h2');const current=host.querySelector('h1');const first=host.querySelector('h2');const p=[...m.querySelectorAll('p[role=status],p[role=alert]')].map(h);const fallback=[...m.querySelectorAll('a')].some(a=>a.textContent.trim()==='פתיחה באתר החי');const errors=p.some(x=>/לא ניתן לטעון|העמוד לא נמצא/.test(x));const pending=p.some(x=>/^טוען/.test(x));return {status:fallback?'fallback':errors?'error':pending?'loading':ready&&(current||first)?'reader':current?'heading-only':'missing',heading:h(current),page:h(first),leaf:m.querySelector('[data-legacy-leaf]')?.getAttribute('data-legacy-leaf')??null};}'''

async def visit(p,base,r):
 try:
  res=await p.goto(base+r,wait_until='domcontentloaded',timeout=14000)
  if res and res.status>=400:return {'status':'http-'+str(res.status)}
  latest=None
  for _ in range(120 if r=='/reshimos2004v4' else 35):
   latest=await p.evaluate(read)
   if latest['status'] in ('reader','fallback','error'):return latest
   await p.wait_for_timeout(75)
  return latest
 except Exception as e:return {'status':'unverified','type':type(e).__name__}

async def worker(b,queue,store):
 p=await b.new_page();a=await b.new_page()
 while not queue.empty():
  try:r=queue.get_nowait()
  except asyncio.QueueEmpty:break
  v=await visit(p,local,r) if local_only else None;c={'status':'not-checked'} if local_only else None
  if not local_only:v,c=await asyncio.gather(visit(p,local,r),visit(a,live,r))
  nested=r.count('/')>1;good=v['status']=='reader' and (not nested or v.get('leaf')==r.rsplit('/',1)[1] or c.get('page') and v.get('page')==c['page']);store[r]={'local':v,'canonical':c,'localReader':bool(good),'exactHeadings':v['status']=='reader' and c['status']=='reader' and v.get('heading')==c.get('heading') and v.get('page')==c.get('page')};queue.task_done()
  if len(store)%12==0:
   path=out.with_suffix('.partial.json');tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(store,ensure_ascii=False,separators=(',',':'))+'\n');tmp.replace(path)
 await p.close();await a.close()

async def main():
 q=asyncio.Queue();full={}
 for r in routes:q.put_nowait(r)
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);await asyncio.gather(*(worker(b,q,full) for _ in range(workers)));await b.close()
 counts={}
 for r,items in sorted(full.items()):
  key=(items['local']['status'],items['canonical']['status']);counts[' / '.join(key)]=counts.get(' / '.join(key),0)+1
 print(len(full),'checked;',sum(v['localReader'] for v in full.values()),'local readers with nested routing checked;',counts);out.write_text(json.dumps(full,ensure_ascii=False,separators=(',',':'))+'\n')
 for r,x in sorted(full.items()):
  if not x['localReader']:print(r,x['local']['status'],x['canonical']['status'])
 out.with_suffix('.partial.json').unlink(missing_ok=True)
 if len(full)!=len(routes):raise SystemExit(2)
 if any(not r['localReader'] for r in full.values()):raise SystemExit(3)
asyncio.run(main())
