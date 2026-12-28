import {PublicHemshechSupplement} from './hemshech-public-supplement';
import {VariantReader} from './variant-reader';
import {ReshimosClassic} from './reshimos-classic';
import {SiddurReader} from './siddur';
import {StandaloneReader} from './standalone-reader';
import {ReferenceIndex,specialIndexes} from './reference-index';
import {YiddishPages} from './yiddish-pages';
import {CapturedPages} from './captured-pages';
import {LegacyLeaf} from './legacy-leaf';
import {LegacyTm} from './tm-legacy';
import {PrintedFront} from './printed-front';
import {ChapterReader, SectionedReader} from './complex';
import {DocumentReader} from './document';
import React,{useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {FileCard,Header,Group,Link,Closing,TextLink} from './kit';
import {AnnotatedReader,Book,Card,PageReader} from './readers';
import {Supplements} from './supplements';
const local=(p:string)=>new URL(p,new URL(import.meta.env.BASE_URL,location.href)).href;
async function json(url:string,init?:RequestInit){const r=await fetch(url,init);if(!r.ok)throw new Error(`${r.status} ${new URL(url).pathname}`);return r.json();}
let versions:Promise<Record<string,string>>|undefined;
function manifest(){return versions??=json(local('asset-versions.json'),{cache:'no-store'}).catch(e=>{versions=undefined;throw e;});}
const stamped=(p:string,m:Record<string,string>)=>local(p)+(m[p]?'?v='+encodeURIComponent(m[p]):'');
const transport=(p:string)=>p.endsWith('.jsonl')?p+'.gz':p;
const hasData=(m:Record<string,string>,p:string)=>!!m[transport(p)];
export async function load(p:string){const key=transport(p),url=stamped(key,await manifest()),lines=p.endsWith('.jsonl');if(!lines&&!p.endsWith('.json.gz'))return json(url);const r=await fetch(url);if(!r.ok||!r.body)throw Error('Missing data '+p);const plain=new Response(r.body.pipeThrough(new DecompressionStream('gzip')));return lines?(await plain.text()).split('\n').filter(Boolean).map(line=>JSON.parse(line)):plain.json();}
export const sharedData=(name:'data'|'tanya'|'verseidx'|'vl')=>load(`shared/${name}.json`);
const general=<>מקורות הטקסט לפי הספר: <TextLink href="https://pnimi.org">ספריית פנימי</TextLink>, <TextLink href="https://chabadlibrary.org/books/3601330001">ספריית חב״ד</TextLink>, סריקות חב״דפדיה ו־<TextLink href="https://hebrewbooks.org/20661">HebrewBooks מס׳ 20661 (ביאורי הזהר)</TextLink>. המקור המדויק מופיע בעמוד הקריאה. מצב ההגהה מצוין בעמוד הקריאה. הטקסטים אינם מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.</>;
const leafFooters:Record<string,string>={
 'orbereishiti?leaf':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'orbereishitiv?leaf':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'orbereishitvi?leaf':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'orester?leaf':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'ordevarimvi/opening':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'ordevarimvi/closing':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'ordevarimvi/facsimiles':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'ordevarimvi/proofread':'לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.',
 'ornach3/facsimiles':'מקור: אור התורה, נביאים וכתובים, כרך ג׳, הצמח צדק, קה״ת, ברוקלין, תשמ״ז (דף זכויות: 1986). צילומי כתבי היד מתוך עותק HebrewBooks שבחב״דפדיה; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.'};
const shemotLeafImprint:Record<string,string>={
 "orshemoti": "מקור: אור התורה, שמות, חלק ראשון, קה״ת, ברוקלין (1960 לפי פרטי הדפוס). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.",
 "orshemotii": "מקור: אור התורה, שמות, חלק שני (בשלח), קה״ת, ברוקלין (1967 לפי פרטי הדפוס). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.",
 "orshemotiii": "מקור: אור התורה, שמות, חלק שלישי (יתרו), קה״ת, ברוקלין (1967 לפי פרטי הדפוס). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.",
 "orshemotiv": "מקור: אור התורה, שמות, חלק רביעי (משפטים), קה״ת, ברוקלין (1967 לפי פרטי הדפוס). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.",
 "orshemotv": "מקור: אור התורה, שמות, חלק חמישי (תרומה, תצוה וזכור), קה״ת, ברוקלין (1968). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.",
 "orshemotvi": "מקור: אור התורה, שמות, חלק ששי (כי תשא, ויקהל ופקודי), קה״ת, ברוקלין (1968). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.",
 "orshemotvii": "מקור: אור התורה, שמות, כרך שביעי (שמות עד ויקהל), קה״ת, ברוקלין (1973). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.",
 "orshemotviii": "מקור: אור התורה, שמות, כרך שמיני, קה״ת, ברוקלין (1983). הטקסט אינו מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן."
};
const normalization=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[׳״'\"]/g,'').replace(/[ךםןףץ]/g,c=>({'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'}[c]!)).toLowerCase().match(/[א-תa-z0-9]{2,}/g)??[];
type SearchIndex={pageChunkSize:number;postingsBounds:Record<string,string[]>};
function postingAsset(term:string,meta:SearchIndex){
 const letter=term.charCodeAt(0).toString(16),ends=meta.postingsBounds[letter];if(!ends)return null;
 let lo=0,hi=ends.length;
 while(lo<hi){const mid=(lo+hi)>>>1;if(ends[mid]<term)lo=mid+1;else hi=mid;}
 return lo<ends.length?`search/postings/${letter}-${lo}.json.gz`:null;
}
function Search(){const [q,setQ]=useState(''),[items,setItems]=useState<string[][]>([]),[state,setState]=useState('');const use=useLocation();
 useEffect(()=>{setItems([]);setState('');},[use.pathname]);
 async function find(e:React.FormEvent){e.preventDefault();const tokens=[...new Set(normalization(q))];setItems([]);if(!tokens.length){setState('הזינו מילה לחיפוש.');return;}setState('מחפש…');
  try{
   const meta:SearchIndex=await load('search/index.json'),assets=tokens.map(term=>postingAsset(term,meta)),pending=new Map<string,Promise<Record<string,number[]>>>();
   for(const asset of assets)if(asset&&!pending.has(asset))pending.set(asset,load(asset));
   const lists=await Promise.all(assets.map(async (asset,i)=>{const data=asset?await pending.get(asset):undefined;return data&&Object.hasOwn(data,tokens[i])?data[tokens[i]]:[];}));
   const other=lists.slice(1).map(list=>new Set(list));
   const hits=lists[0].filter(id=>other.every(ids=>ids.has(id))),top=hits.slice(0,60),chunk=(i:number)=>Math.floor(i/meta.pageChunkSize);
   const blocks=await Promise.all([...new Set(top.map(chunk))].map(async n=>[n,await load(`search/pages/${n}.json`)] as const)),byChunk=new Map(blocks);
   const rows=top.map(i=>byChunk.get(chunk(i))[i%meta.pageChunkSize]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]),'he')||String(a[1]).localeCompare(String(b[1]),'he'));setItems(rows);setState(hits.length?`${new Intl.NumberFormat('he').format(hits.length)} תוצאות${hits.length>60?(', מוצגות 60 ראשונות:'):''}`:'לא נמצאו תוצאות.');
  }catch{setState('לא ניתן לטעון את מפתח החיפוש.');}}
 return <Group heading label="חיפוש בכל המאגר"><form onSubmit={find}><label className="chs-search"><span>חיפוש בטקסט של כל הספרים</span><input value={q} onChange={e=>setQ(e.target.value)} type="search" placeholder="מילה או כמה מילים, למשל: מאלמים אלומים"/></label><p><button type="submit" className="file-button is-compact">חיפוש</button></p></form><p role="status">{state}</p>{!!items.length&&<div className="chs-books">{items.map(([n,p,u],i)=><Link key={i} className="chs-book" to={u}><span><strong className="file-hover-underline">{n}</strong><small>{p}</small></span><span aria-hidden>‹</span></Link>)}</div>}</Group>;
}
function Catalog({cards}:{cards:Card[]}){
 const [query,setQuery]=useState('');
 const normalizeTitle=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0591-\u05c7׳״'"’]/g,'').replace(/ליקוט/g,'לקוט');
 const term=normalizeTitle(query.trim()),visible=term?cards.filter(c=>normalizeTitle(c.name+' '+c.author).includes(term)):cards;
 return <><Header title="מאגר כתבי חסידות חב״ד" intro="בחרו ספר והתחילו לקרוא."/><p>{cards.every(c=>c.available)?`כל ${cards.length} הספרים בקטלוג נפתחים כאן.`:`${cards.filter(c=>c.available).length} מתוך ${cards.length} הספרים נפתחים כאן.`}</p>
 <label className="chs-search"><span>חיפוש ספר</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="שם הספר או האדמו״ר"/></label>
 <Search/>{!visible.length&&<p role="status">לא נמצאו ספרים שמתאימים לחיפוש.</p>}
 {[...new Set(visible.map(c=>c.author))].map(author=><Group key={author} heading label={author}><div className="chs-books">{visible.filter(c=>c.author===author).map(c=>{const inner=<><span><strong className="file-hover-underline">{c.name}</strong><small>{c.countLabel}</small></span><span aria-hidden>‹</span></>;return c.available?<Link key={c.href} className="chs-book" to={c.href.slice(1)}>{inner}</Link>:<a key={c.href} className="chs-book" href={'https://williash7.github.io/chabad-writings/'+c.href}>{inner}</a>;})}</div></Group>)}
 <nav className="file-nav" aria-label="מפתחות ומקורות"><Link to="/verses">מפתח פסוקים</Link><Link to="/sections">מפתח סעיפים</Link><Link to="/arch">על המאגר והמקורות</Link></nav></>;
}
function OpenBook({card}:{card:Card}){const [book,setBook]=useState<Book>(),[files,setFiles]=useState<Record<string,string>>({}),[err,setErr]=useState(false);const loc=useLocation();
 const params=new URLSearchParams(loc.search),leaf=params.get('front')??(card.id==='tm52'&&['1','2','viii'].includes(params.get('page')||'')?params.get('page'):null);
 const legacy=loc.pathname==='/tm1-legacy',frontOnly=!!leaf||legacy,yiddishId=card.id==='read'?loc.pathname.split('/')[2]??'':null;const [yiddishTanya,setYiddishTanya]=useState<any[]>([]);useEffect(()=>{if(yiddishId!==null)sharedData('tanya').then(setYiddishTanya).catch(()=>{});},[card.id]);
 const localPath=(n:string)=>`books/${card.id}/${n}`;
 useEffect(()=>{const folder=`books/${card.id}/`;let alive=true;Promise.all([manifest(),load(folder+'reader.json')]).then(async ([m,reader])=>{const textLoaded=!(frontOnly&&(reader.front||legacy)),wanted=textLoaded&&reader.kind!=='variants'?['records.jsonl','supplements.jsonl','document.json','unit-meta.json']:[];const [records,supplements,document,unitMeta]=await Promise.all(wanted.map(f=>hasData(m,folder+f)?load(folder+f):[]));if(alive){setFiles(m);setBook({id:card.id,records,reader,supplements,document,textLoaded,unitMeta});}}).catch(()=>{if(alive)setErr(true);});return()=>{alive=false;};},[card.id,frontOnly]);useEffect(()=>{window.scrollTo(0,0);},[loc.pathname,loc.search]);
 return <><nav className="chs-back"><Link to="/">חזרה לספרייה →</Link></nav>{!legacy&&book?.reader.kind!=='document'&&book?.reader.kind!=='standalone'&&!book?.reader.wrapper&&<Header title={loc.pathname.endsWith('/facsimiles')?'פקסימיליות · '+card.name:book?.reader.title||card.name}/>}{err?<p role="alert">לא ניתן לטעון את נתוני הספר. נסו לרענן את הדף.</p>:!book||(!frontOnly&&!book.textLoaded)?<p role="status">טוען את הטקסט…</p>:legacy?<LegacyTm unit={params.get('unit')} asset={n=>load(localPath(n))}/>:book.reader.front&&leaf?<PrintedFront id={book.id} leaf={leaf} asset={n=>load(localPath(n))}/>:book.reader.kind==='annotated'?<AnnotatedReader book={book} loadNoteLinks={files[localPath('note-links.json')]?()=>load(localPath('note-links.json')):undefined}/>:book.reader.kind==='supplements'?<Supplements book={book} card={card} asset={p=>stamped(p,files)}/>:book.reader.kind==='chapters'?<ChapterReader book={book} asset={n=>load(localPath(n))}/>:book.reader.kind==='sectioned'?<SectionedReader book={book} asset={n=>load(localPath(n))} hasAsset={n=>hasData(files,localPath(n))}/>:book.reader.kind==='yiddish-pages'?<YiddishPages key={yiddishId} id={yiddishId??''} rows={book.records} tanya={yiddishTanya} localLeaves={card.id==='read'?card.localLeaves:undefined}/>:book.reader.kind==='captured-pages'?<CapturedPages book={book} media={n=>stamped(localPath('leaf-media/'+n),files)}/>:book.reader.kind==='variants'?<VariantReader book={book} asset={n=>load(localPath(n))}/>:book.reader.kind==='reshimos-classic'?<ReshimosClassic book={book} loadNoteLinks={files[localPath('note-links.json')]?()=>load(localPath('note-links.json')):undefined}/>:book.reader.kind==='siddur'?<SiddurReader book={book}/>:book.reader.kind==='standalone'?<StandaloneReader book={book}/>:book.reader.kind==='document'?<DocumentReader book={book}/>:<PageReader book={book} card={card} loadNoteLinks={files[localPath('note-links.json')]?()=>load(localPath('note-links.json')):undefined}/>}</>;
}
export function App(){const [cards,setCards]=useState<Card[]>(),[err,setErr]=useState(false);const loc=useLocation();useEffect(()=>{load('catalog.json').then(setCards).catch(()=>setErr(true));},[]);const [,route,leaf,...tail]=loc.pathname.split('/'),id=route==='tm1-legacy'?'tm1':route; const card=cards?.find(c=>c.id===id&&c.available),bookendImprint=!tail.length&&(leaf==='opening'||leaf==='bookends')&&card?.localLeaves?.includes(leaf)?shemotLeafImprint[id]:undefined,leafFooter=!tail.length&&leaf?leafFooters[id+'/'+leaf]:undefined,q=new URLSearchParams(loc.search),known=Object.entries(card?.queryLeaves??{}),request=known.filter(([key])=>q.has(key)),match=!leaf&&!q.has('scan')&&!q.has('pid')&&request.length===1&&q.getAll(request[0][0]).length===1&&request[0][1].includes(q.get(request[0][0])??'')?request[0][0]:null;const leafQueryFooter=match?leafFooters[id+'?'+match]:undefined;return <FileCard lang="he" dir="rtl">{err?<p role="alert">לא ניתן לטעון את הקטלוג.</p>:!cards?<p role="status">טוען את הקטלוג…</p>:card?(id==='hemshech5672iii'&&leaf==='addition-5752'?<PublicHemshechSupplement page={tail.length?tail.length===1&&['280','281'].includes(tail[0])?tail[0]:'':null} load={load}/>:match?<LegacyLeaf key={id+'?'+match} book={id} leaf={match} queryLeaf load={load} manifest={manifest} media={stamped}/>:leaf&&!tail.length&&card.localLeaves?.includes(leaf)?<LegacyLeaf key={id+'/'+leaf} book={id} leaf={leaf} load={load} manifest={manifest} media={stamped}/>:<OpenBook key={id} card={card}/>):!leaf&&specialIndexes.includes(id)?<ReferenceIndex key={id} kind={id} load={load}/>:id?<><Link to="/">חזרה לספרייה</Link><p>הנתיב לא הוסב למבנה החדש. <a href={'https://williash7.github.io/chabad-writings/#'+loc.pathname+loc.search}>פתיחה באתר החי</a></p></>:<Catalog cards={cards}/>}<Closing>{id==='tm52'&&!leaf?<>מקורות כרך נ״ב: <TextLink href="https://drive.google.com/file/d/1yREVkcbzDb1aYwznq98mZOFiubLmD1Fc/view">סריקת הדפוס</TextLink>; <TextLink href="https://www.chabadlibrary.org/books/11200010293">ספריית חב״ד, מקור להשוואת הנוסח</TextLink>. נוסח לא מוגה.</>:bookendImprint??leafFooter??leafQueryFooter??general}</Closing></FileCard>;}
