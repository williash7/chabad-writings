import {useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book,position} from './readers';
import {element,unsafeCss,NodeData} from './legacy-leaf';

export function CapturedPages({book,media}:{book:Book,media:(n:string)=>string}){
 const loc=useLocation(),navigate=useNavigate(),fragment=new URLSearchParams(loc.search),top=useRef<HTMLDivElement>(null),view=useRef<HTMLElement>(null),closing=useRef<HTMLDivElement>(null);
 const scan=fragment.getAll('scan'), n=scan.length===1&&!fragment.has('pid')?book.records.findIndex(r=>r.legacyQuery==='scan='+scan[0]):Number(fragment.get('entry'))-1,i=position(n,book.records.length),r=book.records[i];
 const go=(j:number)=>{const row=book.records[j];if(row){navigate('/'+book.id+'?'+(row.legacyQuery??'entry='+(j+1)));window.scrollTo(0,0);}};
 const goRef=useRef(go);goRef.current=go;
 useLayoutEffect(()=>{
  if(!top.current||!view.current||!closing.current)return;
  const make=(x:NodeData)=>element(x,media);top.current.replaceChildren(...book.reader.top.map(make));
  if(book.reader.css&&!unsafeCss.test(book.reader.css)){const style=document.createElement('style');style.textContent=`@scope ([data-captured-pages]) { ${book.reader.css} }`;top.current.prepend(style);}
  const nav=document.createElement('p');nav.className='chs-nav';
  const step=(j:number,label:string)=>{const b=document.createElement('button');b.className='file-button is-compact';b.type='button';b.dataset.variant='secondary';b.textContent=label;b.addEventListener('click',()=>goRef.current(j));nav.append(b);};
  if(i>0)step(i-1,'הקודם');if(i+1<book.records.length)step(i+1,'הבא');
  view.current.replaceChildren(make(r.prefix),nav,...r.layout.map(make));const end=r.bottom.map(make);if(book.reader.globalFooter){const foot=make(book.reader.globalFooter) as HTMLElement;foot.setAttribute('data-local-footer','');end.push(foot);}closing.current.replaceChildren(...end);
 },[book,i,r,media]);
 return <div data-captured-pages data-record={i}><div ref={top}/><div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary><div className="chs-jumps"><label>{book.reader.toc.labels[0]}<select value={r.sec} onChange={e=>go(book.records.findIndex(z=>z.sec===e.target.value))}>{book.reader.toc.options.map(([k,v]:[string,string])=><option key={k} value={k}>{v}</option>)}</select></label><label>{book.reader.toc.labels[1]}<select value={i} onChange={e=>go(Number(e.target.value))}>{book.records.map((p,j)=>p.sec===r.sec?<option value={j} key={j}>{p.pg}</option>:null)}</select></label></div></details><p className="chs-dim" data-proof>{r.proof}</p></div><section className="kit-group" ref={view}/><div ref={closing}/></div>;
}
