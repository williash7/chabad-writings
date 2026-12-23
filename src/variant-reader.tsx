import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book} from './readers';
import {readerFragment} from './standalone-reader';
import {safeStyle} from './legacy-leaf';

type Control={path:number[]|null;name:string;tag?:string;attrs?:Record<string,string>;highlight?:string[]};
type Choice={index:number;section:string;pages:[number,string][];proof?:string;proofTag?:string};
type RouteState={query:string;markup:string;choices:Choice|null;controls:Control[];nav:Record<string,{query:string;index:number|null}>};
type Metadata={lookup:Record<string,string>;byIndex:Record<string,string>;firstBySection:Record<string,number>;sections:[string,string][];summary:string;labels:string[];css:string;footer:string};
function queryKey(book:string,p:URLSearchParams,m:Metadata):string{
 const k=['page','pid','scan'].flatMap(t=>p.getAll(t).map(v=>[t,v]));
 if(!k.length&&p.getAll('entry').length===1&&/^[1-9][0-9]*$/.test(p.get('entry')??''))return m.byIndex[String(Number(p.get('entry'))-1)]??'';
 if(!k.length)return '';
 if(k.length!==1)return 'page=title&page=opening';
 const [key,value]=k[0],literal=key+'='+value;if(Object.hasOwn(m.lookup,literal))return literal;
 if(book==='orvayikra'){
  if(key==='pid'&&/^2381[6-9][0-9]{6}$/.test(value))return 'pid='+value.slice(0,5)+'000999';
  if(key==='scan'&&/^[1-9][0-9]{0,2}$/.test(value))return 'scan=999';
 }
 if(key==='scan'&&book!=='orvayikra')return 'scan=1';
 return 'page=unavailable';
}
function e<K extends keyof HTMLElementTagNameMap>(t:K,cls?:string,text?:string):HTMLElementTagNameMap[K]{const el=document.createElement(t);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;}
export function VariantReader({book,asset}:{book:Book;asset:(name:string)=>Promise<any>}){
 const route=useLocation(),go=useNavigate(),m=book.reader as Metadata,query=queryKey(book.id,new URLSearchParams(route.search),m),part=m.lookup[query];
 const [loaded,setLoaded]=useState<{part:string;rows:Map<string,RouteState>}>(),[error,setError]=useState('');
 const cache=useRef(new Map<string,Promise<RouteState[]>>()),assetRef=useRef(asset),root=useRef<HTMLDivElement>(null),toc=useRef(false);assetRef.current=asset;
 const ref=useRef((q:string)=>{});ref.current=(q:string)=>{go('/'+book.id+(q?'?'+q:''));window.scrollTo(0,0);};
 useEffect(()=>{let live=true;if(!part){setError(query);return;}
  let wait=cache.current.get(part);if(!wait){wait=assetRef.current(`variants/${part}.jsonl`);cache.current.set(part,wait);}
  wait.then(rows=>{if(live){setLoaded({part,rows:new Map(rows.map(x=>[x.query,x]))});setError('');}}).catch(()=>{cache.current.delete(part);if(live)setError(query||'load');});return()=>{live=false;};
 },[book.id,part,query]);
 const state=loaded?.part===part?loaded?.rows.get(query):null;
 useLayoutEffect(()=>{
  const outer=root.current;if(!outer||!state)return;
  const node=readerFragment(state.markup,true).firstElementChild;if(!node)return;
  const holder=node.querySelector('[data-variant-tools]');let newDetails:HTMLDetailsElement|null=null;
  if(holder&&state.choices){
   const c=state.choices;holder.setAttribute('class','chs-reader-tools');holder.removeAttribute('data-variant-tools');
   const details=e('details','chs-contents');newDetails=details;details.open=toc.current;details.append(e('summary',undefined,m.summary));const options=e('div','chs-jumps');
   const select=(label:string,list:[string|number,string][],value:string|number,action:(v:string)=>void)=>{const wrap=e('label',undefined,label),p=e('select');for(const [k,t] of list){const item=e('option',undefined,t);item.value=String(k);p.append(item);}p.value=String(value);p.addEventListener('change',()=>action(p.value));wrap.append(p);return wrap;};
   options.append(select(m.labels[0],m.sections,c.section,value=>{
    const first=m.firstBySection[value];
    if(first!==undefined)ref.current(m.byIndex[String(first)]);
   }),select(m.labels[1],c.pages,c.index,value=>{const q=m.byIndex[value];if(q!==undefined)ref.current(q);}));
   details.append(options);holder.append(details);if(c.proof!==null&&c.proof!==undefined)holder.append(e(c.proofTag==='p'?'p':'span','chs-dim',c.proof));
  }
  const nav=node.querySelector('p.chs-nav');if(nav){for(const [id,label] of [['prev','הקודם'],['next','הבא']]){const dest=state.nav[id];if(!dest){nav.append(e('span'));continue;}const b=e('button','file-button is-compact',label);b.type='button';b.dataset.variant='secondary';b.addEventListener('click',()=>ref.current(dest.query));nav.append(b);}}
  const buttons=Array.from(node.querySelectorAll<HTMLButtonElement>('button')).filter(b=>!b.closest('.chs-nav,.chs-reader-tools'));
  const focusAttrs=new Set(state.controls.flatMap(c=>c.highlight??[]));
  buttons.forEach((b,i)=>{const a=state.controls[i];if(!a?.path)return;b.addEventListener('click',()=>{
   const target=a.path?.reduce<Element|undefined>((n,j)=>n?Array.from(n.children)[j]:undefined,node);
   if(!(target instanceof HTMLElement)||target.localName!==a.tag)return;
   for(const k of focusAttrs)node.querySelector(`[${k}]`)?.removeAttribute(k);
   for(const k of a.highlight??[])target.setAttribute(k,a.attrs?.[k]??'true');
   for(let parent=target.parentElement;parent&&parent!==node;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement)parent.open=true;
   target.focus({preventScroll:true});target.scrollIntoView({block:target.localName==='p'?'center':'nearest'});
  });});
  const style=e('style');if(safeStyle(m.css))style.textContent=m.css;outer.replaceChildren(style,node);
  const footer=readerFragment(m.footer).querySelector('footer');if(footer){footer.setAttribute('data-local-footer','');outer.append(footer);}
  outer.dataset.variantQuery=query;
  return()=>{if(newDetails)toc.current=newDetails.open;};
 },[state,query,m]);
 if(error)return <p role="alert">לא ניתן לטעון את נתוני הספר. נסו לרענן את הדף.</p>;
 return <><div ref={root} style={{display:state?'contents':'none'}}/>{!state&&<p role="status">טוען את הטקסט…</p>}</>;
}
