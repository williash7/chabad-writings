import React,{useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Group, Link} from './kit';
export type Book={id:string;records:any[];[name:string]:any};
export type Card={id:string;name:string;author:string;kind:string|null;countLabel:string;source:string|null;proof:string|null;href:string};
export function position(n:number,last:number){return Number.isInteger(n)&&n>=0&&n<last?n:0;}
const num=(s:string|null)=>s&&/^\d+$/.test(s)?Number(s):NaN;
const scroll=()=>window.scrollTo(0,0);
export function focusId(id:string,open?:string){
 if(open){const d=document.getElementById(open); if(d instanceof HTMLDetailsElement)d.open=true;}
 requestAnimationFrame(()=>{const el=document.getElementById(id);el?.focus({preventScroll:true});el?.scrollIntoView({block:'center',behavior:'instant'});});
}
function Steps({i,len,url}:{i:number;len:number;url:(i:number)=>string}){return <nav className="pilot-steps" aria-label="מעבר בין עמודים">
 {i>0?<Link to={url(i-1)} onClick={scroll}>הקודם</Link>:<span/>}{i<len-1?<Link to={url(i+1)} onClick={scroll}>הבא</Link>:<span/>}</nav>;}
export function PageReader({book,card,bookLinks}:{book:Book;card:Card;bookLinks?:React.ReactNode}){
 const {search}=useLocation();const query=new URLSearchParams(search),id=book.id,scan=card.kind==='scan';const list=book.records;
 const selected=scan&&query.getAll('scan').length===1?list.findIndex(r=>r.scanPage===num(query.get('scan'))):scan&&query.getAll('pid').length===1?list.findIndex(r=>r.pid&&r.pid===query.get('pid')):num(query.get('entry'))-1;
 const i=position(selected,list.length), row=list[i]; const pageURL=(n:number)=>`/${id}?${scan?'scan='+list[n].scanPage:'entry='+(n+1)}`;
 const [shown,setShown]=useState(false);useEffect(()=>setShown(false),[i]);
 const notes=row.notes??[], noteLabels=new Map<string,number>();notes.forEach((v:any,j:number)=>{if(typeof v==='string'){const m=/^\s*(\d+)[.)]/.exec(v);if(m&&!noteLabels.has(m[1]))noteLabels.set(m[1],j);}});
 const para=(v:string,j:number)=>v.split(/(⟦\d+⟧)/).map((piece,k)=>{const m=/^⟦(\d+)⟧$/.exec(piece);if(!m||!noteLabels.has(m[1]))return piece;const label=m[1];return <sup key={k}><button type="button" id={`page-marker-${j}-${k}`} aria-label={`הערה ${label}`} onClick={()=>focusId(`page-note-${noteLabels.get(label)}`,'page-notes')}>{label}</button></sup>;});
 return <Group heading label={<>{row.sec} · {row.pg}</>}>
 {bookLinks}<details className="chs-contents"><summary>תוכן עניינים</summary><label>עמוד <select value={i} onChange={e=>{window.location.hash='#'+pageURL(Number(e.target.value));scroll();}}>{list.map((r,j)=><option key={j} value={j}>{r.sec} · {r.pg}</option>)}</select></label></details>
 <Steps i={i} len={list.length} url={pageURL}/>
 <p className="chs-dim">טקסט OCR לא מוגה. {row.edition||card.source}</p>
 {row.scanUrl&&<p><a href={row.scanUrl} target="_blank" rel="noreferrer">לעמוד בסריקה</a></p>}
 <details key={i} open={shown} onToggle={e=>setShown(e.currentTarget.open)}><summary>הצגת טקסט OCR משובש (לא מוגה)</summary><div className="pilot-body" data-record={i}>
 {(row.paras??[]).map((v:string,j:number)=><p className="chs-body" dir="auto" key={j}>{para(v,j)}</p>)}
 </div></details>
 {notes.length>0&&<details key={'notes-'+i} id="page-notes"><summary>כל הערות העמוד ({notes.length})</summary><ul className="pilot-notes raw-note-labels">{notes.map((v:string,j:number)=><li id={`page-note-${j}`} tabIndex={-1} key={j}>{v}</li>)}</ul></details>}
 </Group>;
}
export function AnnotatedReader({book}:{book:Book}){
 const query=new URLSearchParams(useLocation().search);const list=book.records,i=position(num(query.get('entry'))-1,list.length), unit=list[i]; const url=(j:number)=>`/${book.id}?entry=${j+1}`;
 const segments=(items:any[])=>items.map((a,k)=>typeof a==='string'?a:a.br?<br key={k}/>:a.to?<sup key={k}><button type="button" id={a.id} aria-label={`להערה ${a.label}`} onClick={()=>focusId(a.to,'printed-notes')}>{a.label}</button></sup>:a.style==='strong'?<strong key={k}>{a.text}</strong>:a.style==='em'?<em key={k}>{a.text}</em>:<span className={a.style?`print-${a.style}`:undefined} key={k}>{a.text}</span>);
 return <Group heading label="קריאה בכרך ג׳">
 <p>הטקסט והערות הדפוס · {list.length} יחידות · עמ׳ <bdi>{list[0].start}–{list.at(-1).end}</bdi>.</p><p>הטקסט והערות נבדקו מול עותק הפרויקט.</p>
 <label>תוכן עניינים <select value={i} onChange={e=>{window.location.hash='#'+url(Number(e.target.value));scroll();}}>{list.map((a,j)=><option key={a.id} value={j}>{a.start} · {a.title}</option>)}</select></label><Steps i={i} len={list.length} url={url}/>
 <article key={unit.id} className="tm3-reading" data-unit={unit.id}><h3>{unit.title}</h3>{unit.body.map((a:any,j:number)=>Object.hasOwn(a,'page')?<h4 key={j} className="pilot-folio">{a.printedFolio?`עמוד ${a.page}`:a.page}{a.continued?' (המשך)':''}</h4>:<p key={j} className={`printed-line${a.role?' print-'+a.role:''}`}>{segments(a.parts)}</p>)}
 {unit.ornament&&<div className="pilot-ornament" aria-hidden="true">◆</div>}
 {!!unit.notes.length&&<details id="printed-notes"><summary>הערות הדפוס ({unit.notes.length})</summary><ul className="pilot-notes">{unit.notes.map((a:any)=><li id={a.id} data-note-type={a.kind} key={a.id} tabIndex={-1}>
 <bdi>{a.page}</bdi>{a.paragraphs.map((v:any[],j:number)=><p key={j}>{segments(v)}</p>)}{a.back.map((z:any)=><button key={z.id} aria-label={`חזרה להפניה בעמוד ${z.page}`} onClick={()=>focusId(z.id)}>↩ {z.page}</button>)}
 </li>)}</ul></details>}</article>
 </Group>;
}
