# דפים שנסרקו פעמיים: python3 check_scan_dups.py <תיקיית הבנייה> <ספר>
# משווה כל דף לחמשת הדפים שאחריו, לפי המילים שבו. מעל 0.9 זה כמעט תמיד אותו דף. ערך נמוך יותר יכול להיות מכתבים דומים, וצריך לפתוח את התמונות.
import json,sys
T=[(r['scanPage'],set(' '.join(r['paras']).split())) for r in map(json.loads,open(f'{sys.argv[1]}/content/books/{sys.argv[2]}/records.jsonl',encoding='utf8'))]
for k,(p,A) in enumerate(T):
    for q,B in T[k+1:k+6]:
        j=len(A&B)/max(1,len(A|B))
        if j>.55: print(p,q,round(j,2))
