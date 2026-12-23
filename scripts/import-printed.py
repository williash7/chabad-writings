"""Import one printed-volume group, preserving the exact archived row and note apparatus."""
import asyncio,gzip,hashlib,json,re,sys,urllib.request
from pathlib import Path
from playwright.async_api import async_playwright
R=Path(__file__).resolve().parents[1];bundle,cache,evidence=map(Path,sys.argv[1:4]); ids=[a for a in sys.argv[4:] if a!='--refresh']; refresh='--refresh' in sys.argv[4:]; cache.mkdir(exist_ok=True)
b=bundle.read_bytes(); assert hashlib.sha256(b).hexdigest()=='ae32fb1efad3bc8370005d66cd669ff7fdc391b098174e9bee17695e8ba53be4'
source=b.decode(); inventory=json.loads((R/'reports/reader-map.json').read_text());limit=asyncio.Semaphore(4)
async def run(browser,k):
 async with limit:
  route=inventory['routes']['/'+k]['component'];assert re.fullmatch(r'Tm\d+PrintRoute',route)
  start=source.index('function '+route+'(');end=source.index('\nfunction ',start+10);part=source[start:end]
  m=re.search(r"Wt\(new URL\('([a-zA-Z0-9.-]+\.zip)',import.meta.url\)",part);assert m,k
  f=cache/m[1];base='https://williash7.github.io/chabad-writings/'
  if not f.exists():
   def get():
    with urllib.request.urlopen(base+f.name,timeout=18) as r:return r.read()
   f.write_bytes(await asyncio.to_thread(get))
  raw=f.read_bytes();rows=json.loads(gzip.decompress(raw));assert isinstance(rows,list) and all(r.get('id') and r.get('body') and isinstance(r['notes'],list) for r in rows)
  tab=await browser.new_page();await tab.goto(base+'#/'+k,wait_until='domcontentloaded');await tab.locator(f'article.{k}-reading').wait_for(timeout=15000)
  meta=await tab.evaluate('''k=>{const s=document.querySelector('#'+k+'-picker'),m=s.closest('section'),h=m.querySelector('h2');return {section:h.innerText,intro:[...m.querySelectorAll('p')].filter(p=>!p.querySelector('a[href*=tm1-legacy]')).map(p=>p.innerText),rich:[...m.querySelectorAll('p')].filter(p=>!p.querySelector('a[href*=tm1-legacy]')).map(p=>[...p.childNodes].map(n=>n.nodeType===3?{text:n.data}:{text:n.textContent,href:n.tagName==='A'?n.href:undefined,bdi:n.tagName==='BDI'||undefined})),title:document.querySelector('h1').innerText};}''',k);await tab.close()
  assert len(meta['intro'])>=2,(k,meta)
  f=R/'content/books'/k;assert (f/'card.json').is_file(),k
  assert refresh or not (f/'reader.json').exists(),k
  out={'kind':'annotated','folioStyle':'print','legacyPage':True,'source':'עותק הדפוס ששימש את r587','proof':meta['intro'][1],'intro':meta['intro'][0],'sectionTitle':meta['section'],'folioPrefix':k+'-p','archive':m[1],'title':meta['title']}
  if len(meta['rich'])>2 or any(a.get('href') for p in meta['rich'] for a in p):out['introLines']=meta['rich']
  band=re.search(r'const bandOrder=\[([^\]]+)\]',part)
  if band:
   if "f==='226'&&a.band==='reply261'" in part:out['bandFirst']={'226':'reply261'}
   out['bands']=re.findall(r"'([^']+)'",band[1]);out['firstPhysicalFooter']="'aria-hidden':true},'3'" in part
   if "n.origin.label+')'" in part:out['closeLabel']=True
   if 'f===u.end&&u.ornament' in part:out['ornamentAtEnd']=True
   if 'const combineSub=' in part:out['joinSubband']=True
   if "'data-back-to':a.id" in part:out['numberBacklinks']=True
   if "הערות שאומתו מהדפוס, עמ׳ " in part:out['notesHeading']='הערות שאומתו מהדפוס, עמ׳ '
   if 'internalSubheading' in part:out['internalSubheading']=True
   if "u.start==='449'?'נוסח מקביל באתר חב״ד'" in part:out['comparisonOverrides']={'449':'נוסח מקביל באתר חב״ד'}
  if "a.kind==='lemma'?'להערת מילות הפתיחה'" in part:out['lemmaAria']=True
  if "p.role==='sectionDivider'?h('div'" in part:out['sectionDividers']=True
  if "u.start==='3'?h('p',{className:'"+k+"-folio-bottom'" in part:out['firstFolioBottom']=True
  if "p.role==='printedTitle'||p.role==='printedTitleRight'?'h2'" in part:out['titleLines']=True
  if "'data-note-column':n.column" in part:out['noteColumns']=True
  if "p.role==='closingOrnament'" in part:out['closingOrnament']=True
  if "className:'"+k+"-anchoredWord'" in part:out['anchoredWord']=True
  if "q.get('part')==='telegram' ? u.part==='telegram' : !u.part" in part:out['telegramMode']='exclusive'
  if "u.comparisonWitness?" in part:
   out['comparisonWitness']=True
   if "הנוסח המקביל בספריית חב״ד" in part:out['comparisonLabel']='הנוסח המקביל בספריית חב״ד'
   if 'introLines' in out:out['introLines']=[line for line in out['introLines'] if not any(x['text'].startswith('הנוסח המקביל') or x['text'].startswith('נוסח מקביל באתר') for x in line)]
  if band and 'introLines' in out:
   out['introLines']=[line for line in out['introLines'] if not any('#/'+k+'?front=' in (x.get('href') or '') for x in line)]
  if "p.blank?'עמוד ריק בדפוס '" not in part:out['folioStyle']='simple-print'
  if "n.label?h(R.Fragment" in part:out['starLabel']=True
  if 'const dup=' in part:out['duplicateLabel']=True
  if "id==='tm20-36'?'&part=telegram'" in part:out.update(partForUnit={k+'-36':'telegram'},telegramMode='optional')
  if (f/'front-style.json').exists():out['front']=True
  (f/'reader.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
  (f/'records.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in rows))
  return k,{'file':m[1],'sha256':hashlib.sha256(raw).hexdigest(),'records':len(rows),'folios':len(set(str(x['page']) for r in rows for x in r['body'] if x.get('page'))),'notes':sum(len(r['notes']) for r in rows)}
async def main():
 async with async_playwright() as a:
  browser=await a.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);res=dict(await asyncio.gather(*(run(browser,k) for k in ids)));await browser.close()
 evidence.write_text(json.dumps(res,ensure_ascii=False,separators=(',',':'))+'\n');print(res)
asyncio.run(main())
