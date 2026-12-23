import {useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {Book,position} from './readers';
import {readerFragment} from './standalone-reader';

type NoteTarget={path:number[];popup:boolean;tag:string;attrs:Record<string,string>};
type NoteAction={page:number;focus:NoteTarget|null;name:string;attrs:Record<string,string>};
type Popup={slot:number;html:string;parent:number[];after:number};
const children=(n:Element)=>Array.from(n.children).filter(c=>!c.classList.contains('chs-nav'));
const targetAt=(n:Element,path:number[])=>path.reduce<Element|undefined>((el,i)=>el?children(el)[i]:undefined,n);
const focusOn=(n:Element|null|undefined)=>{
 if(!(n instanceof HTMLElement))return;
 n.focus({preventScroll:true});n.scrollIntoView({block:'center'});
};

export function ReshimosClassic({book}:{book:Book}){
 const loc=useLocation(),go=useNavigate(),root=useRef<HTMLDivElement>(null),pending=useRef<{page:number;target:NoteTarget}|null>(null);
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
  const close=()=>{if(active){active.button.setAttribute('aria-expanded','false');active.panel.remove();active=null;}};
  const show=(slot:number)=>{
   const data:Popup|undefined=r.popups.find((v:Popup)=>v.slot===slot),btn=marks[slot],was=active?.slot===slot;
   if(!data||!btn)return;close();if(was)return;
   const parent=targetAt(view,data.parent),panel=readerFragment(data.html).firstElementChild;
   if(!parent||!panel)return;
   parent.insertBefore(panel,parent.children[data.after]??null);btn.setAttribute('aria-expanded','true');active={slot,panel,button:btn};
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
