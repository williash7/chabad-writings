"""Match every generated reference caption to the published r587 note anchors."""
from pathlib import Path
from playwright.async_api import async_playwright,expect
import asyncio,json,sys
R=Path(__file__).resolve().parents[1]; prefix='https://williash7.github.io/chabad-writings/#/'
async def work(b,key):
 base=R/'content/books'/key;notes=json.loads((base/'note-links.json').read_text());rs=[json.loads(l) for l in (base/'records.jsonl').read_text().split('\n') if l]; total=0
 async def read(a,i):
  src=rs[i];await a.locator('.chs-reader-tools select').nth(0).select_option(value=src['sec'],force=True);await a.locator('.chs-reader-tools select').nth(1).select_option(value=str(i),force=True)
  await expect(a.locator('section h2').first).to_have_text(src['sec']+' · '+src['pg']);
  return await a.locator('section > details').filter(has=a.locator('summary',has_text='הערות ומראי מקומות' if key=='kst' else 'כל הערות העמוד')).locator('p.chs-footnote-text').evaluate_all('ns=>ns.map(p=>[...p.querySelectorAll("a,button.chs-link")].map(a=>[a.textContent,a.getAttribute("href")]))')
 a=await b.new_page();await a.goto(prefix+key,wait_until='domcontentloaded');await a.locator('.chs-ocr-normal').wait_for()
 for i,spans in sorted(notes.items(),key=lambda t:int(t[0])):
  i=int(i);dom=await read(a,i);assert len(dom)==len(rs[i]['notes']);
  for j,li in enumerate(dom):
   val=rs[i]['notes'][j];got=spans.get(str(j),[]);expectation=[]
   for x,y,url in got:
    cap=val.encode('utf-16-le')[2*x:2*y].decode('utf-16-le');target=url.split('?')[0];expectation.append([cap,'#'+target]);total+=1
   assert li==expectation,(key,i,j,li,expectation)
 await a.close();return total
async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);out=await asyncio.gather(*(work(b,k) for k in sys.argv[1:]));await b.close()
 print(sum(out),'canonical note link anchor captions and target routes matched across',len(out),'books',flush=True)
asyncio.run(main())
