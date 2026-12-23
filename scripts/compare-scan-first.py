"""Assert exact archived OCR and exact scan-first UI selection, sources and fallback."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.async_api import async_playwright,expect
import asyncio,gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);f=Path(sys.argv[2]);meta=json.loads(f.read_text());out=R/'proof'/f.stem;out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#';limit=asyncio.Semaphore(3)
snap='''()=>{const m=document.querySelector('main'),s=m.querySelector('section'),d=s.querySelector('.chs-ocr-fallback,.chs-ocr-normal');return {title:m.querySelector('h1').textContent,heading:s.querySelector('h2').innerText,permalink:[...s.querySelectorAll('a')].filter(a=>a.textContent==='קישור קבוע לעמוד').map(a=>new URL(a.href).hash),bottom:[...m.querySelectorAll('aside.kit-callout')].filter(a=>!s.contains(a)).map(a=>[a.querySelector('strong').textContent,a.querySelector('div').textContent]),footer:[...m.querySelectorAll('footer a')].map(a=>[a.textContent,a.href]),source:[...s.querySelectorAll('aside a,p.kit-p a,p.chs-reader-tools a')].map(a=>[a.textContent,a.getAttribute('href')?.startsWith('#/')?new URL(a.href).hash:a.href]),callout:[...s.querySelectorAll(':scope > aside,:scope > p.kit-p')].map(x=>x.innerText),toc:[...m.querySelectorAll('.chs-reader-tools select')].map(z=>[z.value,[...z.options].map(o=>[o.value,o.textContent])]),proof:m.querySelector('.chs-reader-tools .chs-dim').textContent,nav:[...s.querySelectorAll('p.chs-nav button,nav.pilot-steps a')].map(n=>n.textContent),open:d.open,summary:d.querySelector('summary').textContent,notes:[...s.querySelectorAll(':scope > details')].filter(e=>e!==d).map(e=>[e.open,e.querySelector('summary').textContent,[...e.querySelectorAll('p,li')].map(p=>p.textContent)]),summaryVisible:getComputedStyle(d.querySelector('summary')).display!=='none',ocr:[...d.querySelectorAll('.chs-body')].map(x=>x.textContent.trim()),marks:[...d.querySelectorAll('button.chs-mark')].map(b=>[b.textContent,b.getAttribute('aria-label')])};}'''
async def check(b,k,m):
 async with limit:
  ar=(cache/m['file']).read_bytes();assert sha256(ar).hexdigest()==m['sha256'];rs=json.loads(gzip.decompress(ar));data=(R/'content/books'/k/'records.jsonl').read_bytes();assert len(rs)==m['records'] and rs==[json.loads(l) for l in data.split(b'\n') if l];assert gzip.decompress((R/'dist/books'/k/'records.jsonl.gz').read_bytes())==data
  reader=json.loads((R/'content/books'/k/'reader.json').read_text());
  a=await b.new_page();c=await b.new_page();await a.goto(live+'/'+k,wait_until='domcontentloaded');toc=a.locator('.chs-reader-tools select');await a.locator('.chs-ocr-fallback,.chs-ocr-normal').wait_for();n=len(rs)
  selected={0,n//4,n//2,3*n//4,n-1,*reader.get('compareIndices',[])};
  if 'initialIndex' in reader:
   start=reader['initialIndex'];selected.add(start);await c.goto(local+'/'+k,wait_until='domcontentloaded');await expect(c.locator('[data-record]')).to_have_attribute('data-record',str(start));x,y=await a.evaluate(snap),await c.evaluate(snap);assert x==y,(k,'default',[(j,str(x[j])[:300],str(y[j])[:300]) for j in x if x[j]!=y[j]]);
  if reader.get('compareEditionVariants'):
   selected.update(i for i,r in enumerate(rs) if r.get('freshOCR')); editions={rs[i]['edition'] for i in selected}
   for i,r in enumerate(rs):
    if r['edition'] not in editions:selected.add(i);editions.add(r['edition'])
  families=reader.get('openOcrProfile',{}).get('families',{}); labels=reader.get('citationLabels',{});selected.update(i for i,r in enumerate(rs) if str(r.get('scanPage')) in labels); seen={rs[i].get('source','') for i in selected}
  for family in sorted(set(families)-seen):selected.add(next(i for i,r in enumerate(rs) if r.get('source','')==family))
  if reader.get('openOcrProfile',{}).get('annotated'):
   for kind in ('notes','looseNotes'):
    witness=next((i for i,r in enumerate(rs) if r.get(kind)),None)
    if witness is not None and not any(rs[i].get(kind) for i in selected):selected.add(witness)
  for width in (360,1280):
   for p in (a,c):await p.set_viewport_size({'width':width,'height':880});p.set_default_timeout(10000)
   checked_marker=False
   for i in sorted(selected):
    r=rs[i];await toc.nth(0).select_option(value=r['sec'],force=True);await toc.nth(1).select_option(value=str(i),force=True);
    if k in ('maggiddevarav','tzavaat'):
     for retry in range(3):
      j=int(await toc.nth(1).input_value());
      if j==i:break
      await a.locator('section > .chs-nav button',has_text='הבא' if j<i else 'הקודם').click()
    await c.goto(local+'/'+k+('?'+'scan='+str(r.get('scanPage')) if reader['folioMode']=='scan' else '?pid='+r['pid'] if reader['folioMode']=='pid' else '?entry='+str(i+1)),wait_until='domcontentloaded');await expect(c.locator('[data-record]')).to_have_attribute('data-record',str(i));await expect(a.locator('section h2').first).to_have_text(r['pg'] if reader.get('dedupeHeading') and r['sec']==r['pg'] else r['sec']+' · '+labels.get(str(r.get('scanPage')),r['pg']));x,y=await a.evaluate(snap),await c.evaluate(snap);assert x['open']==bool(reader.get('openOcrProfile') and not (reader.get('closedEditionSubstring') and reader['closedEditionSubstring'] in r.get('edition','')))==y['open'],(k,width,i,x['open'],y['open']);
    if x['toc']!=y['toc']:
     print(k,i,'toc',[(u[0],v[0],len(u[1]),len(v[1]),[(p,q) for p,q in zip(u[1],v[1]) if p!=q][:8]) for u,v in zip(x['toc'],y['toc'])],flush=True)
    assert x==y,(k,width,i,[(j,str(x[j])[:400],str(y[j])[:400]) for j in x if x[j]!=y[j]]);
    if reader.get('openOcrProfile',{}).get('annotated') and x['marks'] and not checked_marker:
     for t in (a,c):await t.locator('.chs-mark').first.click();await t.locator('.chs-inline-note').wait_for()
     assert await a.locator('.chs-inline-note').inner_text()==await c.locator('.chs-inline-note').inner_text(),(k,i,'inline-note')
     for t,who in [(a,'live'),(c,'split')]:
      await t.screenshot(path=str(out/f'{k}-{i}-{width}-{who}-inline.png'),animations='disabled');await t.locator('.chs-mark').first.click()
     checked_marker=True
    if i==n//2 and (not reader.get('openOcrProfile') or r.get('igNotes')):
     for t,who in [(a,'live'),(c,'split')]:
      d=t.locator('section > details').last if r.get('igNotes') else t.locator('.chs-ocr-fallback');await d.locator('summary').click();await expect(d).to_have_attribute('open','');
      if r.get('igNotes'):await d.screenshot(path=str(out/f'{k}-{i}-{width}-{who}-notes.png'),animations='disabled');
      await d.locator('summary').click()
    if i in (0,n-1) or r.get('freshOCR') or str(r.get("scanPage")) in labels:
     for t,who in [(a,'live'),(c,'split')]:await t.screenshot(path=str(out/f'{k}-{i}-{width}-{who}.png'),animations='disabled')
    assert await c.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,width,i)
  await a.close();await c.close();print(k,n,f'exact, {2*len(selected)} viewport/page comparisons',flush=True);return n,2*len(selected)
async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);reports=await asyncio.gather(*(check(b,k,m) for k,m in meta.items()));await b.close()
 print(len(reports),'books;',sum(r for r,v in reports),'exact records;',sum(v for r,v in reports),'viewport comparisons',flush=True)
asyncio.run(main())
