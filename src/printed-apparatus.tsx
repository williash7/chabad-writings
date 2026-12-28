import React from 'react';
import {linkedParaNodes,RichNote,NoteSpans} from './notes';
export const physicalLabel=(page:string)=><bdi dir={/^\d+[א-ו]$/.test(page)?'rtl':'ltr'}>{page}</bdi>;
type Fragment={id:string;page:string;column:string;band:string;y:number;origin:any;segment:number;paragraphs:any[][];prev?:{id:string;page:string};next?:{id:string;page:string}};
export function printFragments(notes:any[]){const result=new Map<string,Fragment[]>();for(const r of notes){const all=r.fragments??[{page:r.page,column:r.column,band:r.printBand,y:r.printY,paragraphs:r.paragraphs}];all.forEach((f:any,i:number)=>{const list=result.get(f.page)??[];const key=(j:number)=>j===0?r.id:r.id+':cont:'+j;list.push({...f,id:key(i),origin:r,segment:i,prev:i?{id:key(i-1),page:all[i-1].page}:undefined,next:i+1<all.length?{id:key(i+1),page:all[i+1].page}:undefined});result.set(f.page,list);});}return result;}
export function PrintedApparatus({reader,page,fragments,carryBlock,open,toggle,active,jump,segments,spansFor}:{reader:any;page:string;fragments:Fragment[];carryBlock:boolean;open:boolean;toggle:()=>void;active:string|null;jump:(id:string,note?:boolean)=>void;segments:(r:any[])=>React.ReactNode;spansFor?:(n:any,j:number)=>NoteSpans|undefined}){
 if(!fragments.length)return null;const groups=new Map<string,Fragment[]>(),order:string[]=reader.bands;
 const rank=(band:string)=>reader.bandFirst?.[page]===band?-1:order.indexOf(band);
 for(const n of [...fragments].sort((a,b)=>rank(a.band)-rank(b.band)||a.y-b.y)){const group=groups.get(n.band)??[];group.push(n);groups.set(n.band,group);}
 const move=(target:Fragment['prev'],caption:string)=>target&&<>{' '}<button type="button" data-note-target={target.id} className="printed-note-carry" onClick={()=>jump(target.id,true)}>{caption}{target.page===page?' באותו עמוד':<> בעמ׳ {physicalLabel(target.page)}</>}</button></>;
 const one=(n:Fragment)=>{const origin=n.origin,first=n.segment===0;return <li key={n.id} id={n.id} tabIndex={-1} className={active===n.id?'printed-highlight':undefined} data-note-type={origin.kind} data-fragment={n.segment} data-note-origin={origin.id} data-continued-folios={first?origin.continuedFolios?.join(','):undefined} data-note-column={n.column} data-column-carry={first?origin.columnCarry:undefined} data-print-subband={reader.joinSubband&&n.band==='sub'?'sub':undefined} >
 {move(n.prev,'המשך מהקטע הקודם')}{n.paragraphs.map((para,i)=><p key={i}>{i===0&&first&&(!reader.closeLabel||origin.label)&&<span className="chs-dim printed-notepage"><bdi dir="ltr">{origin.label}{reader.closeLabel?')':''}</bdi></span>}{spansFor&&origin?.paragraphs?(():any=>{
 const k=n.paragraphs===origin.paragraphs?i:(origin.paragraphs.indexOf(para)>=0?origin.paragraphs.indexOf(para):origin.paragraphs.findIndex((q:any)=>JSON.stringify(q)===JSON.stringify(para)));
 if(k<0)return segments(para);
 const spans=spansFor(origin,k);
 if(!spans?.length)return segments(para);
 if(para.every((x:any)=>typeof x==='string')){
  const base=origin.paragraphs.slice(0,k).reduce((acc:number,q:any[])=>acc+q.map((x:any)=>typeof x==='string'?x:'').join('').length+1,0);
  const text=para.join('');
  const shifted=spans.map(([a,b,t]):[number,number,string]=>[a-base,b-base,t]).filter(([a,b])=>a>=0&&b<=text.length&&b>a);
  if(shifted.length)return <RichNote text={text} links={shifted}/>;
 }
 return linkedParaNodes(origin.paragraphs,k,spans,(x:any)=>segments([x]))??segments(para);
})():segments(para)}</p>)}
 {first&&origin.back.map((ref:any)=>{const same=origin.back.filter((b:any)=>b.page===ref.page);const label=reader.numberBacklinks&&same.length>1?' ('+(same.findIndex((b:any)=>b.id===ref.id)+1)+')':'';return <span key={ref.id} className="printed-back"><button type="button" data-back-to={ref.id} onClick={()=>jump(ref.id)} aria-label={'חזרה להפניה בעמוד '+ref.page+label}>↩ {physicalLabel(ref.page)}{label}</button></span>;})}{move(n.next,'המשך ההערה')}</li>;};
 const join=!!reader.joinSubband&&groups.has('main')&&(groups.get('sub')??[]).every(n=>n.column!=='wide');
 const bands=[...groups].filter(([band])=>!join||band!=='sub').map(([band,items])=>{const use=join&&band==='main'?[...items,...(groups.get('sub')??[])]:items;const cols=(side:string)=>use.filter(n=>n.column===side);const right=cols('right'),left=cols('left'),wide=cols('wide');return <div className="printed-apparatus-band" data-print-band={band} key={band}>{wide.length>0&&<ul className="printed-apparatus-column" data-column="wide">{wide.map(one)}</ul>}{(right.length>0||left.length>0)&&<div className="printed-apparatus-columns"><ul className="printed-apparatus-column" data-column="right">{right.map(one)}</ul><ul className="printed-apparatus-column" data-column="left">{left.map(one)}</ul></div>}</div>;});
 return <details className="printed-notes printed-page-notes" data-carry-block={carryBlock||undefined} open={open} data-folio={page}><summary onClick={e=>{e.preventDefault();toggle();}}>{reader.notesHeading||'הערות הדפוס, עמ׳ '}{physicalLabel(page)} ({fragments.length})</summary>{bands}</details>;
}
