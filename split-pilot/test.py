from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import gzip,json,re
from playwright.sync_api import sync_playwright,expect
from extract import extract,get
P=Path(__file__).resolve().parents[1]; A=P/'app'; out=P/'proof';out.mkdir(exist_ok=True)
with TemporaryDirectory() as d:
 other=Path(d);extract(other,get)
 for f in other.rglob('*'):
  if f.is_file():assert f.read_bytes()==(A/'public'/f.relative_to(other)).read_bytes(),f
 print('All three exact r587 record sets, all four Nach tables and four original image files match fresh extraction.',flush=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=A/'dist'));Thread(target=srv.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{srv.server_port}/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);
 for width in (360,1280):
  t=b.new_page(viewport={'width':width,'height':900});errors=[];requests=[];t.on('pageerror',lambda e:(errors.append(str(e)),print('PLAN ERROR',str(e),flush=True)));t.on('request',lambda q:requests.append(q.url));t.set_default_timeout(5000)
  def goto(route,selector):
   t.goto(base+'#'+route);t.locator(selector).first.wait_for();assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),route
  def shot(key):t.wait_for_timeout(240);t.screenshot(path=str(out/f'{key}-{width}.png'),animations='disabled');
  goto('/','.chs-book');assert t.locator('.chs-book').count()==260;assert not any('books/' in a or 'shared/' in a or 'search/' in a for a in requests),requests;shot('home')
  t.get_by_role('link',name=re.compile('לקוטי שיחות, כרך יב')).click();t.locator('summary').get_by_text('תוכן עניינים').wait_for();t.get_by_text('הצגת טקסט OCR משובש (לא מוגה)',exact=True).click();t.get_by_role('button',name='הערה 1',exact=True).first.click();expect(t.locator('#page-notes')).to_have_attribute('open','');shot('lksy12');t.get_by_role('link',name='הבא',exact=True).click();expect(t.get_by_role('heading',name='ויקרא א · עמוד 2')).to_be_visible();assert not any('/ornach3/book.' in u or '/tm3/book.' in u for u in requests)
  goto('/ornach3?leaf=3','[data-part=leaf]');expect(t.get_by_role('heading',name='מפתח כללי',exact=True)).to_be_visible();t.get_by_role('link',name='א׳תסה',exact=True).click();expect(t.locator('[data-part=facsimiles]')).to_have_attribute('data-pdf','312');assert t.locator('figure img').evaluate('(i)=>i.complete&&i.naturalWidth===935');shot('facsimiles');t.get_by_role('link',name='לטקסט שנדפס בעמוד א׳קעג').click();expect(t.get_by_role('heading',name=re.compile('עמוד PDF 22'))).to_be_visible();
  for kind,seq,part in [('leaf',[1,3,4,5,6,7],'leaf'),('rear',range(247,271),'rear'),('catalog',range(271,312),'catalog')]:
   for n in seq:
    goto(f'/ornach3?{kind}={n}',f'[data-part={part}][data-pdf="{n}"]');assert t.locator(f'a[href$="#page={n}"]').count()>=1
  goto('/ornach3?leaf=4','[data-part=leaf]');t.get_by_role('button',name='הערה 1').click();expect(t.locator('#front-note-1')).to_be_focused();shot('preface')
  goto('/tm3','[data-unit]');expect(t.locator('[data-unit]')).to_have_attribute('data-unit','tm3-01');t.get_by_role('button',name='להערה *',exact=True).click();expect(t.locator('#tm3-01-n001')).to_be_focused();shot('tm3');t.get_by_role('button',name='חזרה להפניה בעמוד 3').first.click();expect(t.locator('#tm3-01-ref001')).to_be_focused();
  t.get_by_role('combobox',name='תוכן עניינים').select_option('27');expect(t.locator('[data-unit]')).to_have_attribute('data-unit','tm3-28');
  goto('/','.chs-book');t.get_by_role('searchbox').fill('להתמסר');t.get_by_role('button',name='חיפוש',exact=True).click();t.get_by_role('link',name=re.compile('תורת מנחם.*ניסן')).first.wait_for();shot('search');t.get_by_role('link',name=re.compile('תורת מנחם.*ניסן')).first.click();expect(t.locator('[data-unit]')).to_have_attribute('data-unit','tm3-01');
  assert not errors,errors;print(width,'all 71 Nach leaves, original scan links, book isolation, search, notes and navigation passed',flush=True);t.close()
 b.close()
