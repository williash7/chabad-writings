import React,{useEffect,useState} from 'react';
import {DisplayNode,displayNode} from './printed-front';
import {position} from './readers';
import {RichNote} from './notes';
const styles:Record<string,React.CSSProperties>={
 'margin: 0.15em 0px;':{margin:'0.15em 0'},'white-space: pre-line;':{whiteSpace:'pre-line'},
 'border-top: 1px solid; margin-top: 0.9em; padding-top: 0.3em;':{borderTop:'1px solid',marginTop:'0.9em',paddingTop:'0.3em'},
 'text-align: center;':{textAlign:'center'}
};
export function LegacyTm({unit,asset}:{unit:string|null;asset:(name:string)=>Promise<any>}){
 const index=position(Number(unit)-1,40)+1;
 const [state,set]=useState<{index:number;value?:any}>(),[mark,setMark]=useState<{key:string;label:string}|null>(null);
 useEffect(()=>{let alive=true;setMark(null);asset('legacy/'+index+'.json').then(value=>{if(alive)set({index,value});}).catch(()=>{if(alive)set({index});});return()=>{alive=false;};},[index]);
 if(state?.index!==index)return <p role="status">טוען את הנוסח הקודם…</p>;
 if(!state.value)return <p role="alert">לא ניתן לטעון את נתוני המהדורה הקודמת.</p>;
 const {body,notes,sections}=state.value;
 const go=(i:number)=>{if(Number.isInteger(i)&&i>=1&&i<=40){window.location.hash='#/tm1-legacy?unit='+i;window.scrollTo(0,0);}};
 const prefix='legacy-';let marker=0;
 return <div key={index} data-legacy-unit={index}>{body.map((n:DisplayNode,i:number)=>displayNode(n,i,'tm1','legacy',(tag,attrs,props,children)=>{
  if(attrs.style&&attrs.style in styles)props.style=styles[attrs.style];
  if(tag==='select'){
   const child=(n:any)=>typeof n==='object'&&n?.props?.value;
   const values=children.map(child);const seed=values[Number(attrs['data-selected-index'])];props.defaultValue=seed;
   props.onChange=(e:React.ChangeEvent<HTMLSelectElement>)=>{const target=e.currentTarget.value;go(sections[target]??Number(target)+1);};
  }
  if(tag==='button'){
   const label=attrs['aria-label'];
   if(attrs.class==='chs-mark'&&label?.startsWith('הערה ')){const key=prefix+(++marker),name=label.slice('הערה '.length);props.id=key;props['aria-expanded']=mark?.key===key;props.onClick=()=>setMark(mark?.key===key?null:{key,label:name});}
   else if(children[0]==='הקודם'||children[0]==='הבא')props.onClick=()=>go(index+(children[0]==='הבא'?1:-1));
  }
  if(tag==='p'&&mark&&children.some((x:any)=>x?.props?.id===mark.key)&&notes[mark.label])return <React.Fragment key={props.key}>{React.createElement(tag,props,...children)}<div className="chs-panel chs-inline-note" role="status" dir="rtl"><p className="chs-panel-h">הערה {mark.label}</p><p className="chs-footnote-text" style={styles['white-space: pre-line;']}><RichNote text={notes[mark.label]}/></p></div></React.Fragment>;
  return undefined;
 }))}</div>;
}
