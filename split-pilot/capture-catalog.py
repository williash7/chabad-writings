from playwright.sync_api import sync_playwright
import json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);t=b.new_page();t.goto('https://williash7.github.io/chabad-writings/');t.get_by_role('heading',name='הצמח צדק',exact=True).wait_for();
 print(t.locator('a[href="#/lksy12"]').evaluate('(a)=>[a.outerHTML,a.parentElement.className,a.closest("section").querySelector("h2,h3")?.outerHTML,a.closest("section").className]'))
 groups=t.evaluate('''()=>[...document.querySelectorAll('section')].filter(s=>s.querySelector('a[href^="#/"]')).map(s=>({author:s.querySelector('h2,h3')?.innerText,links:[...s.querySelectorAll('a[href^="#/"]')].map(a=>[a.getAttribute('href'),a.innerText])}))'''); print([(a.get('author'),len(a['links'])) for a in groups]);json.dump(groups,open('reports/home-groups.json','w'),ensure_ascii=False,indent=2)
 for id in ['lksy12','ornach3','tm3']:
  t.goto('https://williash7.github.io/chabad-writings/#/'+id);t.wait_for_selector('main h1');t.wait_for_timeout(450);print(id,t.evaluate('''()=>({title:document.querySelector('main h1')?.innerText,group:document.querySelector('main header')?.innerText,footer:document.querySelector('main footer')?.innerText,buttons:[...document.querySelectorAll('main button')].slice(0,12).map(n=>[n.textContent,n.getAttribute('aria-label')]),headings:[...document.querySelectorAll('main h2,main h3,main summary')].slice(0,8).map(n=>n.innerText)})'''))
