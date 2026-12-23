"""Capture exact effective r587 reading state and navigation for each proven address."""
from pathlib import Path
from playwright.async_api import async_playwright
import asyncio,json,re,sys,traceback,os
from hashlib import sha256
D=Path(sys.argv[1]);OUT=Path(sys.argv[2]);OUT.mkdir(parents=True,exist_ok=True);L='https://williash7.github.io/chabad-writings/#/';plan=json.loads((D/'route-plan.json').read_text()); prov=json.loads((D/'provenance.json').read_text());
PRIVATE=re.compile(r'תעתיק[ ]פרטי|לא[ ]לפרסום|BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY')
SNAP=r'''cls=>{
 const a=document.querySelector('main .'+cls),f=a.cloneNode(true),css=[...f.querySelectorAll(':scope>style')].map(x=>x.textContent).join('\n');f.querySelectorAll(':scope>style').forEach(x=>x.remove());const g=a.querySelector('.chs-reader-tools'),pick=g?.querySelectorAll('select'),section=a.querySelector('.kit-group'),body=section?.querySelector('.chs-ocr-normal');
 const choices=pick?.length?{sections:[...pick[0].options].map(o=>[o.value,o.textContent]),section:pick[0].value,index:Number(pick[1].value),pages:[...pick[1].options].map(o=>[Number(o.value),o.textContent]),labels:[...g.querySelectorAll('label')].map(l=>l.firstChild.textContent),summary:g.querySelector('summary').textContent,proof:g.querySelector('.chs-dim')?.textContent,proofTag:g.querySelector('.chs-dim')?.localName}:null;
 if(g){const placeholder=document.createElement('div');placeholder.setAttribute('data-variant-tools','');f.querySelector('.chs-reader-tools').replaceWith(placeholder);}
 const nf=f.querySelector('p.chs-nav');if(nf)nf.replaceChildren();
 return {markup:f.outerHTML,css,choices,footer:document.querySelector('main footer.kit-closing')?.outerHTML,body:(body??section)?.innerText??'',heading:section?.querySelector('h2')?.textContent,permalink:section?.querySelector('.citation-page-permalink')?.getAttribute('href')??null,leaf:section?.querySelector('[data-ot5-leaf],[data-otv-leaf]')?.getAttribute(cls==='ot5'?'data-ot5-leaf':'data-otv-leaf')??null};
}'''
STATUS=r'''([cls,index,leaf,invalid])=>{
 const a=document.querySelector('main .'+cls),s=a?.querySelector('.kit-group');if(!s?.querySelector('h2')||[...a.querySelectorAll('[role=status]')].some(x=>x.textContent.startsWith('טוען')))return false;
 if(leaf)return s.querySelector(`[data-${cls}-leaf="${leaf}"]`)!==null;
 if(invalid&&!a.querySelector('[role=status]'))return false;
 const v=a.querySelectorAll('.chs-jumps select')[1]?.value;return v!==undefined&&(index===null||v===String(index));
}'''
READ=r'''()=>{const m=document.querySelector('main'),x=m.querySelectorAll('.chs-jumps select')[1];return {hash:location.hash,idx:x?Number(x.value):null,leaf:m.querySelector('[data-ot5-leaf],[data-otv-leaf]')?.getAttributeNames().filter(n=>n.endsWith('-leaf')).map(n=>m.querySelector('['+n+']').getAttribute(n))[0]??null};}'''
NAV=r'''async dir=>{const m=document.querySelector('main'),find=()=>m.querySelectorAll('.chs-jumps select')[1],word=dir==='prev'?'הקודם':'הבא';const b=[...m.querySelectorAll('p.chs-nav button')].find(x=>x.textContent===word);if(!b)return null;const old=location.hash,from=find()?.value;b.click();for(let i=0;i<40&&location.hash===old&&find()?.value===from;i++)await new Promise(r=>setTimeout(r,0));const x=find();return {query:location.hash.includes('?')?location.hash.split('?')[1]:'',index:x?Number(x.value):null,changed:old!==location.hash||x?.value!==from};}'''
SPECIAL=r'''async cls=>{
 const a=document.querySelector('main .'+cls),q='button:not(.chs-nav button)',controls=[...a.querySelectorAll(q)].filter(b=>!b.closest('.chs-reader-tools'));
 const result=[];for(const b of controls){let first=b.parentElement;while(first&&first!==a){if(first instanceof HTMLDetailsElement)first.open=true;first=first.parentElement;}
  document.activeElement?.blur();b.click();await new Promise(r=>requestAnimationFrame(r));const active=document.activeElement;if(a.contains(active)){
   const path=[];let node=active;while(node!==a){path.unshift([...node.parentElement.children].filter(e=>!(node.parentElement===a&&e.localName==='style')).indexOf(node));node=node.parentElement;}
   result.push({name:b.getAttribute('aria-label')??b.textContent,path,tag:active.localName,attrs:Object.fromEntries([...active.attributes].filter(x=>x.name==='id'||x.name.startsWith('data-')).map(x=>[x.name,x.value])),highlight:[...active.attributes].filter(x=>x.name.startsWith('data-')&&x.name.endsWith('-focus')).map(x=>x.name)});
  }else result.push({name:b.getAttribute('aria-label')??b.textContent,path:null});
 }return result;
}'''
async def ready(p,k,query,record,cls):
 h='#/'+k+('?' +query if query else '')
 await p.evaluate('hash=>{if(location.hash!==hash)location.hash=hash}',h);await p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 await p.wait_for_function(STATUS,arg=[cls,record.get('index'),record.get('leaf'),bool(record.get('invalid'))],timeout=5200)
 s=await p.evaluate(READ);assert s['hash']==h and (record.get('leaf') is None or record['leaf']==s['leaf']) and ('index' not in record or record['index'] is None or record['index']==s['idx']),(k,query,s,record)
 return s
async def one(ctx,k,items,job):
 cls='otv' if k=='orvayikra' else 'ot5';f=OUT/f'{k}-{job:02}.jsonl';prev={};
 if f.exists():
  for l in f.open():
   try:r=json.loads(l);prev[r['query']]=r
   except ValueError:break
 p=await ctx.new_page();await p.goto(L+k,wait_until='commit',timeout=21000);
 try:
  await p.wait_for_function(STATUS,arg=[cls,None,None,False],timeout=12000)
  with f.open('a') as w:
   for count,(query,rec) in enumerate(items):
    if query in prev:continue
    s=await ready(p,k,query,rec,cls);x=await p.evaluate(SNAP,cls);assert x['heading'] and x['css'] and not PRIVATE.search(x['markup']) and not PRIVATE.search(x['footer']),(k,query,s)
    controls=await p.evaluate(SPECIAL,cls);nav={}
    if x['choices']:
     for side in ('prev','next'):
      current=await p.evaluate(READ);
      if current!=s:
       if current['hash']==s['hash']:
        await p.evaluate('k=>{location.hash="#/"+k+"?captureReset=1"}',k);await p.evaluate('()=>new Promise(r=>requestAnimationFrame(r))');
       await ready(p,k,query,rec|{'index':s['idx']},cls)
      a=await p.evaluate(NAV,side);
      if a is not None:nav[side]=a
    w.write(json.dumps({'query':query,**x,'controls':controls,'nav':nav},ensure_ascii=False,separators=(',',':'))+'\n');w.flush();
    if count%25==0:print(k,job,count,'of',len(items),flush=True)
 finally:await p.close()
async def main():
 keys=sys.argv[3].split(',') if len(sys.argv)>3 else list(plan);start=int(sys.argv[4]) if len(sys.argv)>4 else 0;end=int(sys.argv[5]) if len(sys.argv)>5 else 10000;stride=int(os.environ.get('VARIANT_BATCH','100'))
 tasks=[(k,list(plan[k]['states'].items())[i:i+stride],i//stride) for k in keys for i in range(0,len(plan[k]['states']),stride) if start<=i//stride<end]; gate=asyncio.Semaphore(5)
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling']);ctx=await b.new_context()
  async def serve(route):
   name=route.request.url.split('/')[-1]
   if name in prov:
    path=D/name;bb=path.read_bytes();assert sha256(bb).hexdigest()==prov[name]['sha256'];await route.fulfill(body=bb,content_type='application/zip')
   else:await route.continue_()
  await ctx.route(re.compile(r'/[A-Za-z0-9_-]+\.zip$'),serve)
  async def do(t):
   async with gate:return await one(ctx,*t)
  res=await asyncio.gather(*(do(t) for t in tasks),return_exceptions=True);await b.close()
 for (k,it,j),x in zip(tasks,res):
  if isinstance(x,Exception):print(k,j,flush=True);traceback.print_exception(x)
 return int(any(isinstance(x,Exception) for x in res))
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
