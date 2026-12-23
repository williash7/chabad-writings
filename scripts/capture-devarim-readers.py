"""Read every rendered devarim page in canonical picker order, including printed additions."""
from pathlib import Path
from hashlib import sha256
from playwright.async_api import async_playwright
from urllib.parse import parse_qs
import asyncio,gzip,importlib.util,json,sys
R=Path(__file__).resolve().parents[1];dataset=Path(sys.argv[1]);target=Path(sys.argv[2]);target.mkdir(exist_ok=True);mp=json.loads((R/'reports/reader-map.json').read_text());L='https://williash7.github.io/chabad-writings/#/';limit=asyncio.Semaphore(3)
# Load the shared typed-leaf media and attribute contract, without running its browser job.
leaf_args=sys.argv[:];sys.argv=[sys.argv[0],str(target)];spec=importlib.util.spec_from_file_location('capture_leaf',R/'scripts/capture-r587-leaves.py');leaf=importlib.util.module_from_spec(spec);spec.loader.exec_module(leaf);sys.argv=leaf_args
read='''async ({book,n})=>{const main=document.querySelector('main'),mainChildren=[...main.children], pick=()=>main.querySelectorAll('div.chs-jumps select'), page=()=>main.querySelector('section.kit-group'),nav=s=>s.querySelector(':scope > .chs-nav'), enc=z=>z.nodeType===Node.TEXT_NODE?z.data:[z.localName,Object.fromEntries([...z.attributes].map(a=>[a.name,a.value])),[...z.childNodes].filter(w=>w.nodeType!==Node.COMMENT_NODE&&w.localName!=='style').map(enc)];
const wrap=page().parentElement, wrapped=wrap!==main;const readTop=()=>{const a=[...wrap.children], t=wrap.querySelector('div.chs-reader-tools'), h=main.querySelector('h1');const nodes=wrapped?a.slice(0,a.indexOf(t)).filter(e=>!e.matches('style,header')):[...main.children].filter(e=>e.matches('p.chs-reader-tools'));return {top:nodes.map(enc),headerIndex:wrapped?nodes.filter(e=>Boolean(e.compareDocumentPosition(h)&Node.DOCUMENT_POSITION_FOLLOWING)).length:0};};const meta={title:main.querySelector('h1').textContent,wrapper:wrapped?wrap.className:null,...readTop(), toc:{labels:[...main.querySelectorAll('div.chs-jumps label')].map(e=>[...e.childNodes].filter(z=>z.nodeType===Node.TEXT_NODE).map(z=>z.data).join('')),options:[...pick()[0].options].map(z=>[z.value,z.textContent])}};
let out=[];
for(let i=0;i<=n+8;i++){
 for(let j=0;j<65&&pick()[1].value!==String(i);j++)await new Promise(r=>setTimeout(r,0));if(pick()[1].value!==String(i))throw Error('Unexpected picker: '+i+' != '+pick()[1].value);
 await new Promise(r=>requestAnimationFrame(r));
 const s=page(), d=s.querySelector('details.chs-ocr-normal,details.chs-ocr-fallback'), toolbar=nav(s), children=[...s.children], content=children.filter(z=>z!==toolbar), proof=main.querySelector('div.chs-reader-tools .chs-dim').innerText, navLinks=[...toolbar.querySelectorAll('button')].map(z=>z.textContent), link=[...s.querySelectorAll('a')].find(a=>a.textContent==='קישור קבוע לעמוד'), next=[...toolbar.querySelectorAll('button')].find(a=>a.textContent.trim()==='הבא');
 const pos=pick()[1].selectedOptions[0], body=[...d?.querySelectorAll('.chs-body')??s.querySelectorAll('.chs-body')], h=s.querySelector('h2').textContent, bottom=[...wrap.children].slice([...wrap.children].indexOf(s)+1).filter(z=>!z.matches('style,footer')).map(enc), types=[...(wrapped?wrap:main).querySelectorAll(':scope > style,section.kit-group style')].map(z=>z.textContent).join('\\n');
 const top=readTop();out.push({...(JSON.stringify(top.top)===JSON.stringify(meta.top)&&top.headerIndex===meta.headerIndex?{}:{topOverride:top}),sec:pick()[0].value, label:pos.textContent, heading:h, href:link?.getAttribute('href')??null, hash:location.hash, proof, prefix:enc(content[0]), layout:content.slice(1).map(enc), nav:navLinks, paras:body.map(z=>z.textContent), bottom, css:types, open:d?.open??null, mode:d?.className??null});
 if(!next)break;next.click();
}
return {meta,pages:out};}'''

async def one(b,k):
 async with limit:
  fn=dataset/mp['rows'][k]['load'][0];g=fn.read_bytes();ar=json.loads(gzip.decompress(g));a=await b.new_page();await a.goto(L+k,wait_until='domcontentloaded');await a.locator('main .chs-jumps select').last.wait_for(state='attached');start=int(await a.locator('.chs-jumps select').nth(1).input_value());
  if start!=0:
   first=a.locator('.chs-jumps select').nth(0);await first.select_option(index=0,force=True);await a.locator('.chs-jumps select').nth(1).select_option(value='0',force=True)
  x=await a.evaluate(read,{'book':k,'n':len(ar)});
  if start:x['meta']['initialIndex']=start
  footer=await a.locator('main footer').evaluate("x=>{const enc=z=>z.nodeType===Node.TEXT_NODE?z.data:[z.localName,Object.fromEntries([...z.attributes].map(a=>[a.name,a.value])),[...z.childNodes].filter(w=>w.nodeType!==Node.COMMENT_NODE).map(enc)];return enc(x)}");await a.close();
  assert len(x['pages'])==len(ar)+({'ordevarimv':3,'ordevarimiv':1}.get(k,0)),(k,len(x['pages']),len(ar));
  for n in x['meta']['top']:leaf.check(n)
  for i,p in enumerate(x['pages']):
   assert p['heading'] and p['sec'] and p['label'] and (p['paras'] or p['layout']), (k,i);p['css']=leaf.css_portable(p['css'])
   assert all(not leaf.private.search(q) for q in p['paras']);leaf.check(p['prefix']);
   for n in p['layout']+p['bottom']+p.get('topOverride',{}).get('top',[]):leaf.check(n)
  x['archive']={'file':fn.name,'sha256':sha256(g).hexdigest(),'rows':len(ar)};x['route']='/'+k;out=(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode();(target/(k+'-routed.json')).write_bytes(out); print(k,len(x['pages']),len(out),'bytes',flush=True);return '/'+k,footer

async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']); names=sys.argv[3:];v=await asyncio.gather(*(one(b,k) for k in names),return_exceptions=True);await b.close()
 if any(isinstance(p,Exception) for p in v):
  for k,p in zip(names,v):
   if isinstance(p,Exception):print(k,repr(p)[:500],flush=True)
  raise SystemExit(1)
 (target/'footers.json').write_text(json.dumps(dict(v),ensure_ascii=False)+'\n')
asyncio.run(main())
