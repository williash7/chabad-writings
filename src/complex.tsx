import React,{useEffect,useMemo,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Group, Link, TextLink, Callout} from './kit';
import {Book} from './readers';
import {RichNote} from './notes';
import {AlwaysVisiblePageNotes} from './page-notes';
import {ReadingSource,ReadingProof} from './reading-source';
type Load=(name:string)=>Promise<any>;
const button={className:'file-button is-compact','data-variant':'secondary'};
function PgNav({i,len,url,chapter=false}:{i:number;len:number;url:(n:number)=>string;chapter?:boolean}){return <p className="chs-nav"><span>{i>0&&<Link {...button} to={url(i-1)}>{chapter?'הפרק הקודם':'הקודם'}</Link>}</span><span>{i<len-1&&<Link {...button} to={url(i+1)}>{chapter?'הפרק הבא':'הבא'}</Link>}</span></p>;}
function Verse({s,links}:{s:string;links?:[number,number,string][]}){if(!links?.length)return <>{s}</>;let i=0;const out:React.ReactNode[]=[];for(const [a,b,loc] of links){if(a<i||b<=a||b>s.length)continue;out.push(s.slice(i,a),<span key={a} onClick={e=>e.stopPropagation()}><TextLink href={'https://www.sefaria.org/'+encodeURIComponent(loc)+'?lang=he'}>{s.slice(a,b)}</TextLink></span>);i=b;}out.push(s.slice(i));return <>{out}</>;}
export function ChapterReader({book,asset}:{book:Book;asset:Load}){
 const loc=useLocation(),idx=Math.min(book.records.length,Math.max(1,Number(loc.pathname.split('/')[2])||1))-1, row=book.records[idx];const [i,setI]=useState<number|null>(null),[sel,setSel]=useState(idx+1),[verses,setVerses]=useState<any>();
 useEffect(()=>{setI(null);setSel(idx+1);},[idx]);useEffect(()=>{asset('verse-links.json').then(setVerses).catch(()=>{});},[book.id]);
 const url=(n:number)=>`/${book.id}/${n+1}`, linked=row.biur.filter((x:any)=>x.p!==null),loose=row.biur.filter((x:any)=>x.p===null),notes=linked.filter((x:any)=>x.p===i);
 return <><div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary><label className="chs-part">דילוג בקריאה <select value={sel} onChange={e=>setSel(Number(e.target.value))}>{book.records.map(r=><option key={r.n} value={r.n}>{r.title}</option>)}</select></label><Link className="chs-go" to={url(sel-1)}>מעבר לפרק</Link></details><span className="chs-dim" data-proof>{book.reader.proof}</span></div>
 <Group heading label={`${book.reader.label||'תניא'}, ${book.reader.partTitles[row.part]?book.reader.partTitles[row.part]+', ':''}${row.title}`}>
 <Callout title="ביאורים נפתחים מהטקסט">לחיצה על פסקה פותחת את הביאורים שנקשרו אליה ({linked.length} מתוך {row.biur.length} בפרק זה). ביאורים שלא נקשרו לפסקה מופיעים בסוף הפרק.</Callout><PgNav i={idx} len={book.records.length} url={url} chapter/>
 <div data-chapter={row.n}>{row.paras.map((x:any,j:number)=>{const n=linked.filter((y:any)=>y.p===j).length;const run=()=>setI(i===j?null:j);return <p key={j} className={'chs-body'+(i===j?' is-sel':'')} onClick={run} tabIndex={0} onKeyDown={e=>{if(e.currentTarget===e.target&&(e.key==='Enter'||e.key===' ')){e.preventDefault();run();}}}>{x.g?<strong>הגהה: </strong>:null}<Verse s={x.t} links={verses?.[idx]?.[j]}/>{n>0&&<span className="chs-mark">{n}</span>}</p>;})}</div>
 {i!==null&&<div className="chs-panel" aria-live="polite"><p className="chs-panel-h">ביאורי תניא (שימחוביץ) לפסקה {i+1}: {notes.length}</p>{notes.length?notes.map((x:any,j:number)=><p key={j}>{x.t}</p>):<p className="chs-dim">לא נקשרו ביאורים לפסקה הזו.</p>}</div>}
 </Group>{loose.length>0&&<Group heading label={`ביאורים בפרק שלא נקשרו לפסקה (${loose.length})`}>{loose.map((x:any,j:number)=><p key={j}><strong>ביאור {j+1}</strong> {x.t}</p>)}</Group>}
 <p data-source>מצוטט ב-{row.cit} עמודים בפנימי. מקור: <TextLink href={book.reader.sourceLink?.href||'https://pnimi.org/page/'+row.pid}>{book.reader.sourceLink?.label||`${book.reader.source}, עמוד ${row.pid}`}</TextLink>.</p></>;
}
const heLabel=(s:string)=>/^([א-ת"׳']+)\./.exec(s)?.[1]??'';
function saMarkers(row:any){const norm=(s:string)=>s.replace(/^[('\[\"]+|[)\",.:;!?\]]+$/g,'');const ps:(Array<{t:string;k?:number}>)[]=row.paras.map((s:string)=>s.split(' ').map(t=>({t})));const tokens=ps.flatMap((p,a)=>p.map((v,b)=>({a,b,c:norm(v.t),v})));let cursor=0;if(tokens[0]?.c===row.pg)cursor=1;else{let j=tokens.findIndex(x=>x.b===0&&x.a>0&&x.c===row.pg);if(j>=0)cursor=j+1;}
 row.notes.forEach((note:string,k:number)=>{const label=heLabel(note);if(!label)return;for(let j=cursor;j<tokens.length;j++)if(tokens[j].c===label){tokens[j].v.k=k;cursor=j+1;break;}});return ps;}
export function SectionedReader({book,asset,hasAsset}:{book:Book;asset:Load;hasAsset:(file:string)=>boolean}){
 const {search}=useLocation(),go=useNavigate(),q=new URLSearchParams(search),parts=book.reader.parts??[],requested=q.get('part'),sectionMode=book.reader.partMode==='sections',parted=book.reader.partMode==='volumes',globalEntry=Number(q.get('entry'))-1,legacyPart=sectionMode&&!requested&&globalEntry>=0?parts.find((p:any)=>globalEntry>=p.offset&&globalEntry<p.offset+p.count):undefined,part=parts.find((x:any)=>x.id===requested)||legacyPart||parts[0],partIndex=parts.indexOf(part);
 const [loaded,setLoaded]=useState<{file:string;records:any[]}>(),[failure,setFailure]=useState(''),[verses,setVerses]=useState<any>(),[refData,setRef]=useState<{file:string;data:any[]}>(),[refError,setRefError]=useState(false),[selected,setSelected]=useState<number|null>(null),[noteLinks,setNoteLinks]=useState<Record<string,any>>({});
 useEffect(()=>{let alive=true;if(part)asset(part.records).then(records=>{if(alive)setLoaded({file:part.records,records});}).catch(()=>{if(alive)setFailure(part.records);});return()=>{alive=false;};},[part?.records]);
 useEffect(()=>{if(hasAsset('verse-links.json'))asset('verse-links.json').then(setVerses).catch(()=>{});},[book.id]);
 const list=part?(loaded?.file===part.records?loaded?.records:undefined):book.records;
 const first=list?.findIndex(r=>r.paras?.join(' ').trim().length>=100)??0;
 const scan=q.getAll('scan'),pid=q.getAll('pid');const deep=book.reader.legacyScan&&list?(scan.length===1&&pid.length===0&&/^[1-9]\d*$/.test(scan[0])?list.findIndex(r=>r.scanPage===Number(scan[0])):pid.length===1&&scan.length===0?list.findIndex(r=>r.pid===pid[0]):-1):-1;
 const i=list?Math.min(list.length-1,Math.max(0,deep>=0?deep:q.has('entry')?legacyPart?globalEntry-legacyPart.offset:(Number(q.get('entry'))||1)-1:sectionMode?0:first)):0;
 const row=list?.[i], sec=row?.sec??'', sections=useMemo(()=>list?[...new Set(list.map(r=>r.sec))]:[],[list]);
 const url=(n:number,key?:string)=>`/${book.id}?${key?'part='+key+'&':''}entry=${n+1}`;
 // One table-of-contents group may span multiple separately loaded files.
 const joined:Record<string,string[]>|undefined=book.reader.joinedPickerParts;
 const joinedIds=joined?Object.keys(joined):[],joinedHead=joinedIds[0],inJoined=!!part&&joinedIds.includes(part.id);
 const pickerParts=parts.filter((pp:any)=>!joinedIds.includes(pp.id)||pp.id===joinedHead);

 const file=part?.citations??'citations.jsonl',noteFile=part?.noteLinks??(part?part.records.replace('.jsonl','-note-links.json'):'note-links.json');
 const getNoteLinks=()=>{if(hasAsset(noteFile)&&!(noteFile in noteLinks))asset(noteFile).then(data=>setNoteLinks(files=>({...files,[noteFile]:data}))).catch(()=>{});};
 const linksFor=(j:number)=>noteLinks[noteFile]?.[i]?.[j];
 useEffect(()=>{setSelected(null);setRefError(false);},[i,part?.id]);
 const references=()=>{if(refData?.file!==file)asset(file).then(data=>setRef({file,data})).catch(()=>setRefError(true));};
 const notes=row?.notes??[];
 useEffect(()=>{if(notes.length&&book.id!=='sa')getNoteLinks();},[noteFile,!!notes.length]);
 const named=new Map<string,number>();notes.forEach((note:string,j:number)=>{const label=/^([0-9]+\*{0,2}|\*{1,2}|[א-ת׳״'"]{1,6})\.\s+/u.exec(note)?.[1];if(label&&!named.has(label))named.set(label,j);});
 const markers=parted&&row&&!row.segs?saMarkers(row):undefined;
 return <><div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary>{part&&<label className="chs-part">{sectionMode?'חלק בספר':'כרך'} <select value={inJoined?joinedHead:part.id} onChange={e=>go(`/${book.id}?part=${e.target.value}`)}>{pickerParts.map((x:any)=><option key={x.id} value={x.id}>{pickerParts.filter((p:any)=>p.name===x.name).length>1?(x.pickerLabel||x.name):x.name}</option>)}</select></label>}
 {row&&list&&<>{!sectionMode&&<label className="chs-part">חלק בספר <select value={sec} onChange={e=>go(url(list.findIndex(r=>r.sec===e.target.value),part?.id))}>{sections.map(s=><option key={s}>{s}</option>)}</select></label>}<label className="chs-part">עמוד {inJoined&&joined?<select value={`${part.id}:${i}`} onChange={e=>{const [id,n]=e.target.value.split(':');go(url(Number(n),id));}}>{joinedIds.flatMap(id=>joined[id].map((name,j)=><option key={`${id}:${j}`} value={`${id}:${j}`}>{name}</option>))}</select>:<select value={i} onChange={e=>go(url(Number(e.target.value),part?.id))}>{list.map((r,j)=>r.sec===sec&&<option value={j} key={j}>{r.pg}</option>)}</select>}</label></>}</details><span className="chs-dim" data-proof>{row?.proofStatus||book.reader.proof}</span></div>
 {!row||!list?<p role="status">{part?.records===failure?'לא ניתן לטעון את הטקסט. נסו לרענן את הדף.':'טוען את הטקסט…'}</p>:<Group heading label={row.heading||(parted?`${sec} ${row.pg}`:`${book.reader.headingMode==='deduplicate'&&sec===row.pg?sec:`${sec} · ${row.pg}`}${row.of>1?` (${row.k} מתוך ${row.of})`:''}`)}>
 {sectionMode?<p className="chs-nav"><span>{(i>0||partIndex>0)&&<Link {...button} to={i>0?url(i-1,part.id):url(parts[partIndex-1].count-1,parts[partIndex-1].id)}>הקודם</Link>}</span><span>{(i<list.length-1||partIndex<parts.length-1)&&<Link {...button} to={i<list.length-1?url(i+1,part.id):url(0,parts[partIndex+1].id)}>הבא</Link>}</span></p>:<PgNav i={i} len={list.length} url={n=>url(n,part?.id)}/>}
 <BodyDisclosure direct={parted||book.reader.bodyMode==='direct'}><div data-record={i}>
 {row.segs?row.segs.map((p:any[],j:number)=><p className="chs-body" key={j}>{p.map(([text,a,b],k)=>b===undefined?<React.Fragment key={k}>{text}</React.Fragment>:<Link className="chs-mark" key={k} to={url(b,parts[a]?.id)}>{text}</Link>)}</p>):
 markers?markers.map((p,j)=><React.Fragment key={j}><p className="chs-body">{p.map(({t,k},l)=>k===undefined?<React.Fragment key={l}>{t}{' '}</React.Fragment>:<React.Fragment key={l}><button type="button" className="chs-mark" aria-label={`הערה ${heLabel(notes[k])||t}`} aria-expanded={selected===k} onClick={()=>{setSelected(selected===k?null:k);getNoteLinks();}}>{t}</button>{' '}</React.Fragment>)}</p>{selected!==null&&p.some(x=>x.k===selected)&&<aside className="chs-panel" aria-live="polite"><RichNote text={notes[selected]} links={linksFor(selected)}/></aside>}</React.Fragment>):
 row.paras.map((s:string,j:number)=>{const chunks=s.replace(/\[(?:oldpage_[א-ת׳״'"]+|[א-ת׳״'"]+_oldpage)\]\s*/g,'').split(/(⟦[^⟦⟧]+⟧)/g);if(chunks.length===1)return <p key={j} className="chs-body"><Verse s={chunks[0]} links={verses?.[i]?.[j]}/></p>;
  const present=chunks.filter((_,i)=>i%2===1).some(t=>named.get(t.slice(1,-1))===selected);
  return <React.Fragment key={j}><p className="chs-body">{chunks.map((t,k)=>{if(k%2===0)return t;const label=t.slice(1,-1),note=named.get(label);return note===undefined||(row.displayMarks&&!row.displayMarks.includes(label))?<sup className="chs-mark-missing" key={k}>{label}</sup>:<button className="chs-mark" key={k} type="button" aria-expanded={selected===note} aria-label={`הערה ${label}`} onClick={()=>{setSelected(selected===note?null:note);getNoteLinks();}}>{label}</button>;})}</p>{present&&selected!==null&&<aside className="chs-panel" aria-live="polite"><RichNote text={notes[selected]} links={linksFor(selected)}/></aside>}</React.Fragment>;
 })}
 </div></BodyDisclosure>
 {book.id!=='sa'&&notes.length>0&&<AlwaysVisiblePageNotes>{notes.map((s:string,j:number)=><p className="chs-footnote-text" key={j}><RichNote text={s} links={linksFor(j)}/></p>)}</AlwaysVisiblePageNotes>}
 {notes.length>0&&<details key={i+'notes'} onToggle={e=>{if(e.currentTarget.open)getNoteLinks();}}><summary>{parted?'כל ההערות':'כל הערות העמוד'} ({notes.length})</summary>{notes.map((s:string,j:number)=><p className="chs-footnote-text" key={j}><RichNote text={s} links={linksFor(j)}/></p>)}</details>}
 {hasAsset(file)&&<details key={file+i} onToggle={e=>{if(e.currentTarget.open)references();}}><summary>הפניות לעמוד זה מתוך פנימי ({row.cit})</summary>{refData?.file===file?(refData.data[i]||[]).map((r:any,j:number)=><div key={j}><p className="chs-panel-h">{r.h}</p>{r.l.map((t:string,k:number)=><p className="chs-dim" key={k}>{t}</p>)}</div>):<p className="chs-dim">{refError?'לא ניתן לטעון את ההפניות.':'טוען...'}</p>}</details>}
 <ReadingSource id={book.id} row={row}>{!!row.sourceLinks?.length?<p data-source data-source-name={row.sourceName}>{row.sourceLinks.map(([label,href]:[string,string],j:number)=><React.Fragment key={href}>{j>0?' · ':null}<TextLink href={href}>{label}</TextLink></React.Fragment>)}</p>:<p data-source>מקור: <TextLink href={book.reader.sourceLink?.href||'https://pnimi.org/page/'+row.pid}>{book.reader.sourceLink?.label||`${book.reader.source}, עמוד ${row.pid}`}</TextLink>. {book.reader.proof}.</p>}</ReadingSource>
 </Group>}{row&&<ReadingProof id={book.id} row={row}/>}</>;
}
function BodyDisclosure({direct,children}:{direct:boolean;children:React.ReactNode}){return direct?<>{children}</>:<details className="chs-ocr-normal" open><summary hidden>הצגת טקסט OCR משובש (לא מוגה)</summary>{children}</details>;}
