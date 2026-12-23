import React,{useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book} from './readers';
const htmlTags=new Set('a strong bdi p div dt dd sup span header article h2 nav h3 br aside dl u li td section tr bdo small main h1 form label input button details summary ul table tbody'.split(' '));
const htmlAttrs=new Set('class data-r4 href aria-label id tabindex data-status aria-hidden style dir lang role for inputmode max min required type aria-describedby'.split(' '));
const svgAttrs=new Set('class aria-hidden height viewbox width d fill stroke stroke-linecap stroke-linejoin stroke-width role'.split(' '));
const keyPattern=/^[\p{L}\d_-]+$/u;
function safeFragment(raw:string,id:string){
 const parsed=new DOMParser().parseFromString(raw,'text/html');const result=document.createDocumentFragment();
 function copy(node:Node,parent:Node){if(node.nodeType===Node.TEXT_NODE){parent.appendChild(document.createTextNode(node.textContent??''));return;}
  if(!(node instanceof Element))return;const tag=node.localName.toLowerCase(),svg=tag==='svg'||tag==='path';if(!svg&&!htmlTags.has(tag))return;
  const to=svg?document.createElementNS('http://www.w3.org/2000/svg',tag):document.createElement(tag);
  for(const a of Array.from(node.attributes)){const k=a.name.toLowerCase(),v=a.value;if(!(svg?svgAttrs:htmlAttrs).has(k))continue;
   if(k==='style'&&!/^width:[\d.]+em$/.test(v))continue;
   if(k==='href'){const prefix=`#/${id}`; const target=v.startsWith(prefix+'?page=')?new URLSearchParams(v.split('?')[1]).get('page'):null;if(v!==prefix&&!(target&&keyPattern.test(target)&&v===prefix+'?page='+encodeURIComponent(target)))continue;}
   if((k==='data-r4'||k==='id')&&!keyPattern.test(v))continue;
   to.setAttribute(k==='viewbox'?'viewBox':k,v);
  }
  parent.appendChild(to);node.childNodes.forEach(n=>copy(n,to));
 }
 parsed.body.childNodes.forEach(n=>copy(n,result));return result;
}
export function DocumentReader({book}:{book:Book}){
 const at=useLocation(),go=useNavigate(),mount=useRef<HTMLDivElement>(null),goRef=useRef(go);goRef.current=go;
 const id=new URLSearchParams(at.search).get('page')||'top';
 useLayoutEffect(()=>{
  if(!mount.current||!book.document)return;const host=mount.current,sh=host.shadowRoot??host.attachShadow({mode:'open'}),style=document.createElement('style');
  const {css,before,after}=book.document; if(!/url\s*\(|@import|\\|expression\s*\(/i.test(css))style.textContent=css;
  sh.replaceChildren(style,safeFragment(before+book.records.map(r=>r.html).join('')+after,book.id));
  const scrollOrGo=(target:string)=>{const old=new URLSearchParams(location.hash.split('?')[1]).get('page')||'top';if(old===target)sh.getElementById(target)?.scrollIntoView({block:'start'});else goRef.current('/'+book.id+(target==='top'?'':'?page='+encodeURIComponent(target)));};
  const click=(e:Event)=>{const m=e as MouseEvent,a=m.composedPath().find(x=>x instanceof HTMLAnchorElement) as HTMLAnchorElement|undefined,target=a?.dataset.r4;if(!target||!sh.getElementById(target)||m.button!==0||m.altKey||m.ctrlKey||m.metaKey||m.shiftKey)return;m.preventDefault();scrollOrGo(target);};
  const form=sh.querySelector('form');const jump=(e:Event)=>{e.preventDefault();const input=form?.querySelector('input'),v=input?.value.trim()??'';if(/^\d+$/.test(v)&&sh.getElementById('p'+v))scrollOrGo('p'+v);};
  sh.addEventListener('click',click);form?.addEventListener('submit',jump);return()=>{sh.removeEventListener('click',click);form?.removeEventListener('submit',jump);};
 },[book]);
 useLayoutEffect(()=>{const sh=mount.current?.shadowRoot;if(!sh)return;const entry=sh.getElementById(/^\d+$/.test(id)?'p'+id:id)||sh.getElementById('top');
  sh.querySelector('[data-active]')?.removeAttribute('data-active');if(id!=='top')entry?.setAttribute('data-active','');for(let el=entry;el;el=el.parentElement)if(el instanceof HTMLDetailsElement)el.open=true;
  const f=requestAnimationFrame(()=>{entry?.scrollIntoView({block:'start'});if(at.search)entry?.focus({preventScroll:true});});return()=>cancelAnimationFrame(f);
 },[book,id,at.search]);
 return <div ref={mount} data-document-reader/>;
}
