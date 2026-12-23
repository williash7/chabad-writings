import React,{useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book} from './readers';
import {safeStyle} from './legacy-leaf';
const tags=new Set('a article aside b bdi bdo blockquote br button details div dl dt dd em form h1 h2 h3 h4 header hr i input label li nav ol p section small span strong sub summary sup table tbody td th tr u ul'.split(' '));
const attrs=new Set('aria-controls aria-describedby aria-expanded aria-hidden aria-label aria-labelledby class colspan dir disabled for height href id inputmode lang max min name open rel required role rowspan scope start style tabindex target title type value width'.split(' '));
const safeHash=/^#\/[A-Za-z0-9/-]+(?:\?[^\r\n\t#]*)?$/;
const controls=/^[a-z0-9-]+$/i;
function fragment(html:string):DocumentFragment{
 const doc=new DOMParser().parseFromString(html,'text/html'),result=document.createDocumentFragment();
 const add=(p:Node,n:Node)=>{if(n.nodeType===Node.TEXT_NODE){p.appendChild(document.createTextNode(n.textContent??''));return;}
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
function style(css:string){const e=document.createElement('style');if(safeStyle(css))e.textContent=css;return e;}
export function StandaloneReader({book}:{book:Book}){
 const loc=useLocation(),navigate=useNavigate(),root=useRef<HTMLDivElement>(null),go=useRef(navigate);go.current=navigate;
 const query=new URLSearchParams(loc.search),key=query.get('page'),r=key?book.records.find(x=>x.id===key):null,menu=key&&book.reader.menuPages?.[key],html=r?r.shell:menu||book.reader.menu;
 useLayoutEffect(()=>{
  const e=root.current;if(!e||!html)return;
  const shell=fragment(html);const hostName=book.reader.host;
  if(r&&controls.test(hostName)){
   const host=shell.querySelector(`[${hostName}]`),shadow=host?.attachShadow({mode:'open'});
   if(shadow)shadow.replaceChildren(style(book.reader.shadowStyles?.[r.styleKey]??book.reader.shadowCss??''),fragment(book.reader.wrap?'<article>'+r.html+'</article>':r.html));
  }
  e.replaceChildren(style(book.reader.chromeCss),shell);
  if(key&&!r&&!menu){e.querySelector('section')?.querySelectorAll('ul,form').forEach(n=>n.remove());const msg=document.createElement('p');msg.textContent=book.reader.missingMessage??'העמוד אינו זמין בחוברת זו.';msg.setAttribute('role','status');e.querySelector('section')?.append(msg);}
  const jump=book.reader.jump,form=e.querySelector('form');
  const submit=(ev:Event)=>{ev.preventDefault();if(!jump)return;const v=form?.querySelector('input')?.value??'';const id=jump.prefix+Number(v);if(/^\d+$/.test(v)&&book.records.some(x=>x.id===id))go.current('/'+book.id+'?page='+encodeURIComponent(id));};
  form?.addEventListener('submit',submit);return()=>form?.removeEventListener('submit',submit);
 },[book,r,html,key,menu]);
 useLayoutEffect(()=>{
  const hostName=book.reader.host,shadow=controls.test(hostName)?root.current?.querySelector(`[${hostName}]`)?.shadowRoot:null;
  const at=query.get('at'),target=at?shadow?.getElementById(at):null;
  shadow?.querySelector('[data-active]')?.removeAttribute('data-active');target?.setAttribute('data-active','');
  const frame=requestAnimationFrame(()=>{if(target){target.scrollIntoView({block:book.reader.anchorBlock??'center'});if(book.reader.wrap||book.reader.anchorFocus)target.focus({preventScroll:true});}else window.scrollTo(0,0);});return()=>cancelAnimationFrame(frame);
 },[book,loc.key,loc.search]);
 return <div ref={root} data-standalone-reader={book.id} style={{display:'contents'}}/>;
}
