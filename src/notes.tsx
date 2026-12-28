import React from 'react';
import {Link,TextLink} from './kit';
export type NoteSpans=[number,number,string][];
export function RichNote({text,links}:{text:string;links?:NoteSpans}){
 if(!links?.length)return <>{text}</>; const out:React.ReactNode[]=[];let cursor=0;
 for(const [a,b,target] of links){if(a<cursor||b<=a||b>text.length)continue;const caption=text.slice(a,b);
  if(/^\/[a-z0-9-]+(?:\/\d+|\?[-&=a-z0-9]+)?$/.test(target))out.push(text.slice(cursor,a),<Link className="chs-link" key={a} to={target}>{caption}</Link>);
  else if(/^https:\/\/pnimi\.org\/page\/\d+$/.test(target))out.push(text.slice(cursor,a),<TextLink key={a} href={target}>{caption}</TextLink>);
  else continue;
  cursor=b;
 }
 return <>{out}{text.slice(cursor)}</>;
}

const pieceText=(a:any):string=>typeof a==='string'?a:a?.br?'':a?.to?(a.label??a.text??''):(a?.text??'');
const paraText=(p:any[]):string=>p.map(pieceText).join('');
// Renders one paragraph of a note with link spans applied. Spans are absolute offsets
// into the note's flattened text (paragraphs joined with "\n", identical to flatten_note
// in tools/gen_note_links.py). A span that does not sit entirely inside plain-text pieces
// is left unlinked so that styles and inner references are never altered.
export function linkedParaNodes(paras:any[][],j:number,spans:NoteSpans|undefined,renderPiece:(p:any)=>React.ReactNode):React.ReactNode|null{
 if(!spans?.length)return null;
 const v=paras[j]; if(!Array.isArray(v))return null;
 // A paragraph that also carries an inner reference keeps the reader's anchored-word wrapping
 // (word, mark and punctuation in one run). Splitting it would break that, so it stays unlinked.
 if(v.some((x:any)=>x&&typeof x==='object'&&x.to))return null;
 const base=paras.slice(0,j).reduce((n,p)=>n+paraText(p).length+1,0);
 const text=paraText(v);
 const local=spans.map(([a,b,t]):[number,number,string]=>[a-base,b-base,t]).filter(([a,b])=>b>a&&a>=0&&b<=text.length);
 if(!local.length)return null;
 const bounds:{p:any,start:number,end:number,isStr:boolean}[]=[];let off=0;
 for(const p of v){const t=pieceText(p);bounds.push({p,start:off,end:off+t.length,isStr:typeof p==='string'});off+=t.length;}
 for(const [a,b] of local)if(!bounds.some(x=>x.isStr&&a>=x.start&&b<=x.end))return null;
 const out:React.ReactNode[]=[];let k=0;
 for(const bd of bounds){
  if(!bd.isStr){out.push(<React.Fragment key={'p'+(k++)}>{renderPiece(bd.p)}</React.Fragment>);continue;}
  const t=bd.p as string,cur={v:bd.start};
  const inside=local.filter(([a,b])=>a>=bd.start&&b<=bd.end).sort((x,y)=>x[0]-y[0]);
  for(const [a,b,target] of inside){
   if(a>cur.v)out.push(t.slice(cur.v-bd.start,a-bd.start));
   out.push(<Link className="chs-link" key={'l'+(k++)} to={target}>{t.slice(a-bd.start,b-bd.start)}</Link>);
   cur.v=b;
  }
  if(cur.v<bd.end)out.push(t.slice(cur.v-bd.start));
 }
 return <>{out}</>;
}
