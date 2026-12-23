import React,{useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Group, Link} from './kit';
import {RichNote} from './notes';
export type Book={id:string;records:any[];[name:string]:any};
export type Card={id:string;name:string;author:string;available:boolean;countLabel:string;source:string|null;proof:string|null;href:string};
export function position(n:number,last:number){return Number.isInteger(n)&&n>=0&&n<last?n:0;}
const num=(s:string|null)=>s&&/^\d+$/.test(s)?Number(s):NaN;
const scroll=()=>window.scrollTo(0,0);
export function focusId(id:string,open?:string){
 if(open){const d=document.getElementById(open); if(d instanceof HTMLDetailsElement)d.open=true;}
 requestAnimationFrame(()=>{const el=document.getElementById(id);el?.focus({preventScroll:true});el?.scrollIntoView({block:'center',behavior:'instant'});});
}
function Steps({i,len,url}:{i:number;len:number;url:(i:number)=>string}){return <nav className="pilot-steps" aria-label="מעבר בין עמודים">
 {i>0?<Link className="file-button is-compact" data-variant="secondary" to={url(i-1)} onClick={scroll}>הקודם</Link>:<span/>}{i<len-1?<Link className="file-button is-compact" data-variant="secondary" to={url(i+1)} onClick={scroll}>הבא</Link>:<span/>}</nav>;}
export function PageReader({book,card,bookLinks,loadNoteLinks}:{book:Book;card:Card;bookLinks?:React.ReactNode;loadNoteLinks?:()=>Promise<any>}){
 const {search}=useLocation();const query=new URLSearchParams(search),id=book.id,scan=book.reader.folioMode==='scan';const list=book.records;
 const selected=scan&&query.getAll('scan').length===1?list.findIndex(r=>r.scanPage===num(query.get('scan'))):scan&&query.getAll('pid').length===1?list.findIndex(r=>r.pid&&r.pid===query.get('pid')):num(query.get('entry'))-1;
 const i=position(selected,list.length), row=list[i]; const pageURL=(n:number)=>`/${id}?${scan?'scan='+list[n].scanPage:'entry='+(n+1)}`;
 const [active,setActive]=useState<{j:number;k:number;note:number}|null>(null);useEffect(()=>setActive(null),[i]);
 const [links,setLinks]=useState<any>();const getNoteLinks=()=>{if(!links&&loadNoteLinks)loadNoteLinks().then(setLinks).catch(()=>{});};
 const notes=row.notes??[], noteLabels=new Map<string,number>();notes.forEach((v:any,j:number)=>{if(typeof v==='string'){const m=/^\s*(\d+)[.)]/.exec(v);if(m&&!noteLabels.has(m[1]))noteLabels.set(m[1],j);}});
 const para=(v:string,j:number)=>v.split(/(⟦\d+⟧)/).map((piece,k)=>{const m=/^⟦(\d+)⟧$/.exec(piece);if(!m)return piece; const label=m[1],note=noteLabels.get(label); const supported=note!==undefined&&(row.displayMarks?.includes(label)??true); if(!supported)return <sup className="chs-mark-missing" key={k}>{label}</sup>;return <button type="button" className="chs-mark" key={k} id={`page-marker-${j}-${k}`} aria-label={`הערה ${label}`} aria-expanded={active?.j===j&&active?.k===k} onClick={()=>{getNoteLinks();setActive(active?.j===j&&active?.k===k?null:{j,k,note});}}>{label}</button>;});
 const body=<div className="pilot-body" data-record={i}>{(row.paras??[]).map((v:string,j:number)=><React.Fragment key={j}><p className="chs-body" dir="auto">{para(v,j)}</p>{active?.j===j&&<aside className="chs-inline-note chs-note" aria-label="הערת שוליים" aria-live="polite"><p><RichNote text={notes[active.note]} links={links?.[i]?.[active.note]}/></p></aside>}</React.Fragment>)}</div>;
 return <Group heading label={row.heading||<>{row.sec} · {row.pg}</>}>
 {bookLinks}<details className="chs-contents"><summary>תוכן עניינים</summary><label>עמוד <select value={i} onChange={e=>{window.location.hash='#'+pageURL(Number(e.target.value));scroll();}}>{list.map((r,j)=><option key={j} value={j}>{r.sec} · {r.pg}</option>)}</select></label></details>
 <Steps i={i} len={list.length} url={pageURL}/>
 <p className="chs-dim" data-proof>{row.proofStatus||book.reader.proof||card.proof}</p>
 {!!row.sourceLinks?.length?<p data-source data-source-name={row.sourceName}>{row.sourceLinks.map(([text,href]:[string,string],i:number)=><React.Fragment key={href}>{i>0?' · ':null}<a href={href} target="_blank" rel="noreferrer">{text}</a></React.Fragment>)}</p>:<p data-source>{book.reader.scanWarning?`${book.reader.scanWarning} `:row.edition||card.source}{row.scanUrl&&<>{!book.reader.scanWarning&&' · '}<a href={book.reader.scanPageAnchor?row.scanUrl.split('#')[0]+'#page='+row.scanPage:row.scanUrl} target="_blank" rel="noreferrer">{book.reader.scanPageLabel?`${book.reader.scanPageLabel} ${row.scanPage}`:'לעמוד בסריקה'}</a>{book.reader.scanWarning&&row.edition&&`. ${row.edition}.`}</>}</p>}
 {book.reader.bodyMode==='direct'?body:<details key={i} className="chs-ocr-normal" open={book.reader.bodyMode==='open'}><summary>הצגת טקסט OCR משובש (לא מוגה)</summary>{body}</details>}
 {notes.length>0&&<details key={'notes-'+i} id="page-notes" onToggle={e=>{if(e.currentTarget.open)getNoteLinks();}}><summary>כל הערות העמוד ({notes.length})</summary><ul className="pilot-notes raw-note-labels">{notes.map((v:string,j:number)=><li id={`page-note-${j}`} tabIndex={-1} key={j}><RichNote text={v} links={links?.[i]?.[j]}/></li>)}</ul></details>}
 </Group>;
}
export function AnnotatedReader({book}:{book:Book}){
 const query=new URLSearchParams(useLocation().search),list=book.records,page=query.get('page'),i=position(page?list.findIndex(u=>u.body.some((a:any)=>String(a.page)===page)):num(query.get('entry'))-1,list.length),unit=list[i];const url=(j:number)=>`/${book.id}?entry=${j+1}`;
 const [active,setActive]=useState<string|null>(null);const jump=(id:string,notes=false)=>{setActive(id);focusId(id,notes?'printed-notes':undefined);};useEffect(()=>{setActive(null);if(page)focusId(book.reader.folioPrefix+page);},[i,page]);
 const segments=(items:any[])=>items.map((a,k)=>typeof a==='string'?a:a.br?<br key={k}/>:a.to?<sup key={k} className="printed-ref"><button className="chs-link" type="button" id={a.id} aria-label={`להערה ${a.label}`} onClick={()=>jump(a.to,true)}>{a.kind==='letter'?<bdi dir="rtl">{a.label}</bdi>:a.label}</button></sup>:a.style==='strong'?<strong key={k}>{a.text}</strong>:a.style==='dropWord'||a.style==='strongUnderline'?<strong key={k} className={'printed-'+(a.style==='dropWord'?'dropWord':'underline')}>{a.text}</strong>:a.style==='underline'?<u key={k}>{a.text}</u>:a.style==='numberRange'?<bdi key={k} dir="ltr" className="printed-numberRange">{a.text}</bdi>:a.style==='em'?<em key={k}>{a.text}</em>:<span className={a.style?`printed-${a.style}`:undefined} aria-label={a.style==='printBlank'?'רווח בדפוס':undefined} key={k}>{a.text}</span>);
 return <><Group heading label={book.reader.sectionTitle}>
 <p>הטקסט והערות הדפוס · {list.length} יחידות · עמ׳ <bdi>{book.reader.folioRange||`${list[0].start}–${list.at(-1).end}`}</bdi>.</p><p data-proof>{book.reader.proof}</p>
 <label htmlFor="printed-picker">תוכן עניינים</label><select id="printed-picker" className="printed-picker" value={i} onChange={e=>{window.location.hash='#'+url(Number(e.target.value));scroll();}}>{list.map((a,j)=><option key={a.id} value={j}>{a.start} · {a.title}</option>)}</select><Steps i={i} len={list.length} url={url}/></Group>
 {unit.dividerBefore&&<div className="printed-appendixDivider" role="separator" aria-label={unit.dividerBefore}>{unit.dividerBefore}</div>}
 <Group heading label={unit.title}><article key={unit.id} className="printed-reading" data-unit={unit.id}>{unit.body.map((a:any,j:number)=>a.page?<h3 key={j} className="printed-folio" id={book.reader.folioPrefix+a.page} tabIndex={-1} data-continued={a.continued||undefined}>{a.printedFolio===false?<>סימון <bdi>{a.page}</bdi> · המברק בהמשך עמ׳ <bdi>{a.folioParent??book.reader.folioParentFallback}</bdi>, ללא מספר עמוד נפרד</>:<>עמוד <bdi>{a.page}</bdi></>}</h3>:<p key={j} className={`printed-line${a.role?' printed-'+a.role:''}`}>{segments(a.parts)}</p>)}
 {unit.ornament&&<div className="printed-ornament" role="separator" aria-label="סוף היחידה">●</div>}
 {!!unit.notes.length&&<details className="printed-notes" id="printed-notes"><summary>הערות הדפוס ({unit.notes.length})</summary><ul>{unit.notes.map((a:any)=>{const seen=new Map();return <li id={a.id} data-note-type={a.kind} data-nested-note={a.nested||undefined} data-continued-folios={a.continuedFolios?.join(',')} className={active===a.id?'printed-highlight':undefined} key={a.id} tabIndex={-1}>
 {a.paragraphs.map((v:any[],j:number)=><p key={j}>{j===0&&<span className="chs-dim printed-notepage">עמ׳ <bdi>{a.page}</bdi></span>}{segments(v)}</p>)}{a.back.map((z:any)=>{const ord=(seen.get(z.page)??0)+1;seen.set(z.page,ord);const l=z.page+(a.back.filter((x:any)=>x.page===z.page).length>1?'.'+ord:'');return <span key={z.id} className="printed-back"><button type="button" aria-label={`חזרה להפניה בעמוד ${l}`} onClick={()=>jump(z.id)}>↩ <bdi>{l}</bdi></button></span>;})}
 </li>;})}</ul></details>}</article>
 </Group></>;
}
