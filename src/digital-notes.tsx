import React,{useEffect,useRef,useState} from 'react';
import {RichNote,NoteSpans} from './notes';
import {AlwaysVisiblePageNotes} from './page-notes';
const tag=/^([0-9]+\*{0,2}|\*|[א-ת׳״'"]{1,6})\.\s+/u;
const normalize=(name:string)=>name.replace(/[׳״'\"]/g,'');
const marker=/⟦([0-9]+\*{0,2}|\*|[א-ת׳״'"]{1,6}|margin:[^⟧]*)⟧/u;
function changedLinks(links:NoteSpans|undefined,prefix:number,newPrefix:number){
 return links?.filter(([a])=>a>=prefix).map(([a,b,to]):[number,number,string]=>[a-prefix+newPrefix,b-prefix+newPrefix,to]);
}
export function DigitalNotes({row,index,links,ensureLinks,notesTitle='כל הערות העמוד',children}:{row:any;index:number;links?:Record<number,NoteSpans>;ensureLinks:()=>void;notesTitle?:string;children?:React.ReactNode}){
 const [open,setOpen]=useState<{paragraph:number;slot:number;label:string}|null>(null);const popup=useRef<HTMLDivElement>(null);
 useEffect(()=>{const box=popup.current;if(box){const bounds=box.getBoundingClientRect();if(bounds.top>innerHeight-110||bounds.top<0)box.scrollIntoView({block:'start'});}},[open]);
 const notes:string[]=row.notes??[], labels=row.noteLabels??{}, ids=new Map<string,{j:number;prefix:number}|null>();
 notes.forEach((txt,j)=>{const m=txt.match(tag);if(!m||!txt.slice(m[0].length).trim())return;const key=normalize(m[1]);ids.set(key,ids.has(key)?null:{j,prefix:txt.length-txt.slice(m[0].length).trimStart().length});});
 useEffect(()=>{if(notes.length)ensureLinks();},[index,!!notes.length]);
 const caption=(k:string)=>labels[normalize(k)]??k;
 const allNotes=()=>notes.map((txt,j)=>{
  const m=txt.match(/^([0-9]+)\.\s*/),prefix=m?`${labels[m[1]]??m[1]}. `:'',n=m?.[0].length??0;
  return <p className="chs-footnote-text" key={j}><RichNote text={prefix+txt.slice(n)} links={changedLinks(links?.[j],n,prefix.length)}/></p>;
 });
 return <><details className="chs-ocr-normal" open><summary hidden>הצגת טקסט OCR משובש (לא מוגה)</summary><div data-record={index}>{row.paras.map((txt:string,p:number)=>{
  const got=open?.paragraph===p?ids.get(open.label):null;
  const detail=got?notes[got.j].slice(got.prefix).trimEnd().replace(/⟦([^⟧]*)⟧/g,'⟨$1⟩'):'';
  return <React.Fragment key={p}><p className="chs-body" dir="auto">{txt.split(marker).map((bit,k)=>{
   if(!(k%2))return bit;
   if(bit.startsWith('margin:'))return <span key={k} style={{fontSize:'.85em',opacity:.65}} title="הערת שוליים בדפוס">⟨{bit.slice(7)}⟩</span>;
   const key=normalize(bit),label=caption(bit);if(!ids.get(key))return <sup key={k} className="chs-mark-missing" title={ids.has(key)?'כמה הערות נושאות סימן זה. נוסחן מופיע בהערות העמוד.':'לא נמצא נוסח תואם להערה זו בעמוד'}>{bit}</sup>;
   const active=open?.paragraph===p&&open.slot===k;return <button key={k} type="button" className="chs-mark" aria-label={`הערה ${label}`} aria-expanded={active} onClick={()=>{ensureLinks();setOpen(active?null:{paragraph:p,slot:k,label:key});}}>{label}</button>;
  })}</p>{got&&open&&detail&&<div ref={popup} className="chs-panel chs-inline-note" role="status" dir="rtl"><p className="chs-panel-h">הערה {caption(open.label)}</p><p className="chs-footnote-text" style={detail.includes('\n')?{whiteSpace:'pre-line'}:undefined}><RichNote text={detail} links={changedLinks(links?.[got.j],got.prefix,0)}/></p></div>}</React.Fragment>;
 })}</div></details>{children}
 {notes.length>0&&<><AlwaysVisiblePageNotes>{allNotes()}</AlwaysVisiblePageNotes><details onToggle={e=>{if(e.currentTarget.open)ensureLinks();}}><summary>{notesTitle} ({notes.length})</summary>{allNotes()}</details></>}
 {!!row.looseNotes?.length&&<details><summary>הערות ומראי מקומות במהדורה הדיגיטלית ({row.looseNotes.length})</summary>{row.looseNotes.map((v:string,j:number)=><p className="chs-dim" key={j}>{v}</p>)}</details>}</>;
}
