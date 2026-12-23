"""Project standalone r587 archives plus the exact rendered navigation as inert data."""
from pathlib import Path
from playwright.async_api import async_playwright
from hashlib import sha256
import asyncio,gzip,json,re,sys
R=Path(__file__).resolve().parents[1];D=Path(sys.argv[1]);data=json.loads((D/'provenance.json').read_text());out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
L='https://williash7.github.io/chabad-writings/#/';books={'reshimos-fasc188':('data-fasc-reader','data-fasc-page'),'reshimos-fasc189':('data-fasc-reader','data-fasc-page'),'reshimas-hamenorah-5758':('data-men-reader','data-men-page'),'talis-5756':('data-talis-reader','data-talis-page')}
private=re.compile(r'תעתיק[ ]פרטי|לא[ ]לפרסום|BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY');no_css=re.compile(r'(?i)url\s*\(|@import|expression\s*\(|<!--|</style|\\')
render=r'''({root,host,raw,wrap})=>{const s=document.querySelector('['+root+']'),shell=s.cloneNode(true),css=[...s.querySelectorAll(':scope > style')].map(z=>z.textContent).join('\n');shell.querySelectorAll('style').forEach(z=>z.remove());const hostEl=s.querySelector('['+host+']'),a=hostEl?.shadowRoot,style=a?.querySelector('style')?.textContent??'';const nodes=a?[...a.childNodes].filter(z=>z.localName!=='style'):[];const tpl=document.createElement('template');tpl.innerHTML=wrap?'<article>'+raw+'</article>':raw;const check=nodes.length===tpl.content.childNodes.length&&nodes.every((n,i)=>n.isEqualNode(tpl.content.childNodes[i]));const text=a?nodes.map(z=>z.innerText??z.textContent).join('\n'):null; const links=[...s.querySelectorAll('li a')].map(e=>[e.textContent,e.getAttribute('href')]);return {shell:shell.outerHTML,css,style,check,text,links,ids:nodes.flatMap(z=>z.querySelectorAll?[z,...z.querySelectorAll('[id]')].map(a=>a.id).filter(Boolean):[])};}'''

def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'
async def one(b,k):
 prov=data[k];gz=(D/prov['archive']).read_bytes();assert sha256(gz).hexdigest()==prov['sha256'];d=json.loads(gzip.decompress(gz));d=d.get(k,d);assert not private.search(gzip.decompress(gz).decode());root,host=books[k];wrap=k=='reshimas-hamenorah-5758'; page=await b.new_page();await page.goto(L+k,wait_until='domcontentloaded');await page.locator(f'[{root}] li a').first.wait_for();m=await page.evaluate(render,{'root':root,'host':host,'raw':'','wrap':wrap});assert m['links'] and m['css'] and not no_css.search(m['css']);
 if 'rows' in d:labels={r['id']:r['label'] for r in d['rows']};order=list(labels)
 else:
  labels=d['labels'];order=[t.split('?page=')[1] for _,t in m['links']];assert len(set(order))==len(order)
 assert set(order)==set(d['pages']),(k,set(order)^set(d['pages'])); rows=[];style=None
 for key in order:
  assert re.fullmatch(r'[a-zA-Z0-9-]+',key)
  await page.evaluate('x=>{location.hash=x}',f'#/{k}?page={key}');await page.wait_for_function('([host,k])=>document.querySelector(`[${host}="${k}"]`)?.shadowRoot?.childNodes.length>1',arg=[host,key],timeout=8000)
  x=await page.evaluate(render,{'root':root,'host':host,'raw':d['pages'][key],'wrap':wrap});assert x['check'] and x['text'] and x['css']==m['css'] and not private.search(x['shell']),(k,key);assert x['style'].startswith(d['style']) and not no_css.search(x['style']);assert style in (None,x['style']);style=x['style'];rows.append({'id':key,'pg':labels[key],'html':d['pages'][key],'shell':x['shell'],'body':x['text'],'anchorCount':len(x['ids'])})
 await page.close();meta={'kind':'standalone','menu':m['shell'],'chromeCss':m['css'],'shadowCss':style,'host':host,'wrap':wrap,'jump':{'prefix':'body-','field':'men-jump'} if wrap else None};
 records=''.join(map(dump,rows)).encode(); (out/(k+'-records.jsonl')).write_bytes(records);(out/(k+'-reader.json')).write_text(dump(meta));print(k,len(rows),sum(r['anchorCount'] for r in rows),flush=True);return k,prov|{'recordsSha256':sha256(records).hexdigest(),'menuLinks':len(m['links']),'anchors':sum(r['anchorCount'] for r in rows)}
async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);v=await asyncio.gather(*(one(b,k) for k in books),return_exceptions=True);await b.close()
 for k,e in zip(books,v):
  if isinstance(e,Exception):print(k,repr(e),flush=True)
 if any(isinstance(e,Exception) for e in v):raise SystemExit(1)
 (out/'report.json').write_text(dump(dict(v)))
if __name__=="__main__":asyncio.run(main())
