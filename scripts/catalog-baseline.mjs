// Discover r587 readers and data associations without evaluating any bundle code.
import fs from 'node:fs';
import {parse} from '@babel/parser';
const [source,output]=process.argv.slice(2), src=fs.readFileSync(source,'utf8');
const ast=parse(src,{sourceType:'module'}); const rows={},routes={}, zip=/^[0-9A-Za-z._-]+\.zip$/;
const value=x=>x?.name??x?.value;
const props=n=>Object.fromEntries((n?.properties??[]).filter(p=>p.type==='ObjectProperty'&&!p.computed).map(p=>[value(p.key),p.value]));
function walk(n,f){if(!n||typeof n!=='object')return;if(Array.isArray(n)){for(const v of n)walk(v,f);return;}f(n);for(const [k,v] of Object.entries(n))if(k!=='loc'&&k!=='extra')walk(v,f);}
const assets=n=>{const a=new Set();walk(n,x=>{if(x.type==='StringLiteral'&&zip.test(x.value.replace(/^\.\//,'')))a.add(x.value.replace(/^\.\//,''));});return [...a];};
walk(ast,n=>{
 if(n.type==='VariableDeclarator'&&n.id.name==='Ws'&&n.init?.type==='ObjectExpression')for(const [k,o] of Object.entries(props(n.init))){const q=props(o);rows[k]={title:value(q.title),load:assets(q.load),citations:assets(q.loadC)};}
 if(n.type==='ObjectExpression'){const p=props(n);if(p.path?.type==='StringLiteral'&&p.path.value.startsWith('/')){const node=p.element,v=node?.arguments?.[0],id=props(node?.arguments?.[1]).id;routes[p.path.value]={component:value(v)??node?.type??null,id:id?.type==='StringLiteral'?id.value:null};}}
});
if(Object.keys(routes).length!==342)throw Error('Unexpected route count '+Object.keys(routes).length);
fs.writeFileSync(output,JSON.stringify({routes,rows},null,2)+'\n');
const counts={};for(const o of Object.values(routes))counts[o.component]=(counts[o.component]??0)+1;console.log(Object.keys(rows).length,'data declarations',Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,20));
