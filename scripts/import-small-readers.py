"""Import r587 books using their witnessed source template and reader variant."""
from hashlib import sha256
from pathlib import Path
import gzip,json,sys
R=Path(__file__).resolve().parents[1];cache=Path(sys.argv[1]);witness=json.loads(Path(sys.argv[2]).read_text());reports=Path(sys.argv[3]);m=json.loads((R/'reports/reader-map.json').read_text())['rows'];result={}
profiles={
 'maggiddevarav':{'sourceBefore':True,'plainBody':True,'segments':['מקור: {edition}. ',['ספריא','{sourceUrl}'],' · ',['הדפוס שבבסיס התמלול','{editionUrl}']]},
 'tzavaat':{'sourceBefore':True,'plainBody':True,'segments':['מקור: {edition}. ',['ספריא','{sourceUrl}'],' · ',['הדפוס שבבסיס התמלול','{editionUrl}']]},
 'maggidortorah':{'sourceBefore':True,'plainBody':True,'segments':['מקור: {edition}. ',['ספריית חב״ד ליובאוויטש','{sourceUrl}']]},
 'siddurdach':{'plainBody':True,'segments':['מקור הטקסט: {edition}. ',['סריקת מקדש מלך, עמוד PDF {scan}','{scanUrl}'],'. טקסט לא מוגה.']},
 'mm':{'annotated':True,'segments':['מקור: ',['ספריית פנימי, עמוד {pid}','https://pnimi.org/page/{pid}'],'. טקסט לא מוגה.']},
 'kst':{'annotated':True,'notesTitle':'הערות ומראי מקומות','segments':['מקור הטקסט וההערות: ',['ספריית חב״ד ליובאוויטש, כתר שם טוב, {sec}, {pg}','https://www.chabadlibrary.org/books/{libId}'],'. מהדורת דפוס להשוואה: ',['כתר שם טוב השלם, קה״ת, ברוקלין, תשס״ד (2004), HebrewBooks מס׳ 16081','https://hebrewbooks.org/pdfpager.aspx?pgnum=1&req=16081'],'. טקסט לא מוגה.']}
}
for k in sys.argv[4:]:
 p=R/'content/books'/k;assert not (p/'reader.json').exists();f,=m[k]['load'];raw=(cache/f).read_bytes();r=json.loads(gzip.decompress(raw));b=witness[k];all_titles=[a['pg'] if a['sec']==a['pg'] else a['sec']+' · '+a['pg'] for a in r];i=all_titles.index(b['h']);assert r[i]['sec']==b['select'][0][0][0] or k=='siddurdach';assert len(b['extra'])==1
 profile=profiles[k];a=r[i]; params={**a,'scan':a.get('scanPage'),'libId':(a.get('libIds') or [None])[0]}
 exact=''.join((x if isinstance(x,str) else x[0]).format(**params) for x in profile['segments']);source=next(x for x in b['blocks'] if x['cls']=='kit-p' and x['links']);assert exact==source['text']
 assert [[x[0].format(**params),x[1].format(**params)] for x in profile['segments'] if isinstance(x,list)]==source['links']
 reader={'kind':'pages','folioMode':'entry','title':b['title'],'proof':b['proof'],'initialIndex':i,'bottomCallout':b['extra'][0][1:3],'dedupeHeading':True,'openOcrProfile':profile}
 if k=='maggiddevarav':reader['noticeBefore']=['זמינות הנוסח', 'בספריא, במהדורת קורץ תקמ״א, לא מופיע טקסט לסימנים 61 ו־128. הם לא הושלמו ממקור אחר.']
 (p/'reader.json').write_text(json.dumps(reader,ensure_ascii=False,separators=(',',':'))+'\n');(p/'records.jsonl').write_text(''.join(json.dumps(a,ensure_ascii=False,separators=(',',':'))+'\n' for a in r));result[k]={'file':f,'sha256':sha256(raw).hexdigest(),'records':len(r),'initialIndex':i,'notes':sum(len(a.get('notes') or []) for a in r),'looseNotes':sum(len(a.get('looseNotes') or []) for a in r)}
reports.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print(reports.name,len(result),sum(a['records'] for a in result.values()),sum(a['notes'] for a in result.values()),sum(a['looseNotes'] for a in result.values()),flush=True)
