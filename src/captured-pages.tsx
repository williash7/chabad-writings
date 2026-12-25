import {useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book,position} from './readers';
import {Header,Link} from './kit';
import {scanFallbackText,showScanFallback,useBodyDefault,preHeaderScanFallback} from './scan-fallback';
import {element,safeStyle,trustedMedia,NodeData} from './legacy-leaf';

export function CapturedPages({book,media}:{book:Book,media:(n:string)=>string}){
 const loc=useLocation(),navigate=useNavigate(),fragment=new URLSearchParams(loc.search),top=useRef<HTMLDivElement>(null),after=useRef<HTMLDivElement>(null),view=useRef<HTMLElement>(null),closing=useRef<HTMLDivElement>(null);
 const keys=['scan','pid','page'].filter(q=>fragment.has(q)), key=keys.length===1&&fragment.getAll(keys[0]).length===1?keys[0]:null, match=key?key+'='+fragment.get(key):null,n=match?book.records.findIndex(r=>r.legacyQuery===match||r.legacyAliases?.includes(match)):fragment.has('entry')?Number(fragment.get('entry'))-1:keys.length?-1:(book.reader.initialIndex??0);
 const invalidSelection=!Number.isInteger(n)||n<0||n>=book.records.length;
 const i=position(invalidSelection&&useBodyDefault(book.id,fragment)?book.reader.initialIndex??0:n,book.records.length),r=book.records[i];
 const invalidScan=showScanFallback(book.id,fragment,invalidSelection),preHeaderNotice=invalidScan?preHeaderScanFallback(book.id):null;
 const duplicateCopy=book.id==='orbereishitii'&&r.legacyQuery?.startsWith('scan=')&&r.pg.endsWith(' · עותק נוסף');
 const printed=duplicateCopy?book.records.find(p=>p.pg===r.pg.slice(0,-' · עותק נוסף'.length)&&p.legacyQuery?.startsWith('page=')):undefined;
 const go=(j:number)=>{const row=book.records[j];if(row){navigate('/'+book.id+'?'+(row.legacyQuery??'entry='+(j+1)));window.scrollTo(0,0);}};
 const goRef=useRef(go);goRef.current=go;
 useLayoutEffect(()=>{
  if(!top.current||!after.current||!view.current||!closing.current)return;
  const make=(x:NodeData)=>element(x,media);const source=r.topOverride??book.reader,h=source.headerIndex??0;top.current.replaceChildren(...source.top.slice(0,h).map(make));after.current.replaceChildren(...source.top.slice(h).map(make));
  if(book.reader.css&&safeStyle(book.reader.css)){const style=document.createElement('style');style.textContent=`@scope ([data-captured-pages]) { ${book.reader.css.replace(trustedMedia,(_,name)=>media(name))} }`;top.current.prepend(style);}
  const nav=document.createElement('p');nav.className='chs-nav';
  const step=(j:number,label:string)=>{const b=document.createElement('button');b.className='file-button is-compact';b.type='button';b.dataset.variant='secondary';b.textContent=label;b.addEventListener('click',()=>goRef.current(j));nav.append(b);};
  if(i>0)step(i-1,'הקודם');else nav.append(document.createElement('span'));if(i+1<book.records.length)step(i+1,'הבא');else nav.append(document.createElement('span'));
  const status=document.createElement('p');status.setAttribute('role','status');status.textContent=scanFallbackText;
  view.current.replaceChildren(make(r.prefix),nav,...(invalidScan&&!preHeaderNotice?[status]:[]),...r.layout.map(make));const end=r.bottom.map(make);if(book.reader.globalFooter){const foot=make(book.reader.globalFooter) as HTMLElement;foot.setAttribute('data-local-footer','');end.push(foot);}closing.current.replaceChildren(...end);
 },[book,i,r,media,invalidScan,preHeaderNotice]);
 return <div className={book.reader.wrapper} data-captured-pages data-record={i}><div ref={top} style={{display:"contents"}}/>{preHeaderNotice&&<p role="status">{preHeaderNotice}</p>}{book.reader.wrapper&&<Header title={book.reader.title}/>}<div ref={after} style={{display:"contents"}}/>{printed&&<div className="ot2-old-copy">הקישור הישן פותח צילום נוסף של אותו דף. <Link to={`/${book.id}?${printed.legacyQuery}`}>לכתובת לפי הדפוס</Link></div>}<div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary><div className="chs-jumps"><label>{book.reader.toc.labels[0]}<select value={r.sec} onChange={e=>go(book.records.findIndex(z=>z.sec===e.target.value))}>{book.reader.toc.options.map(([k,v]:[string,string])=><option key={k} value={k}>{v}</option>)}</select></label><label>{book.reader.toc.labels[1]}<select value={i} onChange={e=>go(Number(e.target.value))}>{book.records.map((p,j)=>p.sec===r.sec?<option value={j} key={j}>{p.pg}</option>:null)}</select></label></div></details><p className="chs-dim" data-proof>{r.proof}</p></div><section className="kit-group" ref={view}/><div ref={closing}/></div>;
}
