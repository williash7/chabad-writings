import React from 'react';
import {useLocation} from 'react-router-dom';
import {Group,Link} from './kit';
import {Book,Card,PageReader,focusId} from './readers';
const base='/ornach3';
const links=(book:Book)=>[...book.sequence.filter((n:number)=>Object.hasOwn(book.leaves,n)).map((n:number)=>['leaf',n,book.leaves[n].title+(book.leaves[n].folio?' '+book.leaves[n].folio:'')]),['scan',8,'גוף הכרך'],['rear',247,'מפתח ענינים'],['catalog',271,'רשימת המאמרים'],['facsimiles',312,'פקסימיליות']];
const route=(k:string,n:number|string)=>k==='facsimiles'?`${base}/facsimiles?page=${n}`:`${base}?${k}=${n}`;
const rr=(n:number)=>route(n>=312?'facsimiles':n>=271?'catalog':n>=247?'rear':n===8?'scan':'leaf',n);
const original=(book:Book,n:number|string)=>book.records[0].scanUrl.split('#')[0]+`#page=${n}`;
function Nav({book,kind,n}:{book:Book;kind:string;n:number}){return <nav className="pilot-links" aria-label="חלקי הכרך">{links(book).map(([k,i,t])=><Link key={k+i} to={route(k,i)} aria-current={k===kind&&i===n?'page':undefined}>{t}</Link>)}</nav>;}
function Neighbors({pages,n,kind}:{pages:number[];n:number;kind:string}){const i=pages.indexOf(n);return <nav className="pilot-steps" aria-label="דפדוף"><span>{i>0&&<Link to={route(kind,pages[i-1])}>הקודם</Link>}</span><span>{i<pages.length-1&&<Link to={kind==='leaf'?rr(pages[i+1]):route(kind,pages[i+1])}>הבא</Link>}</span></nav>;}
export function Supplements({book,card,asset}:{book:Book;card:Card;asset:(n:string)=>string}){
 const loc=useLocation(),q=new URLSearchParams(loc.search),photo=loc.pathname===base+'/facsimiles';
 const names=['leaf','rear','catalog'].filter(k=>q.has(k));const kind=photo?'facsimiles':names.length===1&&!q.has('scan')&&!q.has('pid')?names[0]:'';
 const src=photo?book.facsimiles:kind==='leaf'?book.leaves:kind==='rear'?book.subjects:kind==='catalog'?book.catalog:null;
 const vals=q.getAll(photo?'page':kind);const key=vals.length===1&&Object.hasOwn(src??{},vals[0])?vals[0]:photo?'312':null;
 if(!key||!src)return <PageReader book={book} card={card} bookLinks={<Nav book={book} kind="scan" n={Number(q.get('scan'))||8}/>}/>;
 const n=Number(key),r=src[key],seq=(kind==='leaf'?book.sequence:Object.keys(src).map(Number)) as number[];
 const title=photo? r.folio?`דפוס ${r.folio} · PDF ${n}`:`סמל המו״ל · PDF ${n}`:r.title||(kind==='rear'?'מפתח ענינים':'רשימת המאמרים');
 function para(s:string){return s.split(/([¹²])/).map((a,i)=>a==='¹'||a==='²'?<sup key={i}><button type="button" aria-label={`הערה ${a==='¹'?1:2}`} onClick={()=>focusId(`front-note-${a==='¹'?1:2}`)}>{a==='¹'?1:2}</button></sup>:a);}
 return <><Nav book={book} kind={kind} n={n}/><Group heading label={title}><article dir="rtl" className="pilot-supplement" data-part={kind} data-pdf={n}>
 {photo?<figure>{r.folio?<p>תצלום כתב היד מהדפוס. הכיתוב שמתחת לתצלום הוקלד כפי שנדפס.</p>:null}<img src={asset(r.src)} width={r.width} height={r.height} alt={r.folio?`פקסימיליא, דפוס ${r.folio}`:'סמל המו״ל'}/>{r.folio&&<figcaption>פקסימיליא מגוכי״ק אדמו״ר הצ״צ<br/>– נדפס לעיל ע׳ {r.ref} –<br/><Link to={route('scan',r.target)}>לטקסט שנדפס בעמוד {r.ref}</Link></figcaption>}</figure>:<>
 <p className="chs-dim">{r.folio&&`דפוס ${r.folio} · `}קה״ת, ברוקלין · תשמ״ז (דף זכויות: 1986) · PDF {n}</p>
 {r.subtitle&&<p>{r.subtitle}</p>}{r.paras?.map((s:string,i:number)=><p className="leaf-line" key={i}>{para(s)}</p>)}
 {r.groups?.map((g:any,i:number)=><section key={i}>{g.name&&<h3>{g.name}</h3>}<div className="pilot-table"><table><tbody>{g.rows.map((row:any[],j:number)=><tr key={j}>{row.map((x,k)=>kind==='leaf'&&k===2?null:<td key={k}>{kind==='leaf'&&k===1&&row.length===3?<Link to={rr(row[2])}>{x}</Link>:x}</td>)}</tr>)}</tbody></table></div></section>)}
 {r.items?.map((a:any,i:number)=>a.topic?<p key={i}><b>{a.topic}</b> {a.text}</p>:<h3 key={i}>{a.letter}</h3>)}
 {r.imprint&&<aside dir="ltr">{r.imprint.map((x:string,i:number)=><p key={i}>{x}</p>)}</aside>}{r.printer?.map((x:string,i:number)=><p key={i}>{x}</p>)}
 {r.notes&&<ol className="pilot-notes">{r.notes.map((x:string|string[],i:number)=><li tabIndex={-1} id={`front-note-${i+1}`} key={i}>{Array.isArray(x)?x[1]:x}</li>)}</ol>}
 </>}
 <p><a href={original(book,n)} target="_blank" rel="noreferrer">סריקת חב״דפדיה, עמוד PDF {n}</a></p>
 {photo&&<Link to={route('leaf',3)}>חזרה למפתח הכללי</Link>}
 <Neighbors pages={seq} n={n} kind={kind}/></article></Group></>;
}
