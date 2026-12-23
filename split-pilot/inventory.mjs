import fs from 'node:fs';
import { parse } from '../app/node_modules/@babel/parser/lib/index.js';
const [baseline,old,output]=process.argv.slice(2);
function scan(file,tsx){
 const src=fs.readFileSync(file,'utf8');const tree=parse(src,{sourceType:'module',plugins:tsx?['jsx','typescript']:[]});
 const paths=new Map();
 function add(k,v){if(typeof k!=='string'||!k.startsWith('/'))return;paths.set(k,(paths.get(k)||0)+1);}
 function walk(n){if(!n||typeof n!=='object')return;if(Array.isArray(n)){for(const x of n)walk(x);return;}
 if(n.type==='JSXOpeningElement'&&n.name.name==='Route')for(const a of n.attributes)if(a.name?.name==='path')add(a.value?.value);
 if(!tsx&&n.type==='ObjectProperty'&&(n.key.name==='path'||n.key.value==='path')&&n.value.type==='StringLiteral')add(n.value.value);
 for(const [k,v] of Object.entries(n))if(k!=='loc'&&k!=='extra')walk(v);}
 walk(tree);return Object.fromEntries([...paths.entries()].sort());
}
const a=scan(baseline,false),b=scan(old,true);const added=Object.keys(a).filter(k=>!(k in b)),oldOnly=Object.keys(b).filter(k=>!(k in a));
const data={method:'Declared literal slash-prefixed route patterns. Counts are not catalog-card counts or proof each route opens.',live:Object.keys(a).length,old:Object.keys(b).length,common:Object.keys(a).filter(k=>k in b).length,added,oldOnly,livePatterns:a,oldPatterns:b};
fs.writeFileSync(output,JSON.stringify(data,null,2)+'\n');console.log(JSON.stringify({live:data.live,old:data.old,common:data.common,added:added.length,oldOnly}));
