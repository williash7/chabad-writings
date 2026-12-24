import React from 'react';
import {Callout,TextLink} from './kit';
import sourceNotices from './lksy-source-notices.json';

// Reader chrome from the public r587 view. Page text and links stay in the source records.
type Notice={segments:string[];callout:string|null};
const profiles:Record<string,Record<string,Notice>>=sourceNotices;
const pnimiCallout='טקסט פנימי ללא הגהה מול הדפוס. יחידה היא עמוד או חלק עמוד כפי שפנימי מחלק.';
const bzCallout='OCR לא מוגה מסריקת HebrewBooks. בדקו את הסריקה אם מילה אינה ברורה.';
export function lksyNotice(id:string,row:any):Notice|undefined{
 const sig=[row.sourceName??'',row.proofStatus??'',row.sourceLinks?.length??0].join('|');
 return profiles[id]?.[id==='lksy9'&&row.pg?.startsWith('דף ')?sig+'|opening':sig];
}
export function ReadingSource({id,row,children}:{id:string;row:any;children:React.ReactNode}){
 if(id==='bz')return <p className="kit-p" data-source>מקור: <TextLink href="https://hebrewbooks.org/20661">סריקת HebrewBooks מס׳ 20661</TextLink>, עמוד {row.n}. OCR לא מוגה, איכות נמוכה. לפי קטלוג HebrewBooks: ניו יורק, תשט״ז.</p>;
 const notice=lksyNotice(id,row);if(!notice)return <>{children}</>;
 const {segments}=notice;const text=(j:number)=>segments[j]?.replaceAll('{printed}',String(row.printed??''));
 return <p className="kit-p" data-source data-source-name={row.sourceName}>{text(0)}{row.sourceLinks.map(([label,href]:[string,string],j:number)=><React.Fragment key={j}><TextLink href={href}>{label}</TextLink>{text(j+1)}</React.Fragment>)}</p>;
}
const pnimiUnreviewed=new Set(['imrei','torahor','piskei','shut','dshalom','igrottz','dmz','orhatorah','maem','lt','maamtz','igrot','ora','chakira','torathaim']);
export function ReadingProof({id,row}:{id:string;row:any}){
 const msg=id==='bz'?bzCallout:pnimiUnreviewed.has(id)?pnimiCallout:lksyNotice(id,row)?.callout;
 return msg?<Callout title="טקסט לא מוגה">{msg}</Callout>:null;
}
