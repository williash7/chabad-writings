"""Compare the historical edition and isolated volume II without treating them as the same print edition."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from urllib.parse import quote
import gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);meta=json.loads((R/'reports/group-tm-early.json').read_text());out=R/'proof/group-tm-early';out.mkdir(parents=True,exist_ok=True)
rowsets={}
for k,m in meta.items():
 rel='tm1/legacy-source.jsonl' if k=='tm1-legacy' else 'tm2/records.jsonl';archive=(cache/m['file']).read_bytes();assert sha256(archive).hexdigest()==m['sha256'];raw=(R/'content/books'/rel).read_bytes();rows=json.loads(gzip.decompress(archive));assert len(rows)==m['records'] and rows==[json.loads(l) for l in raw.split(b'\n') if l];assert gzip.decompress((R/'dist/books'/(rel+'.gz')).read_bytes())==raw;rowsets[k]=rows
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#'
old='''()=>{const m=document.querySelector('main');return {heading:[...m.querySelectorAll('h1,h2')].map(x=>x.textContent),paragraphs:[...m.querySelectorAll('.chs-body')].map(x=>x.textContent),sources:[...m.querySelectorAll('section a')].map(x=>[x.textContent,x.getAttribute('href')]),buttons:[...m.querySelectorAll('section button')].map(x=>[x.textContent,x.getAttribute('aria-label')]),details:[...m.querySelectorAll('section details')].map(x=>[x.open,x.querySelector('summary')?.textContent,x.querySelector('summary')?.hidden,x.textContent]),selected:[...m.querySelectorAll('select')].map(x=>x.value)};}'''
new='''()=>{const m=document.querySelector('main'),a=m.querySelector('article');return {heading:[...m.querySelectorAll('h1,h2')].map(x=>x.textContent),intro:[...m.querySelectorAll('section:first-of-type p')].map(x=>x.textContent),sources:[...m.querySelectorAll('section a')].map(x=>[x.textContent,x.getAttribute('href')]),paras:[...a.querySelectorAll('.tm2-line,.printed-line,.tm2-folio,.printed-folio')].map(x=>x.textContent),marks:[...a.querySelectorAll('sup button')].map(x=>[x.id,x.textContent,x.getAttribute('aria-label')]),notes:[...a.querySelectorAll('li[data-note-type]')].map(x=>[x.id,x.dataset.noteType,x.dataset.nestedNote||null,x.dataset.continuedFolios||null,[...x.querySelectorAll('p')].map(p=>p.textContent),[...x.querySelectorAll(':scope > span button')].map(b=>b.getAttribute('aria-label'))])};}'''
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);a=b.new_page();c=b.new_page();n=0
 for width in (360,1280):
  for p in (a,c):p.set_viewport_size({'width':width,'height':880});p.set_default_timeout(6500)
  for i in (1,9,20,31,40):
   route='/tm1-legacy?unit='+str(i);a.goto(live+route,wait_until='domcontentloaded');c.goto(local+route,wait_until='domcontentloaded');a.locator('.tm1-legacy-meta').wait_for();c.locator('[data-legacy-unit="'+str(i)+'"]').wait_for();x,y=a.evaluate(old),c.evaluate(old);assert x==y,(i,width,[(key,str(x[key])[:260],str(y[key])[:260]) for key in x if x[key]!=y[key]]);n+=1
   if i in (1,40):
    a.screenshot(path=str(out/f'tm1-legacy-{i}-{width}-live.png'));c.screenshot(path=str(out/f'tm1-legacy-{i}-{width}-split.png'))
   if i==9:
    for p in (a,c):p.locator('button.chs-mark').first.click();p.locator('.chs-inline-note').wait_for()
    assert a.locator('.chs-inline-note').inner_text()==c.locator('.chs-inline-note').inner_text(),width
  for i in (0,13,28,43,57):
   r=rowsets['tm2'][i];a.goto(live+'/tm2',wait_until='domcontentloaded');a.locator('#tm2-picker').select_option(str(i));c.goto(local+'/tm2?page='+quote(r['start']),wait_until='domcontentloaded');expect(a.locator('article')).to_have_attribute('data-tm2-unit',r['id']);expect(c.locator('article')).to_have_attribute('data-unit',r['id']);x,y=a.evaluate(new),c.evaluate(new)
   for field in x:
    if x[field]==y[field]:continue
    u,v=x[field],y[field];j=next((j for j,(q,z) in enumerate(zip(u,v)) if q!=z),min(len(u),len(v)));raise AssertionError((i,width,field,j,str(u[j:j+1])[:320],str(v[j:j+1])[:320]))
   if i in (0,57):a.screenshot(path=str(out/f'tm2-{i}-{width}-live.png'));c.screenshot(path=str(out/f'tm2-{i}-{width}-split.png'))
   n+=1
  for p in (a,c):assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 b.close()
print(n,'viewport comparisons; 40 historic units and 58 isolated units, exact archive and gzip round trips')
