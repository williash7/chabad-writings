// r587 showed the fallback status only in these scan readers.
const readers=new Set([
 'orbereishiti','orbereishitiv','orbereishitvi','ordevarimi','ordevarimii','ordevarimiii',
 'ordevarimiv','ordevarimv','orester','ornach1','ornach2','hemshech5666',
 'orbamidbari','orbamidbarii','orbamidbariii','orbamidbariv','orbamidbarv','orbamidbarvi',
 'orshemoti','orshemotii','orshemotiii','orshemotiv','orshemotv','orshemotvi',
 'orshemotvii','orshemotviii','torasshmuel5626','torasshmuel5627','torasshmuel5629','ornach3',
 'hemshech5672ii','orbereishitvii','orbereishitii','orbereishitiii',
]);
export const scanFallbackText='הקישור לא מזהה עמוד בכרך הזה. מוצג עמוד הפתיחה.';
const printedPageFallbackReaders=new Set(['orbereishitii','orbereishitiii']);
export const showScanFallback=(id:string,query:URLSearchParams,invalid:boolean)=>
 invalid&&readers.has(id)&&(query.has('scan')||query.has('pid')||(printedPageFallbackReaders.has(id)&&query.has('page')));

const bodyDefaultReaders=new Set([
 'mmyear5562','mmyear5563','mmyear5564','mmyear5565','mmyear5567','mmyear5568','mmyear5570',
 'siddurdach','kst','rayatzsichos5680-87','rayatzsichos5688-91','rayatzsichos5706-10',
]);
export const useBodyDefault=(id:string,query:URLSearchParams)=>
 (bodyDefaultReaders.has(id)&&(query.has('scan')||query.has('entry')))||
 (id==='orbereishitiii'&&['scan','pid','page','entry'].some(key=>query.has(key)));
export function preHeaderScanFallback(id:string){
 if(id==='orbereishitii')return 'הקישור לא מזהה עמוד בכרך הזה. מוצג עמוד הפתיחה של גוף הכרך.';
 if(id==='orbereishitiii')return 'הקישור לא מזהה עמוד בכרך הזה. מוצג עמוד ברירת המחדל.';
 return null;
}
