import json,re,collections
from calib import *
exec(open('/tmp/review2.py').read().split('random.seed(99)')[0])
MARK=re.compile(r'(כמ"ש|מ"ש|דכתיב|כתיב|כתי\'|שנא\'|שנאמר|ע"פ|פ\'|וזהו|וז"ש|שזהו|אמר|נאמר|הפסוק|בפסוק|ואמר|הכתוב|וכן|כענין|וגו\'|כו\')')
bucket=[]
for h in C:
    c=ctx(h); pre,rest=c.split('[[',1); mid,post=rest.split(']]',1)
    has_pre=bool(MARK.search(pre)); has_post=bool(MARK.search(post[:40])) or post.strip()=='' 
    start=(pre.strip()=='')
    h['_ok']=has_pre or has_post or start
    if not h['_ok']: bucket.append((h,c))
print('total',len(C),'no-marker bucket',len(bucket))
for h,c in bucket: 
    k=tuple(h['keys'][0]); print(f"{h['ui']}:{h['pi']}:{h['i']} {k[0]} {k[1]}:{k[2]} L{h['L']} | {c}")
