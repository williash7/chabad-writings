# השוואת כל הטקסט וההערות של כרך מספריית ליובאוויטש למקור, מילה במילה, לפי pid: python3 check_source_text.py <תיקיית הבנייה> <ספרים...>
# הטקסט מהמקור נשמר בתיקייה src. כותרת היחידה מופיעה תמיד כהבדל, וזה תקין. הבדל אחר, או הבדל ב־notes, הוא טקסט חסר.
import json,re,html,os,subprocess,sys,time,difflib,collections
B=sys.argv[1]+'/content/books/'; os.makedirs('src',exist_ok=True)
def get(i):
    f=f'src/{i}.json'
    if not os.path.exists(f) or os.path.getsize(f)<50: subprocess.run(['curl','-sS','--compressed','-m','60','-o',f,f'https://www.chabadlibrary.org/books/api/main?path={i}']); time.sleep(.4)
    return json.load(open(f))['content']
def clean(h):
    h=re.sub(r'<!--.*?-->','',h,flags=re.S); h=re.sub(r'<h2.*?</h2>',' ',h,flags=re.S); h=re.sub(r'</(p|h\d|div)>|<br[^>]*>','\n',h); return html.unescape(re.sub(r'<[^>]+>','',h))
W=lambda s:re.findall(r'[א-ת]+',re.sub(r'["\'״׳]','',s))
for b in sys.argv[2:]:
    R=[json.loads(l) for l in open(B+b+'/records.jsonl')]; U=collections.OrderedDict()
    for r in R: U.setdefault(r['pid'],[]).append(r)
    c0=get(next(iter(U))); par=c0['tree'][-2]; P=get(par['id']); 
    k=P.get('data'); kids=[]
    def walk(x):
        if isinstance(x,dict):
            if 'id' in x and 'heading' in x: kids.append((x['id'],x['heading']))
            for v in x.values(): walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    walk({k:v for k,v in P.items() if k!='tree'})
    ks=[i for i,_ in kids]; print('##',b,par,'children in source',len(ks),'units',len(U)); print('  not in book:',[(i,h) for i,h in kids if str(i) not in U][:20])
    D=collections.Counter(); ex=[]; nd=[]
    for pid,rs in U.items():
        d=get(pid)['data']; d=d if isinstance(d,dict) else d[0]
        a=W(clean(d.get('text') or '')); mine=W(re.sub(r'⟦[^⟧]*⟧','',' '.join(' '.join(r['paras']) for r in rs)))
        # footnote refs like [1] have no Hebrew
        for t,(x,y,lab) in (('body',(a,mine,ex)),('notes',(W(clean(d.get('haoros') or '')),W(' '.join(' '.join(r['notes']) for r in rs)),nd))):
            D[t+' src']+=len(x); D[t+' book']+=len(y)
            for g,i,j,k_,l in difflib.SequenceMatcher(None,x,y,autojunk=False).get_opcodes() if x!=y else []:
                if g!='equal':
                    if ''.join(x[i:j])==''.join(y[k_:l]): D[t+' spacing']+=1; continue
                    D[t+' diff']+=1; lab.append((pid,rs[0]['pg'],'SRC:'+' '.join(x[i:j])[:90],'BOOK:'+' '.join(y[k_:l])[:90],' '.join(x[max(0,i-3):i])))
    print(dict(D)); [print('  body',e) for e in ex[:45]]; [print('  notes',e) for e in nd[:15]]
