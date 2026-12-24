import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Link} from './kit';
import {readerFragment} from './standalone-reader';

const book='hemshech5672iii';
const notesAsset=`books/${book}/public-addition-5752.jsonl`;
type PublicLeaf={page:string;markup:string;footer:string;controls:string[]};

// Only the two already published leaves are stored here, exactly as the public site renders them.
// An address under this supplement that holds no published leaf shows the same empty frame the live site shows.
export function PublicHemshechSupplement({page,load}:{page:string|null,load:(p:string)=>Promise<PublicLeaf[]>}){
 const [rows,setRows]=useState<PublicLeaf[]>(),[error,setError]=useState(false),root=useRef<HTMLDivElement>(null);
 const row=page?rows?.find(r=>r.page===page):undefined,emptyFrame=page!==null&&!!rows&&!row;
 useEffect(()=>{if(page===null)return;let active=true;load(notesAsset).then(r=>{if(active)setRows(r);}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[load,page]);
 useLayoutEffect(()=>{
  const host=root.current;if(!host||page===null||!rows)return;
  const footerSource=(row??rows[0])?.footer;
  const footer=footerSource?readerFragment(footerSource).querySelector('footer'):null;
  if(!footer){setError(true);return;}
  if(!row){footer.setAttribute('data-local-footer','');host.replaceChildren(footer);window.scrollTo(0,0);return;}
  const shell=readerFragment(row.markup,true),article=shell.querySelector('article.ayin-5752');
  if(!article){setError(true);return;}
  const buttons=Array.from(article.querySelectorAll('button'));
  if(buttons.length!==row.controls.length){setError(true);return;}
  buttons.forEach((button,i)=>{
   const id=row.controls[i];if(!new RegExp('^ayin-'+row.page+'-[12]-(?:note|ref)$').test(id))return;
   const target=article.querySelector<HTMLElement>('#'+id);
   button.addEventListener('click',()=>{target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});});
  });
  footer.setAttribute('data-local-footer','');host.replaceChildren(article,footer);window.scrollTo(0,0);
 },[row,rows,page]);
 return <><nav className="chs-back" aria-label="חזרה לספרייה"><Link to="/">חזרה לספרייה →</Link></nav>{error?
  <p role="alert">לא ניתן לטעון את דף ההוספה.</p>:page!==null?<div style={{display:'contents'}} ref={root}/>:null}</>;
}
