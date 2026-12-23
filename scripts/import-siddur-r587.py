"""Import the complete r587 Siddur archive; no transcription or normalization."""
from pathlib import Path
import gzip,json,re,sys
from hashlib import sha256
R=Path(__file__).resolve().parents[1]; path=Path(sys.argv[1]);gz=path.read_bytes();digest=sha256(gz).hexdigest();assert digest=='432a555cfaa43bf1e583e12247f643449f017d3351b83a985756278b66827f00'; raw=gzip.decompress(gz).decode();assert not re.search(r'תעתיק[ ]פרטי|לא[ ]לפרסום',raw);data=json.loads(raw);leaves=data.pop('leaves');assert set(leaves)==set(map(str,range(1,415)));assert all(int(i)==row['leaf'] for i,row in leaves.items());out=R/'content/books/orsiddur';assert (out/'card.json').exists()
def dump(a):return json.dumps(a,ensure_ascii=False,separators=(',',':'))+'\n'
rows=[]
for k,v in sorted(leaves.items(),key=lambda pair:int(pair[0])):
 label=v.get('printed') or 'PDF '+k;words=[]
 def text(item):
  if isinstance(item,str):words.append(item)
  elif isinstance(item,list):
   for child in item:text(child)
  elif isinstance(item,dict):
   for key,value in item.items():
    if key in ('head','text','heading','description','running_head','rows','entries','parts','notes','body','columns','marginalia','groups','general_index_rows','colophon','heading_lines','incipit'):text(value)
 text(v);rows.append({'id':k,'pg':label,'body':'\n'.join(words),'source':v})
(out/'records.jsonl').write_text(''.join(map(dump,rows)));(out/'reader.json').write_text(dump({'kind':'siddur','wrapper':True,'siddur':data}));
report={'url':'https://williash7.github.io/chabad-writings/orhatorah-siddur-v9-432a555c.zip','sha256':digest,'records':len(rows),'references':len(data['refs']),'verified':sum(bool(v['pages']) for v in data['refs'].values()),'indexLeaves':len(data['indexIds']),'referencePageStates':sum(len(v['pages']) for v in data['refs'].values()),'recordsSha256':sha256((out/'records.jsonl').read_bytes()).hexdigest()};(R/'reports/group-siddur.json').write_text(dump(report));print(report)
