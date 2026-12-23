import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Group,Link,Paragraph,Row,Rows} from './kit';
import {element,NodeData} from './legacy-leaf';
type VerseRef=['ls',string,string,string]|['tx','tanya'|'to'|'lt'|'mm',number,string]|['sa',number,number,string];
type Index=Record<string,Record<string,Record<string,VerseRef[]>>>;
type Shared={pages:{id:string;printed:number}[];units:{name:string}[];sections:{unit:number;letter:string;page:string;snippet:string}[]};
type Chrome={architecture:NodeData[];bookOrder:string[];sectionIntro:string;verseIntro:string};
const saParts=['oh1','oh2','oh3','oh4','yd','hm','ko','ko2','ko3','ko4','ko5','ko6','mp'];
function verseLink(r:VerseRef):[string,string]{
 if(r[0]==='ls')return ['/read/'+r[1],`ליקוטי שיחות, עמוד ${r[3]}, הערה ${r[2]}`];
 if(r[0]==='sa')return [`/sa?part=${saParts[r[1]]}&entry=${r[2]+1}`,r[3]];
 if(r[1]==='tanya')return ['/tanya/'+(r[2]+1),r[3]];
 return [`/${r[1]==='to'?'torahor':r[1]}?entry=${r[2]+1}`,r[3]];
}
function Architecture({tree}:{tree:NodeData[]}){const ref=useRef<HTMLDivElement>(null);useLayoutEffect(()=>{ref.current?.replaceChildren(...tree.map(n=>element(n,()=>'')));},[tree]);return <div ref={ref} style={{display:'contents'}}/>;}
function Sections({data,intro}:{data:Shared;intro:string}){const pages=new Map(data.pages.map(p=>[p.id,p.printed]));return <Group heading label={`מפתח סעיפים (${data.sections.length})`}><Paragraph>{intro}</Paragraph><Rows>{data.sections.map((p,i)=><Row key={i} name={`${data.units[p.unit-1].name}, סעיף ${p.letter}׳`} detail={`${p.snippet}…`} value={<Link to={'/read/'+p.page}>לעמוד {pages.get(p.page)}</Link>}/>)}</Rows></Group>;}
function Verses({data,chrome}:{data:Index;chrome:Chrome}){
 const [cho,setCho]=useState<string|null>(null),books=chrome.bookOrder.filter(k=>data[k]),count=(k:string)=>Object.values(data[k]).reduce((n,c)=>n+Object.keys(c).length,0),total=books.reduce((n,k)=>n+count(k),0),verse=cho?Object.entries(data[cho]).flatMap(([c,v])=>Object.entries(v).map(([i,a])=>[Number(c),Number(i),a] as const)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]):[];
 return <Group heading label={`מפתח פסוקים (${total} פסוקים, ${books.length} ספרים)`}><Paragraph>{chrome.verseIntro}</Paragraph><div className="chs-chips">{books.map(k=><button type="button" key={k} className="file-button is-compact" data-variant={k===cho?'primary':'secondary'} onClick={()=>setCho(k)}>{k} ({count(k)})</button>)}</div>{cho&&<Rows>{verse.map(([c,v,refs])=><Row key={c+':'+v} name={`${cho} ${c}:${v}`} detail={<span>{refs.map((r,i)=>{const [to,label]=verseLink(r);return <React.Fragment key={i}>{i>0?' · ':''}<Link to={to}>{label}</Link></React.Fragment>;})}</span>} value={''+refs.length}/>)}</Rows>}</Group>;
}
export const specialIndexes=['arch','sections','verses'];
export function ReferenceIndex({kind,load}:{kind:string;load:(f:string)=>Promise<any>}){
 const [chrome,setChrome]=useState<Chrome>(),[body,setBody]=useState<Index|Shared>(),[err,setErr]=useState(false);
 useEffect(()=>{let active=true;const wait=kind==='arch'?Promise.resolve(undefined):load(kind==='sections'?'shared/data.json':'shared/verseidx.json');Promise.all([load('shared/reference-chrome.json'),wait]).then(([c,b])=>{if(active){setChrome(c);setBody(b);}}).catch(()=>{if(active)setErr(true);});return()=>{active=false;};},[kind,load]);
 return <><nav className="chs-back"><Link to="/">חזרה לספרייה →</Link></nav>{err?<p role="alert">לא ניתן לטעון את המפתח.</p>:!chrome||kind!=='arch'&&!body?<p role="status">טוען את המפתח…</p>:kind==='arch'?<Architecture tree={chrome.architecture}/>:kind==='sections'?<Sections data={body as Shared} intro={chrome.sectionIntro}/>:<Verses data={body as Index} chrome={chrome}/>}</>;
}
