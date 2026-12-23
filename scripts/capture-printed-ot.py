"""Snapshot the five r587 printed OT readers, retaining every underlying archive row."""
from pathlib import Path
from hashlib import sha256
from urllib.parse import quote
from playwright.async_api import async_playwright
import asyncio,gzip,json,re,sys,os
D=Path(sys.argv[1]); OUT=Path(sys.argv[2]);OUT.mkdir(parents=True,exist_ok=True)
LIVE=os.environ.get('R587_ORIGIN','https://williash7.github.io/chabad-writings/#/')
ROOTS={'orshirhashirimi':'otsh','orshirhashirimii':'otsh','orshirhashirimiii':'otsh3','ormarzalinyanim':'otmarz','ormegilot1960':'otmeg'}
GAPS={'orshirhashirimi':['372'],'orshirhashirimii':['516','517','806']}
HOSTS=ROOTS|{'orshirhashirimii':'otsh2'}
private=re.compile(r'תעתיק[ ]פרטי|לא[ ]לפרסום|BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY')
unsafe=re.compile(r'(?i)url\s*\(|@import|expression\s*\(|<!--|</style|\\')
SNAP='''cls=>{const a=document.querySelector('main .'+cls),e=a.cloneNode(true);let css=a.parentElement.hasAttribute('data-standalone-reader')?a.parentElement.querySelector(':scope > style')?.textContent??'':'';for(const s of e.querySelectorAll('style')){css+=s.textContent+'\\n';s.remove();}const article=e.querySelector('article');let body=a.querySelector('.kit-group')?.innerText??'';return {footer:((n)=>{if(!n)return null;const x=n.cloneNode(true);x.removeAttribute('data-local-footer');return x.outerHTML;})(document.querySelector('main footer.kit-closing')),html:e.outerHTML,css,body,links:e.querySelectorAll('a[href]').length,buttons:[...e.querySelectorAll('button[id]')].map(n=>n.id),article:article?.getAttributeNames().find(n=>/^data-.*-page$/.test(n))?article.getAttribute(article.getAttributeNames().find(n=>/^data-.*-page$/.test(n))):null};}'''
def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'
async def path(p,k,key,root,host):
 h=k+(('?page='+quote(key,safe='')) if key is not None else '')
 await p.evaluate('hash=>{location.hash="#/"+hash}',h)
 if key not in GAPS.get(k,[]) and key!='unavailable':
  await p.locator(f'article[data-{host}-page={json.dumps(key or "opening")}]').wait_for(timeout=6000)
 else:await p.locator('main .'+root+' p[role=status] a').wait_for(timeout=6000)
 return await p.evaluate(SNAP,root)
async def one(b,k,prov):
 root=ROOTS[k];host=HOSTS[k];gz=(D/prov['archive']).read_bytes();assert sha256(gz).hexdigest()==prov['sha256'];raw=gzip.decompress(gz);assert not private.search(raw.decode());data=json.loads(raw);p=await b.new_page()
 try:
  await p.goto(LIVE+k,wait_until='domcontentloaded',timeout=15000);base=await path(p,k,None,root,host);css=base['css'];assert css and not unsafe.search(css);rows=[];styles={};footers=set();sums={'links':0,'noteButtons':0}
  for row in data['pages']:
   key=row['id'];v=await path(p,k,key,root,host);assert not private.search(v['html']) and not unsafe.search(v['css']) and v['article']==key and v['body'],(k,key);styleKey=sha256(v['css'].encode()).hexdigest()[:16] if v['css']!=css else None;
   if styleKey:styles[styleKey]=v['css']
   footers.add(v['footer'])
   rows.append({'id':key,'pg':row.get('printed') or row['title'],'title':row['title'],'body':v['body'],'shell':v['html'],'canonical':row,**({'styleKey':styleKey} if styleKey else {})});sums['links']+=v['links'];sums['noteButtons']+=len(v['buttons'])
  assert footers=={base['footer']} and base['footer'] and not private.search(base['footer']),(k,'footer varies');missing={}
  for key in ['unavailable',*GAPS.get(k,[])]:
   v=await path(p,k,key,root,host);assert not private.search(v['html']) and v['css']==css and not v['article'];missing[key]=v['html']
  record=''.join(map(dump,rows)).encode();(OUT/(k+'-records.jsonl')).write_bytes(record);(OUT/(k+'-reader.json')).write_text(dump({'kind':'standalone','host':'','chromeCss':css,'menu':base['html'],'printed':{'style':root,'missing':missing,'styles':styles,'footer':base['footer']}}));(OUT/(k+'-search-source.jsonl')).write_text(dump(data['search']));report=prov|{'recordsSha256':sha256(record).hexdigest(),'records':len(rows),'missing':list(missing),'baseSha256':sha256(base['html'].encode()).hexdigest(),'searchRows':len(data['search']['rows'])}|sums;(OUT/(k+'-report.json')).write_text(dump(report));print(k,report,flush=True)
 finally:await p.close()
async def main():
 source=json.loads((D/'provenance.json').read_text());ks=sys.argv[3:] or list(ROOTS)
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);results=await asyncio.gather(*(one(b,k,source[k]) for k in ks),return_exceptions=True);await b.close()
 for k,e in zip(ks,results):
  if isinstance(e,Exception):
   import traceback;print(k,flush=True);traceback.print_exception(e)
 if any(isinstance(e,Exception) for e in results):raise SystemExit(1)
if __name__=='__main__':asyncio.run(main())
