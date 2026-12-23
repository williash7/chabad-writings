"""Confirm all old Yiddish URLs, five screen pairs and reader interactions."""
from pathlib import Path
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright,expect
import asyncio,gzip,importlib.util,json
R=Path(__file__).resolve().parents[1];spec=importlib.util.spec_from_file_location('witness',R/'scripts/capture-yiddish-reader.py');w=importlib.util.module_from_spec(spec);spec.loader.exec_module(w);out=R/'proof/group-yiddish-lksy1';out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();L=f'http://127.0.0.1:{srv.server_port}/#/read/'
g=(R/'content/books/read/records.jsonl').read_bytes();rows=[json.loads(x) for x in g.splitlines()];assert g==gzip.decompress((R/'dist/books/read/records.jsonl.gz').read_bytes());stats=json.loads((R/'reports/group-yiddish-lksy1.json').read_bytes());assert sha256(g).hexdigest()==stats['recordsSha256'] and sha256(w.source).hexdigest()==stats['sourceSha256']; assert w.keys==[x['id'] for x in rows]

async def page(p,i,base):
 k=w.keys[i];await p.goto(base+k,wait_until='domcontentloaded');await expect(p.locator('.chs-part select')).to_have_value(k);return await p.evaluate(w.DOM)

async def data(b,indices):
 p=await b.new_page();await p.goto(L+w.keys[indices[0]],wait_until='domcontentloaded');
 for i in indices:
  r=rows[i];k=r['id'];
  if i!=indices[0]:await p.evaluate('key=>{location.hash="#/read/"+key}',k)
  await p.wait_for_function('key=>document.querySelector("main .chs-part select")?.value===key',arg=k,timeout=7000);o=await p.evaluate(w.DOM);labels={n['n']:n['label'] for n in r['notes']};expected={'heading':r['heading'],'status':r['status'],'nav':(['#/read/'+w.keys[i-1]] if i else [])+(['#/read/'+w.keys[i+1]] if i+1<len(w.keys) else []),'body':[[['span',s['v']] if s['k']=='t' else ['button',labels.get(s['n'],'')] for s in para] for para in r['paras']],'notes':[[n['caption'],n['parts']] for n in r['notes']]};assert o==expected,(k,[x for x in o if o[x]!=expected[x]])
 await p.close();return len(indices)

async def visual(b):
 p=await b.new_page();a=await b.new_page();selected={0,19,83,174,len(rows)-1}
 for width in (360,1280):
  for v in [p,a]:await v.set_viewport_size({'width':width,'height':900})
  for i in sorted(selected):
   if width==360:o,h=await page(p,i,L),await page(a,i,w.L)
   else:o,h=await page(a,i,w.L),await page(p,i,L)
   assert o==h,(width,i)
   for v,kind in [(p,'split'),(a,'live')]:
    assert await v.evaluate('document.documentElement.scrollWidth<=innerWidth');await v.screenshot(path=str(out/f'{i}-{width}-{kind}.png'),animations='disabled')
 for v,base in [(p,L),(a,w.L)]:
  await page(v,0,base);await v.get_by_text('תוכן עניינים',exact=True).click();assert await v.locator('.chs-part select option').count()==315;await v.locator('.chs-part select').select_option(w.keys[19]);await v.get_by_role('link',name='מעבר לעמוד',exact=True).click();await expect(v.locator('.chs-part select')).to_have_value(w.keys[19]);await page(v,0,base)
  await v.locator('.chs-mark').first.click();await expect(v.locator('.chs-panel .chs-text')).to_have_text(rows[0]['notes'][0]['effectiveText']);await v.get_by_role('button',name='סגירה',exact=True).click();await expect(v.locator('.chs-panel')).to_have_count(0)
  await v.locator('.chs-body').first.click();await expect(v.locator('.chs-panel-h')).to_have_text('פסקה 1: הערות ופירושים');await v.locator('.chs-body').first.click(); await expect(v.locator('.chs-panel')).to_have_count(0)
  await v.get_by_role('link',name='העמוד הבא',exact=True).click();await expect(v.locator('.chs-part select')).to_have_value(w.keys[1])
 k=w.keys.index('1600100304');assert (await page(p,k,L))==(await page(a,k,w.L));
 await p.close();await a.close();return len(selected)*2

async def main():
 async with async_playwright() as v:
  b=await v.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);d=await asyncio.gather(*(data(b,list(range(j,min(j+105,315)))) for j in range(0,315,105)),visual(b));await b.close()
 print(sum(d[:-1]),'exact local routes;',stats['notes'],'notes;',d[-1],'paired visual states and chooser/note/paragraph/next interactions')
asyncio.run(main())
