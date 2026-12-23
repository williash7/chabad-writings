"""Verify the distinct body/index numbering and archive content for Reshimos V."""
from pathlib import Path
from playwright.async_api import async_playwright
from hashlib import sha256
from importlib.util import spec_from_file_location,module_from_spec
import asyncio,gzip,json,re,sys
R=Path(__file__).resolve().parents[1];s=spec_from_file_location('standalone_capture',R/'scripts/capture-standalone-docs.py');core=module_from_spec(s);s.loader.exec_module(core);D=core.D;out=core.out;k='reshimos2004v5';base=core.L+k;prov=core.data[k];raw=(D/prov['archive']).read_bytes();assert sha256(raw).hexdigest()==prov['sha256'];d=json.loads(gzip.decompress(raw));assert d['publicationReady'] and not core.private.search(gzip.decompress(raw).decode()); assert all(not core.no_css.search(css) for css in d['styles'].values());
root='data-r5-reader';host='data-r5-page';body=[f'body-{i}' for i in range(3,439)];menus=['cover','index',*('issue-'+str(m['issue']) for m in d['issues'])];pages=[*body,d['indexDivider'],*d['index'],*sorted(k for k in d['pages'] if k.startswith('refs-'))];assert set(pages)==d['pages'].keys() and len(set(pages))==len(pages)==496;

def args(k=''):
 return {'root':root,'host':host,'raw':d['pages'][k]['html'] if k else '', 'wrap':False}
async def menu(b):
 p=await b.new_page();await p.goto(base,wait_until='domcontentloaded');await p.locator('[data-r5-reader] li a').first.wait_for();view=await p.evaluate(core.render,args());assert view['css'] and not core.no_css.search(view['css']); m={'cover':view['shell']};counts={};assert len(view['links'])==30
 for key in menus[1:]:
  await p.evaluate('u=>{location.hash=u}',f'#/{k}?page={key}');await p.wait_for_function('x=>document.querySelector("[data-r5-reader] h1")?.textContent===x',arg='מפתח הדפוס' if key=='index' else 'עמודי החוברת');
  await p.wait_for_function('x=>document.querySelector(`[data-r5-reader] nav a[href="#/reshimos2004v5?page=index"]`)&&location.hash.endsWith("="+x)',arg=key)
  if key.startswith('issue-'):
   issue=next(e for e in d['issues'] if key=='issue-'+str(e['issue']));want=[f'#/{k}?page=body-{i}' for i in range(issue['firstPrintPage'],issue['firstPrintPage']+issue['pageCount'])];
  else:want=[f'#/{k}?page={i}' for i in [d['indexDivider'],*d['index']]]
  await p.wait_for_function('x=>JSON.stringify([...document.querySelectorAll("[data-r5-reader] li a")].map(a=>a.getAttribute("href")))===JSON.stringify(x)',arg=want)
  y=await p.evaluate(core.render,args());assert y['css']==view['css'] and not core.private.search(y['shell']);m[key]=y['shell'];counts[key]=len(y['links'])
 await p.close();return {'kind':'standalone','menu':view['shell'],'menuPages':m,'chromeCss':view['css'],'shadowStyles':d['styles'],'host':host,'wrap':False,'anchorBlock':'start','anchorFocus':True,'jump':{'prefix':'body-','field':'r5-jump'},'missingMessage':'העמוד לא נמצא.'},counts

async def capture(b,subset):
 p=await b.new_page();await p.goto(base,wait_until='domcontentloaded');await p.locator('[data-r5-reader] li a').first.wait_for();out=[]
 for key in subset:
  await p.evaluate('u=>{location.hash=u}',f'#/{k}?page={key}');await p.wait_for_function('([h,k])=>document.querySelector(`[${h}="${k}"]`)?.shadowRoot?.childNodes.length>1',arg=[host,key],timeout=9000);x=await p.evaluate(core.render,args(key));p0=d['pages'][key];m=d['map'][key];assert x['check'] and x['text'] and x['style']==d['styles'][p0['style']] and not core.private.search(x['shell']),(key,'display mismatch');label=('מפתח הדפוס' if m['kind']=='index' else 'גוף הכרך' if key.startswith('body-') else 'מקבילות' if m['kind']=='reference' else 'שער')+(' · עמ׳ '+str(m['print']) if m.get('print') else '');
  out.append({'id':key,'pg':label,'html':p0['html'],'shell':x['shell'],'body':x['text'],'styleKey':p0['style'],'anchorCount':len(x['ids'])})
 await p.close();print(subset[0],subset[-1],len(out),flush=True);return out

async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);v=await asyncio.gather(menu(b),*(capture(b,pages[i:i+83]) for i in range(0,len(pages),83)));await b.close()
 meta,counts=v[0];rows=sum(v[1:],[]);recs=''.join(map(core.dump,rows)).encode();(out/(k+'-reader.json')).write_text(core.dump(meta));(out/(k+'-records.jsonl')).write_bytes(recs);stats=prov|{'recordsSha256':sha256(recs).hexdigest(),'menuStates':len(menus),'menuLinks':sum(counts.values())+30,'anchors':sum(r['anchorCount'] for r in rows),'indexPages':len(d['index']),'bodyPages':len(body)};(out/'r5-report.json').write_text(core.dump({k:stats}));print(stats,flush=True)
asyncio.run(main())
