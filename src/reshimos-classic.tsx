import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book,position} from './readers';
import {readerFragment} from './standalone-reader';

type NoteTarget={path:number[];popup:boolean;tag:string;attrs:Record<string,string>};
type NoteAction={page:number;focus:NoteTarget|null;name:string;attrs:Record<string,string>};
type Popup={slot:number;html:string;parent:number[];after:number};
const children=(n:Element)=>Array.from(n.children).filter(c=>!c.classList.contains('chs-nav'));
const targetAt=(n:Element,path:number[])=>path.reduce<Element|undefined>((el,i)=>el?children(el)[i]:undefined,n);

const NOTE_NUM=/^\s*[0-9]+\.\s*/;
const noteBody=(s:string)=>s.replace(NOTE_NUM,'');
// The popup order does not follow the note array order, so a popup is matched to its note by the
// number in its heading together with the note text itself. A span is wrapped only when the text
// it covers is exactly the note's text at that offset, so a shifted note is left unlinked rather
// than linked in the wrong place. Markup and text are never changed, only wrapped in anchors.
function applyNoteLinks(panel:Element,notes:string[]|undefined,spansByNote:Record<string,[number,number,string][]>|undefined){
 if(!notes?.length||!spansByNote)return;
 const el=panel as HTMLElement;
 if(el.dataset.linked)return;el.dataset.linked='1';
 const full=panel.textContent??'';
 const heading=/הערה\s*([0-9]+)/.exec(full)?.[1]??null;
 const candidates=Object.keys(spansByNote).map(Number).filter(j=>typeof notes[j]==='string');
 const find=(strictNumber:boolean)=>{
  for(const j of candidates){
   if(strictNumber&&heading){
    const num=/^\s*([0-9]+)\./.exec(notes[j])?.[1];
    if(num&&num!==heading)continue;
   }
   const body=noteBody(notes[j]);
   const at=full.indexOf(body.slice(0,Math.min(40,body.length)));
   if(at>=0)return {j,at};
  }
  return null;
 };
 const hit=find(true)??find(false);
 if(!hit)return;
 const note=notes[hit.j],body=noteBody(note),skip=note.length-body.length;
 const adjusted:[number,number,string][]=[];
 for(const [a,b,target] of spansByNote[String(hit.j)]){
  const a2=a-skip+hit.at,b2=b-skip+hit.at;
  if(a2<0||b2>full.length||b2<=a2)continue;
  if(full.slice(a2,b2)!==note.slice(a,b))continue;
  adjusted.push([a2,b2,target]);
 }
 if(adjusted.length)wrap(panel,adjusted);
}
function wrap(panel:Element,spans:[number,number,string][]){
 const walker=document.createTreeWalker(panel,NodeFilter.SHOW_TEXT);
 const nodes:{node:Text;start:number}[]=[];let total=0;
 while(walker.nextNode()){const t=walker.currentNode as Text;nodes.push({node:t,start:total});total+=t.length;}
 // an offset that lands exactly on a node boundary belongs to the start of the next node, so a
 // link beginning at the first character never swallows the note's heading
 const locate=(off:number,isStart:boolean)=>{for(const n of nodes){const end=n.start+n.node.length;
   if(off>=n.start&&(isStart?off<end:off<=end))return{node:n.node,offset:off-n.start};}return null;};
 for(const [a,b,target] of [...spans].reverse()){
  const s=locate(a,true),e=locate(b,false);if(!s||!e)continue;
  try{const range=document.createRange();range.setStart(s.node,s.offset);range.setEnd(e.node,e.offset);
   const link=document.createElement('a');link.className='chs-link';link.setAttribute('href','#'+target);
   link.appendChild(range.extractContents());range.insertNode(link);}catch{}
 }
}
const focusOn=(n:Element|null|undefined)=>{
 if(!(n instanceof HTMLElement))return;
 n.focus({preventScroll:true});n.scrollIntoView({block:'center'});
};

export function ReshimosClassic({book,loadNoteLinks}:{book:Book;loadNoteLinks?:()=>Promise<any>}){
 const loc=useLocation(),go=useNavigate(),root=useRef<HTMLDivElement>(null),pending=useRef<{page:number;target:NoteTarget}|null>(null);
 const [noteLinks,setNoteLinks]=useState<any>();const noteLinksRef=useRef<any>();noteLinksRef.current=noteLinks;const activeRef=useRef<{slot:number;panel:Element}|null>(null);
 useEffect(()=>{if(!noteLinks&&loadNoteLinks)loadNoteLinks().then(setNoteLinks).catch(()=>{});},[loadNoteLinks,noteLinks]);
 const params=new URLSearchParams(loc.search),entry=params.get('entry'),rows=book.records,idx=position(entry&&params.getAll('entry').length===1&&/^\d+$/.test(entry)?Number(entry)-1:0,rows.length),r=rows[idx],m=book.reader;
 const open=(page:number,target?:NoteTarget|null)=>{if(page<0||page>=rows.length)return;if(target)pending.current={page,target};else pending.current=null;go('/'+book.id+'?entry='+(page+1));};
 const openRef=useRef(open);openRef.current=open;
 useLayoutEffect(()=>{
  const e=root.current;if(!e||!r)return;
  const shell=readerFragment(r.markup,true),view=shell.querySelector('section.kit-group');if(!view)return;
  const nav=document.createElement('p');nav.className='chs-nav';
  const step=(d:number,txt:string)=>{if(idx+d<0||idx+d>=rows.length){nav.append(document.createElement('span'));return;}const btn=document.createElement('button');btn.type='button';btn.className='file-button is-compact';btn.dataset.variant='secondary';btn.textContent=txt;btn.addEventListener('click',()=>openRef.current(idx+d));nav.append(btn);};
  step(-1,'הקודם');step(1,'הבא');view.querySelector('h2')?.after(nav);e.replaceChildren(shell);
  const marks=Array.from(view.querySelectorAll<HTMLButtonElement>('button.chs-mark'));
  const controls=Array.from(view.querySelectorAll<HTMLButtonElement>('button:not([aria-expanded])')).filter(b=>!b.closest('.chs-nav'));
  const footer=readerFragment(m.footer).querySelector('footer');if(footer){footer.setAttribute('data-local-footer','');e.append(footer);}
  let active:{slot:number;panel:Element;button:HTMLButtonElement}|null=null;
  const close=()=>{if(active){active.button.setAttribute('aria-expanded','false');active.panel.remove();active=null;activeRef.current=null;}};
  const show=(slot:number)=>{
   const data:Popup|undefined=r.popups.find((v:Popup)=>v.slot===slot),btn=marks[slot],was=active?.slot===slot;
   if(!data||!btn)return;close();if(was)return;
   const parent=targetAt(view,data.parent),panel=readerFragment(data.html).firstElementChild;
   if(!parent||!panel)return;
   parent.insertBefore(panel,parent.children[data.after]??null);btn.setAttribute('aria-expanded','true');active={slot,panel,button:btn};activeRef.current={slot,panel};applyNoteLinks(panel,r.notes,noteLinksRef.current?.[idx]);
   requestAnimationFrame(()=>{if(active?.panel!==panel)return;const y=panel.getBoundingClientRect().top;if(y<0||y>innerHeight-110)panel.scrollIntoView({block:'start'});});
  };
  const focus=(target:NoteTarget)=>{const base=target.popup?active?.panel:view;if(base){const el=targetAt(base,target.path);if(el?.localName===target.tag){let parent=el.parentElement;while(parent&&parent!==view){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement;}focusOn(el);}}};
  const apply=(a:NoteAction|undefined)=>{if(!a)return;if(a.page!==idx){openRef.current(a.page,a.focus);return;}if(a.focus)focus(a.focus);};
  const listener=(ev:Event)=>{
   if(!(ev.target instanceof Element))return;
   const b=ev.target.closest<HTMLButtonElement>('button');if(!b||b.closest('.chs-nav'))return;
   if(active&&active.panel.contains(b)){const j=Array.from(active.panel.querySelectorAll('button')).indexOf(b);apply(r.controls?.panes[active.slot]?.[j]);return;}
   const j=controls.indexOf(b);if(j!==-1){apply(r.controls?.base[j]);return;}
   const slot=marks.indexOf(b);if(slot!==-1)show(slot);
  };
  view.addEventListener('click',listener);let frame=0;const to=pending.current;if(to?.page===idx){pending.current=null;frame=requestAnimationFrame(()=>focus(to.target));}
  return()=>{view.removeEventListener('click',listener);if(frame)cancelAnimationFrame(frame);};
 },[book,r,idx,loc.key]);
 return <><div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary><div className="chs-jumps">
 <label>{m.labels[0]}<select value={r.sec} onChange={e=>open(rows.findIndex(row=>row.sec===e.target.value))}>{m.sections.map(([v,t]:[string,string])=><option value={v} key={v}>{t}</option>)}</select></label>
 <label>{m.labels[1]}<select value={idx} onChange={e=>open(Number(e.target.value))}>{rows.map((row,i)=>row.sec===r.sec?<option key={i} value={i}>{row.pg}</option>:null)}</select></label>
 </div></details><span className="chs-dim">{r.proof}</span></div><div ref={root} data-reshimos-page={r.n} style={{display:'contents'}}/></>;
}
