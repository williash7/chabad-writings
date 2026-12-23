import React,{useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book} from './readers';
import {safeStyle} from './legacy-leaf';
const tags=new Set('a article aside b bdi bdo blockquote br button details div dl dt dd em footer form h1 h2 h3 h4 header hr i input label li nav ol p section small span strong sub summary sup table tbody td th thead tr u ul'.split(' '));
const attrs=new Set('aria-controls aria-current aria-describedby aria-expanded aria-hidden aria-label aria-labelledby autocomplete class colspan dir disabled for height hidden href id inputmode lang max maxlength min name open placeholder rel required role rowspan scope start style tabindex target title type value width'.split(' '));
const safeHash=/^#\/[A-Za-z0-9/-]+(?:\?[^\r\n\t#]*)?$/;
const controls=/^[a-z0-9-]+$/i;
export function readerFragment(html:string,allowSheet=false):DocumentFragment{
 const doc=new DOMParser().parseFromString(html,'text/html'),result=document.createDocumentFragment();
 const add=(p:Node,n:Node)=>{if(n.nodeType===Node.TEXT_NODE){p.appendChild(document.createTextNode(n.textContent??''));return;}
  if(n instanceof Element&&n.localName==='style'&&allowSheet){const css=n.textContent??'';if(safeStyle(css)){const e=document.createElement('style');e.textContent=css;p.appendChild(e);}return;}
  if(!(n instanceof Element)||!tags.has(n.localName))return;
  const el=document.createElement(n.localName);
  for(const {name,value} of Array.from(n.attributes)){
   if(!attrs.has(name)&&!/^data-[a-z0-9-]+$/.test(name))continue;
   if(name==='href'&&(n.localName!=='a'||!(safeHash.test(value)||/^https:\/\/[^\r\n\t]+$/i.test(value))))continue;
   if(name==='style'&&!safeStyle(value))continue;
   if(name==='type'&&n.localName==='input'&&!/^(number|search|text)$/.test(value))continue;
   el.setAttribute(name,value);
  }
  if(el.getAttribute('target')==='_blank')el.setAttribute('rel','noopener noreferrer');
  p.appendChild(el);n.childNodes.forEach(c=>add(el,c));
 };
 doc.body.childNodes.forEach(n=>add(result,n));return result;
}
type Printed={style:string;missing:Record<string,string>;styles?:Record<string,string>;footer?:string};
const unknownPrint='אין בכרך עמוד דפוס במספר הזה.';
function printedJump(book:Book,text:string):{id?:string;error?:string}{
 const old=book.id==='orshirhashirimi'||book.id==='orshirhashirimii';
 const clean=(v:string='')=>old?v.replace(/[׳״'"]/g,''):v.normalize('NFKC').replace(/[׳״'’”"]/g,'').replace(/\s/g,'').replace(/[ךםןףץ]/g,c=>({'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'} as Record<string,string>)[c]);
 const value=clean(text.trim()),rows=book.records.map(r=>r.canonical).filter(r=>r?.number);
 if(old){
  const matches=rows.filter(p=>(/^[1-9][0-9]*$/.test(value)&&p.id===value)||p.printed===value);
  if(book.id==='orshirhashirimii'&&matches.length>1)return {error:'מספר זה נדפס על שני עמודים. בחרו לפי מספר רצף: '+matches.map(p=>p.number).join(' או ')+'.'};
  if(matches.length)return {id:matches[0].id};
  const gaps=book.id==='orshirhashirimi'?{'372':'שעב'}:{'516':'תקטז','517':'תקיז','806':'תתו'};
  const absent=Object.entries(gaps).find(([n,label])=>value===n||value===label||(n==='516'&&value==='תקיו'));
  if(absent)return {error:`עמוד ${absent[1]} (${absent[0]}) אינו מופיע בעותק ששימש להכנה.`};
 }else{
  const wanted=book.id==='orshirhashirimiii'?rows.find(p=>p.id===value||(!p.labelInferred&&clean(p.printed)===value)):
   book.id==='ormarzalinyanim'?(rows.find(p=>p.id===value||(p.printed&&clean(p.printed)===value))??rows.find(p=>clean(p.standardLabel)===value)):
    rows.find(p=>p.id===value||clean(p.standardLabel)===value);
  if(wanted)return {id:wanted.id};
 }
 return {error:unknownPrint};
}
function style(css:string){const e=document.createElement('style');if(safeStyle(css))e.textContent=css;return e;}
export function StandaloneReader({book}:{book:Book}){
 const loc=useLocation(),navigate=useNavigate(),root=useRef<HTMLDivElement>(null),go=useRef(navigate);go.current=navigate;
 const query=new URLSearchParams(loc.search),key=query.get('page'),printed:Printed|undefined=book.reader.printed,duplicate=!!printed&&query.getAll('page').length>1;
 const r=key&&!duplicate?book.records.find(x=>x.id===key):null,menu=key&&book.reader.menuPages?.[key];
 const missing=printed&&(duplicate||key!==null&&!r)?(duplicate?printed.missing.unavailable:Object.hasOwn(printed.missing,key??'')?printed.missing[key!]:printed.missing.unavailable):null,html=r?r.shell:missing??(menu||book.reader.menu);
 useLayoutEffect(()=>{
  const e=root.current;if(!e||!html)return;
  const shell=readerFragment(html);const hostName=book.reader.host;
  if(r&&controls.test(hostName)){
   const host=shell.querySelector(`[${hostName}]`),shadow=host?.attachShadow({mode:'open'});
   if(shadow)shadow.replaceChildren(style(book.reader.shadowStyles?.[r.styleKey]??book.reader.shadowCss??''),readerFragment(book.reader.wrap?'<article>'+r.html+'</article>':r.html));
  }
  e.replaceChildren(style((printed&&r?.styleKey&&printed.styles?.[r.styleKey])||book.reader.chromeCss),shell);
  if(printed?.footer){const footer=readerFragment(printed.footer).querySelector('footer');if(footer){footer.setAttribute('data-local-footer','');e.append(footer);}}
  if(!printed&&key&&!r&&!menu){e.querySelector('section')?.querySelectorAll('ul,form').forEach(n=>n.remove());const msg=document.createElement('p');msg.textContent=book.reader.missingMessage??'העמוד אינו זמין בחוברת זו.';msg.setAttribute('role','status');e.querySelector('section')?.append(msg);}
  const jump=book.reader.jump,form=e.querySelector('form');
  const submit=(ev:Event)=>{
   ev.preventDefault();const field=form?.querySelector('input'),v=field?.value??'';
   if(printed&&field){
    const {id,error}=printedJump(book,v),errorId=printed.style+'-jump-error';let msg=e.querySelector('#'+errorId);
    if(id){msg?.remove();field.removeAttribute('aria-describedby');field.value='';go.current('/'+book.id+'?page='+encodeURIComponent(id));window.scrollTo(0,0);return;}
    if(!msg){msg=document.createElement('p');msg.id=errorId;msg.className=printed.style+'-error';msg.setAttribute('role','status');form?.parentElement?.after(msg);}
    field.setAttribute('aria-describedby',errorId);msg.textContent=error??unknownPrint;return;
   }
   if(!jump)return;const id=jump.prefix+Number(v);if(/^\d+$/.test(v)&&book.records.some(x=>x.id===id))go.current('/'+book.id+'?page='+encodeURIComponent(id));
  };
  const notes=(ev:Event)=>{
   if(!printed||!(ev.target instanceof Element))return;
   const button=ev.target.closest('button[id]'),prefix=printed.style+'-',id=button?.id??'';
   if(!id.startsWith(prefix))return;
   const m=/^(ref|back)-(\d+)$/.exec(id.slice(prefix.length));if(!m)return;
   const to=e.querySelector<HTMLElement>('#'+prefix+(m[1]==='ref'?'foot':'ref')+'-'+m[2]);if(!to)return;
   e.querySelector('[data-focused]')?.removeAttribute('data-focused');to.setAttribute('data-focused','yes');to.focus({preventScroll:true});to.scrollIntoView({block:'nearest'});
  };
  form?.addEventListener('submit',submit);if(printed)e.addEventListener('click',notes);
  return()=>{form?.removeEventListener('submit',submit);if(printed)e.removeEventListener('click',notes);};
 },[book,r,html,key,menu,printed]);
 useLayoutEffect(()=>{
  const hostName=book.reader.host,shadow=controls.test(hostName)?root.current?.querySelector(`[${hostName}]`)?.shadowRoot:null;
  const at=query.get('at'),target=at?shadow?.getElementById(at):null;
  shadow?.querySelector('[data-active]')?.removeAttribute('data-active');target?.setAttribute('data-active','');
  const frame=requestAnimationFrame(()=>{if(target){target.scrollIntoView({block:book.reader.anchorBlock??'center'});if(book.reader.wrap||book.reader.anchorFocus)target.focus({preventScroll:true});}else window.scrollTo(0,0);});return()=>cancelAnimationFrame(frame);
 },[book,loc.key,loc.search]);
 return <div ref={root} data-standalone-reader={book.id} style={{display:'contents'}}/>;
}
