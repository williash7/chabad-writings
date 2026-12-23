import React,{useEffect,useState} from 'react';
import {focusId} from './readers';
export type DisplayNode=string|[string,Record<string,string>,DisplayNode[]];
const validTags=new Set('a article aside b bdi br button caption col colgroup dd details div dl dt em header label option select figcaption figure g h1 h2 h3 h4 h5 h6 hr i li nav ol p path polygon polyline rect section small span strong summary sup svg table tbody td tfoot th thead tr u ul circle ellipse line'.split(' '));
const attrMap:Record<string,string>={class:'className',tabindex:'tabIndex','stroke-width':'strokeWidth','stroke-linecap':'strokeLinecap','stroke-linejoin':'strokeLinejoin',colspan:'colSpan',rowspan:'rowSpan'};
const validAttrs=new Set('class tabindex type dir lang id role scope title open hidden value width height fill stroke viewBox d cx cy r x y x1 x2 y1 y2 rx ry stroke-width stroke-linecap stroke-linejoin points colspan rowspan'.split(' '));
export function displayNode(n:DisplayNode,key:number,id:string,leaf:string,patch?:(tag:string,attrs:Record<string,string>,props:Record<string,any>,children:React.ReactNode[])=>React.ReactNode):React.ReactNode{
  if(typeof n==='string')return n;const [name,attrs,children]=n;if(!validTags.has(name))return null;const props:Record<string,any>={key};
  for(const [k,v] of Object.entries(attrs)){if(validAttrs.has(k)||/^(?:aria|data)-[a-z-]+$/.test(k))props[attrMap[k]??k]=k==='open'||k==='hidden'?true:v;}
  if(name==='a'&&attrs.href){const a=attrs.href;if(/^#\/[a-z0-9/-]+(?:\?[^#\s]*)?$/i.test(a))props.href=a;else if(/^https:\/\//.test(a)){props.href=a;if(attrs.target==='_blank'){props.target='_blank';props.rel='noreferrer';}}}
  if(name==='button'){props.type='button';const ref=id+'-front-ref-',note=id+'-front-note-',label=attrs['aria-label'];
   if(attrs.id?.startsWith(ref))props.onClick=()=>focusId(note+attrs.id.slice(ref.length));
   else if(label?.startsWith('חזרה להפניה ')){const marker=label.slice('חזרה להפניה '.length);props.onClick=()=>focusId(document.getElementById(ref+leaf+'-'+marker)?ref+leaf+'-'+marker:ref+marker);}}
  if(['br','hr','col'].includes(name))return React.createElement(name,props);const body=children.map((v,i)=>displayNode(v,i,id,leaf,patch));const override=patch?.(name,attrs,props,body);return override===undefined?React.createElement(name,props,...body):override;
 }
export function PrintedFront({id,leaf,asset}:{id:string;leaf:string;asset:(name:string)=>Promise<any>}){
 const [state,set]=useState<{leaf:string;value?:any;css?:string}>();
 useEffect(()=>{let alive=true;if(!/^[a-zA-Z0-9-]+$/.test(leaf)){set({leaf});return;}Promise.all([asset('front/'+leaf+'.json'),asset('front-style.json')]).then(([value,style])=>{if(alive)set({leaf,value,css:style.css});}).catch(()=>{if(alive)set({leaf});});return()=>{alive=false;};},[id,leaf]);

 if(state?.leaf!==leaf)return <p role="status">טוען את דף הדפוס…</p>;
 if(!state.value)return <p role="status">אין דף דפוס במזהה זה.</p>;
 const {header,body}=state.value;return <div key={leaf} data-printed-front={leaf}>{state.css&&!/url\s*\(|@import|\\|expression\s*\(/i.test(state.css)&&<style>{state.css}</style>}{header&&displayNode(header,0,id,leaf)}{body.map((n:DisplayNode,i:number)=>displayNode(n,i,id,leaf))}</div>;
}
