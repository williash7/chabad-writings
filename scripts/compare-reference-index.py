"""Check the three index routes against r587, including every verse and reference row."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from hashlib import sha256
from playwright.async_api import async_playwright,expect
import asyncio,json,sys
R=Path(__file__).resolve().parents[1];out=R/'proof/group-reference-index';out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#'
manifest=json.loads((R/'dist/asset-versions.json').read_text());files={n:(R/'content'/n).read_bytes() for n in ('shared/verseidx.json','shared/reference-chrome.json','shared/data.json')};assert all(b==(R/'dist'/n).read_bytes() and sha256(b).hexdigest().startswith(manifest[n]) for n,b in files.items());v=json.loads(files['shared/verseidx.json']);order=json.loads(files['shared/reference-chrome.json'])['bookOrder'];d=json.loads(files['shared/data.json']);scope='main .kit-group';capture='''e=>e.map(g=>({title:g.querySelector('h2')?.textContent??null,text:g.innerText,links:[...g.querySelectorAll('a')].map(a=>[a.textContent,a.getAttribute('href')])}))'''
verse='''e=>e.map(r=>[r.querySelector('.kit-row-name').textContent,r.querySelector('.kit-row-value').textContent,[...r.querySelectorAll('a')].map(a=>[a.textContent,a.getAttribute('href')])])'''
sa=json.loads((R/'content/books/sa/reader.json').read_text())['parts'];pages={x['id'] for x in d['pages']};refs={n:sum(1 for _ in (R/'content/books'/n/'records.jsonl').open()) for n in ('lt','torahor','tanya','mm')};refs['sa']=[sum(1 for _ in (R/'content/books/sa'/p['records']).open()) for p in sa];assert len(refs['sa'])==13

def endpoints(row):
 kind,k,pos,label=row
 if kind=='ls':assert k in pages;return f'#/read/{k}',f'#/read/{k}',f'ליקוטי שיחות, עמוד {label}, הערה {pos}'
 if kind=='sa':assert 0<=pos<refs['sa'][k];return '#/sa',f'#/sa?part={sa[k]["id"]}&entry={pos+1}',label
 key={'to':'torahor','lt':'lt','mm':'mm','tanya':'tanya'}[k];assert 0<=pos<refs[key];path='#/'+key
 return (path+'/'+str(pos+1),path+'/'+str(pos+1),label) if k=='tanya' else (path,path+'?entry='+str(pos+1),label)

async def open_pair(b,r):
 a,p=await b.new_page(),await b.new_page();await asyncio.gather(a.goto(live+r,wait_until='domcontentloaded'),p.goto(local+r,wait_until='domcontentloaded'));await asyncio.gather(a.locator(scope+' h2').first.wait_for(),p.locator(scope+' h2').first.wait_for());return a,p

async def take(p,a,name,full=False):
 for width in (360,1280):
  for w,side in [(p,'split'),(a,'live')]:
   await w.set_viewport_size({'width':width,'height':900});await w.evaluate('window.scrollTo(0,0)');assert await w.evaluate('document.documentElement.scrollWidth<=innerWidth');await w.screenshot(path=str(out/f'{name}-{width}-{side}.png'),animations='disabled',full_page=full)

async def static(b,r):
 a,p=await open_pair(b,r);sel=scope+(',main .kit-note' if r=='/arch' else '');x,y=await a.locator(sel).evaluate_all(capture),await p.locator(sel).evaluate_all(capture);assert x==y,(r,[(x[i]['title'],y[i]['title']) for i in range(min(len(x),len(y)))]);await take(p,a,r[1:]);await a.close();await p.close();return len(x)

async def verses(b):
 a,p=await open_pair(b,'/verses');x,y=await a.locator(scope).evaluate_all(capture),await p.locator(scope).evaluate_all(capture);assert x==y
 n=0;links=0;tests={};books=[k for k in order if k in v];loc='main .chs-chips button'; chips=await a.locator(loc).all_text_contents();assert chips==await p.locator(loc).all_text_contents() and len(chips)==len(books); samples={0,len(books)//4,len(books)//2,3*len(books)//4,len(books)-1};await take(p,a,'verses-entry')
 for i,k in enumerate(books):
  for t in [p,a]:await t.locator(loc).nth(i).evaluate('x=>x.click()')
  x,y=await a.locator('.kit-row').evaluate_all(verse),await p.locator('.kit-row').evaluate_all(verse);raw=[(int(c),int(j),r) for c,vs in v[k].items() for j,r in vs.items()];raw.sort(key=lambda x:x[:2]);assert len(raw)==len(x)==len(y),(k,len(raw),len(x),len(y));n+=len(raw)
  for j,((c,z,m),e,f) in enumerate(zip(raw,x,y)):
   want=[endpoints(r) for r in m];links+=len(want);ident=[f'{k} {c}:{z}',str(len(want))];assert e==ident+[[[l,s] for s,t,l in want]] and f==ident+[[[l,t] for s,t,l in want]],(k,c,z,e,f,want[:3]);
   for h,r in enumerate(m):tests.setdefault(r[0]+(':'+r[1] if r[0]=='tx' else ''),(i,j,h))
  if i in samples:await take(p,a,'verses-book-'+str(i))
 await a.close();await p.close();return n,links,tests

async def linked(b,tests):
 for key,(i,j,h) in tests.items():
  a,p=await open_pair(b,'/verses')
  for w in (p,a):
   await w.locator('main .chs-chips button').nth(i).evaluate('x=>x.click()');await w.locator('.kit-row').nth(j).locator('a').nth(h).click();await w.locator('main .chs-body').first.wait_for(state='attached')
  x,y=await a.locator(scope+' h2').first.text_content(),await p.locator(scope+' h2').first.text_content();assert x==y,(key,x,y);print(key,x,flush=True);await a.close();await p.close()

async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);a,c,(n,l,t)=await asyncio.gather(static(b,'/arch'),static(b,'/sections'),verses(b));await linked(b,t);await b.close()
 print(a,'architecture blocks,',len(d['sections']),'section links,',n,'verses,',l,'citations,',len(t),'citation destination probes')
 if len(sys.argv)>1:Path(sys.argv[1]).write_text(json.dumps({'files':{k:sha256(b).hexdigest() for k,b in files.items()},'routes':['/arch','/sections','/verses'],'architectureBlocks':a,'sectionLinks':len(d['sections']),'verseRows':n,'citationLinks':l,'verifiedDestinationTypes':list(t)},ensure_ascii=False,separators=(',',':'))+'\n')
asyncio.run(main())
