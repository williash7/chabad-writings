"""Check full r587 archive reconstruction, query states, controls, and paired screens."""
from pathlib import Path
from hashlib import sha256
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.async_api import async_playwright
import asyncio,gzip,json,re,sys,traceback,os
R=Path(__file__).resolve().parents[1];D=R/'dist';source=Path(sys.argv[1]);slug=sys.argv[2];selected=sys.argv[3:];report=json.loads((R/f'reports/group-{slug}.json').read_text());P=R/f'proof/group-{slug}';P.mkdir(parents=True,exist_ok=True);manifest=json.loads((D/'asset-versions.json').read_text());L='https://williash7.github.io/chabad-writings/#/';
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=D));Thread(target=srv.serve_forever,daemon=True).start();S=f'http://127.0.0.1:{srv.server_port}/#/'
QV='''([k,q])=>{location.hash="#/"+k+(q?"?"+q:"");}'''
RENDER=r'''([cls,expected,choices,footer,sections,labels,summary,nav])=>{
  const a=document.querySelector('main .'+cls),clone=a.cloneNode(true),tools=clone.querySelector('.chs-reader-tools');
  const observed=[...a.querySelectorAll('.chs-jumps select')],found=()=>observed.map(s=>[...s.options].map(o=>[o.value,o.textContent]));
  if(choices){if(observed.length!==2||observed[0].value!==choices.section||Number(observed[1].value)!==choices.index)return ['selected',observed.map(s=>s.value),choices.section,choices.index];
   const opts=[sections,choices.pages.map(([i,s])=>[String(i),s])];if(JSON.stringify(found())!==JSON.stringify(opts))return ['options',found().map(x=>x.length),opts.map(x=>x.length)];
   if([...tools.querySelectorAll('label')].map(l=>l.firstChild.textContent).join('|')!==labels.join('|')||tools.querySelector('summary').textContent!==summary)return ['tools labels'];
   if(tools.querySelector('.chs-dim')?.textContent!==choices.proof&&choices.proof!==null)return ['proof'];
   const holder=document.createElement('div');holder.setAttribute('data-variant-tools','');tools.replaceWith(holder);
  }else if(tools)return ['unexpected picker'];
  clone.querySelectorAll(':scope > style').forEach(s=>s.remove());
  const n=clone.querySelector('p.chs-nav');if(n){const b=[...n.querySelectorAll('button')].map(x=>x.textContent),exp=['prev','next'].flatMap(x=>nav[x]?[x==='prev'?'הקודם':'הבא']:[]);if(b.join('|')!==exp.join('|'))return ['navigation',b,exp];n.replaceChildren();}
  const DOM=html=>{const x=document.createElement('template');x.innerHTML=html;return x.content.firstElementChild;};
  const compare=(x,y)=>{x.normalize();y.normalize();function d(a,b){if(!a||!b||a.nodeName!==b.nodeName||a.nodeValue!==b.nodeValue)return [a?.nodeName,b?.nodeName,a?.nodeValue?.slice(0,45),b?.nodeValue?.slice(0,45)];if(a.nodeType===1){const f=z=>JSON.stringify([...z.attributes].filter(a=>(a.name!=='style'||a.value!=='')&&(a.name!=='rel'||z.localName!=='a'||z.getAttribute('target')!=='_blank')).map(a=>[a.name,a.value]).sort());if(f(a)!==f(b))return [a.localName,f(a),f(b)];}for(let i=0;i<Math.max(a.childNodes.length,b.childNodes.length);i++){const x=d(a.childNodes[i],b.childNodes[i]);if(x)return x;}return null;};return d(x,y);};
  const xf=document.querySelector('main [data-local-footer],main>footer.kit-closing').cloneNode(true);xf.removeAttribute('data-local-footer');
  const diff=compare(clone,DOM(expected));if(diff)return ['markup',diff];const foot=compare(xf,DOM(footer));if(foot)return ['footer',foot];return null;
}'''
SPECIAL='''([cls,k,expected])=>{const root=document.querySelector('main .'+cls), buttons=[...root.querySelectorAll('button')].filter(b=>!b.closest('.chs-nav,.chs-reader-tools'));const button=buttons[k];if(!button)return ['button missing'];document.activeElement?.blur();button.click();const n=expected.path?.reduce((p,i)=>p?.children[i],root);if(expected.path&&n!==document.activeElement)return ['focus',n?.localName,document.activeElement?.localName];if(expected.highlight?.some(a=>n.getAttribute(a)!==expected.attrs[a]))return ['highlight'];return null;}'''
FAST=r"""async ([k,q,args,controls])=>{
 const ready=q=>new Promise((ok,bad)=>{
   const good=()=>document.querySelector('[data-variant-query='+JSON.stringify(q)+']')?.style.display!=='none'&&!!document.querySelector('[data-variant-query='+JSON.stringify(q)+']');
   if(good())return ok();const timer=setTimeout(()=>{obs.disconnect();bad(Error('state did not settle: '+q));},8000);
   const obs=new MutationObserver(()=>{if(good()){clearTimeout(timer);obs.disconnect();ok();}});obs.observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true,attributeFilter:['data-variant-query','style']});
 });
 const at=async q=>{location.hash='#/'+k+(q?'?'+q:'');await ready(q);};
 await at(q);const diff=(RENDER_SOURCE)(args);if(diff)return diff;
 for(let i=0;i<controls.length;i++){const d=(SPECIAL_SOURCE)([args[0],i,controls[i]]);if(d)return ['control',i,d];}
 for(const [side,d] of Object.entries(args[7])){
   await at(q);const b=[...document.querySelectorAll('main .'+args[0]+' p.chs-nav button')].find(x=>x.textContent===(side==='prev'?'הקודם':'הבא'));
   if(!b)return ['missing nav',side];b.click();await ready(d.query);
   if(location.hash!=='#/'+k+(d.query?'?'+d.query:''))return ['destination hash',side,location.hash,d.query];
   if(d.index!==null&&document.querySelectorAll('.chs-jumps select')[1]?.value!==String(d.index))return ['destination index',side,d.index];
 }
 return null;
}""".replace('RENDER_SOURCE',RENDER).replace('SPECIAL_SOURCE',SPECIAL)
async def at(p,k,q):
 await p.evaluate(QV,[k,q]);await p.locator('[data-variant-query='+json.dumps(q)+']').wait_for(state='attached',timeout=7500)
async def real(a,k,q,state):
 await a.evaluate(QV,[k,q]);await a.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
 c=state['choices'];
 if c:await a.wait_for_function('i=>document.querySelectorAll(".chs-jumps select")[1]?.value===String(i)',arg=c['index'],timeout=7000)
 else:await a.locator('article[data-ot5-leaf],article[data-otv-leaf]').wait_for(timeout=7500)
async def shot(p,a,k,q,state,cls,m):
 await real(a,k,q,state);diff=await a.evaluate(RENDER,[cls,state['markup'],state['choices'],m['footer'],m['sections'],m['labels'],m['summary'],state['nav']]);assert diff is None,(k,q,'live',diff);
 n=q.replace('=','-').replace('&','-') or 'default';
 for width in (360,1280):
  for v,l in ((p,'split'),(a,'live')):
   await v.set_viewport_size({'width':width,'height':900});await v.evaluate('scrollTo(0,0)');await v.screenshot(path=P/f'{k}-{n}-{width}-{l}.png',animations='disabled');
async def check(ctx,k,m):
 cls='otv' if k=='orvayikra' else 'ot5';folder=R/'content/books'/k;meta=json.loads((folder/'reader.json').read_text());rows=[json.loads(l) for l in (folder/'records.jsonl').open()];assert len(rows)==m['rows']+m['leaves'];archives={};
 for name,info in m['archives'].items():
  raw=(source/name).read_bytes();assert sha256(raw).hexdigest()==info['sha256'];archives[name]=json.loads(gzip.decompress(raw));
 body=next(x for x in archives.values() if isinstance(x,list));assert [r['source'] for r in rows[:m['rows']]]==body;
 leaves={r['id']:r for x in archives.values() if isinstance(x,dict) for r in x['leaves'] if k!='chanukahor' or r['id']=='chanukah'};assert {r['id']:r['source'] for r in rows[m['rows']:]}==leaves
 states={}
 for part,n in m['parts'].items():
  f=folder/'variants'/f'{part}.jsonl';data=f.read_bytes();p=f'books/{k}/variants/{part}.jsonl.gz';bb=(D/p).read_bytes();assert sha256(bb).hexdigest()[:20]==manifest[p] and gzip.decompress(bb)==data;ss=[json.loads(x) for x in data.splitlines()];assert len(ss)==n
  for s in ss:
   assert meta['lookup'][s['query']]==part and s['query'] not in states;states[s['query']]=s
 assert len(states)==m['states'] and set(states)==set(meta['lookup']);
 keys={'orbereishitv':['','page=title','page=opening','page=1669','page=1740','page=1938',meta['byIndex'][str(m['rows']-1)]], 'chanukahor':['','page=chanukah','page=1825','page=1842','page=1882','page=1938'],'orvayikra':['','page=opening','page=1','page=ii-opening','page=iii-opening','page=iii-notes-3','page=iv-opening',meta['byIndex'][str(m['rows']-1)],'scan=999']}[k];keys=[q for q in keys if q in states];assert len(keys)>=5
 cutoff=(os.environ.get('VARIANT_VERIFY_LIMIT') or '').split(':');a=None
 async def worker(number,items):
  p=await ctx.new_page();a=await ctx.new_page() if number==0 and (len(cutoff)==1 or os.environ.get('VARIANT_SCREENS')=='1') else None
  counts={'states':0,'controls':0,'nav':0,'pairedScreens':0}
  try:
   await p.goto(S+k,wait_until='domcontentloaded',timeout=16000);await p.locator('[data-variant-query]').wait_for(state='attached',timeout=10000);
   if a:await a.goto(L+k,wait_until='commit',timeout=16000)
   for q,s in items:
    args=[cls,s['markup'],s['choices'],meta['footer'],meta['sections'],meta['labels'],meta['summary'],s['nav']]
    diff=await p.evaluate(FAST,[k,q,args,s['controls']]);assert diff is None,(k,q,'split',diff);
    counts['states']+=1;counts['nav']+=len(s['nav']);counts['controls']+=len(s['controls']);
    if counts['states']%100==0:print(k,number,counts,flush=True)
   if a:
    if len(cutoff)==1 or os.environ.get('VARIANT_SCREENS')=='1':
     for q in keys:
      await at(p,k,q);await shot(p,a,k,q,states[q],cls,meta);counts['pairedScreens']+=2
     await at(p,k,'');c=states['']['choices'];n=max(c['pages'])[0];await p.locator('.chs-contents summary').click();await p.locator('.chs-jumps select').nth(1).select_option(str(n));await p.locator('[data-variant-query='+json.dumps(meta['byIndex'][str(n)])+']').wait_for(state='attached',timeout=6000);assert await p.locator('.chs-contents').get_attribute('open') is not None;
   return counts
  finally:
   await p.close()
   if a:await a.close()
 allocation=4 if k=='orvayikra' else 3;entries=list(states.items());
 if len(cutoff)==2:entries=entries[int(cutoff[0]):int(cutoff[1])];
 work=await asyncio.gather(*(worker(i,entries[i::allocation]) for i in range(allocation)));g={x:sum(w[x] for w in work) for x in work[0]};
 if len(cutoff)==1:assert all(g[f]==m[f] for f in ('states','controls','nav'));
 print(k,g,flush=True);return k,g
async def main():
 ks=selected or list(report)
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling']);ctx=await b.new_context();results=await asyncio.gather(*(check(ctx,k,report[k]) for k in ks),return_exceptions=True);await b.close()
 runtime=R/f'reports/group-{slug}-runtime.json';out=json.loads(runtime.read_text()) if runtime.exists() else {};
 for k,v in zip(ks,results):
  if isinstance(v,Exception):print(k,flush=True);traceback.print_exception(v)
  else:out[k]=v[1]
 if 'VARIANT_VERIFY_LIMIT' in os.environ:
  limits=os.environ['VARIANT_VERIFY_LIMIT'].replace(':','-');part=Path(f'/tmp/{slug}-verify-{limits}.json');part.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
 else:runtime.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
 return int(any(isinstance(x,Exception) for x in results))
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
