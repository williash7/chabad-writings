"""Collect per-record citation labels and interactive marker display on public r587 reader paths."""
from pathlib import Path
from playwright.async_api import async_playwright
import asyncio, gzip, hashlib, json, sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]); ids=sys.argv[2:]; inventory=json.loads((R/'reports/reader-map.json').read_text()); limit=asyncio.Semaphore(4)
async def run(b,k):
 async with limit:
  p=await b.new_page(viewport={'width':1280,'height':880});name=inventory['rows'][k]['load'][0]; raw=(cache/name).read_bytes();rows=json.loads(gzip.decompress(raw))
  await p.goto('https://williash7.github.io/chabad-writings/#/'+k,wait_until='domcontentloaded');await p.locator('.chs-jumps select').last.wait_for(state='attached',timeout=14000);
  proof=await p.evaluate('''async n=>{const m=document.querySelector('main'), select=()=>[...m.querySelectorAll('.chs-jumps select')].at(-1), result=[];if(select().value!=='0')throw Error('expected first page before sequential capture');
 for(let i=0;i<n;i++){
  if(select().value!==String(i))throw Error('Unexpected entry: '+select().value+' != '+i);
  const summary=[...m.querySelectorAll('summary')].find(a=>a.textContent.startsWith('כל הערות העמוד'));const sources=[...m.querySelectorAll('a')].filter(a=>/^(https:\/\/pnimi.org\/page\/|https:\/\/(?:www\.)?chabadlibrary.org\/books\/|https:\/\/chabadpedia.co.il\/|https:\/\/(?:www\.)?hebrewbooks.org\/|https:\/\/media.col.org.il\/)/.test(a.href)&&a.innerText.trim()!=='ספריית חב״ד'&&!a.innerText.startsWith('HebrewBooks מס׳ 20661 (ביאורי הזהר)')&&!a.closest('footer'));
  result.push({heading:m.querySelector('h2')?.innerText,proofStatus:m.querySelector('.chs-reader-tools .chs-dim')?.innerText,sourceLinks:sources.map(a=>[a.innerText,a.href]),marks:[...m.querySelectorAll('.chs-body .chs-mark')].map(x=>x.innerText),count:summary?.innerText??null,ocrVisible:[...m.querySelectorAll('summary')].some(x=>x.textContent.trim()==='הצגת טקסט OCR משובש (לא מוגה)'&&x.getClientRects().length>0)});
  if(i+1===n)break;const next=[...m.querySelectorAll('button')].find(a=>a.innerText.trim()==='הבא');if(!next)throw Error('No next button: '+i); next.click();
  for(let j=0;j<45&&select().value!==String(i+1);j++)await new Promise(r=>setTimeout(r,0));
 } return result;}''',len(rows))
  bad=[(i,r) for i,r in enumerate(proof) if not(r.get('sourceLinks') and r.get('proofStatus') and r.get('heading') and not r['ocrVisible'])];
  if bad:(cache/(k+'-bad.json')).write_text(json.dumps(bad,ensure_ascii=False));
  assert len(proof)==len(rows) and not bad,(k,len(bad),bad[:2])
  meta={'file':name,'records':len(rows),'sha256':hashlib.sha256(raw).hexdigest()}
  (cache/(k+'-display.json')).write_text(json.dumps({'meta':meta,'display':proof},ensure_ascii=False,separators=(',',':'))+'\n');print(k,len(rows),'display references captured',flush=True);await p.close()
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);await asyncio.gather(*(run(b,k) for k in ids));await b.close()
asyncio.run(main())
