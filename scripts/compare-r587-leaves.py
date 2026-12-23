"""Verify each saved dynamic route state and its images on the local build."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.async_api import async_playwright,expect
import asyncio,gzip,json,re,sys
R=Path(__file__).resolve().parents[1];reports=Path(sys.argv[1]);routes=json.loads(reports.read_text());scope=R/'proof'/reports.stem;scope.mkdir(parents=True,exist_ok=True);limit=asyncio.Semaphore(2)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#'
read='''()=>{let m=document.querySelector('[data-legacy-leaf]');const enc=z=>z.nodeType===Node.TEXT_NODE?z.data:[z.localName,Object.fromEntries([...z.attributes].map(a=>[a.name,a.value])),[...z.childNodes].filter(q=>q.nodeType!==Node.COMMENT_NODE).map(enc)];const n=[...m.children].filter(x=>x.localName!=='style'&&!x.hasAttribute('data-local-footer'));return {tree:n.map(enc),text:n.map(x=>x.innerText).join('\\n'),heading:m.querySelector('h2')?.innerText??null,title:m.querySelector('h1')?.innerText??null}}'''
media=re.compile(r'https?://[^/]+/books/[^/]+/leaf-media/([a-f0-9]{64}\.png)(\?v=[a-f0-9]+)?')
def norm(tree):
 if isinstance(tree,str):return tree
 tag,attrs,kids=tree;return [tag,{k:media.sub(r'@leaf-media/\1',v) for k,v in attrs.items() if k!='rel'},[norm(k) for k in kids]]
async def one(b,route,data):
 async with limit:
  ra,sep,param=route.partition('?'); _,k,*rest=ra.split('/');leaf=param or rest[0]; bucket='query-leaves' if param else 'leaves';src=R/'content/books'/k;staged=src/bucket/f'{leaf}.jsonl';dist=R/'dist'/f'books/{k}/{bucket}/{leaf}.jsonl.gz';assert gzip.decompress(dist.read_bytes())==staged.read_bytes();rows=[json.loads(x) for x in staged.read_text().splitlines() if x];assert data['variants']==len(rows)
  for name in set(re.findall(r'@leaf-media/([a-f0-9]{64}\.png)',staged.read_text())):
   a=(src/'leaf-media'/name).read_bytes();assert sha256(a).hexdigest()+'.png'==name and a==(R/'dist'/f'books/{k}/leaf-media/{name}').read_bytes()
  p=await b.new_page(viewport={'width':360,'height':900}); a=await b.new_page(viewport={'width':360,'height':900}); samples={0,len(rows)-1,*([next(i for i,r in enumerate(rows) if r.get('unavailable'))] if any(r.get('unavailable') for r in rows) else [])}
  tested_note=False;tested_anchor=False;tested_custom=False
  for i,w in enumerate(rows):
   at=ra+('?' +(param or 'page')+'='+w['key'] if w['key'] else '');await p.goto(local+at,wait_until='domcontentloaded');await expect(p.locator('[data-legacy-leaf]')).to_have_attribute('data-leaf-page',w['key']);o=await p.evaluate(read);
   for f in ('title','heading','text'):assert o[f]==w[f],(route,w['key'],f,str(o[f])[:110],str(w[f])[:110])
   assert [norm(x) for x in o['tree']]==[norm(x) for x in w['tree']],(route,w['key'],'structural parity')
   if leaf=='preface' and not tested_note and await p.locator('button[id^=preface-marker-]').count():
    first=p.locator('button[id^=preface-marker-]').first;n=(await first.get_attribute('id')).rsplit('-',1)[1];await first.click();assert await p.evaluate('document.activeElement.id')=='preface-note-'+n
    await p.get_by_role('button',name='חזרה מהערה '+n,exact=True).click();assert await p.evaluate('document.activeElement.id')=='preface-marker-'+n;tested_note=True
   if leaf=='notes' and await p.locator('#bam-notes-v-marker').count():
    await p.locator('#bam-notes-v-marker').click();assert await p.evaluate('document.activeElement.id')=='bam-notes-v-foot'
    await p.get_by_role('button',name='חזרה מההערה הכללית',exact=True).click();assert await p.evaluate('document.activeElement.id')=='bam-notes-v-marker'
   if not tested_anchor and await p.locator('[data-legacy-leaf] a[href^="#yahel-note-"]').count():
    link=p.locator('[data-legacy-leaf] a[href^="#yahel-note-"]').first;target=(await link.get_attribute('href'))[1:];before=await p.evaluate('location.hash');await link.click();assert await p.evaluate('document.activeElement.id')==target and await p.evaluate('location.hash')==before;tested_anchor=True
   if not tested_custom and param:
    markers=p.locator('button[aria-controls],button[id^=ot2-marker-],button[id^=ot3-marker-],button[id^=ot7-marker-]');
    if await markers.count():
     mark=markers.first;mid=await mark.get_attribute('id');dest=await mark.get_attribute('aria-controls') or mid.replace('-marker-','-note-');await mark.click();assert await p.evaluate('document.activeElement.id')==dest,(route,w['key'],dest);
     if mid and re.fullmatch(r'ot[37]-marker-\d+',mid):
      await p.locator('[id="'+dest+'"] button').last.click();assert await p.evaluate('document.activeElement.id')==mid,(route,w['key'],mid)
     tested_custom=True
   if i in samples:
    await a.goto(live+at,wait_until='domcontentloaded');
    if w.get('unavailable'):await a.get_by_text('עמוד זה אינו זמין כאן.',exact=True).wait_for()
    else:await expect(a.locator('main h1').first).to_have_text(w['title'])
    await expect(a.locator('main h2').first).to_have_text(w['heading']);
    for target,who in ((p,'split'),(a,'live')):
     await target.evaluate('window.scrollTo(0,0)');await target.screenshot(path=str(scope/f'{k}-{leaf}-{w["key"] or "default"}-{who}.png'),animations='disabled');assert await target.evaluate('document.documentElement.scrollWidth<=innerWidth'),(route,w['key'],who,'overflow')
  print(route,len(rows),'exact routed states;',len(samples),'paired 360px states',flush=True);await p.close();await a.close();return len(rows),len(samples)
async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']); done=await asyncio.gather(*(one(b,k,v) for k,v in routes.items())); await b.close()
 print(len(done),'routes; totals',sum(x for x,y in done),sum(y for x,y in done))
asyncio.run(main())
