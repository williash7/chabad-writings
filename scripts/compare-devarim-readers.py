"""Compare all typed records, and independent paired browser states, with r587."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.async_api import async_playwright,expect
import asyncio,gzip,json,re,sys
R=Path(__file__).resolve().parents[1];folder=Path(sys.argv[1]);report=Path(sys.argv[2]);m=json.loads(report.read_text());out=R/'proof'/report.stem;out.mkdir(parents=True,exist_ok=True);limit=asyncio.Semaphore(3)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#'
read='''()=>{const m=document.querySelector('main'),g=m.querySelector('section.kit-group'),c=g.querySelector('details.chs-ocr-normal,details.chs-ocr-fallback'),d=m.querySelector('[data-captured-pages]')??m;return {title:m.querySelector('h1').textContent,headerBefore:[...d.querySelectorAll('a')].filter(a=>!a.closest('footer')&&a.getAttribute('href')!=='#/'&&Boolean(a.compareDocumentPosition(m.querySelector('h1'))&Node.DOCUMENT_POSITION_FOLLOWING)).map(a=>a.getAttribute('href')),heading:g.querySelector('h2').textContent,selects:[...m.querySelectorAll('.chs-jumps select')].map(x=>[x.value,[...x.options].map(v=>[v.value,v.textContent])]),proof:m.querySelector('div.chs-reader-tools .chs-dim').textContent,body:[...c.querySelectorAll('.chs-body')].map(x=>[x.className,x.textContent]),links:[...d.querySelectorAll('a')].filter(a=>!a.closest('footer')).map(z=>[z.textContent,z.getAttribute('href')]),bottom:[...d.querySelectorAll('aside.kit-callout')].map(x=>x.textContent),summary:c.querySelector('summary').textContent,visible:getComputedStyle(c.querySelector('summary')).display!=='none',open:c.open,nav:[...g.querySelectorAll(':scope > .chs-nav > *')].map(x=>[x.localName,x.textContent]),footer:[...m.querySelectorAll('footer')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.textContent)};}'''

async def one(b,k,w):
 async with limit:
  cur=R/'content/books'/k;raw=(folder/(k+'-routed.json')).read_bytes();assert sha256(raw).hexdigest()==w['renderedSha256'];s=json.loads(raw);ar=s['pages']; file=(cur/'records.jsonl').read_bytes(); rows=[json.loads(l) for l in file.splitlines() if l];assert len(ar)==len(rows)==w['records'];assert gzip.decompress((R/'dist/books'/k/'records.jsonl.gz').read_bytes())==file
  for x,y in zip(ar,rows):
   assert x['heading']==y['heading'] and x['sec']==y['sec'] and x['proof']==y['proof'] and x['label']==y['pg'] and x['paras']==y['paras'] and x['layout']==y['layout'] and x['bottom']==y['bottom'] and x['prefix']==y['prefix'] and x.get('topOverride')==y.get('topOverride'),(k,y['ordinal']);assert (x['href'] or '')==('#/'+k+'?'+y['legacyQuery'] if 'legacyQuery'in y else '')
  n=len(rows);selected={0,n//4,n//2,3*n//4,n-1};first={}
  for i,p in enumerate(rows):
   first.setdefault(p['proof'],i)
   if str(p.get('scanPage','')) in w['newLegacyScans']:selected.add(i)
  topstate={}
  for i,r in enumerate(rows):
   if r.get('topOverride'):topstate.setdefault(json.dumps(r['topOverride'],sort_keys=True,ensure_ascii=False),i)
  selected.update(topstate.values());selected.update(first.values());a=await b.new_page();p=await b.new_page();
  for width in (360,1280):
   for z in (a,p):await z.set_viewport_size({'width':width,'height':900})
   for i in sorted(selected):
    r=rows[i];q=r.get('legacyQuery');at='/'+k; await p.goto(local+at+'?'+(q or 'entry='+str(i+1)),wait_until='domcontentloaded');await expect(p.locator('[data-record]')).to_have_attribute('data-record',str(i));await expect(p.locator('section.kit-group h2').first).to_have_text(r['heading']);
    await a.goto(live+at+('?' + q if q else ''),wait_until='domcontentloaded');await a.locator('main .chs-jumps select').last.wait_for(state='attached');
    if not q:
     t=a.locator('main .chs-jumps select');await t.nth(0).select_option(value=r['sec'],force=True);await t.nth(1).select_option(value=str(i),force=True)
    await expect(a.locator('section.kit-group h2').first).to_have_text(r['heading']); x,y=await a.evaluate(read),await p.evaluate(read)
    x['links']=[z for z in x['links'] if z[1]!='#/'];assert x==y,(k,width,i,[(j,a,d) for j,(a,d) in enumerate(zip(x['links'],y['links'])) if a!=d][:12],x['links'][min(len(y['links']),len(x['links'])):],y['links'][min(len(y['links']),len(x['links'])):],[(z,str(x[z])[:200],str(y[z])[:200]) for z in x if x[z]!=y[z]])
    if i in selected:
     for t,who in ((a,'live'),(p,'split')):await t.screenshot(path=str(out/f'{k}-{i}-{width}-{who}.png'),animations='disabled',full_page=k=='orbereishitii' and i==n-1)
    assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,i,width,'overflow')
    if width==360 and r.get('legacyAliases'):
     for alt in r['legacyAliases']:
      await p.goto(local+at+'?'+alt,wait_until='domcontentloaded');await a.goto(live+at+'?'+alt,wait_until='domcontentloaded');await expect(p.locator('[data-record]')).to_have_attribute('data-record',str(i));await expect(a.locator('section.kit-group h2').first).to_have_text(r['heading']);await expect(p.locator('section.kit-group h2').first).to_have_text(r['heading'])
  await a.close();await p.close();print(k,n,'exact routed records',len(selected)*2,'viewport comparisons',flush=True);return n,len(selected)*2

async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);v=await asyncio.gather(*(one(b,k,a) for k,a in m.items()));await b.close()
 print(len(v),'books;',sum(x for x,y in v),'exact records;',sum(y for x,y in v),'viewport comparisons')
asyncio.run(main())
