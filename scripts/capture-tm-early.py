"""Recover distinct historical volume I and the isolated volume II reader from r587."""
import asyncio,gzip,hashlib,json,re,sys
from pathlib import Path
from playwright.async_api import async_playwright
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]); first='https://williash7.github.io/chabad-writings/#/'; sem=asyncio.Semaphore(5)
archive1=cache/'tm1-7011c00f.zip';archive2=cache/'tm2-c03d50d9.zip'
actual=[json.loads(gzip.decompress(p.read_bytes())) for p in (archive1,archive2)];assert tuple(map(len,actual))==(40,58)
assert hashlib.sha256(archive1.read_bytes()).hexdigest().startswith('7011c00f');assert hashlib.sha256(archive2.read_bytes()).hexdigest().startswith('c03d50d9')
async def legacy(browser,i):
 async with sem:
  page=await browser.new_page();await page.goto(first+'tm1-legacy?unit='+str(i),wait_until='domcontentloaded');await page.locator('.tm1-legacy-meta').wait_for(timeout=12000)
  probe=await page.evaluate('''()=>{const main=document.querySelector('main'),scope=[...main.children].filter(n=>!/^(nav|footer)$/.test(n.localName));const pack=n=>{if(n.nodeType===3)return n.data;if(n.nodeType!==1)return null;let a={};for(const z of n.attributes){if(/^on/i.test(z.name))throw Error('unexpected property '+z.name);a[z.name]=z.value;}if(n.localName==='select')a['data-selected-index']=String(n.selectedIndex);return [n.localName,a,[...n.childNodes].map(pack).filter(x=>x!==null)];};return {body:scope.map(pack),heading:main.querySelector('section:nth-last-child(2) h2').textContent};}''');await page.close();return i,probe
async def isolated(browser,i):
 async with sem:
  page=await browser.new_page();await page.goto(first+'tm2',wait_until='domcontentloaded');await page.locator('#tm2-picker').select_option(str(i),timeout=14000);
  probe=await page.evaluate('''()=>{const s=document.querySelector('#tm2-picker').closest('section');return {title:document.querySelector('h1').innerText,section:s.querySelector('h2').innerText,rich:[...s.querySelectorAll('p')].map(p=>[...p.childNodes].map(n=>n.nodeType===3?{text:n.data}:{text:n.textContent,href:n.tagName==='A'?n.href:undefined,bdi:n.tagName==='BDI'||undefined}))};}''');await page.close();return i,probe
async def run():
 async with async_playwright() as a:
  b=await a.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);older=dict(await asyncio.gather(*(legacy(b,i) for i in range(1,41)))); newer=dict(await asyncio.gather(*(isolated(b,i) for i in range(58))));await b.close()
 def put(p,o):p.write_text(json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n')
 def jsonl(p,rs):p.write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rs))
 p=R/'content/books/tm1';(p/'legacy').mkdir(exist_ok=True);jsonl(p/'legacy-source.jsonl',actual[0]);
 for i,x in older.items():put(p/'legacy'/f'{i}.json',x)
 p=R/'content/books/tm2';jsonl(p/'records.jsonl',actual[1]);meta={'kind':'annotated','title':newer[0]['title'],'sectionTitle':newer[0]['section'],'folioPrefix':'tm2-p','legacyPage':True,'isolated':True,'folioParentFallback':'191ד','introLines':newer[0]['rich'],'archive':archive2.name};p.joinpath('unit-meta').mkdir(exist_ok=True);put(p/'reader.json',meta);put(p/'unit-meta.json',[newer[i]['rich'] for i in range(58)]);p.joinpath('unit-meta').rmdir()
 evidence={'tm1-legacy':{'file':archive1.name,'sha256':hashlib.sha256(archive1.read_bytes()).hexdigest(),'records':40},'tm2':{'file':archive2.name,'sha256':hashlib.sha256(archive2.read_bytes()).hexdigest(),'records':58,'folios':len({x['page'] for r in actual[1] for x in r['body'] if x.get('page')}),'notes':sum(len(r['notes']) for r in actual[1])}}
 put(R/'reports/group-tm-early.json',evidence);print(evidence,flush=True)
asyncio.run(run())
