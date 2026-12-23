"""Observe the actual focus and destination of non-popup Reshimos controls."""
from pathlib import Path
from playwright.async_api import async_playwright
import asyncio,json,sys,traceback
D=Path(sys.argv[1]);L='https://williash7.github.io/chabad-writings/#/'
JUMP='''async ([section,i])=>{const s=()=>[...document.querySelectorAll('.chs-jumps select')];const set=(el,v)=>{el.value=String(v);el.dispatchEvent(new Event('change',{bubbles:true}));};const wait=async f=>{for(let j=0;j<60;j++){if(f())return true;await new Promise(r=>setTimeout(r,0));}return false;};if(s()[0].value!==section){set(s()[0],section);if(!await wait(()=>s()[0].value===section))throw Error('section did not change');}if(s()[1].value!==String(i)){set(s()[1],i);if(!await wait(()=>s()[1].value===String(i)))throw Error('page did not change '+i);} }'''
LIST='''()=>{const s=document.querySelector('main section.kit-group');return [...s.querySelectorAll('button')].filter(b=>!b.closest('.chs-nav,.chs-inline-note')&&!b.hasAttribute('aria-expanded')).map(b=>[b.getAttribute('aria-label')||b.textContent,Object.fromEntries([...b.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value]))]);}'''
ACTION='''async ([slot,popupSlot])=>{
 const section=()=>document.querySelector('main section.kit-group'),index=()=>Number(document.querySelectorAll('.chs-jumps select')[1].value),wait=(ms=0)=>new Promise(r=>setTimeout(r,ms)),open=async b=>{for(let p=b.parentElement;p;p=p.parentElement)if(p instanceof HTMLDetailsElement)p.open=true; b.click();await wait(0);};
 const start=index(), before=section(), main=()=>[...section().querySelectorAll('button')].filter(b=>!b.closest('.chs-nav,.chs-inline-note')&&!b.hasAttribute('aria-expanded'));
 let button;
 if(popupSlot===null){button=main()[slot];}
 else{
  const trigger=before.querySelectorAll('button.chs-mark')[popupSlot];if(!trigger)throw Error('missing popup trigger '+popupSlot);
  if(trigger.getAttribute('aria-expanded')!=='true')await open(trigger);
  for(let j=0;j<10&&!section().querySelector('.chs-inline-note');j++)await wait(0);
  button=section().querySelectorAll('.chs-inline-note button')[slot];
 }
 if(!button)throw Error('missing tested button '+[start,slot,popupSlot]);
 const name=button.getAttribute('aria-label')??button.textContent,attrs=Object.fromEntries([...button.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value]));
 document.activeElement?.blur();await open(button);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await wait(35);
 const after=section(),dest=index(),active=document.activeElement;let focus=null;
 if(after.contains(active)){
  const path=[];let elem=active;
  const parentPopup=elem.closest('.chs-inline-note'),scope=parentPopup??after;
  while(elem!==scope){const kids=[...elem.parentElement.children].filter(c=>!c.classList.contains('chs-nav'));path.unshift(kids.indexOf(elem));elem=elem.parentElement;}
  focus={path,popup:!!parentPopup,tag:active.localName,attrs:Object.fromEntries([...active.attributes].filter(a=>/^(?:data-|id|tabindex)/.test(a.name)).map(a=>[a.name,a.value]))};
 }
 if(popupSlot!==null&&dest===start){const b=[...after.querySelectorAll('button.chs-mark')].find(v=>v.getAttribute('aria-expanded')==='true');b?.click();await wait(0);}
 return {name,attrs,page:dest,focus};
}'''
async def one(b,k):
 p=await b.new_page();await p.goto(L+k,wait_until='domcontentloaded',timeout=18000);await p.locator('.chs-jumps select').nth(1).wait_for(state='attached',timeout=15000);rows=[json.loads(l) for l in (D/(k+'-capture.jsonl')).open()];actions={};special=0
 try:
  for i,r in enumerate(rows):
   if not (r['odd'] or any(v['buttonCount'] for v in r['popups']) or 'data-print-body-nav=' in r['markup'] or '<button type' in r['markup'] and 'data-variant=' in r['markup']):continue
   await p.evaluate(JUMP,[r['section'],i]);buttons=await p.evaluate(LIST);a=[];panes={};
   for slot in range(len(buttons)):
    await p.evaluate(JUMP,[r['section'],i]);v=await p.evaluate(ACTION,[slot,None]);assert v['name']==buttons[slot][0];a.append(v);special+=1
   for pane in r['popups']:
    slot=pane['slot'];
    if not pane['buttonCount']:continue
    found=[]
    for j in range(pane['buttonCount']):
     await p.evaluate(JUMP,[r['section'],i]);found.append(await p.evaluate(ACTION,[j,slot]));special+=1
    panes[str(slot)]=found
   actions[str(i)]={'base':a,'panes':panes}
   if len(actions)%15==0:
    (D/(k+'-controls.partial.json')).write_text(json.dumps(actions,ensure_ascii=False));print(k,'rare actions',special,'through index',i,flush=True)
  (D/(k+'-controls.json')).write_text(json.dumps(actions,ensure_ascii=False,separators=(',',':'))+'\n');print(k,'total',special,'on',len(actions),'pages, no observed effect',sum(x['page']==int(i) and not x['focus'] for i,r in actions.items() for x in r['base']+sum(r['panes'].values(),[])),flush=True)
 finally:await p.close()
async def main():
 async with async_playwright() as w:
  b=await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-timer-throttling']);keys=sys.argv[2:] or ['reshimos2004v2','reshimos2004v3'];values=await asyncio.gather(*(one(b,k) for k in keys),return_exceptions=True);await b.close()
 for k,v in zip(keys,values):
  if isinstance(v,Exception):print(k,flush=True);traceback.print_exception(v)
 return int(any(isinstance(v,Exception) for v in values))
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
