"""Compare reader chrome and legacy navigation with public r587 without changing book content."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit, quote
import json, re, sys
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'proof' / 'reader-chrome'
OUT.mkdir(parents=True, exist_ok=True)

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=ROOT / 'dist'))
Thread(target=server.serve_forever, daemon=True).start()
BASES = ['https://williash7.github.io/chabad-writings/#/', f'http://127.0.0.1:{server.server_port}/#/']
BOOKS = ROOT / 'content' / 'books'


def go(page, base, leaf, ready):
    page.goto(base + leaf, wait_until='domcontentloaded', timeout=18000)
    page.locator(ready).first.wait_for(timeout=16000)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (base, leaf)


def options(s):
    return s.locator('option').all_text_contents()


def nav(links):
    return links.evaluate_all('a=>a.map(x=>[x.textContent,x.getAttribute("href")])')


def snap(page, locator, tag, side):
    locator.scroll_into_view_if_needed()
    page.screenshot(path=str(OUT / f'{tag}-{side}.png'), animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    live, split = pages = [browser.new_page(viewport={'width':390, 'height':860}) for _ in BASES]
    for width in (390, 1280):
        for p in pages:
            p.set_viewport_size({'width':width, 'height':880})
        for p, base in zip(pages, BASES):
            go(p, base, '', 'main .chs-book')
            expect(p.locator('.chs-book')).to_have_count(260)
            assert not p.get_by_text(re.compile('פיילוט|תצוגת בדיקה')).count()
        labels = 'דברי שלום', 'ליקוטי שיחות', 'אדמו״ר האמצעי', 'זחזחזזחזח'
        for label in labels:
            for p in pages:
                p.get_by_role('searchbox', name='חיפוש ספר', exact=True).fill(label)
            results = [set(p.locator('.chs-book').evaluate_all('a=>a.map(x=>x.getAttribute("href"))')) for p in pages]
            if results[0] != results[1]:
                # The Yiddish volume 1 still opens the same local reader, but the catalog may link to its entry route.
                canonical = lambda a: {re.sub(r'^#/read(?:/.*)?$', '#/read', x) for x in a}
                assert canonical(results[0]) == canonical(results[1]), (label, [sorted(x) for x in results])
        for side,p in zip(('live','split'),pages):
            p.get_by_role('searchbox', name='חיפוש ספר', exact=True).fill('דברי שלום')
            snap(p,p.locator('h1').first,f'home-{width}',side)
        for p, base in zip(pages, BASES):
            for key in ['verses','sections','arch']:
                if key != 'verses':
                    go(p, base, '', 'main .chs-book')
                p.locator(f'main a[href="#/{key}"]').first.click()
                p.wait_for_function('''()=>!!document.querySelector('main h1,main h2')&&!Array.from(document.querySelectorAll('main p')).some(e=>/^טוען/.test(e.innerText))''',timeout=15000)
                assert p.url.endswith('#/'+key)
        for key in ('igray14','igray16','igray17','igrayscan15','igreb1','igreb2','kst','tzavaat','maggiddevarav','maggidortorah','igmittel','lksy12'):
            selectors = []
            for p,base in zip(pages,BASES):
                go(p,base,key,'main .chs-contents')
                toc=p.locator('.chs-contents').first
                toc.locator('summary').click()
                selectors.append(toc.locator('select').evaluate_all('a=>a.map(x=>[x.closest("label").firstChild.textContent.trim(),Array.from(x.options,o=>o.textContent)])'))
            assert selectors[0]==selectors[1],(key,width)
            if key == 'lksy12':
                for side,p in zip(('live','split'),pages):
                    snap(p,p.locator('.chs-contents'),f'lksy12-toc-{width}',side)
        for key in ('ornach3?scan=8','ornach3?scan=38','ornach3?scan=246'):
            warn=[]; arrays=[]
            for side,p,base in zip(('live','split'),pages,BASES):
                go(p,base,key,'main .nach-iii-from-book')
                arrays.append(nav(p.locator('.nach-iii-from-book a')))
                alert=p.locator('aside').filter(has_text='הקישור מפנה לדף בקובץ הסרוק'); expect(alert).to_be_visible(); warn.append(alert.inner_text())
                assert not p.locator('.chs-body').first.is_visible(),'OCR opened by default'
                if key.endswith('=8'):
                    snap(p,p.locator('.nach-iii-from-book'),f'nach-top-{width}',side)
                    snap(p,alert,f'nach-ocr-{width}',side)
            assert arrays[0]==arrays[1] and len(arrays[0])==4 and warn[0]==warn[1],(key,width)
        print(width,'catalog filter, three index links, twelve picker controls and Nach OCR/article navigation',flush=True)

    for p in pages:
        p.set_viewport_size({'width':390,'height':860})
    requests=[]
    split.on('request', lambda r: requests.append(urlsplit(r.url).path))
    toc_list=[]
    for who,p,base in zip(('live','split'),pages,BASES):
        go(p,base,'dshalom','main .chs-body')
        expect(p.get_by_role('heading',name='שוע״ר עם ביאור דברי שלום')).to_be_visible()
        toc=p.locator('.chs-contents'); toc.locator('summary').click(); groups,units=toc.locator('select').first,toc.locator('select').last
        div=groups.locator('option').filter(has_text=re.compile('ח"ח')); expect(div).to_have_count(1)
        toc_list.append([options(groups)])
        if who=='split':requests.clear()
        groups.select_option(div.get_attribute('value')); expect(units.locator('option')).to_have_count(45); toc_list[-1].append(options(units));assert options(units)[-1]=='פסקי הסדור'
        if who=='split':assert [x for x in requests if '/dshalom/parts/' in x and x.endswith('.gz')]==['/books/dshalom/parts/section-03.jsonl.gz'],requests
        snap(p,toc,'dshalom-joined',who)
        if who=='split':requests.clear()
        units.select_option(label='פסקי הסדור');expect(p.get_by_role('heading',name=re.compile('פסקי הסדור'))).to_be_visible();expect(groups).to_contain_text('ח"ח');expect(units.locator('option')).to_have_count(45)
        if who=='split':assert [x for x in requests if '/dshalom/parts/' in x and x.endswith('.gz')]==['/books/dshalom/parts/section-09.jsonl.gz'],requests
    assert toc_list[0]==toc_list[1]
    for legacy in ('dshalom?entry=186','dshalom?part=section-09&entry=1'):
        go(split,BASES[1],legacy,'main .chs-body');expect(split.get_by_role('heading',name=re.compile('פסקי הסדור'))).to_be_visible()

    for key in ['i','ii','iii','iv','v','vi','vii','viii']:
        book='orshemot'+key; leaf='opening' if key=='i' else 'bookends'; path=BOOKS/book/'leaves'/f'{leaf}.jsonl'
        rows=[json.loads(x) for x in path.read_text().splitlines()];route=f'{book}/{leaf}'
        for value in dict.fromkeys([rows[0]['key'], rows[-1]['key']]):
            imprint=[]
            for who,p,base in zip(('live','split'),pages,BASES):
                go(p,base,route+'?page='+quote(value),'main h2'); f=p.locator('main footer').last;expect(f).to_contain_text('קה״ת');imprint.append(f.inner_text())
                if value==rows[-1]['key'] and key in ('i','viii'):snap(p,f,f'{book}-{leaf}-footer',who)
            assert imprint[0]==imprint[1],(key,value,imprint)
    records=[json.loads(x) for x in (BOOKS/'orbereishitii/records.jsonl').read_text().splitlines()]
    duplicate=[r for r in records if r.get('legacyQuery','').startswith('scan=') and r['pg'].endswith(' · עותק נוסף')]
    assert len(duplicate)==12
    for r in duplicate:
        copies=[]
        for who,p,base in zip(('live','split'),pages,BASES):
            go(p,base,'orbereishitii?'+r['legacyQuery'],'main .ot2-old-copy');note=p.locator('.ot2-old-copy');copies.append([note.inner_text(),note.locator('a').get_attribute('href')]);
            if r['legacyQuery']=='scan=144':snap(p,note,'bereishit-144-copy',who)
        assert copies[0]==copies[1]
        split.locator('.ot2-old-copy a').click();expect(split.locator('.ot2-old-copy')).to_have_count(0);assert split.url.endswith(copies[0][1])
    browser.close()
print('Divrei Shalom: 19 groups and 45 options in the joined group, single-shard reads and both old links.')
print('Eight Shemot imprints and all twelve Bereishit II alternate-copy links matched r587.')
