"""Read all base states and popup branches from the public r587 Reshimos readers."""
from pathlib import Path
from playwright.async_api import async_playwright
from hashlib import sha256
import asyncio,gzip,json,re,sys,traceback
D=Path(sys.argv[1]);O=Path(sys.argv[2]);O.mkdir(parents=True,exist_ok=True);L='https://williash7.github.io/chabad-writings/#/'
archives={'reshimos2004v1':'reshimos2004v1-reviewed-906348cc.zip','reshimos2004v2':'reshimos2004v2-reviewed-1f50c208.zip','reshimos2004v3':'reshimos2004v3-reviewed-e72300cf.zip'}
check=re.compile(r'תעתיק[ ]פרטי|לא[ ]לפרסום|BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY')
NEXT='''()=>{const n=[...document.querySelectorAll('section.kit-group .chs-nav button')].find(b=>b.textContent==='הבא');if(!n)throw Error('missing next');n.click();}'''
CAPTURE=r'''async idx=>{
 const s=document.querySelector('main section.kit-group'),sc=document.querySelectorAll('.chs-jumps select'),m=document.querySelector('main'),box=()=>s.querySelector('.chs-inline-note');
 if(sc[1].value!==String(idx))throw Error('Wrong page '+sc[1].value+' expected '+idx);
 const page=s.cloneNode(true);page.querySelector('.chs-nav')?.remove();const buttons=[...s.querySelectorAll('button.chs-mark')];
 const calm=async f=>{for(let t=0;t<8;t++){if(f())return;await new Promise(r=>setTimeout(r,0));}};
 const path=(e)=>{const a=[];for(let n=e;n&&n!==s;n=n.parentElement){const items=[...n.parentElement.children].filter(c=>!c.classList.contains('chs-nav'));a.unshift(items.indexOf(n));}return a;};
 const result={section:sc[0].value,label:sc[1].selectedOptions[0].textContent,markup:page.outerHTML,body:[...s.querySelectorAll('.chs-body')].map(p=>p.textContent).join('\n'),proof:m.querySelector('.chs-reader-tools .chs-dim')?.textContent??'',popups:[],odd:[]};
 for(const [j,b] of buttons.entries()){
  if(b.hasAttribute('aria-expanded')){
   b.click();await calm(()=>b.getAttribute('aria-expanded')==='true');
   if(b.getAttribute('aria-expanded')!=='true'||!box()){result.odd.push([j,'no popup',b.getAttribute('aria-expanded'),b.getAttribute('aria-label')]);continue;}
   const v=box();result.popups.push({slot:j,html:v.outerHTML,parent:path(v.parentElement),after:[...v.parentElement.children].indexOf(v),buttonCount:v.querySelectorAll('button').length,links:[...v.querySelectorAll('a')].map(a=>[a.textContent,a.getAttribute('href')])});
   b.click();await calm(()=>b.getAttribute('aria-expanded')==='false');if(box())throw Error('Popup did not close '+idx+'/'+j);
  }else result.odd.push([j,'no expanded',b.textContent,b.getAttribute('aria-label')]);
 }
 return result;
}'''
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n'
async def one(b,k):
 name=archives[k];gz=(D/name).read_bytes();source=gzip.decompress(gz).decode();assert not check.search(source);rows=json.loads(source);p=await b.new_page();target=O/(k+'-capture.jsonl');partial=O/(k+'-capture.partial.jsonl');
 try:
  await p.goto(L+k,wait_until='domcontentloaded',timeout=16000);await p.locator('.chs-ocr-normal').first.wait_for(timeout=11000);meta=await p.evaluate('''()=>{const m=document.querySelector('main');return {title:m.querySelector('h1').textContent,proof:m.querySelector('.chs-reader-tools .chs-dim')?.textContent,sections:[...m.querySelector('.chs-jumps select').options].map(x=>[x.value,x.textContent]),labels:[...m.querySelectorAll('.chs-jumps label')].map(e=>e.firstChild.textContent),footer:m.querySelector('footer')?.outerHTML};}''');stats={'records':len(rows),'popups':0,'unusual':[]};
  with partial.open('w') as out:
   for i,r in enumerate(rows):
    await p.wait_for_function('i=>document.querySelectorAll(".chs-jumps select")[1]?.value===String(i)',arg=i,timeout=6000);x=await p.evaluate(CAPTURE,i);assert not check.search(x['markup']) and x['section']==r['sec'],(k,i,r['n'],x['section']);
    assert all(not check.search(popup['html']) for popup in x['popups']);stats['popups']+=len(x['popups']);
    if x['odd'] or any(z['buttonCount'] or z['links'] for z in x['popups']):stats['unusual'].append([i,r['n'],x['odd'],[(z['slot'],z['buttonCount'],len(z['links'])) for z in x['popups'] if z['buttonCount'] or z['links']]]);
    out.write(dump({'source':r,'n':r['n'],**x}));
    if i%40==0:out.flush();print(k,i,'of',len(rows),flush=True)
    if i<len(rows)-1:await p.evaluate(NEXT)
  partial.replace(target);(O/(k+'-capture-meta.json')).write_text(dump(meta|stats|{'archive':name,'sha256':sha256(gz).hexdigest()}));print(k,stats['records'],stats['popups'],'unusual pages',len(stats['unusual']),flush=True)
 finally:await p.close()
async def main():
 keys=sys.argv[3:] or list(archives)
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling']);res=await asyncio.gather(*(one(b,k) for k in keys),return_exceptions=True);await b.close()
 for k,x in zip(keys,res):
  if isinstance(x,Exception):print(k,flush=True);traceback.print_exception(x)
 return int(any(isinstance(x,Exception) for x in res))
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
