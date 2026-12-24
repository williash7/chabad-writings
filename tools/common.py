import re
TXT='''()=>{const c=[...document.querySelectorAll('.chs-back')];c.forEach(x=>x.style.display='none');const m=document.querySelector('main')||document.body;let t=m.innerText;const walk=n=>{for(const e of n.querySelectorAll('*'))if(e.shadowRoot){t+='\\n§'+[...e.shadowRoot.children].filter(x=>x.tagName!='STYLE').map(x=>x.innerText||'').join('\\n');walk(e.shadowRoot)}};walk(document);return t.replace(/\\s+/g,' ').trim()}'''
OPEN='''()=>{const f=n=>{n.querySelectorAll('details').forEach(d=>d.open=true);n.querySelectorAll('*').forEach(e=>e.shadowRoot&&f(e.shadowRoot))};f(document)}'''
def settle(g,first=250,op=True,n=80):
    last=None;t=''
    for i in range(n):
        g.wait_for_timeout(first if i==0 else 130)
        if op: g.evaluate(OPEN)
        t=g.evaluate(TXT)
        if t==last and 'טוען' not in t and len(t)>40: return t
        last=t
    return t
def go(g,port,r): g.goto('about:blank'); g.goto(f'http://127.0.0.1:{port}/#{r}'); return settle(g,350)
norm=lambda s:re.sub(r'\s+','',s)
def d1(a,c):
    a,c=re.sub(r'\s+',' ',a),re.sub(r'\s+',' ',c)
    i=next((i for i in range(min(len(a),len(c))) if a[i]!=c[i]),min(len(a),len(c))); return a[max(0,i-40):i+130]+' <> '+c[max(0,i-40):i+130]
