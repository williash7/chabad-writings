"""Capture r587 public front-leaf display fixtures as inert element data, along with exact printed row data."""
import asyncio,hashlib,json,re,sys
from pathlib import Path
from playwright.async_api import async_playwright
R=Path(__file__).resolve().parents[1]; raw=Path(sys.argv[1]).read_bytes(); assert hashlib.sha256(raw).hexdigest()=='ae32fb1efad3bc8370005d66cd669ff7fdc391b098174e9bee17695e8ba53be4'; source=raw.decode(); folder=Path(sys.argv[2]);folder.mkdir(exist_ok=True)
base='https://williash7.github.io/chabad-writings/'
snap='''({k,id})=>{const clean=(n)=>{if(n.nodeType===3)return n.data;if(n.nodeType!==1)return null;const tag=n.localName;if(!/^(a|article|aside|b|bdi|br|button|caption|col|colgroup|dd|details|div|dl|dt|em|figcaption|figure|g|h[1-6]|hr|i|img|li|nav|ol|p|path|polygon|polyline|rect|section|small|span|strong|summary|sup|svg|table|tbody|td|tfoot|th|thead|tr|u|ul|use|circle|ellipse|line|image)$/.test(tag))throw Error('Unexpected element: '+tag);const attrs={};for(const a of n.attributes){if(/^on/i.test(a.name)||a.name==='style')throw Error('unexpected property: '+a.name);attrs[a.name]=a.value;}if(tag==='img'&&attrs.src)attrs.src=n.src;return [tag,attrs,[...n.childNodes].map(clean).filter(x=>x!==null)];}; const nav=document.querySelector('.'+k+'-front-nav'),article=document.querySelector('[data-front-sheet],.'+k+'-supplement-leaf'),prefix='.'+k+'-front';const headers=nav?.closest('section');const section=article?.closest('section');const direct=section?.querySelector('.file-group-body')||section;const parts=direct?[...direct.children].filter(n=>n===article||n.contains(article)||n.className?.startsWith(k+'-front')):[];const css=[...document.querySelectorAll('style')].map(s=>s.textContent).filter(s=>s.includes(prefix)).at(-1)||'';return {header:headers?clean(headers):null,body:parts.length?parts.map(clean):article?[clean(article)]:[],css,url:location.href};}'''
async def run(browser,k):
 name='const '+k+'FrontSheets='; a=source.index(name)+len(name);raw,_=json.JSONDecoder().raw_decode(source[a:]); sem=asyncio.Semaphore(3); picks=[x['id'] for x in raw]
 if k=='tm49':picks+=['supplements']
 if k=='tm52':picks+=['2','viii']
 async def pick(id):
  async with sem:
   tab=await browser.new_page();await tab.goto(base+'#/'+k+'?front='+id,wait_until='domcontentloaded'); await tab.locator('.'+k+'-front-nav,.'+k+'-supplement-leaf').first.wait_for(timeout=16000)
   record=await tab.evaluate(snap,dict(k=k,id=id)); await tab.close();return id,record
 captured=dict(await asyncio.gather(*(pick(id) for id in picks)))
 f=folder/(k+'.json');f.write_text(json.dumps(dict(raw=raw,captured=captured),ensure_ascii=False,separators=(',',':'))+'\n');print(k,len(raw),'exact rows,',len(captured),'view fixtures',flush=True)
async def main():
 async with async_playwright() as a:
  b=await a.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);
  for k in sys.argv[3:]:await run(b,k)
  await b.close()
asyncio.run(main())
