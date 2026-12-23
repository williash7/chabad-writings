"""Capture legacy query pages as typed data at observed r587 addresses."""
from pathlib import Path
from hashlib import sha256
from urllib.parse import urlencode
from playwright.async_api import async_playwright
import asyncio,importlib.util,json,re,sys,traceback
R=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]);out.mkdir(exist_ok=True);inputs=json.loads(Path(sys.argv[2]).read_text());base='https://williash7.github.io/chabad-writings/#/';jobs=asyncio.Semaphore(3)
saved=sys.argv[:];sys.argv=[sys.argv[0],str(out)];spec=importlib.util.spec_from_file_location('capture_leaf',R/'scripts/capture-r587-leaves.py');leaf=importlib.util.module_from_spec(spec);spec.loader.exec_module(leaf);sys.argv=saved
expect_doc='''()=>{const m=document.querySelector('main');return !m.querySelector('div.chs-jumps select')&&!/טוען (את הטקסט|את דפי)/.test(m.innerText)&&!!m.querySelector('h1')&&!!m.querySelector('h2,h3');}'''
async def pair(b,k,param,keys):
 async with jobs:
  path='/'+k; pages=[];p=await b.new_page();
  for key in keys:
   assert re.fullmatch(r'[A-Za-z0-9-]+',key),key
   await p.goto(base+k+'?'+urlencode({param:key}),wait_until='domcontentloaded');missing=k=='orbereishitvii' and param=='page' and key.isdecimal() and (2303<=int(key)<=2319 or key=='2570')
   if missing:await p.get_by_text('עמוד זה אינו זמין כאן.',exact=True).wait_for()
   else:await p.wait_for_function(expect_doc,timeout=10000)
   o=await p.evaluate(leaf.read)
   assert (o.get('title') or missing) and (o['heading'] or o['text']) and not leaf.private.search(o['text']),(k,param,key);o['css']=leaf.css_portable(o['css']);
   def customize(node):
    if isinstance(node,str):return
    tag,attrs,children=node
    if tag=='select':
     assert k=='ornach2' and param=='rear' and attrs.get('aria-label')=='מעבר לעמוד הערות',(k,param,key,attrs)
     attrs['data-jump-param']='rear'
    for child in children:customize(child)
   for a in o['tree']:customize(a);leaf.check(a)
   pages.append({n:v for n,v in o.items() if n!='links'}|{'key':key,**({'unavailable':True,'title':None} if missing else {})})
  await p.close();file=out/f'{k}-{param}.json';q={'route':path,'param':param,'pages':pages};g=(json.dumps(q,ensure_ascii=False,separators=(',',':'))+'\n').encode();file.write_bytes(g);print(path,param,len(pages),sha256(g).hexdigest(),flush=True)
async def main():
 todo=[(k,q,ks) for k,params in inputs.items() for q,ks in params.items()];
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);results=await asyncio.gather(*(pair(b,*x) for x in todo),return_exceptions=True);await b.close();
 for (k,q,keys),v in zip(todo,results):
  if isinstance(v,Exception):print(k,q,type(v).__name__,str(v)[:500]);traceback.print_tb(v.__traceback__)
 if any(isinstance(x,Exception) for x in results):raise SystemExit(1)
asyncio.run(main())
