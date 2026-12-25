import React,{useState} from 'react';
import {Callout,Group,Link,Paragraph,Row,Rows,TextLink} from './kit';

type Piece=string|[string,string];
type Note={n:number;label:string;anchored:boolean;src:string;tscan?:boolean;ref?:{en:string;book:string;c:number;v:number};tanya?:number;caption:string;parts:Piece[];effectiveText:string};
type Segment={k:'t';v:string}|{k:'n';n:number};
type RecordRow={id:string;heading:string;status:string;paras:Segment[][];notes:Note[]};
const linkClass='file-button is-compact';
function Parts({parts}:{parts:Piece[]}){return <>{parts.map((p,i)=>typeof p==='string'?p:p[1].startsWith('#/')?<Link className="chs-link" key={i} to={p[1].slice(1)}>{p[0]}</Link>:<TextLink key={i} href={p[1]}>{p[0]}</TextLink>)}</>;}
export function YiddishPages({id,rows,tanya,localLeaves=[]}:{id:string;rows:RecordRow[];tanya:any[];localLeaves?:string[]}){
 const index=rows.findIndex(r=>r.id===id),r=rows[index],before=rows[index-1],after=rows[index+1];
 const [jump,setJump]=useState(id),[para,setPara]=useState<number|null>(null),[selected,setNote]=useState<number|null>(null);
 if(!r)return <p role="status">העמוד לא נמצא.</p>;
 const note=r.notes.find(n=>n.n===selected),inPara=para===null?[]:r.paras[para].flatMap(s=>s.k==='n'?r.notes.filter(n=>n.n===s.n):[]);
 const tanyaRef=note?.tanya?tanya[note.tanya-1]:null;
 return <><div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary><label className="chs-part">דילוג בקריאה<select value={jump} onChange={e=>{setJump(e.target.value);setNote(null);setPara(null);}}>{rows.map(p=><option key={p.id} value={p.id}>{p.heading}</option>)}</select></label><Link className="chs-go" to={'/read/'+jump}>מעבר לעמוד</Link></details><span className="chs-dim">טקסט לא מוגה</span></div>
 {(localLeaves.includes('preface')||localLeaves.includes('index'))&&<nav className="pilot-links" aria-label="הקדמות ומפתחות הכרך">
  {localLeaves.includes('preface')&&<Link className={linkClass} data-variant="secondary" to="/read/preface?page=3">הקדמות</Link>}
  {localLeaves.includes('index')&&<><Link className={linkClass} data-variant="secondary" to="/read/index?page=2">מפתח כללי</Link><Link className={linkClass} data-variant="secondary" to="/read/index?page=6">לוח המפתחות</Link></>}
 </nav>}
 <Group label={r.heading} heading><Paragraph>מקור: <TextLink href={'https://pnimi.org/page/'+r.id}>ספריית פנימי, לקוטי שיחות כרך א</TextLink>.</Paragraph><Callout title="טקסט לא מוגה (OCR)" tone="warning">{r.status}</Callout>
 <p className="chs-nav">{before?<Link className={linkClass} data-variant="secondary" to={'/read/'+before.id}>העמוד הקודם</Link>:<span/>}{after?<Link className={linkClass} data-variant="secondary" to={'/read/'+after.id}>העמוד הבא</Link>:<span/>}</p>
 <div>{r.paras.map((parts,i)=><p key={i} className={'chs-body'+(para===i?' is-sel':'')} onClick={()=>setPara(para===i?null:i)}>{parts.map((s,j)=>s.k==='t'?<span key={j}>{s.v}</span>:<button key={j} type="button" className="chs-mark" onClick={e=>{e.stopPropagation();setNote(s.n);}}>{r.notes.find(n=>n.n===s.n)?.label}</button>)}</p>)}</div>
 {note&&<div className="chs-panel" dir="rtl"><p className="chs-panel-h">הערה {note.label} · {r.heading}</p><p className="chs-text"><Parts parts={note.parts}/></p>{note.ref&&<p><TextLink href={'https://www.sefaria.org/'+note.ref.en+'.'+note.ref.c+'.'+note.ref.v}>פתיחת המקור: {note.ref.book} {note.ref.c}:{note.ref.v}</TextLink></p>}{tanyaRef&&<p><Link to={'/tanya/'+note.tanya}>פתיחה בספרייה: תניא, {tanyaRef.part===1?'ליקוטי אמרים, ':''}{tanyaRef.title}</Link></p>}{!note.ref&&!note.tanya&&<p className="chs-dim">המקור הזה טרם בספרייה, ולכן אין קישור. הוא יקושר כשהספר ייכנס.</p>}{note.tscan&&<p className="chs-dim">נוסח ההערה נקרא מהסריקה (פנימי מיזג או השמיט אותה) ולא הוגה.</p>}<p className="chs-dim">{!note.anchored?'העוגן של ההערה בגוף הדף לא זוהה. נרשם בסוף הדף.':note.src==='scan'?'מקום העוגן אומת מול הסריקה (הדפסה 9).':'מקום העוגן נלקח מספרת ה-OCR ולא אומת מול הסריקה. ספרות OCR טועות לפעמים.'}</p><button type="button" className={linkClass} data-variant="secondary" onClick={()=>setNote(null)}>סגירה</button></div>}
 {para!==null&&<div className="chs-panel" dir="rtl"><p className="chs-panel-h">פסקה {para+1}: הערות ופירושים</p>{!inPara.length&&<p className="chs-dim">אין הערות מעוגנות בפסקה הזו, ואין עדיין פירושים עליה.</p>}{inPara.map((n,i)=><p key={i}><button type="button" className="chs-link" onClick={()=>setNote(n.n)}>הערה {n.n}</button>: {n.effectiveText.slice(0,90)}</p>)}</div>}
 </Group><Group label={'הערות העמוד ('+r.notes.length+')'} heading><Rows>{r.notes.map(n=><Row key={n.n} name={n.caption} detail={<Parts parts={n.parts}/>}/>)}</Rows></Group></>;
}
