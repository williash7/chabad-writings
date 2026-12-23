import {useLayoutEffect,useRef,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Header,Link} from './kit';
import {Book} from './readers';
import './siddur.css';

type Params={page?:number;index?:number;ref?:string};
type Ref={origin:number;topic:string;printedRef:string;pages:number[];marks:Record<string,{i:number;s:number|null;e:number}[]>};
const href=(p:Params={})=>'/orsiddur'+(Object.keys(p).length?'?'+new URLSearchParams(Object.entries(p).map(([k,v])=>[k,String(v)])):'');
const destination=(page:number)=>page>=388&&page<=402?{index:page}:{page};
const sections:[[number,string],...[number,string][]]=[[1,'שער'],[2,'מפתח כללי'],[3,'פתח דבר'],[4,'לוח המפתחות'],[8,'גוף הספר'],[388,'מפתח העניינים'],[403,'לוח התיקון'],[404,'רשימת המאמרים'],[413,'הקדשה']];
const sectionByArea:Record<string,number>={body:8,luhamaftehot:4,'subject-index':388,'cross-volume-list':404};
const headings:Record<string,string>={title:'שער הספר',foreword:'פתח דבר',dedication:'הקדשה',closing_device:'סיום הכרך',cross_volume_list:'רשימת המאמרים'};
const folio=(row:any)=><span className="sid-folio">{row.printed?<>עמוד <bdi>{row.printed}</bdi> · </>:'ללא מספר דפוס · '}<bdi dir="ltr">PDF {row.leaf}</bdi></span>;
const intro=(name:string,row:any)=><><h2 id="sid-top" tabIndex={-1}>{name}</h2><p>{folio(row)}</p></>;
const label=<span className="sid-label" data-sid-label>טקסט לא מוגה</span>;
function Notes({row,kind}:{row:any;kind:'notes'|'marginalia'}){return !!row[kind]?.length&&<details><summary>{kind==='notes'?'הערות הדפוס':'הערות השוליים'}</summary>{row[kind].map((n:any,j:number)=><p key={j}>{n.number!==undefined?`${n.number}) `:null}{n.text}</p>)}</details>;}
function Table({head,rows}:{head?:string[];rows:(string|string[])[]}){return <table>{head&&<thead><tr>{head.map((v,i)=><th key={i} scope="col">{v}</th>)}</tr></thead>}<tbody>{rows.map((row,j)=><tr key={j}>{typeof row==='string'?<th colSpan={head?.length||2} scope="rowgroup">{row}</th>:row.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table>;}
export function SiddurReader({book}:{book:Book}){
 const loc=useLocation(),go=useNavigate(),q=new URLSearchParams(loc.search),meta=book.reader.siddur,{refs,indexIds}=meta as {refs:Record<string,Ref>;indexIds:number[]};
 const p=q.get('page'),x=q.get('index'),refId=q.get('ref'),ids=['page','index','ref'];
 const malformed=(p!==null&&x!==null)||[...q.keys()].some(k=>!ids.includes(k)||q.getAll(k).length!==1);
 const k=x??p??'1',row=malformed?null:book.records.find(r=>r.id===k)?.source;
 const leaf=(n:number)=>book.records.find(r=>r.id===String(n))?.source;
 const ref=refId&&Object.hasOwn(refs,refId)?refs[refId]:null,index=row?.area==='subject-index'?row:null;
 const valid=!!row&&(!x||!!index)&&(!refId||(!!ref&&((!!index&&ref.origin===row.leaf)||ref.pages.includes(row.leaf))));
 const body=valid&&row.area==='body'?row:null,marks=body&&ref?.marks[body.leaf]||[];
 const [jump,setJump]=useState(''),[bad,setBad]=useState(false),last=useRef<{leaf:number;ref:string}|null>(null);
 const origin=index?(ref?.origin===index.leaf?refId:last.current?.leaf===index.leaf?last.current?.ref:null):null;
 useLayoutEffect(()=>{
  setJump('');setBad(false);
  const frame=requestAnimationFrame(()=>{const first=body&&marks.length?document.querySelector<HTMLElement>('[data-sid-matched="first"]'):null;
   const node=first||(valid&&index&&origin?document.getElementById('sid-ref-'+origin):null)||document.getElementById('sid-top');
   if(!node)return;node.focus({preventScroll:true});if(first||origin)(first?.querySelector('mark')||node).scrollIntoView({block:'center'});else window.scrollTo(0,0);
  });return()=>cancelAnimationFrame(frame);
 },[book,loc.key]);
 const pre=(s:string)=>s&&<p className="sid-pre">{s}</p>;
 return <><div className="sid-test"><Header title="אור התורה על סידור (תפילה)"/><p className="sid-stamp">{label} <span className="chs-dim">הצמח צדק · קה״ת תשמ״ה · תמלול v9</span></p>
 {!valid?<p role="status" data-sid-invalid>אין יעד מאומת לקישור זה. <Link to={href()}>לשער הספר</Link></p>:<>
 <nav className="sid-nav" aria-label="חלקי הספר">{sections.map(([n,caption])=><Link key={n} to={href(destination(n))} aria-current={row.leaf===n?'page':sectionByArea[row.area]===n?'location':undefined} onClick={()=>{last.current=null;}}>{caption}</Link>)}</nav>
 <form className="sid-jump" onSubmit={e=>{e.preventDefault();const value=jump.trim(),n=Number(value);if(!/^\d+$/.test(value)||!leaf(n)){setBad(true);return;}last.current=null;go(href(destination(n)));}}><label htmlFor="sid-jump">מספר דף בסריקה:</label><input id="sid-jump" dir="ltr" inputMode="numeric" value={jump} onChange={e=>{setJump(e.target.value);setBad(false);}} maxLength={3} required placeholder="1–414"/><button type="submit">מעבר</button>{bad&&<small role="status">יש להקליד מספר מ־1 עד 414.</small>}</form>
 {index&&<nav className="sid-nav" aria-label="עמודי מפתח העניינים">{indexIds.map(n=><Link key={n} to={href({index:n})} aria-current={index.leaf===n?'page':undefined} onClick={()=>{last.current=null;}}>{leaf(n).printed}</Link>)}</nav>}
 {body?<article className="sid-body" data-sid-page={body.leaf}>
 <div className="sid-sticky">{ref&&refId&&<Link to={href({index:ref.origin,ref:refId})} className="sid-back" data-sid-back={refId}>חזרה להפניה במפתח</Link>}{label}{folio(body)}</div>
 {ref&&<div className="sid-source"><strong>{ref.topic}: </strong><span>{ref.printedRef}</span></div>}
 {!!refId&&ref&&ref.pages.length>1&&<nav className="sid-nav" aria-label="עמודי ההפניה"><span>עמודי ההפניה:</span>{ref.pages.map(n=><Link key={n} to={href({page:n,ref:refId})} data-sid-range={n} aria-current={n===body.leaf?'page':undefined}>{leaf(n).printed}</Link>)}</nav>}
 {body.running_head&&<h2 id="sid-top" tabIndex={-1}>{body.running_head}</h2>}
 {body.visual_status==='blank_visual_check'&&<p id="sid-top" tabIndex={-1} data-sid-blank>דף ריק בסריקה, ללא מספר מודפס.</p>}
 {body.body.map((b:any,j:number)=>{if(b.type==='divider')return <hr key={j}/>;if(b.type==='heading')return <h3 key={j}>{b.text}</h3>;const mark=marks.find(m=>m.i===j),first=mark&&mark===marks[0],chars=mark&&mark.s!==null?Array.from<string>(b.text):null;return <p key={j} data-block={j} data-sid-matched={first?'first':mark?'also':undefined} id={`sid-block-${body.leaf}-${j}`} tabIndex={first?-1:undefined} className={(mark?'sid-focus ':'')+(b.type==='ornament'?'sid-separator':'')}>{chars&&mark&&mark.s!==null?<>{chars.slice(0,mark.s).join('')}<mark>{chars.slice(mark.s,mark.e).join('')}</mark>{chars.slice(mark.e).join('')}</>:b.text}</p>;})}
 <Notes row={body} kind="marginalia"/><Notes row={body} kind="notes"/></article>:index?<div className="sid-index" data-sid-index={index.leaf}>
 {intro('מפתח העניינים',index)}<p className="chs-dim sid-caption">רק 37 ההפניות שיעדיהן אומתו מקושרות. יתר הערכים נשארו כפי שנדפסו, ללא קישור.</p>{index.letter&&<h3>{index.letter}</h3>}
 <div className="sid-cols">{index.columns.map((c:any)=><section key={c.position} aria-label={c.position==='right'?'טור ימין':'טור שמאל'}>{c.entries.map((r:any)=><p key={r.row} className="sid-entry">{r.head&&<strong>{r.head}: </strong>}{r.parts.map((a:any,i:number)=>{if(a.kind==='verified'){const v=refs[a.ref];return <Link key={i} to={href({page:v.pages[0],ref:a.ref})} id={'sid-ref-'+a.ref} data-ref={a.ref} aria-label={v.topic+': '+v.printedRef} className="sid-forward" onClick={()=>{last.current={leaf:index.leaf,ref:a.ref};}}>{a.text}</Link>;}return a.kind==='withheld'?<span key={i} data-withheld={a.ref} className="sid-withheld">{a.text}<small className="sid-state">ללא קישור</small></span>:<span key={i}>{a.text}</span>;})}</p>)}</section>)}</div>
 </div>:<article className="sid-body" data-sid-supplement={row.leaf}>{intro(row.heading||headings[row.section]||'אור התורה על סידור',row)}{pre(row.text)}{row.publisher_device_description&&<p className="chs-dim">{row.publisher_device_description}</p>}{pre(row.description)}
 {row.general_index_rows&&<Table head={['חלק','עמוד בדפוס']} rows={row.general_index_rows}/>}{row.colophon&&<p className="sid-pre" dir="ltr">{row.colophon.join('\n')}</p>}{row.printer&&pre(row.printer.join('\n'))}
 {row.groups&&<Table head={['עניין','עמוד בדפוס']} rows={row.groups.flatMap(([group,items]:any)=>group?[group,...items]:items)}/>}{row.area==='errata'&&<Table head={row.columns} rows={row.rows}/>}{row.heading_lines?.map((s:string,i:number)=><p key={i}>{s}</p>)}{row.area==='cross-volume-list'&&<Table head={row.column_headers} rows={row.entries.map((e:any)=>e.heading||[e.incipit||'',e.volume_as_printed,e.page_as_printed])}/>}
 <Notes row={row} kind="notes"/></article>}
 <nav className="sid-adjacent" aria-label="דפדוף בספר">{row.leaf>1&&<Link to={href(destination(row.leaf-1))} rel="prev">הדף הקודם</Link>}{row.leaf<414&&<Link to={href(destination(row.leaf+1))} rel="next">הדף הבא</Link>}</nav>
 </>}</div></>;
}
