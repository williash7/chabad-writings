"""Collect static supplemental leaves as typed element data, not executable page code."""
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
import asyncio,base64,json,os,re,sys,traceback
from playwright.async_api import async_playwright
R=Path(__file__).resolve().parents[1]; target=Path(sys.argv[1]); target.mkdir(exist_ok=True); L='https://williash7.github.io/chabad-writings/#'; mp=json.loads((R/'reports/reader-map.json').read_text())['routes']; sem=asyncio.Semaphore(4)
seeds=json.loads(Path(os.environ['WRITINGS_LEAF_SEEDS']).read_text()) if os.environ.get('WRITINGS_LEAF_SEEDS') else {};books=set(sys.argv[2:]); routes=[k for k in mp if k.split('/')[1] in books and k.count('/')==2 and ':' not in k and (not os.environ.get('LEAF_FILTER') or os.environ['LEAF_FILTER'] in k)]
read='''()=>{const m=document.querySelector('main'); const nodes=[...m.children].filter(z=>z.localName!=='footer'&&z.localName!=='style'&&!z.classList.contains('chs-back'));const encode=z=>z.nodeType===Node.TEXT_NODE?z.data:z.nodeType===Node.ELEMENT_NODE?[z.localName,{...Object.fromEntries([...z.attributes].map(a=>[a.name,a.value])),...(z.localName==='select'?{'data-selected-value':z.value}:{})},[...z.childNodes].filter(u=>u.nodeType!==Node.COMMENT_NODE&&u.localName!=='style').map(encode)]:null;
return {title:m.querySelector('h1')?.innerText, heading:m.querySelector('h2')?.innerText??null, text:nodes.map(x=>x.innerText).join('\\n'), tree:nodes.map(encode), css:[...m.querySelectorAll('style')].map(x=>x.textContent).join('\\n'), links:nodes.flatMap(x=>[...x.querySelectorAll('a')]).map(a=>a.getAttribute('href'))};}'''
allowed_tags=set('abbr a article aside b bdi bdo br button caption col colgroup dd details div dl dt em figcaption figure footer h1 h2 h3 h4 h5 header hr i img label li nav ol p section select option small span strong sub summary sup table tbody td th thead tr u ul'.split())
allowed_attrs=set('alt aria-controls aria-current aria-describedby aria-expanded aria-hidden aria-label class colspan disabled height hidden href id lang loading open rel role rowspan scope src style tabindex target title type width dir value'.split())
prohibited_css=re.compile(r'(?i)url\s*\(|@import|expression\s*\(|\\|<!--|</style')
private=re.compile(r'תעתיק[ ]פרטי|לא[ ]לפרסום|BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY')

image=re.compile(r'data:image/png;base64,[A-Za-z0-9+/]+={0,2}')
def extract(match):
 png=base64.b64decode(match.group(0).partition(',')[2],validate=True);assert png.startswith(b'\x89PNG\r\n\x1a\n');name=sha256(png).hexdigest()+'.png';(target/name).write_bytes(png);return '@leaf-media/'+name

def css_portable(s):
 value=image.sub(extract,s); scrubbed=re.sub(r'''url\(["']?@leaf-media/[a-f0-9]{64}\.png["']?\)''','',value);assert not prohibited_css.search(scrubbed);return value

def query_button(a):
 return bool(re.fullmatch(r'(?:b[146]|nach-i{1,2}|est)-note(?:-\d+)?',a.get('aria-controls','')) or re.fullmatch(r'ot[237]-marker-\d+',a.get('id','')) or (a.get('class')=='file-button is-compact' and re.fullmatch(r'חזרה להפניה להערה \d+',a.get('aria-label',''))) or 'est-return' in a.get('class','').split() or (a.get('class','') in ('ot2-note-link','ot3-note-link') and re.fullmatch(r'חזרה (?:להפניה להערה|לסימן הערה) \d+',a.get('aria-label',''))))

def check(v):
 if isinstance(v,str):assert not private.search(v);return
 tag,attrs,kids=v;assert tag in allowed_tags,tag
 for k,x in attrs.items():
  assert (k in allowed_attrs or k.startswith('data-')) and not private.search(x),(tag,k)
  if k=='src':
   assert tag=='img' and image.fullmatch(x),x[:45];attrs[k]=image.sub(extract,x)
  if k=='href':assert re.match(r'^(#/|https://|#yahel-[A-Za-z0-9*_-]+$)',x) and not re.search(r'[\r\n\t]',x),x
  if k=='style':attrs[k]=css_portable(x)
 if tag=='button':assert re.fullmatch(r'preface-(marker|back)-[0-9]+\*?',attrs.get('id','')) or re.fullmatch(r'(?:להערה |חזרה מהערה )[0-9]+\*?',attrs.get('aria-label','')) or attrs.get('id')=='bam-notes-v-marker' or attrs.get('aria-label')=='חזרה מההערה הכללית' or query_button(attrs),attrs
 for z in kids:check(z)

def key(url):
 parsed=urlsplit(url);return parsed.path,list(parse_qs(parsed.query).items())

async def one(b,r):
 async with sem:
  p=await b.new_page();await p.goto(L+r,wait_until='domcontentloaded');await p.locator('h1').wait_for(); default=await p.evaluate(read); assert default['title'] and (default['heading'] or r.startswith('/yahel/')),r
  done={};queue=['',*seeds.get(r,[])];
  while queue:
   primary=queue.pop(0)
   if primary in done:continue
   if primary:
    await p.evaluate('''async z=>{location.hash='#'+z;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}''',r+'?page='+primary)
    o=await p.evaluate(read)
   else:o=default
   assert o['title'] and (o['heading'] or r.startswith('/yahel/')) and not private.search(o['text']),(r,primary)
   o['css']=css_portable(o['css'])
   for node in o['tree']:check(node)
   done[primary]=o
   for link in o['links']:
    if not link or not link.startswith('#'):continue
    path,parts=key(link[1:]);
    if path==r and parts and len(parts)==1 and parts[0][0]=='page' and len(parts[0][1])==1:
     q=parts[0][1][0];assert re.fullmatch(r'[0-9]+',q);queue.append(q) if q not in done and q not in queue else None
  assert all(x['heading']==default['heading'] or x['tree']!=default['tree'] for x in done.values())
  data={'route':r,'pages':[{'key':k,'title':v['title'],'heading':v['heading'],'text':v['text'],'tree':v['tree'],'css':v['css']} for k,v in done.items()]}; blob=(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n').encode();(target/(r[1:].replace('/','-')+'.json')).write_bytes(blob);print(r,len(data['pages']),len(blob),sha256(blob).hexdigest(),flush=True);await p.close()

async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); results=await asyncio.gather(*(one(b,k) for k in routes), return_exceptions=True);await b.close()
  if any(isinstance(x,Exception) for x in results):
   for k,x in zip(routes,results):
    if isinstance(x,Exception):print(k,type(x).__name__,str(x)[:300]);traceback.print_tb(x.__traceback__)
   sys.exit(1)
if __name__=='__main__':asyncio.run(main())
