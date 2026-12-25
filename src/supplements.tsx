import React from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Group,Link} from './kit';
import {Book,Card,PageReader,focusId} from './readers';
const route=(id:string,k:string,n:number|string)=>k==='facsimiles'?`/${id}/facsimiles?page=${n}`:`/${id}?${k}=${n}`;
function Nav({book,kind,n}:{book:Book;kind:string;n:number}){
 const indexed=kind==='rear'||kind==='catalog';
 const links=book.reader.navigation.filter(({key,page}:any)=>!indexed||key==='rear'||key==='catalog'||key==='scan'||key==='leaf'&&page===book.reader.facsimileReturn);
 return <nav className={indexed?'nach-iii-dest-nav':'pilot-links'} aria-label="חלקי הכרך">{links.map(({key,page,label}:any)=><Link className={indexed?'chs-link':undefined} key={key+page} to={route(book.id,key,page)} aria-current={key===kind?(page===n?'page':indexed?'location':undefined):undefined}>{label}</Link>)}</nav>;
}
function Neighbors({book,pages,n,kind}:{book:Book;pages:number[];n:number;kind:string}){const i=pages.indexOf(n),body=(page:number)=>kind==='leaf'&&page===book.reader.scanFirst;const to=(page:number)=>route(book.id,body(page)?'scan':kind,page);return <nav className="pilot-steps" aria-label="דפדוף"><span>{i>0&&<Link to={to(pages[i-1])}>הקודם</Link>}</span><span>{i<pages.length-1&&<Link to={to(pages[i+1])}>{body(pages[i+1])?'לגוף הכרך':'הבא'}</Link>}</span></nav>;}
export function Supplements({book,card,asset}:{book:Book;card:Card;asset:(n:string)=>string}){
 const loc=useLocation(),go=useNavigate(),q=new URLSearchParams(loc.search),photo=loc.pathname===`/${book.id}/facsimiles`,m=book.reader;
 const names=['leaf','rear','catalog'].filter(k=>q.has(k));const kind=photo?'facsimiles':names.length===1&&!q.has('scan')&&!q.has('pid')?names[0]:'';
 const vals=q.getAll(photo?'page':kind),records=book.supplements.filter((x:any)=>x.kind===kind);
 const r=(vals.length===1&&records.find((x:any)=>String(x.page)===vals[0]))||(photo&&records.find((x:any)=>x.page===m.facsimileDefault));
 if(!r)return <><>{names.length>0&&<p role="status" className="chs-dim">{m.supplementFallback}</p>}</><PageReader book={book} card={card} bookLinks={<p className="chs-reader-tools nach-iii-from-book"><Link to={route(book.id,'leaf',3)}>דפי הפתיחה ולוח המפתחות</Link> · <Link to={route(book.id,'rear',247)}>מפתח ענינים</Link> · <Link to={route(book.id,'catalog',271)}>רשימת המאמרים</Link> · <Link to={route(book.id,'facsimiles',m.facsimileDefault)}>פקסימיליות</Link></p>}/></>;
 const n=r.page,seq=kind==='leaf'?m.sequence:records.map((x:any)=>x.page),to=(k:string,p:number)=>route(book.id,k,p);
 const rule=m.parts?.[kind]??{},decor=r.decoration??{};
 const scanLink=<a href={m.scanRoot+`#page=${n}`} target="_blank" rel="noreferrer">{rule.scanLabel||`סריקת חב״דפדיה, עמוד PDF ${n}`}</a>,indexed=kind==='rear'||kind==='catalog';
 const title=photo? r.folio?`דפוס ${r.folio} · PDF ${n}`:`${m.labels.unnumbered} · PDF ${n}`:r.title||m.labels[kind];
 function para(s:string){return s.split(/([¹²])/).map((a,i)=>a==='¹'||a==='²'?<sup key={i}><button id={`front-mark-${a==='¹'?1:2}`} type="button" aria-controls={`front-note-${a==='¹'?1:2}`} aria-label={`הערה ${a==='¹'?1:2}`} onClick={()=>focusId(`front-note-${a==='¹'?1:2}`)}>{a==='¹'?1:2}</button></sup>:a);}
 return <>{photo?<><p className="chs-reader-tools"><Link className="chs-link" to={to('leaf',m.facsimileReturn)}>חזרה למפתח הכללי</Link></p><nav className="nach-iii-dest-nav" aria-label="דפי הפקסימיליות והסיום">{records.map((leaf:any)=><Link className="chs-link" key={leaf.page} to={to('facsimiles',leaf.page)} aria-current={leaf.page===n?'page':undefined}>{leaf.folio?`דפוס ${leaf.folio}`:m.labels.unnumbered}</Link>)}</nav></>:<Nav book={book} kind={kind} n={n}/>}<Group heading label={title}><article dir="rtl" className="pilot-supplement" data-part={kind} data-pdf={n}>
 {photo?<><p className="chs-dim">{r.folio?m.photo.description:m.photo.emblemDescription}</p><figure><img src={asset(r.src)} width={r.width} height={r.height} alt={r.folio?m.photo.altPrefix+r.folio:m.photo.emblemAlt}/>{r.folio&&<figcaption>{m.photo.caption}<br/>– נדפס לעיל ע׳ <Link to={to('scan',r.target)} aria-label={`לטקסט שנדפס בעמוד ${r.ref}`}><bdi>{r.ref}</bdi></Link> –</figcaption>}</figure></>:<>
 <p className="chs-dim" data-source>{kind==='leaf'?<>{m.editionLine} · <bdi dir="ltr">{r.folio&&`${r.folio} · `}PDF {n}</bdi></>:<><bdi>{r.folio}</bdi> בדפוס · <bdi dir="ltr">PDF {n}</bdi></>}</p>
 {r.subtitle&&<p>{r.subtitle}</p>}{indexed?<div className="nach-iii-index-tools">{rule.picker&&<label>מעבר לעמוד <select aria-label={rule.picker} value={n} onChange={e=>go(to(kind,Number(e.target.value)))}>{records.map((x:any)=><option key={x.page} value={x.page}>{x.folio}</option>)}</select></label>}{scanLink}</div>:rule.picker&&<label>מעבר לעמוד <select aria-label={rule.picker} value={n} onChange={e=>go(to(kind,Number(e.target.value)))}>{records.map((x:any)=><option key={x.page} value={x.page}>{x.folio}</option>)}</select></label>}
 {r.paras?.map((s:string,i:number)=><p className={`leaf-line${decor.center||/^[─•●]/.test(s)?' centered':''}${i===decor.titleLine?' cover-title':''}`} aria-hidden={/^[─•●]/.test(s)||undefined} key={i}>{para(s)}</p>)}
 {r.groups?.map((g:any,i:number)=><section key={i}>{g.name&&(g.cont?<p className="chs-dim">{g.name} (המשך)</p>:<h3>{g.name}</h3>)}<div className="pilot-table"><table aria-label={g.name||title}>{!decor.noTableHead&&rule.columns&&<thead><tr>{rule.columns.map((x:string)=><th key={x} scope="col">{x}</th>)}</tr></thead>}<tbody>{g.rows.map((row:any[],j:number)=><tr key={j}>{kind==='leaf'?<><th scope="row">{row[0]}</th><td>{row[2]?.key?<Link to={to(row[2].key,row[2].page)} aria-label={`${row[0]}, ${row[1]}`}><bdi>{row[1]}</bdi></Link>:<bdi>{row[1]}</bdi>}</td></>:row.map((x,k)=><td key={k}>{x}</td>)}</tr>)}</tbody></table></div></section>)}
 {r.items?.length>0&&<ul className="supplement-index">{r.items.map((a:any,i:number)=>a.topic?<li key={i} data-topic={a.topic}><b>{a.topic}{a.from?'':':'}</b>{a.from&&<small> <Link to={to(kind,a.from)}>המשך מהעמוד הקודם</Link> · </small>}{' '}{a.text}</li>:<li key={i}><h3>{a.letter}</h3></li>)}</ul>}
 {decor.ornament&&<p className="centered" aria-hidden="true">{decor.ornament}</p>}{decor.annotation&&<p className="chs-dim">{decor.annotation}</p>}
 {r.imprint&&<aside className="sup-imprint"><div dir="ltr">{r.imprint.map((x:string,i:number)=><p key={i}>{x}</p>)}</div><hr/>{r.printer?.map((x:string,i:number)=><p key={i}>{x}</p>)}</aside>}
 {!!r.notes?.length&&<aside aria-label="הערות הדפוס"><h3>הערות הדפוס</h3><ol className="pilot-notes">{r.notes.map((x:string|string[],i:number)=><li tabIndex={-1} id={`front-note-${i+1}`} key={i}>{Array.isArray(x)?<>{x[1]} <button type="button" aria-label={`חזרה מהערה ${i+1}`} onClick={()=>focusId(`front-mark-${i+1}`)}>חזרה</button></>:x}</li>)}</ol></aside>}
 {rule.disclaimer&&<p className="chs-dim">{rule.disclaimer}</p>}
 </>}
 {!indexed&&<p>{scanLink}</p>}
 <Neighbors book={book} pages={seq} n={n} kind={kind}/></article></Group></>;
}
