// בדיקת חוזה האופסטים לספרים מסוג annotated (הערות כאובייקטים).
// שימוש: node tools/check_annotated_offsets.mjs <records.jsonl> <note-links.json>
// בודק שכל קישור נופל על טקסט קיים בהערה, שהטקסט הזה עברי, ושהוא יושב בפסקה
// שכל קטעיה מחרוזות (אחרת המסך לא יצייר אותו).
import fs from 'node:fs';
const [recordsPath,linksPath]=process.argv.slice(2);
const rows=fs.readFileSync(recordsPath,'utf8').split('\n').filter(Boolean).map(JSON.parse);
const links=JSON.parse(fs.readFileSync(linksPath,'utf8'));
const piece=a=>typeof a==='string'?a:a?.br?'':a?.to?(a.label??a.text??''):(a?.text??'');
const paraText=v=>v.flat(Infinity).map(piece).join('');
const noteText=n=>(n.paragraphs||[]).map(paraText).join('\n');
let total=0,plain=0,other=0,noHebrew=0,overlap=0;
for(const [ri,notes] of Object.entries(links)){
 for(const [ni,spans] of Object.entries(notes)){
  const n=rows[+ri].notes[+ni], flat=noteText(n);
  let last=-1;
  for(const [a,b] of spans){
   total++;
   if(a<last)overlap++; last=b;
   const frag=flat.slice(a,b);
   if(!/[\u0590-\u05EA]/.test(frag))noHebrew++;
   let off=0,para=null;
   for(const v of (n.paragraphs||[])){const len=paraText(v).length;if(a>=off&&b<=off+len){para=v;break;}off+=len+1;}
   if(para&&para.every(x=>typeof x==='string'))plain++;else other++;
  }
 }
}
console.log(JSON.stringify({records:Object.keys(links).length,links:total,plainParagraphs:plain,otherParagraphs:other,noHebrew,overlaps:overlap}));
process.exit(other===0&&noHebrew===0&&overlap===0?0:1);
