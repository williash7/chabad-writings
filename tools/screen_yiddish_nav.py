import json,sys; sys.path.insert(0,__import__('os').path.dirname(__file__)); from common import *
from playwright.sync_api import sync_playwright
ids=[json.loads(x)['id'] for x in open('g1/content/books/read/records.jsonl')][int(sys.argv[1])::3]
s=0
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); h=b.new_page(viewport={'width':390,'height':844})
    for i in ids:
        n=go(g,8101,'/read/'+i); c=g.locator('nav[aria-label="הקדמות ומפתחות הכרך"]'); k=c.locator('a').count(); g.evaluate('s=>document.querySelector(s)?.remove()','nav[aria-label="הקדמות ומפתחות הכרך"]'); n=g.evaluate(TXT); l=go(h,8098,'/read/'+i)
        if norm(n)==norm(l) and k==3: s+=1
        else: print(i,k,d1(l,n))
print(s,'/',len(ids))
