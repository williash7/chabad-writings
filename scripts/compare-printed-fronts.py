"""Verify all published front leaves, legacy aliases, text, links and figures at two widths."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.async_api import async_playwright,expect
from urllib.parse import quote
import asyncio,gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);f=Path(sys.argv[2]);meta=json.loads(f.read_text());out=R/'proof'/f.stem;out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#';limit=asyncio.Semaphore(5)
def flatten(n,links,strings):
 if isinstance(n,str):strings.append(n);return
 tag,attr,children=n
 if tag=='a':links.append(attr['href']);
 for c in children:flatten(c,links,strings)
async def check(browser,k,m):
 async with limit:
  d=json.loads((cache/(k+'.json')).read_text());p=R/'content/books'/k;raw=(p/'front-source.jsonl').read_bytes();assert sha256(raw).hexdigest()==m['frontHash'] and d['raw']==[json.loads(x) for x in raw.split(b'\n') if x] and len(d['raw'])==m['fronts'];assert gzip.decompress((R/'dist/books'/k/'front-source.jsonl.gz').read_bytes())==raw
  present=set(a['id'] for a in d['raw']); total=0;tab=await browser.new_page(); requests=[];tab.on('request',lambda req:requests.append(req.url));
  for width in (360,1280):
   await tab.set_viewport_size({'width':width,'height':880})
   for leaf,z in d['captured'].items():
    source={x:z[x] for x in ('header','body')};assert source==json.loads((p/'front'/(leaf+'.json')).read_text())
    links=[];strings=[]
    for n in ([z['header']] if z['header'] else [])+z['body']:flatten(n,links,strings)
    await tab.goto(local+'/'+k+'?front='+quote(leaf),wait_until='domcontentloaded');root=tab.locator('[data-printed-front="'+leaf+'"]'); await expect(root).to_be_visible();assert not any('/records.jsonl.gz' in x for x in requests),k
    actual=await root.evaluate("e=>{return {links:[...e.querySelectorAll('a')].map(x=>x.getAttribute('href')),text:[...e.children].filter(x=>x.tagName!=='STYLE').map(x=>x.textContent).join('')}}");assert actual['links']==links and actual['text']==''.join(strings),(k,leaf,width)
    if leaf in ('title','general'):
     await tab.screenshot(path=str(out/f'{k}-front-{leaf}-{width}-split.png'),animations='disabled'); other=await browser.new_page(viewport={'width':width,'height':880});await other.goto(live+'/'+k+'?front='+leaf,wait_until='domcontentloaded');await other.locator('[data-front-sheet="'+leaf+'"]').wait_for();await other.screenshot(path=str(out/f'{k}-front-{leaf}-{width}-live.png'),animations='disabled');await other.close()
    if leaf in ('iii','v'):
     mark=root.locator('button[id*="-front-ref-"]').first
     if await mark.count():
      start=await mark.get_attribute('id');await mark.click();await tab.wait_for_function('(x)=>document.activeElement.id===x',arg=start.replace('-front-ref-','-front-note-'),timeout=3500)
      back=root.locator('[id='+json.dumps(start.replace('-front-ref-','-front-note-'))+'] button').first
      if await back.count():await back.click();await tab.wait_for_function('(x)=>document.activeElement.id===x',arg=start,timeout=3500)
    assert await tab.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,leaf,width)
    total+=1
   if k=='tm52':
    for alias in ('1','2','viii'):
     await tab.goto(local+'/'+k+'?page='+alias);await expect(tab.locator('[data-printed-front="'+alias+'"]').first).to_be_visible();total+=1
  await tab.close();print(k,len(present),'exact rows,',total,'front view checks',flush=True);return total
async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);r=await asyncio.gather(*(check(b,k,m) for k,m in meta.items() if len(sys.argv)==3 or k in sys.argv[3:]));await b.close()
 print(sum(r),'front viewport checks',flush=True)
asyncio.run(main())
