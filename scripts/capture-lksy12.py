from playwright.sync_api import sync_playwright
from pathlib import Path
import json
P=Path(__file__).resolve().parents[1]; O=P/'reports'/'lksy12-live.json';ROOT='https://williash7.github.io/chabad-writings/'
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);p=b.new_page(viewport={'width':1280,'height':900});p.goto(ROOT+'#/lksy12');p.locator('.chs-body').first.wait_for();
 data=p.evaluate('''async()=>{const result=[]; for(let i=0;i<262;i++){
 const m=document.querySelector('main'),p=[...m.querySelectorAll('.chs-body')],heading=m.querySelector('h2,h3')?.innerText,
 s=[...m.querySelectorAll('select')].at(-1);const info={heading,position:s?.value,visible:p.map(x=>x.checkVisibility()),text:p.map(x=>x.innerText),notice:[...m.querySelectorAll('.chs-dim')].map(a=>a.innerText),source:[...m.querySelectorAll('a')].filter(a=>a.href.includes('pnimi.org/page/')||a.href.includes('chabadpedia.co.il/')).map(a=>[a.innerText,a.href]),notes:[...m.querySelectorAll('summary')].find(a=>a.innerText.startsWith('כל הערות העמוד'))?.innerText??null,marks:[...m.querySelectorAll('.chs-mark')].map(a=>a.innerText),ocrLabelVisible:[...m.querySelectorAll('summary')].some(x=>x.textContent.trim()==='הצגת טקסט OCR משובש (לא מוגה)'&&x.checkVisibility({checkVisibilityCSS:true})&&x.getClientRects().length>0)};result.push(info);
 const button=[...m.querySelectorAll('button')].find(a=>a.textContent.trim()==='הבא');if(!button){if(i!==261)throw Error(`Early stop ${i}`);break;}button.click();
 for(let retry=0;retry<40;retry++){await new Promise(requestAnimationFrame);if(document.querySelector('main h2,main h3')?.innerText!==heading)break;if(retry===39)throw Error(`No turn ${i}`);}
 }return result;}''')
assert len(data)==262
O.write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in data)+'\n]\n',encoding='utf8')
print('Live records:',len(data),'with Pnimi:',sum(any('pnimi.org/page/' in x[1] for x in r['source']) for r in data),'notices:',{tuple(r['notice']) for r in data},'visible counts:',sum(any(r['visible']) for r in data))
