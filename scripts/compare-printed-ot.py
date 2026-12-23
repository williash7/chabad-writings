"""Compare every r587 archive row and effective browser state in the printed OT family."""
from pathlib import Path
from hashlib import sha256
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.async_api import async_playwright
import asyncio,gzip,json,sys,traceback
import runpy,re
c=runpy.run_path(str(Path(__file__).with_name('capture-printed-ot.py')),run_name='capture')
R=Path(__file__).resolve().parents[1];B=R/'dist';P=R/'proof/group-printed-ot';P.mkdir(parents=True,exist_ok=True);versions=json.loads((B/'asset-versions.json').read_text());m=json.loads((R/'reports/group-printed-ot.json').read_text());archives=c['D'];live=c['LIVE']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=B));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#/'
def normalized(html):return html.replace(' value=""','').replace(' style=""','')
KEYS={'orshirhashirimi':('נה','55','שע״ב'),'orshirhashirimii':('שעג','373','תשפד'),'orshirhashirimiii':('תתט','809','9999'),'ormarzalinyanim':('קכב','122','9999'),'ormegilot1960':('רכג','223','9999')}
EXTRA={'orshirhashirimi':{'III','359','371'},'orshirhashirimii':{'III','797','805'},'orshirhashirimiii':{'III','1026','1047','1053'},'ormarzalinyanim':{'III','351','363'},'ormegilot1960':{'pre3','223','226'}}
async def same(p,k,key,root,host,expected):
 x=await c['path'](p,k,key,root,host); dif=await p.evaluate('''([cls,html])=>{const a=document.querySelector('main .'+cls).cloneNode(true);a.querySelectorAll('style').forEach(x=>x.remove());const t=document.createElement('template');t.innerHTML=html;const b=t.content.firstElementChild;for(const z of a.querySelectorAll('a[target="_blank"]')){const old=[...b.querySelectorAll('a')].find(y=>y.getAttribute('href')===z.getAttribute('href'));if(old&&z.getAttribute('rel')==='noopener noreferrer'){if(old.hasAttribute('rel'))z.setAttribute('rel',old.getAttribute('rel'));else z.removeAttribute('rel');}}function d(x,y){if(!x||!y||x.nodeName!==y.nodeName||x.nodeValue!==y.nodeValue)return [x?.nodeName,y?.nodeName,x?.nodeValue?.slice(0,30),y?.nodeValue?.slice(0,30)];if(x.nodeType===1){const keep=a=>a.name!=='style'||a.value!=='';const ax=[...x.attributes].filter(keep).map(a=>[a.name,a.value]).sort(),ay=[...y.attributes].filter(keep).map(a=>[a.name,a.value]).sort();if(JSON.stringify(ax)!==JSON.stringify(ay))return [x.nodeName,ax,ay];}for(let j=0;j<Math.max(x.childNodes.length,y.childNodes.length);j++){const m=d(x.childNodes[j],y.childNodes[j]);if(m)return m;}return null;}return d(a,b);}''',[root,expected]); assert dif is None,(k,key,dif);return x
async def check(b,k,r):
 root,host=c['ROOTS'][k],c['HOSTS'][k];f=R/'content/books'/k;got=(f/'records.jsonl').read_bytes(); rows=[json.loads(l) for l in got.splitlines()]; source=(archives/r['archive']).read_bytes();assert sha256(source).hexdigest()==r['sha256'];d=json.loads(gzip.decompress(source));assert d['pages']==[x['canonical'] for x in rows] and d['search']==json.loads((f/'search-source.jsonl').read_bytes());assert sha256(got).hexdigest()==r['recordsSha256'];meta=json.loads((f/'reader.json').read_text());
 for file in ('records.jsonl.gz','search-source.jsonl.gz','reader.json'):
  name=f'books/{k}/{file}';bb=(B/name).read_bytes();assert sha256(bb).hexdigest()[:20]==versions[name];assert (gzip.decompress(bb) if file.endswith('.gz') else bb)==(f/file.removesuffix('.gz')).read_bytes()
 p=await b.new_page();a=await b.new_page();p.set_default_timeout(8000);a.set_default_timeout(8000)
 try:
  await asyncio.gather(p.goto(local+k,wait_until='domcontentloaded'),a.goto(live+k,wait_until='domcontentloaded'))
  x=await same(p,k,None,root,host,meta['menu']); y=await c['path'](a,k,None,root,host); assert normalized(y['html'])==normalized(meta['menu']);assert x['css']==meta['chromeCss'] and x['footer']==y['footer']==meta['printed']['footer'];n=len(rows); inds={0,n//4,n//2,n*3//4,n-1}|{i for i,v in enumerate(rows) if v['id'] in EXTRA[k]}; counts={'screens':0,'links':0,'noteButtons':0};
  for i,v in enumerate(rows):
   key=v['id'];x=await same(p,k,key,root,host,v['shell']);expected=meta['printed'].get('styles',{}).get(v.get('styleKey'),meta['chromeCss']);assert x['css']==expected and x['body']==v['body'],(k,key,'body/style');counts['links']+=x['links'];counts['noteButtons']+=len(x['buttons']);
   if i in inds:
    y=await c['path'](a,k,key,root,host);assert normalized(y['html'])==normalized(v['shell']) and y['css']==expected,(k,key,'source screen');
    for width in (360,1280):
     for q,kind in ((a,'live'),(p,'split')):
      await q.set_viewport_size({'width':width,'height':900});await q.evaluate('scrollTo(0,0)');await q.screenshot(path=P/f'{k}-{i}-{width}-{kind}.png',animations='disabled')
     counts['screens']+=1
  assert counts['links']==r['links'] and counts['noteButtons']==r['noteButtons'];
  for key,html in meta['printed']['missing'].items():
   x=await same(p,k,key,root,host,html);y=await c['path'](a,k,key,root,host);assert normalized(y['html'])==normalized(html)
  x1,x2=[],[]
  for q,checks in ((a,x1),(p,x2)):
   await q.evaluate('x=>{location.hash="#/"+x+"?page=title&page=opening"}',k);status=q.locator(f'.{root} p[role=status] a');await status.wait_for();checks.append(await status.locator('..').text_content());
   field=q.locator(f'.{root} input');label,wanted,bad=KEYS[k];await field.fill(label);await field.press('Enter');await q.locator(f'article[data-{host}-page="{wanted}"]').wait_for();assert (await field.input_value())==''
   await field.fill(bad);await field.press('Enter');err=q.locator(f'#{root}-jump-error');await err.wait_for();checks.append(await err.text_content());assert await field.get_attribute('aria-describedby')==root+'-jump-error';
   note='pre3' if k=='ormegilot1960' else 'III';await c['path'](q,k,note,root,host);await q.locator('#'+root+'-ref-1').click();assert await q.evaluate(f'document.activeElement?.id')==root+'-foot-1';await q.locator('#'+root+'-back-1').click();assert await q.evaluate('document.activeElement?.id')==root+'-ref-1';
   link=q.locator(f'.{root}-turn a').last;dest=await link.get_attribute('href');await link.click();assert q.url.endswith(dest);checks.append(dest)
  assert x1==x2,(k,x1,x2);print(k,len(rows),counts,x1,flush=True);return k,counts|{'pages':len(rows),'missing':list(meta['printed']['missing']),'behavior':x1}
 finally:await a.close();await p.close()
async def main():
 ks=sys.argv[3:] or list(m)
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);values=await asyncio.gather(*(check(b,k,m[k]) for k in ks),return_exceptions=True);await b.close()
 dest=R/'reports/group-printed-ot-runtime.json'; final=json.loads(dest.read_text()) if dest.exists() else {};
 for k,x in zip(ks,values):
  if isinstance(x,Exception):print(k,flush=True);traceback.print_exception(x)
  else:final[k]=x[1]
 dest.write_text(json.dumps(final,ensure_ascii=False,indent=2)+'\n');return int(any(isinstance(v,Exception) for v in values))
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
