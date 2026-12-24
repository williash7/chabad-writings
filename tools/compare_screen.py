from playwright.sync_api import sync_playwright
import re,difflib
U={'L':'http://127.0.0.1:8098/','P':'http://127.0.0.1:8099/'}
N=lambda s:re.findall(r'[א-ת0-9"\'׳״]+',s)
R=['/lksy12','/ornach3?scan=60','/ornach3?leaf=4','/ornach3?catalog=280','/tm3','/tanya/1','/tanya/32','/tanya','/sa','/sa/oh1','/torahor','/dshalom','/reshimos2004v4','/reshimos2004v4?page=100']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg={k:b.new_page(viewport={'width':390,'height':844}) for k in 'LP'}; er=[]
    for k in pg: pg[k].on('pageerror',lambda e,k=k:er.append((k,str(e)[:150]))); pg[k].set_default_timeout(20000)
    def go(k,r):
        pg[k].goto('about:blank'); pg[k].goto(U[k]+'#'+r)
        last=''
        for i in range(24):
            pg[k].wait_for_timeout(500); t=pg[k].inner_text('body')
            if t==last and 'טוען' not in t: break
            last=t
        return t
    for r in R:
        t={k:go(k,r) for k in 'LP'}; bt={k:pg[k].locator('button').count() for k in t}; ln={k:pg[k].eval_on_selector_all('a','e=>e.map(x=>x.getAttribute("href")).filter(x=>x)') for k in t}
        A,B=N(t['L']),N(t['P']); sm=difflib.SequenceMatcher(None,A,B,autojunk=False) if len(A)<9000 else None
        print(r,'words',len(A),len(B),'ratio',round(sm.ratio(),3) if sm else '-', 'buttons',bt,'links',{k:len(v) for k,v in ln.items()}, 'overflow',pg['P'].evaluate('document.documentElement.scrollWidth>innerWidth'))
        if sm:
            d=[(' '.join(A[i:j])[:110],' '.join(B[x:y])[:110]) for g,i,j,x,y in sm.get_opcodes() if g!='equal']; print('   DIFF',d[:6])
        print('   links only live',[x[:90] for x in ln['L'] if x not in ln['P']][:4],'only new',[x[:90] for x in ln['P'] if x not in ln['L']][:3])
        nm=re.sub('[^a-z0-9]','_',r)
        for k in t: pg[k].screenshot(path=f'/tmp/shots/{nm}_{k}.png')
    print(er)
    b.close()
