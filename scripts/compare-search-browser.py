"""Cold-browser search parity, transfer measurements, and result-link smoke test."""
from pathlib import Path
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import argparse
import asyncio
import json
import time
from playwright.async_api import async_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def serve(directory):
    http = ThreadingHTTPServer(('127.0.0.1', 0), partial(Static, directory=directory.resolve()))
    Thread(target=http.serve_forever, daemon=True).start()
    return http, f'http://127.0.0.1:{http.server_port}/#/'


async def run(browser, base, query, label, tag, shots=None, phone=True, throttle=True, visit=False):
    dims = {'width': 390 if phone else 1280, 'height': 844 if phone else 900}
    c = await browser.new_context(viewport=dims, is_mobile=phone, has_touch=phone)
    p = await c.new_page()
    try:
        cdp = await c.new_cdp_session(p)
        await cdp.send('Network.enable')
        await cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
        if throttle:
            await cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 80,
                           'downloadThroughput': 1_250_000, 'uploadThroughput': 500_000, 'connectionType': 'cellular4g'})
        files = []
        p.on('response', lambda r: files.append([urlsplit(r.url).path, r.status, int(r.headers.get('content-length', '0'))])
             if urlsplit(r.url).path.startswith('/search/') else None)
        await p.goto(base, wait_until='domcontentloaded')
        form = p.locator('form:has(input[type=search])'); parent = form.locator('..')
        await form.locator('input').fill(query)
        t = time.monotonic()
        await form.locator('button').click()
        await p.wait_for_function("""()=>{const f=document.querySelector('form:has(input[type=search])');
          const t=f?.parentElement.querySelector('p[role=status]')?.textContent;return t&&t!=='מחפש…';}""", timeout=60000)
        elapsed = round(time.monotonic() - t, 3)
        status = await parent.locator('p[role=status]').inner_text()
        links = await parent.locator('li a').evaluate_all('items=>items.map(a=>[a.textContent,a.getAttribute("href")])')
        assert status != 'לא ניתן לטעון את מפתח החיפוש.' and all(r == 200 for _, r, _ in files), (query, label, status, files)
        if shots:
            await p.screenshot(path=shots / f'{tag}-{label}.png', animations='disabled')
        followed = None
        if visit:
            assert links and links[0][1].startswith('#/')
            await parent.locator('li a').first.click()
            await p.wait_for_function("""()=>{const m=document.querySelector('main');return !!m?.querySelector('article, .kit-group, .chs-body, [data-document-reader]') && !m.innerText.includes('טוען את הטקסט');}""", timeout=36000)
            followed = '#'+urlsplit(p.url).fragment
            assert followed == links[0][1], (followed, links[0][1])
        return {'latencySeconds': elapsed, 'searchPayloadBytes': sum(n for _, _, n in files), 'files': files,
                'status': status, 'visibleLinks': len(links), 'followedLink': followed}, links
    finally:
        await c.close()


async def verify(prev, dist, proof):
    server1, a = serve(prev); server2, b = serve(dist)
    out = {'coldMobileNetwork': {'width': 390, 'height': 844, 'downloadMbps': 10, 'latencyMs': 80, 'cache': 'disabled'}, 'cases': []}
    search_cases = [('common', 'הוא', True, True), ('conjunction', 'דבר תורה', True, True), ('shabbat', 'שבת', True, True),
                    ('pointed', 'דָּבָר', False, False), ('repeated', 'דבר דבר תורה', False, True),
                    ('same-letter', 'דבר דוד', False, True), ('no-hit', 'זחזחזחזח', False, True), ('too-short', 'א!', False, True)]
    try:
        async with async_playwright() as w:
            browser = await w.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-dev-shm-usage'])
            for tag, query, run_cold, phone in search_cases:
                shots = proof if tag in ('conjunction', 'pointed') else None
                old, links1 = await run(browser, a, query, 'baseline', tag, shots, phone=phone, throttle=run_cold)
                new, links2 = await run(browser, b, query, 'candidate', tag, shots, phone=phone, throttle=run_cold, visit=tag=='conjunction')
                assert old['status'] == new['status'] and links1 == links2, (query,old,new,links1[:3],links2[:3])
                requests = [name for name, _, _ in new['files'] if name.startswith('/search/postings/')]
                assert len(set(requests)) == len(requests)
                out['cases'].append({'query':query,'name':tag,'throttled':run_cold,'phone':phone,'before':old,'after':new,
                                     'matchingOrderedLinks':len(links1)})
                print(tag, old['latencySeconds'], new['latencySeconds'], old['searchPayloadBytes'], new['searchPayloadBytes'], old['status'], flush=True)
            await browser.close()
    finally:
        server1.shutdown();server2.shutdown()
    return out


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('before','after','proof','output'):
        parser.add_argument(name,type=Path)
    args=parser.parse_args();args.proof.mkdir(parents=True,exist_ok=True)
    evidence=asyncio.run(verify(args.before,args.after,args.proof))
    args.output.write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n')
