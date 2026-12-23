"""Verify the complete archive and note interaction graph for Reshimos I-III."""
from pathlib import Path
from playwright.async_api import async_playwright
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from hashlib import sha256
import asyncio,gzip,json,runpy,sys,traceback
R=Path(__file__).resolve().parents[1];D=R/'dist';src=Path(sys.argv[1]);spec=json.loads((R/'reports/group-reshimos-i-iii.json').read_text());proof=R/'proof/group-reshimos-i-iii';proof.mkdir(parents=True,exist_ok=True);v=json.loads((D/'asset-versions.json').read_text());live='https://williash7.github.io/chabad-writings/#/';canonical=runpy.run_path(str(R/'scripts/capture-reshimos-controls.py'),run_name='control_probe');
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=D));Thread(target=srv.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{srv.server_port}/#/'
CSS='main section.kit-group';
REPLAY=r'''({expected,popups})=>{
 const s=document.querySelector('main section.kit-group'),sn=s.cloneNode(true);sn.querySelector('.chs-nav')?.remove();
 const fragment=html=>{const e=document.createElement('template');e.innerHTML=html;return e.content.firstElementChild;};
 const same=(x,y)=>{x.normalize();y.normalize();function walk(a,b){if(!a||!b||a.nodeName!==b.nodeName||a.nodeValue!==b.nodeValue)return [a?.nodeName,b?.nodeName,a?.nodeValue?.slice(0,40),b?.nodeValue?.slice(0,40)];if(a.nodeType===1){const f=z=>JSON.stringify([...z.attributes].map(n=>[n.name,n.value]).sort());if(f(a)!==f(b))return [a.nodeName,f(a),f(b)];}for(let i=0;i<Math.max(a.childNodes.length,b.childNodes.length);i++){const d=walk(a.childNodes[i],b.childNodes[i]);if(d)return d;}return null;}return walk(x,y);};
 const diff=same(sn,fragment(expected));if(diff)return ['base',diff];
 const found=[...s.querySelectorAll('button.chs-mark')];for(const pane of popups){const b=found[pane.slot];if(!b)return ['trigger',pane.slot];b.click();const box=s.querySelector('.chs-inline-note');if(!box)return ['no popup',pane.slot];const d=same(box.cloneNode(true),fragment(pane.html));if(d)return ['popup',pane.slot,d];if(b.getAttribute('aria-expanded')!=='true')return ['expanded',pane.slot];b.click();if(s.querySelector('.chs-inline-note'))return ['not closed',pane.slot];}return null;
}'''
REPLAY_CONTROL='''([slot,pane])=>{
 const s=document.querySelector('main section.kit-group');let b;
 if(pane!==null){const b0=s.querySelectorAll('button.chs-mark')[pane];if(b0.getAttribute('aria-expanded')!=='true')b0.click();b=s.querySelectorAll('.chs-inline-note button')[slot];}
 else b=[...s.querySelectorAll('button')].filter(b=>!b.closest('.chs-nav,.chs-inline-note')&&!b.hasAttribute('aria-expanded'))[slot];
 if(!b)throw Error('missing control '+[slot,pane]);document.activeElement?.blur();const name=b.getAttribute('aria-label')||b.textContent;b.click();return name;
}'''
FOCUS='''({path,popup,tag,attrs})=>{const p=document.querySelector('main section.kit-group'),root=popup?p.querySelector('.chs-inline-note'):p;if(!root)return false;const e=path.reduce((t,i)=>t?[...t.children].filter(c=>!c.classList.contains('chs-nav'))[i]:null,root);return !!e&&e===document.activeElement&&e.localName===tag&&Object.entries(attrs).every(([k,v])=>e.getAttribute(k)===v); }'''
async def setpage(p,k,i,page):
 await p.evaluate('hash=>{location.hash=hash}',f'#/{k}?entry={i+1}');await p.locator(f'[data-reshimos-page="{page}"]').wait_for(state='attached',timeout=5000)
async def snapshots(p,a,k,i,tag='page'):
 for w in (360,1280):
  for x,l in ((a,'live'),(p,'split')):
   await x.set_viewport_size({'width':w,'height':900});await x.evaluate('document.fonts.ready');await x.screenshot(path=proof/f'{k}-{tag}-{i}-{w}-{l}.png',animations='disabled');
async def check(b,k,m):
 p=await b.new_page();a=await b.new_page();folder=R/'content/books'/k; raw=(folder/'records.jsonl').read_bytes();rows=[json.loads(x) for x in raw.splitlines()];arch=(src/m['archive']).read_bytes();assert sha256(arch).hexdigest()==m['sha256'];assert [r['source'] for r in rows]==json.loads(gzip.decompress(arch));assert sha256(raw).hexdigest()==m['recordsSha256'];meta=json.loads((folder/'reader.json').read_text());
 for f in ('reader.json','records.jsonl.gz'):
  name=f'books/{k}/{f}';bb=(D/name).read_bytes();assert sha256(bb).hexdigest()[:20]==v[name];assert (gzip.decompress(bb) if f.endswith('.gz') else bb)==(folder/f.removesuffix('.gz')).read_bytes();
 try:
  await asyncio.gather(p.goto(local+k,wait_until='domcontentloaded'),a.goto(live+k,wait_until='domcontentloaded'));await p.locator('[data-reshimos-page]').first.wait_for();await a.locator('.chs-jumps select').nth(1).wait_for(state='attached');
  for q in (a,p):
   assert await q.locator('h1').first.text_content()==meta['title'];assert await q.locator('.chs-jumps select').first.evaluate('x=>[...x.options].map(o=>[o.value,o.textContent])')==meta['sections'];
  idxs={0,len(rows)//4,len(rows)//2,len(rows)*3//4,len(rows)-1};stats={'pages':0,'pairedScreens':0,'popups':0,'controls':0,'crossPage':0,'focus':0}
  for i,r in enumerate(rows):
   await setpage(p,k,i,r['n']);err=await p.evaluate(REPLAY,{'expected':r['markup'],'popups':r['popups']});assert err is None,(k,i,r['n'],err);stats['pages']+=1;stats['popups']+=len(r['popups']);
   if i in idxs:
    await a.evaluate(canonical['JUMP'],[r['sec'],i]);assert await a.evaluate(REPLAY,{'expected':r['markup'],'popups':[]}) is None,(k,i,'live changed');await snapshots(p,a,k,i);stats['pairedScreens']+=2
   controls=r.get('controls',{'base':[],'panes':{}});sets=[(None,controls['base'])]+[(int(pane),arr) for pane,arr in controls['panes'].items()]
   for pane,arr in sets:
    for slot,event in enumerate(arr):
     await setpage(p,k,i,r['n']);txt=await p.evaluate(REPLAY_CONTROL,[slot,pane]);assert txt==event['name'],(k,i,'button',txt,event['name']);dest=event['page'];await p.locator(f'[data-reshimos-page="{rows[dest]["n"]}"]').wait_for(state='attached',timeout=5000);
     if event['focus']:
      await p.wait_for_function(FOCUS,arg=event['focus'],timeout=2000);stats['focus']+=1
     stats['controls']+=1;stats['crossPage']+=dest!=i
     if pane is not None and dest==i:
      await p.evaluate('()=>document.querySelector("button.chs-mark[aria-expanded=true]")?.click()');
   if i%75==0:print(k,i,'ready',flush=True)
  assert (stats['popups'],stats['controls'],stats['crossPage'],stats['focus'])==(m['popups'],m['controls'],m['crossPageControls'],m['focusControls']);
  para=next((i for i,r in enumerate(rows) if r['popups'] and any(z['buttonCount'] for z in r['popups'])),next(i for i,r in enumerate(rows) if r['popups']));r=rows[para];slot=next((x['slot'] for x in r['popups'] if x['buttonCount']),r['popups'][0]['slot']);
  await setpage(p,k,para,r['n']);await a.evaluate(canonical['JUMP'],[r['sec'],para]);
  for q in (p,a):
   await q.set_viewport_size({'width':360,'height':900});await q.locator('button.chs-mark').nth(slot).click();await q.locator('.chs-inline-note').wait_for();await q.locator('.chs-inline-note').evaluate('x=>x.scrollIntoView({block:"center"})');
  await snapshots(p,a,k,para,'popup');stats['pairedScreens']+=2
  print(k,stats,flush=True);return k,stats
 finally:await a.close();await p.close()
async def main():
 ks=sys.argv[2:] or list(spec)
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling']);res=await asyncio.gather(*(check(b,k,spec[k]) for k in ks),return_exceptions=True);await b.close()
 target=R/'reports/group-reshimos-i-iii-runtime.json';out=json.loads(target.read_text()) if target.exists() else {};
 for k,x in zip(ks,res):
  if isinstance(x,Exception):print(k,flush=True);traceback.print_exception(x)
  else:out[k]=x[1]
 target.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');return int(any(isinstance(x,Exception) for x in res))
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
