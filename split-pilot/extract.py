"""Extract the pilot's pure data from canonical r587. Never execute bundle text."""
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
import sys,json,re,gzip,base64
APP=Path(__file__).resolve().parents[1]/'app'
ROOT='https://williash7.github.io/chabad-writings/'
BUNDLE='index-ae32fb1e.js'
BUNDLE_HASH='ae32fb1efad3bc8370005d66cd669ff7fdc391b098174e9bee17695e8ba53be4'
SOURCES={'lksy12':'lksy12-Dg8HzkMD.zip','ornach3':'ornach3-DLTa6FIS.zip','tm3':'tm3-89de68d8.zip'}
def digest(b):return sha256(b).hexdigest()
def put(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def get(name):
    with urlopen(ROOT+name,timeout=30) as f:return f.read()
def jsdata(src,key):
    matches=list(re.finditer(r'\b'+re.escape(key)+r'\s*=\s*(?=[{\[])',src));assert len(matches)==1,(key,len(matches))
    return json.JSONDecoder().raw_decode(src,matches[0].end())[0]
def extract(dest,read):
    raw=read(BUNDLE);assert digest(raw)==BUNDLE_HASH
    report={'baseline':BUNDLE_HASH,'books':{}};src=raw.decode('utf8')
    for id,archive in SOURCES.items():
        original=read(archive); rows=json.loads(gzip.decompress(original)); assert isinstance(rows,list) and rows
        book={'id':id,'editionFile':archive,'records':rows}
        if id=='ornach3':
            book['leaves']=jsdata(src,'NachIIIData');book['sequence']=jsdata(src,'NachIIISequence')
            book['subjects']=jsdata(src,'NachIIIRearData');book['catalog']=jsdata(src,'NachIIICatData')
            book['facsimiles']=jsdata(src,'NachIIIFacsimileData');base=dest/'books'/id
            for page,record in book['facsimiles'].items():
                match=re.fullmatch(r'data:image/(webp|png);base64,([a-zA-Z0-9+/=]+)',record['src']);assert match and page.isdecimal();asset=f'{page}.{match[1]}'
                pixels=base64.b64decode(match[2],validate=True);p=base/'images'/asset;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(pixels)
                record['src']=f'books/{id}/images/{asset}'
        put(dest/'books'/id/'book.json',book)
        report['books'][id]={'archive':archive,'sha256':digest(original),'records':len(rows),'openedSections':{k:len(book[k]) for k in ('leaves','subjects','catalog','facsimiles') if k in book}}
    put(dest/'provenance.json',report)
if __name__=='__main__':extract(APP/'public',get)
