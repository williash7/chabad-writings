"""Verify all records and compare first, last, and three interior pages per book to r587."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import gzip,json,re,sys
R=Path(__file__).resolve().parents[1]; cache=Path(sys.argv[1]); evidence=Path(sys.argv[2]); out=R/'proof'/evidence.stem;out.mkdir(parents=True,exist_ok=True)
books=json.loads(evidence.read_text()); live='https://williash7.github.io/chabad-writings/#'; records={}
for k,m in books.items():
 f=(R/'content/books'/k/'records.jsonl');raw=(cache/m['file']).read_bytes();assert sha256(raw).hexdigest()==m['sha256'],k
 original=json.loads(gzip.decompress(raw));records[k]=original; added=[json.loads(l) for l in f.read_bytes().split(b'\n') if l]; assert len(added)==len(original)==m['records']
 if m.get('capturedDisplay'):assert all({field:b[field] for field in a}==a for a,b in zip(original,added)),k
 else:assert original==added,k
 shipped=R/'dist/books'/k/'records.jsonl.gz';assert gzip.decompress(shipped.read_bytes())==f.read_bytes(),k
 if 'citations' in m:
  c=m['citations']; raw=(cache/c['file']).read_bytes(); assert sha256(raw).hexdigest()==c['sha256']; assert json.loads(gzip.decompress(raw))==[json.loads(s) for s in (f.parent/'citations.jsonl').read_text().splitlines()]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=R/'dist'));Thread(target=srv.serve_forever,daemon=True).start(); local=f'http://127.0.0.1:{srv.server_port}/#'
snap='''()=>{const m=document.querySelector('main'),b=[...m.querySelectorAll('.chs-body')],d=[...m.querySelectorAll('summary')].find(a=>a.innerText.startsWith('כל הערות העמוד'))?.parentElement,notes=d?.open?[...d.querySelectorAll(':scope > .chs-footnote-text')]:[];return {heading:m.querySelector('h2')?.innerText, body:b.map(x=>x.innerText), visible:b.map(x=>x.checkVisibility({checkVisibilityCSS:true})), proof:m.querySelector('[data-proof],.chs-reader-tools .chs-dim')?.innerText, source:[...m.querySelectorAll('a')].filter(a=>!d?.contains(a)&&!a.closest('.chs-page-notes-always')&&a.innerText.trim()!=='ספריית חב״ד'&&(a.href.startsWith('https://pnimi.org/page/')||a.href==='https://hebrewbooks.org/20661'&&a.innerText.startsWith('סריקת')||a.href.startsWith('https://chabadpedia.co.il/')||a.href.startsWith('https://media.col.org.il/')||/^https:\/\/(?:www\.)?chabadlibrary.org\/books\//.test(a.href))).map(a=>[a.innerText,a.href]), noteLabel:[...m.querySelectorAll('summary')].find(a=>a.innerText.startsWith('כל הערות העמוד'))?.innerText??null, noteCount:notes.length, notes:notes.map(x=>x.innerText), verse:[...m.querySelectorAll('.chs-body a')].map(a=>[a.innerText,a.href]), noteMarks:[...m.querySelectorAll('.chs-body .chs-mark')].map(x=>x.innerText), ocrVisible:[...m.querySelectorAll('summary')].some(x=>x.textContent.trim()==='הצגת טקסט OCR משובש (לא מוגה)'&&x.getClientRects().length>0)};}'''
permanent='''()=>{
 const h=[...document.querySelectorAll('main .chs-panel-h')].find(e=>e.textContent.trim()==='הערות העמוד'&&e.checkVisibility());
 return h?[...h.parentElement.querySelectorAll(':scope > .chs-footnote-text')].filter(e=>e.checkVisibility()).map(e=>e.innerText):[];
}'''
notes=re.compile('^כל הערות העמוד'); summaries=[]
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); old=browser.new_page(); test=browser.new_page(); old.set_default_timeout(8000);test.set_default_timeout(8000)
 for width in (360,1280):
  for page in (old,test):page.set_viewport_size({'width':width,'height':880})
  for k,rs in records.items():
   indices=sorted(set([0,len(rs)//4,len(rs)//2,3*len(rs)//4,len(rs)-1])); assert len(indices)==5
   old.goto(live+'/'+k,wait_until='domcontentloaded');old.locator('.chs-body').first.wait_for()
   old.locator('summary').filter(has_text='תוכן עניינים').click(); selects=old.locator('.chs-jumps select');assert selects.count()==2
   for j in indices:
    r=rs[j]; selects.first.select_option(r['sec']);selects.nth(1).select_option(str(j));
    test.goto(local+f'/{k}?entry={j+1}',wait_until='domcontentloaded');expect(test.locator('[data-record]')).to_have_attribute('data-record',str(j));
    assert old.evaluate(permanent)==test.evaluate(permanent),(width,k,j,'always-visible notes differ')
    for page in (old,test):
     cfg=json.loads((R/'content/books'/k/'reader.json').read_text());source=cfg.get('sourceLink', {}).get('href') or (None if not r.get('pid') else f'https://pnimi.org/page/{r["pid"]}');
     if source:assert page.locator(f'a[href="{source}"]').count()>=1
     if page.locator('summary').filter(has_text=notes).count():
      label=page.locator('summary').filter(has_text=notes)
      if not label.evaluate('el=>el.parentElement.open'):label.click()
    x,y=old.evaluate(snap),test.evaluate(snap)
    if x!=y:raise AssertionError((width,k,j,{field:(str(x[field])[:420],str(y[field])[:420]) for field in x if x[field]!=y[field]}))
    assert test.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,k,j)
    if j in (0,len(rs)-1):
     for label,page in [('live',old),('split',test)]:
      toc=page.locator('.chs-contents').first; opened=toc.evaluate('el=>el.open');
      if opened:toc.evaluate('el=>{el.open=false}')
      page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(out/f'{k}-{j+1}-{width}-{label}.png'),animations='disabled')
      if opened:toc.evaluate('el=>{el.open=true}')
    summaries.append([k,j+1,width])
   print(k,width,'5 pages including first and final, reader text/notes/proof/source match',flush=True)
 browser.close()
(out/'checks.json').write_text(json.dumps(summaries)+'\n');print(len(summaries),'viewport-page comparisons and',sum(len(v) for v in records.values()),'exact records',flush=True)
