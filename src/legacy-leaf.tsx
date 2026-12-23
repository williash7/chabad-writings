import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Link} from './kit';

export type NodeData=string|[string,Record<string,string>,NodeData[]];
type Leaf={key:string,title:string,heading:string,text:string,tree:NodeData[],css:string,globalFooter?:NodeData};
const tags=new Set('abbr a article aside b bdi bdo br button caption col colgroup dd details div dl dt em figcaption figure footer h1 h2 h3 h4 h5 header hr i img label li nav ol p section select option small span strong sub summary sup table tbody td th thead tr u ul'.split(' '));
const attrs=new Set('alt aria-controls aria-current aria-describedby aria-expanded aria-hidden aria-label class colspan disabled height hidden href id lang loading open rel role rowspan scope src style tabindex target title type width dir value'.split(' '));
export const unsafeCss=/url\s*\(|@import|expression\s*\(|\\|<!--|<\/style/i;
export const trustedMedia=/@leaf-media\/([a-f0-9]{64}\.png)/g;
export const safeStyle=(v:string)=>!unsafeCss.test(v.replace(/url\(["']?@leaf-media\/[a-f0-9]{64}\.png["']?\)/ig,''));
export function element(part:NodeData,asset:(p:string)=>string):Node{
 if(typeof part==='string')return document.createTextNode(part);
 const [tag,properties,children]=part;if(!tags.has(tag))throw Error('Unsupported leaf element');
 const el=document.createElement(tag);
 for(const [name,val] of Object.entries(properties)){
  if(!attrs.has(name)&&!/^data-[a-z0-9-]+$/.test(name))continue;
  if(name==='href'&&(tag!=='a'||!(/^(?:#\/|https:\/\/|#yahel-[A-Za-z0-9*_-]+$)/.test(val))||/[\r\n\t]/.test(val)))continue;
  if(name==='src'){
   if(tag!=='img'||!/^@leaf-media\/[a-f0-9]{64}\.png$/.test(val))continue;
   el.setAttribute('src',asset(val.slice('@leaf-media/'.length)));continue;
  }
  if(name==='style'){
   if(safeStyle(val))
    el.setAttribute(name,val.replace(trustedMedia,(_,p)=>asset(p)));
   continue;
  }
  el.setAttribute(name,val);
 }
 if(tag==='a'&&el.getAttribute('target')==='_blank')el.setAttribute('rel','noopener noreferrer');
 if(tag==='a'&&/^#yahel-[A-Za-z0-9*_-]+$/.test(el.getAttribute('href')??''))el.addEventListener('click',e=>{if(!(e instanceof MouseEvent)||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();const a=document.getElementById(el.getAttribute('href')!.slice(1));a?.focus({preventScroll:true});a?.scrollIntoView({block:'center'});});
 if(tag==='button'){
  el.setAttribute('type','button');
  const aria=el.getAttribute('aria-label')??'',match=/^(להערה|חזרה מהערה) ([0-9]+\*?)$/.exec(aria);
  const cl=el.className,control=el.getAttribute('aria-controls')??'',controlled=/^(b[146]|nach-i{1,2}|est)-note(?:-\d+)?$/.exec(control),mark=/^(ot[237])-marker-(\d+)$/.exec(el.id),back=/^חזרה (?:להפניה להערה|לסימן הערה) (\d+)$/.exec(aria),ret=/^(b[146]|nach-i{1,2})-return$/.exec(cl);
  const dest=controlled?control:mark?`${mark[1]}-note-${mark[2]}`:back&&/^ot[237]-note-link$/.test(cl)?`${cl.slice(0,3)}-marker-${back[1]}`:back&&cl==='file-button is-compact'?`ot7-marker-${back[1]}`:cl==='est-return'?'est-mark':ret&&match?`${ret[1]}-mark-${match[2]}`:match?`preface-${match[1]==='להערה'?'note':'marker'}-${match[2]}`:el.id==='bam-notes-v-marker'?'bam-notes-v-foot':aria==='חזרה מההערה הכללית'?'bam-notes-v-marker':null;
  if(dest)el.addEventListener('click',()=>{const target=document.getElementById(dest);const prefix=/^(b[146]|nach-i{1,2}|ot[237])-(?:note|mark)/.exec(dest)?.[1];if(prefix){const f=`data-${prefix}-focus`;document.querySelector(`[${f}]`)?.removeAttribute(f);if(dest.includes('-note-'))target?.setAttribute(f,prefix.startsWith('ot')?'true':'');}target?.focus({preventScroll:true});target?.scrollIntoView({block:prefix?.startsWith('ot')&&dest.includes('-note-')?'center':prefix?'nearest':'center'});});
 }
 el.append(...children.map(c=>element(c,asset)));
 if(el instanceof HTMLSelectElement){el.value=el.dataset.selectedValue??el.value;const q=el.dataset.jumpParam;if(q&&/^(rear|leaf|page)$/.test(q))el.addEventListener('change',()=>{if(/^[A-Za-z0-9-]+$/.test(el.value))location.hash=location.hash.split('?')[0]+'?'+q+'='+encodeURIComponent(el.value);});}
 return el;
}
export function LegacyLeaf({book,leaf,queryLeaf=false,load,manifest,media}:{book:string,leaf:string,queryLeaf?:boolean,load:(p:string)=>Promise<any>,manifest:()=>Promise<Record<string,string>>,media:(p:string,v:Record<string,string>)=>string}){
 const {search}=useLocation(),root=useRef<HTMLDivElement>(null), [state,setState]=useState<{rows:Leaf[],versions:Record<string,string>}>(),[err,setErr]=useState(false);
 useEffect(()=>{let alive=true;Promise.all([load(`books/${book}/${queryLeaf?'query-leaves':'leaves'}/${leaf}.jsonl`),manifest()]).then(([rows,versions])=>{if(alive)setState({rows,versions});}).catch(()=>{if(alive)setErr(true);});return()=>{alive=false;};},[book,leaf,queryLeaf,load,manifest]);
 const qs=new URLSearchParams(search).getAll(queryLeaf?leaf:'page'),page=state?.rows.find(r=>qs.length===1&&r.key===qs[0])??state?.rows[0];
 useLayoutEffect(()=>{
  if(!page||!root.current||!state)return;
  try{
   const nodes=page.tree.map(n=>element(n,name=>media(`books/${book}/leaf-media/${name}`,state.versions)));
   if(page.css&&safeStyle(page.css)){const style=document.createElement('style');const css=page.css.replace(trustedMedia,(_,name)=>media(`books/${book}/leaf-media/${name}`,state.versions));style.textContent=`@scope ([data-legacy-leaf]) { ${css} }`;nodes.unshift(style);}
   if(page.globalFooter){const footer=element(page.globalFooter,()=>'' ) as HTMLElement;footer.setAttribute('data-local-footer','');nodes.push(footer);}
   root.current.replaceChildren(...nodes);window.scrollTo(0,0);
  }catch{setErr(true);}
 },[page,book,media,state]);
 return <><nav className="chs-back"><Link to="/">חזרה לספרייה →</Link></nav>{err?<p role="alert">לא ניתן לטעון את דפי הספר.</p>:!page?<p role="status">טוען את הטקסט…</p>:<div ref={root} data-legacy-leaf={leaf} data-leaf-page={page.key}/>}</>;
}
