"""Check full archive equality plus five legacy folios per printed volume, at two widths."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from urllib.parse import quote
import gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);f=Path(sys.argv[2]);meta=json.loads(f.read_text());out=R/'proof'/f.stem;out.mkdir(parents=True,exist_ok=True); data={}
for k,m in meta.items():
 archive=(cache/m['file']).read_bytes();assert sha256(archive).hexdigest()==m['sha256'];raw=(R/'content/books'/k/'records.jsonl').read_bytes();rs=json.loads(gzip.decompress(archive));assert len(rs)==m['records'] and rs==[json.loads(l) for l in raw.split(b'\n') if l];assert gzip.decompress((R/'dist/books'/k/'records.jsonl.gz').read_bytes())==raw;data[k]=(rs,json.loads((R/'content/books'/k/'reader.json').read_text()))
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#'
snap='''k=>{const a=document.querySelector('article.printed-reading,article.'+k+'-reading'), pick=document.querySelector('#printed-picker,#'+k+'-picker'), intro=pick.closest('section');return {heading:[...intro.querySelectorAll('h2,p')].filter(x=>!x.querySelector('a[href*=tm1-legacy]')).map(x=>x.innerText),articleHead:a.closest('section').querySelector('h2')?.innerText, nav:[...intro.querySelectorAll('button')].map(b=>[b.innerText,b.disabled]), text:[...a.querySelectorAll('.printed-line,.'+k+'-line')].map(x=>x.innerText.trimEnd()), separators:[...a.querySelectorAll('[role=separator]')].map(x=>[x.getAttribute('aria-label'),x.textContent]), sources:[...intro.querySelectorAll('p a')].filter(x=>!x.href.includes('tm1-legacy')).map(x=>[x.textContent,x.getAttribute('href')?.startsWith('#/')?x.getAttribute('href'):x.href]), folios:[...a.querySelectorAll('.printed-folio,.'+k+'-folio')].map(x=>[x.id,x.textContent,x.dataset.continued||null]), notes:[...a.querySelectorAll('[data-note-type]')].map(x=>[x.id,x.dataset.noteType,x.dataset.nestedNote||null,x.dataset.continuedFolios||null,[...x.querySelectorAll('p')].map(p=>p.textContent),[...x.querySelectorAll(':scope > span button')].map(b=>b.getAttribute('aria-label'))]),marks:[...a.querySelectorAll('sup button')].map(b=>[b.id,b.textContent,b.getAttribute('aria-label')]), summary:[...a.querySelectorAll('details > summary')].map(v=>v.innerText), apparatus:[...a.querySelectorAll('[data-print-band]')].map(v=>[v.getAttribute('data-print-band'),[...v.querySelectorAll('[data-column]')].map(u=>[u.getAttribute('data-column'),[...u.querySelectorAll('li[data-note-origin]')].map(li=>[li.id,li.getAttribute('data-fragment'),li.getAttribute('data-note-origin'),li.getAttribute('data-column-carry')])])])};}'''
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);a=b.new_page();c=b.new_page(); page_count=0
 for width in (360,1280):
  for p in (a,c):p.set_viewport_size({'width':width,'height':880});p.set_default_timeout(8000)
  for k,(records,reader) in data.items():
   if len(sys.argv)>3 and k not in sys.argv[3:]: continue
   folios=list(dict.fromkeys(str(p['page']) for u in records for p in u['body'] if p.get('page')))
   ids=sorted({0,len(folios)//4,len(folios)//2,3*len(folios)//4,len(folios)-1});assert len(ids)==5
   part_of=lambda u:u.get('part') or reader.get('partForUnit',{}).get(u['id'])
   probes=[]
   for i in ids:
    page=folios[i];matches=[u for u in records if any(str(x.get('page'))==page for x in u['body'])]; primary=next((u for u in matches if not part_of(u)),None) if reader.get('telegramMode')=='exclusive' else matches[0]; probes.append((i,page,primary or matches[0],None if primary else part_of(matches[0])))
   probes += [(None,str(u['start']),u,part_of(u)) for u in records if part_of(u)]
   for i,page,unit,mode in probes:
    route=f'/{k}?page='+quote(page,safe='')+('&part='+mode if mode else '');expected=unit['id']
    for p,url,selector,attr in [(a,live,f'article.{k}-reading','data-'+k+'-unit'),(c,local,'article[data-unit]','data-unit')]:
     p.goto(url+route,wait_until='domcontentloaded');expect(p.locator(selector)).to_have_attribute(attr,expected);assert p.locator('[id="'+k+'-p'+page+'"]').count()==1
    x,y=a.evaluate(snap,k),c.evaluate(snap,k)
    if x!=y:
     details={};
     for field in x:
      if x[field]==y[field]:continue
      u,v=x[field],y[field]
      if isinstance(u,list) and isinstance(v,list):
       j=next((j for j,(a0,b0) in enumerate(zip(u,v)) if a0!=b0),min(len(u),len(v)));details[field]=(j,str(u[j:j+1])[:380],str(v[j:j+1])[:380]);
      else:details[field]=(u,v)
     raise AssertionError((k,width,page,details))
    assert c.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,width,page)
    if i in (0,len(folios)-1):
     for p,who in [(a,'live'),(c,'split')]:p.screenshot(path=str(out/f'{k}-{i}-{width}-{who}.png'),animations='disabled')
    if i==ids[1]:
     targets=[]
     for p,cl in [(a,k+'-line'),(c,'printed-line')]:
      marker=p.locator('.'+cl+' sup button[id]').first
      if not marker.count():continue
      mark=marker.get_attribute('id'); marker.click();p.wait_for_function('() => document.activeElement.matches("[data-note-type]")');active=p.evaluate('document.activeElement.id');assert active and active!=mark,(k,page,mark);note=p.locator('[id='+json.dumps(active)+']');expect(note).to_be_visible();targets.append((mark,active))
      back=note.locator(':scope > span button').first
      if back.count():
       back.click();p.wait_for_function('(ids)=>ids.includes(document.activeElement.id)',arg=[m[0] for m in x['marks']]); targets[-1]+= (p.evaluate('document.activeElement.id'),)
     assert len(targets) in (0,2) and (not targets or targets[0]==targets[1]),(k,page,targets)
    page_count+=1
   print(k,width,'5 folios, including both endpoints;',len(probes)-5,'extra archived part links',flush=True)
 b.close()
print(page_count,'viewport-folio comparisons;',sum(meta[k]['records'] for k in data if len(sys.argv)==3 or k in sys.argv[3:]),'exact units;',sum(meta[k]['folios'] for k in data if len(sys.argv)==3 or k in sys.argv[3:]),'distinct within-volume folios;',sum(meta[k]['notes'] for k in data if len(sys.argv)==3 or k in sys.argv[3:]),'notes',flush=True)
