"""Compare rendered review routes to the live r587 paths. Requires Playwright and Chrome."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json,re
P=Path(__file__).resolve().parents[1]; O=P/'proof';O.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=P/'dist'));Thread(target=srv.serve_forever,daemon=True).start()
local=f'http://127.0.0.1:{srv.server_port}/#';live='https://williash7.github.io/chabad-writings/#'
trim=lambda s:re.sub(r'\s+',' ',s or '').strip()
get='''()=>{const m=document.querySelector('main'),ps=[...m.querySelectorAll('.chs-body')];return {text:ps.map(x=>x.innerText),marks:[...m.querySelectorAll('.chs-mark')].map(x=>x.innerText),proof:[...m.querySelectorAll('[data-proof],.chs-reader-tools .chs-dim')].map(x=>x.innerText),sources:[...m.querySelectorAll('a')].filter(a=>!a.closest('.chs-page-notes-always')&&(a.href.includes('pnimi.org/page/')||a.href.includes('chabadpedia.co.il/'))).map(a=>[a.innerText,a.href]),notes:[...m.querySelectorAll('summary')].find(x=>x.innerText.startsWith('כל הערות'))?.innerText??null,ocr:m.querySelector('.chs-ocr-normal')?.open??null};}'''
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);t=browser.new_page(viewport={'width':1280,'height':880});t.set_default_timeout(7000)
 old=browser.new_page(viewport={'width':1280,'height':880});old.set_default_timeout(10000)
 baseline=json.loads((P/'reports/lksy12-live.json').read_text());rows=[json.loads(s) for s in (P/'content/books/lksy12/records.jsonl').read_text().splitlines()];assert all('ocrSummary' not in r for r in rows);t.goto(local+'/lksy12');t.locator('.chs-body').first.wait_for()
 cases=t.evaluate('''async entries=>{const records=[];for(let i=0;i<entries.length;i++){location.hash='#/lksy12?entry='+entries[i];for(let n=0;document.querySelector('[data-record]')?.dataset.record!==String(i);n++){if(n>35)throw Error('Failed page '+i);await new Promise(requestAnimationFrame);}const m=document.querySelector('main');records.push({text:[...m.querySelectorAll('.chs-body')].map(x=>x.innerText),visible:[...m.querySelectorAll('.chs-body')].map(x=>x.checkVisibility()),notice:[m.querySelector('[data-proof]').innerText],source:[...m.querySelectorAll('[data-source] a')].map(a=>[a.innerText,a.href]),marks:[...m.querySelectorAll('.chs-mark')].map(x=>x.innerText),notes:m.querySelector('#page-notes summary')?.innerText??null,alwaysNotes:[...m.querySelectorAll('.chs-page-notes-always > .chs-footnote-text')].filter(x=>x.checkVisibility()).map(x=>x.textContent),ocrLabelVisible:[...m.querySelectorAll('summary')].some(x=>x.textContent.trim()==='הצגת טקסט OCR משובש (לא מוגה)'&&x.checkVisibility({checkVisibilityCSS:true})&&x.getClientRects().length>0),insideDisclosure:!!m.querySelector('[data-record]').closest('details')});}return records;}''',list(range(1,len(rows)+1)))
 errors={k:[] for k in ['text','visible','notice','source','marks','notes','ocrLabelVisible']}
 for i,(a,b) in enumerate(zip(baseline,cases)):
  for k in errors:
   x,y=a[k],b[k]
   if k=='text':x,y=[t.strip() for t in x],[t.strip() for t in y]
   if x!=y:errors[k].append((i+1,str(x)[:140],str(y)[:140]))
 assert all(not c['ocrLabelVisible'] and not c['insideDisclosure'] for c in cases)
 assert all(c['alwaysNotes']==(r.get('notes') or []) for c,r in zip(cases,rows))
 print('All 262 LKSY12 live-vs-local records, mismatch counts:', {k:len(v) for k,v in errors.items()},flush=True)
 (O/'lksy12-mismatches.json').write_text(json.dumps(errors,ensure_ascii=False));assert not any(errors.values()),{k:v[:2] for k,v in errors.items()}
 def openat(p,base,route,locator):p.goto(base+route,wait_until='domcontentloaded');p.locator(locator).first.wait_for()
 # Compare every printed unit in the browser, including text, note targets and printed folio headings.
 openat(t,local,'/tm3','article[data-unit]');openat(old,live,'/tm3','article[data-tm3-unit]')
 printed_snap='''async()=>{const select=document.querySelector('#printed-picker,#tm3-picker'), result=[];for(let i=0;i<select.options.length;i++){select.value=String(i);select.dispatchEvent(new Event('change',{bubbles:true}));const expected='tm3-'+String(i+1).padStart(2,'0');for(let k=0;k<45;k++){const a=document.querySelector('article[data-unit],article[data-tm3-unit]');if((a?.dataset.unit||a?.dataset.tm3Unit)===expected){result.push({unit:expected,text:[...a.querySelectorAll('.tm3-line,.printed-line,.tm3-folio,.printed-folio')].map(x=>x.innerText),notes:[...a.querySelectorAll('li[data-note-type]')].map(l=>[l.id,l.dataset.noteType,l.dataset.nestedNote||null,l.dataset.continuedFolios||null,[...l.querySelectorAll('p')].map(p=>p.textContent),[...l.querySelectorAll(':scope > span button')].map(b=>b.getAttribute('aria-label'))]),markers:[...a.querySelectorAll('sup button')].map(b=>[b.id,b.textContent,b.getAttribute('aria-label')])});break;}if(k===44)throw Error('No unit '+i);await new Promise(requestAnimationFrame);}}return result;}'''
 a=t.evaluate(printed_snap);b=old.evaluate(printed_snap)
 assert len(a)==len(b)==57
 diffs=[(x['unit'],[k for k in x if x[k]!=y[k]]) for x,y in zip(a,b) if x!=y];assert not diffs,diffs
 print('All 57 TM3 units match the live browser: visible paragraphs and folios, note text/counts, marker IDs and back-reference labels.',flush=True)
 # Compare all 239 Nach body pages after legacy scan navigation, including the page-specific PDF target.
 nach_rows=[json.loads(t) for t in (P/'content/books/ornach3/records.jsonl').read_text().splitlines()];scan_pages=[r['scanPage'] for r in nach_rows]
 for page,base in [(old,live),(t,local)]:
  page.goto(base+'/ornach3?scan=8',wait_until='domcontentloaded');page.locator('.chs-body').first.wait_for(state='attached')
 scan_snap=''' async pages=>{const results=[];for(const n of pages){location.hash='#/ornach3?scan='+n;for(let i=0;i<60;i++){if([...document.querySelectorAll('h2')].some(h=>h.innerText.trim().endsWith('PDF '+n))&&document.querySelector('.chs-body'))break;if(i===59)throw Error('missing '+n);await new Promise(requestAnimationFrame);}const d=document.querySelector('details.chs-ocr-fallback,details.chs-ocr-normal');const m={p:[...document.querySelectorAll('.chs-body')].map(p=>p.textContent.trim()),links:[...document.querySelectorAll('main a')].filter(a=>a.href.includes('chabadpedia.co.il/')).map(a=>a.href),proof:[...document.querySelectorAll('.chs-dim')].find(p=>p.innerText==='טקסט לא מוגה')?.innerText,open:d?.open,notes:[...document.querySelectorAll('summary')].find(x=>x.innerText.startsWith('כל הערות'))?.innerText||null};results.push(m);}return results;}'''
 source=old.evaluate(scan_snap,scan_pages);candidate=t.evaluate(scan_snap,scan_pages)
 changed=[(n,[k for k in x if x[k]!=y[k]]) for n,x,y in zip(scan_pages,source,candidate) if x!=y]
 assert len(source)==len(candidate)==239 and not changed,changed
 print('All 239 Nach body pages match live text, default disclosure, PDF anchors, notes and proof labels.',flush=True)
 for width in (1280,360):
  for p in (t,old):p.set_viewport_size({'width':width,'height':880})
  errs=[];t.on('pageerror',lambda e:errs.append(str(e)))
  # Record only the homepage's own requests; a request still in flight from the previous page must not count.
  requests=[];t.on('request',lambda r:requests.append(r.url));t.goto('about:blank');requests.clear()
  openat(t,local,'/','.chs-book');assert t.locator('.chs-book').count()==260;assert not any('/books/' in a or '/shared/' in a for a in requests),requests
  for slug in ['/tanya/1','/tanya/53','/tanya/119','/sa','/torahor','/dshalom']:
   a=t;b=old
   for p,base in [(a,local),(b,live)]:openat(p,base,slug,'.chs-body')
   x=a.evaluate(get);y=b.evaluate(get)
   for k in ['text','marks','proof','sources','notes','ocr']:
    u,v=x[k],y[k]
    if k in ['text','proof']:u,v=list(map(trim,u)),list(map(trim,v))
    if k=='proof' and not v:continue
    assert u==v,(width,slug,k,str(u)[:240],str(v)[:240])
   assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'),slug
   if slug in ('/tanya/1','/sa','/torahor','/dshalom'):a.screenshot(path=str(O/f'{slug.split("/")[1]}-{width}.png'))
   if slug in ('/sa','/torahor'):
    for p in (a,b):p.get_by_text(re.compile(r'^הפניות לעמוד זה מתוך פנימי')).click()
    for p in (a,b):p.locator('details[open] .chs-panel-h').first.wait_for()
    def refs(p):return p.locator('details[open] .chs-panel-h').first.locator('xpath=../..').inner_text()
    assert trim(refs(a))==trim(refs(b)),(slug,'citations')
  for anchor in ('','?page=5','?page=p5-note-1','?page=issues','?page=p502'):
   for p,base in [(t,local),(old,live)]:openat(p,base,'/reshimos2004v4'+anchor,'article#p5')
   snap='''()=>{const h=[...document.querySelectorAll('div')].find(d=>d.shadowRoot?.querySelector('article#p5')).shadowRoot;let x=h.querySelector('[data-active]')||h.getElementById('top');return {id:x.id,t:x.innerText,links:[...x.querySelectorAll('a')].map(a=>[a.getAttribute('href'),a.innerText]),count:h.querySelectorAll('article').length,hrefs:h.querySelectorAll('a[href]').length};}'''
   if anchor:expect(t.locator('[data-active]')).to_have_attribute('id',{'?page=5':'p5'}.get(anchor,anchor.split('=')[1]));expect(old.locator('[data-active]')).to_have_attribute('id',{'?page=5':'p5'}.get(anchor,anchor.split('=')[1]));
   assert t.evaluate(snap)==old.evaluate(snap),(width,anchor)
   if anchor=='?page=5':t.screenshot(path=str(O/f'reshimos-{width}.png'))
  openat(t,local,'/lksy12?entry=1','.chs-mark');t.get_by_role('button',name='הערה 1',exact=True).first.press('Enter');expect(t.get_by_role('complementary',name='הערת שוליים')).to_be_visible();t.screenshot(path=str(O/f'lksy12-{width}.png'))
  for k,n in [('leaf',3),('leaf',4),('rear',247),('catalog',271)]:
   openat(t,local,f'/ornach3?{k}={n}',f'[data-pdf="{n}"]');assert t.locator(f'a[href$="#page={n}"]').count()>=1
  openat(t,local,'/ornach3?leaf=3','[data-part=leaf]');t.locator('article a[href$="/ornach3/facsimiles?page=312"]').click();expect(t.locator('[data-part=facsimiles]')).to_have_attribute('data-pdf','312');t.locator('figure img').evaluate('(i)=>i.decode()');assert t.locator('figure img').evaluate('i=>i.naturalWidth===935&&i.src.includes("?v=")');t.screenshot(path=str(O/f'facsimiles-{width}.png'))
  openat(t,local,'/tm3','[data-unit]');expect(t.locator('[data-unit]')).to_have_attribute('data-unit','tm3-01');t.get_by_role('button',name='להערה *',exact=True).click();expect(t.locator('#tm3-01-n001')).to_be_focused();t.screenshot(path=str(O/f'tm3-{width}.png'))
  requests.clear();openat(t,local,'/dshalom?part=section-01&entry=15','.chs-body');assert len({u for u in requests if '/dshalom/parts/' in u and '.jsonl.gz?' in u})==1,requests
  expect(t.get_by_role('link',name='הבא',exact=True)).to_have_attribute('href',re.compile(r'part=section-02&entry=1$'))
  t.get_by_role('link',name='הבא',exact=True).click();expect(t.get_by_role('heading',name=re.compile('ח"ב'))).to_be_visible();assert len({u for u in requests if '/dshalom/parts/' in u and '.jsonl.gz?' in u})==2,requests
  openat(t,local,'/dshalom?entry=16','.chs-body');expect(t.get_by_role('heading',name=re.compile('ח"ב'))).to_be_visible()
  requests.clear();openat(t,local,'/','.chs-book');t.get_by_role('searchbox',name='חיפוש בטקסט של כל הספרים').fill('להתמסר');t.get_by_role('button',name='חיפוש',exact=True).click();t.get_by_role('link',name=re.compile('תורת מנחם.*ניסן')).first.wait_for();assert any('/search/pages/' in u for u in requests) and not any('/search/meta.json' in u for u in requests),requests
  assert all('?v=' in x for x in requests if any(k in x for k in ('/books/','/search/','/shared/'))),requests
  assert not errs,errs
  print(width,'all sampled live text, notes, links, source/proof, citations and anchors; navigation and asset versioning passed',flush=True)
 browser.close()
