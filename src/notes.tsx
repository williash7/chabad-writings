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
