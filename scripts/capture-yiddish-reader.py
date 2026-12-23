"""Verify and project the 315 legacy Yiddish reader routes from r587 into data."""
from hashlib import sha256
from pathlib import Path
from playwright.async_api import async_playwright
import asyncio,json,re,sys
R=Path(__file__).resolve().parents[1];src=R/'content/shared/data.json';source=src.read_bytes();x=json.loads(source); pages=x['pages'];keys=[p['id'] for p in pages];assert len(set(keys))==len(keys)==315 and all(re.fullmatch('[0-9]{10}',k) for k in keys)
L='https://williash7.github.io/chabad-writings/#/read/'
DOM='''()=>{const m=document.querySelector('main'),[g,n]=m.querySelectorAll('section.kit-group');return {heading:g.querySelector('h2').textContent,status:g.querySelector('.kit-warning div').textContent,nav:[...g.querySelectorAll('.chs-nav a')].map(a=>a.getAttribute('href')),body:[...g.querySelectorAll('.chs-body')].map(e=>[...e.children].map(a=>[a.localName,a.textContent])),notes:[...n.querySelectorAll('.kit-row')].map(e=>[e.querySelector('.kit-row-name').textContent,[...e.querySelector('.kit-row-detail').childNodes].map(n=>n.nodeType===3?n.data:[n.textContent,n.getAttribute('href')])])};}'''

def dump(v):return json.dumps(v,ensure_ascii=False,separators=(',',':'))+'\n'

async def capture(b,indices):
 p=await b.new_page();await p.goto(L+keys[indices[0]],wait_until='domcontentloaded');await p.locator('main .kit-row, main .chs-body').first.wait_for();out=[]
 if not indices[0]:
  opt=await p.locator('.chs-part select option').evaluate_all('(a)=>a.map(z=>[z.value,z.textContent])');assert opt==[[r['id'],x['units'][r['unit']-1]['name']+', עמוד '+str(r['printed'])] for r in pages];assert await p.locator('main h1').inner_text()=='לקוטי שיחות, כרך א (יידיש)'
 for i in indices:
  r=pages[i];key=r['id'];name=x['units'][r['unit']-1]['name'];n=r['printed'];label=name+', עמוד '+str(n)
  if i!=indices[0]:await p.evaluate('key=>{location.hash="#/read/"+key}',key)
  await p.wait_for_function('key=>document.querySelector("main .chs-part select")?.value===key',arg=key,timeout=7000);o=await p.evaluate(DOM)
  labels={n['n']:n['label'] for n in r['notes']};assert o['heading']==label and o['nav']==(['#/read/'+keys[i-1]] if i else [])+(['#/read/'+keys[i+1]] if i+1<len(keys) else []),(key,'labels/nav')
  predicted=[[['span',s['v']] if s['k']=='t' else ['button',labels.get(s['n'],'')] for s in para] for para in r['paras']];assert o['body']==predicted,(key,'body')
  assert len(o['notes'])==len(r['notes']),(key,'notes')
  for note,(caption,parts) in zip(r['notes'],o['notes']):
   text=''.join(s if isinstance(s,str) else s[0] for s in parts);assert not re.search(r'תעתיק[ ]פרטי|לא[ ]לפרסום',text);assert all(isinstance(s,str) or (len(s)==2 and isinstance(s[1],str) and re.match(r'^(#/|https://)[^\r\n\t]+$',s[1])) for s in parts),(key,parts)
   note.update(caption=caption,parts=parts);note['effectiveText']=text
  out.append(r|{'sec':name,'pg':str(n),'heading':label,'status':o['status']})
 await p.close();print(indices[0],indices[-1],len(out),flush=True);return out

async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage']);sets=await asyncio.gather(*(capture(b,list(range(j,min(j+63,315)))) for j in range(0,315,63)));await b.close()
 rows=sum(sets,[]);out=Path(sys.argv[1]);g=''.join(map(dump,rows)).encode();out.write_bytes(g);delta=[(r['id'],n['n']) for r in rows for n in r['notes'] if n['t']!=n['effectiveText']];print('rendered note text differences',delta)
 Path(sys.argv[2]).write_text(dump({'sourceSha256':sha256(source).hexdigest(),'recordsSha256':sha256(g).hexdigest(),'records':len(rows),'notes':sum(len(r['notes']) for r in rows),'textDifferences':delta,'route':'/read/[pageId]','source':'r587'}));print(len(rows),sha256(g).hexdigest())
if __name__=="__main__":asyncio.run(main())
