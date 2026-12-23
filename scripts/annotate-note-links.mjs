// Preserve the r587 note target rules as data offsets, without bringing any unselected book's body into the tree.
import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
const [archive,root,...only]=process.argv.slice(2), dir=path.join(root,'content/books');
const pack=JSON.parse(fs.readFileSync(path.join(archive,'literals.json')));
const targets=JSON.parse(gunzipSync(fs.readFileSync(path.join(archive,'lt-Bj4K4KnT.zip')))).map(r=>r.pid);
const localLT=new Map(process.env.WRITINGS_LOCAL_LT==='1'?fs.readFileSync(path.join(dir,'lt','records.jsonl'),'utf8').split('\n').filter(Boolean).map((l,i)=>[String(JSON.parse(l).pid),i+1]):[]);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const rs=`[א-ת"׳']`, letter='אבגדהוזחטיכלמנסעפצקרשת', numeral=[1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80,90,100,200,300,400];
const oh=['oh1','oh2','oh3','oh4'];const sa=read(path.join(dir,'sa','reader.json')).parts;
const normalized=s=>s.replace(/["'׳״]/g,'');
const number=s=>[...normalized(s).replace(/[ךםןףץ]/g,x=>'כמנפצ'['ךםןףץ'.indexOf(x)])].reduce((n,c)=>n+numeral[letter.indexOf(c)],0);
const ar=(p,i)=>Number.isInteger(i)&&sa[p]?`/sa?part=${sa[p].id}&entry=${i+1}`:null;
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const quote=(keys,books)=>new RegExp(`(?:${books})\\s+(?:פ'\\s*|פרשת\\s+)?(${Object.keys(keys).sort((a,b)=>b.length-a.length).map(esc).join('|')})\\s+(${rs}{1,5}),\\s*([א-ד])(?!${rs})`,'g');
const chapter=(part,m)=>{const n=pack['tanya-refs'][part][number(m[1])];return n?`/tanya/${n}`:null;};
const rules=[
 [new RegExp(`(?:לעיל|לקמן)\\s+(?:או"ח\\s+)?סי'\\s*(${rs}{1,5}?)\\s+(?:ס"|סע'\\s*|סעיף\\s+)(${rs}{1,3})(?![א-ת])`,'g'),m=>{const n=number(m[1]),s=number(m[2]),r=pack['sa-refs'];const p=Object.keys(r).find(k=>r[k][n]);return p===undefined?null:ar(+p,r[p][n][s]);},'oh'],
 [new RegExp(`(?:לעיל|לקמן)\\s+סי'\\s*(${rs}{1,5}?)\\s+קו"א\\s+ס"ק\\s*(${rs}{1,3})(?![א-ת])`,'g'),m=>{const r=pack['ko-refs'][number(m[1])]?.[number(m[2])];return r?ar(...r):null;},'oh'],
 [/(?<!ד"ה |ביאורי |ספר )תניא\s+(?:ליקוטי אמרים\s+)?(?:ח"א\s+)?פ(?:רק\s+|"|')?([א-ת"]{1,4})(?![א-ת])/g,m=>chapter('t1',m)],
 [/(?:תניא\s+)?אגה"ק\s+(?:סי'|סימן)\s*([א-ת"]{1,4})(?![א-ת])/g,m=>chapter('ik',m)],
 [/(?:תניא\s+)?אגה"ת\s+(?:פ"|פרק\s+|פ')\s*([א-ת"]{1,4})(?![א-ת])/g,m=>chapter('it',m)],
 [quote(pack['lt-refs'],'לקו"ת|לקוטי תורה'),m=>{const i=pack['lt-refs'][m[1]]?.[normalized(m[2])+'|'+m[3]];const local=localLT.get(String(targets[i]));return local?`/lt?entry=${local}`:targets[i]?'https://pnimi.org/page/'+targets[i]:null;}],
 [quote(pack['to-refs'],'תו"א|תורה אור'),m=>{const i=pack['to-refs'][m[1]]?.[normalized(m[2])+'|'+m[3]];return i===undefined?null:`/torahor?entry=${i+1}`;}],
];
function matches(s,ctx){const raw=[];for(const [re,to,c] of rules){if(c&&ctx!==c)continue;re.lastIndex=0;for(const m of s.matchAll(re)){const href=to(m);if(href)raw.push([m.index,m.index+m[0].length,href]);}}
 raw.sort((a,b)=>a[0]-b[0]);let after=0;return raw.filter(([a,b])=>{if(a<after)return false;after=b;return true;});}
function book(dir,file,output,ctx){const rows=fs.readFileSync(path.join(dir,file),'utf8').split('\n').filter(Boolean).map(JSON.parse), accents={};let count=0;
 rows.forEach((r,i)=>{const hits={};r.notes?.forEach((n,j)=>{if(typeof n!=='string')return;const got=matches(n,ctx);if(got.length){hits[j]=got;count+=got.length;}});if(Object.keys(hits).length)accents[i]=hits;});
 fs.writeFileSync(path.join(dir,output),JSON.stringify(accents)+'\n');console.log(path.basename(dir),file,count);}
if(!only.length||only.includes('sa'))for(const p of sa)book(path.join(dir,'sa'),p.records,p.records.replace('.jsonl','-note-links.json'),oh.includes(p.id)||/^ko[2-4]?$/.test(p.id)?'oh':'x');
for(const k of (only.length?only.filter(k=>k!=='sa'):['dshalom','lksy12','ornach3']))book(path.join(dir,k),'records.jsonl','note-links.json');
