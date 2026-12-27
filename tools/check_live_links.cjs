// מה החוק החי (linkify) מקשר בכל ההערות שאין להן קישורים מחושבים, לפי סוג ולפי ספר, עם דוגמאות.
// מתוך תיקיית הבנייה: npx esbuild src/refs.tsx --bundle --platform=node --format=cjs --outfile=<תיקייה>/refs.cjs
// ואז, כשהקובץ הזה באותה תיקייה: node check_live_links.cjs <תיקיית הבנייה>
const fs=require('fs');const {linkify}=require('./refs.cjs');const B=process.argv[2]+'/content/books/';
const all={};const ex={};let tot=0;const recs={};
const len=b=>{if(!(b in recs)){try{recs[b]=fs.readFileSync(B+b+'/records.jsonl','utf8').split('\n').filter(x=>x.trim()).length}catch{recs[b]=null}}return recs[b]};
for(const b of fs.readdirSync(B)){const d=B+b+'/';if(!fs.existsSync(d+'records.jsonl'))continue;
 let L={};try{L=JSON.parse(fs.readFileSync(d+'note-links.json'))}catch{}
 fs.readFileSync(d+'records.jsonl','utf8').split('\n').filter(x=>x.trim()).forEach((l,i)=>{const r=JSON.parse(l);let ns=r.notes;if(!ns)return;
  const arr=Array.isArray(ns)?ns.map((x,j)=>[j,x]):Object.entries(ns);
  for(const [j,n0] of arr){const n=typeof n0==='string'?n0:(n0&&(n0.text||n0.t||n0.n));if(typeof n!=='string'){all[b+' NONSTR']=(all[b+' NONSTR']||0)+1;continue}
   if(L[i]?.[j]?.length)continue;
   for(const x of linkify(n)){if(typeof x==='string')continue;const to=x.props.to||'button';const rule=to.startsWith('/tanya')?'tanya':to==='/lt'||to==='/torahor'?to+' (nav)':to.includes('?')?'sahm-page':'sahm-bookonly';
    const m=to.match(/^\/([^?\/]+)\?entry=(\d+)/);let bad='';if(m&&(len(m[1])===null||+m[2]>len(m[1])))bad=' BAD';
    const k=rule+bad;(all[k]??={})[b]=(all[k][b]||0)+1;tot++;const cap=x.props.children;const p=n.indexOf(cap);(ex[k]??=[]).push([b,i+1,j,n.slice(Math.max(0,p-25),p+cap.length+20).replace(/\n/g,' '),'=>',to].join(' | '))}}})}
console.log(tot);for(const k in all)if(typeof all[k]==='object')console.log(k,Object.values(all[k]).reduce((a,b)=>a+b,0),JSON.stringify(all[k]));else console.log(k,all[k]);
for(const k in ex){console.log('##',k);const a=ex[k];for(let q=0;q<a.length;q+=Math.max(1,Math.ceil(a.length/14)))console.log(a[q])}
