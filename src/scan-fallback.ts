// r587 showed the fallback status only in these scan readers.
const readers=new Set([
 'orbereishiti','orbereishitiv','orbereishitvi','ordevarimi','ordevarimii','ordevarimiii',
 'ordevarimiv','ordevarimv','orester','ornach1','ornach2','hemshech5666',
 'orbamidbari','orbamidbarii','orbamidbariii','orbamidbariv','orbamidbarv','orbamidbarvi',
 'orshemoti','orshemotii','orshemotiii','orshemotiv','orshemotv','orshemotvi',
 'orshemotvii','orshemotviii','torasshmuel5626','torasshmuel5627','torasshmuel5629','ornach3',
]);
export const scanFallbackText='הקישור לא מזהה עמוד בכרך הזה. מוצג עמוד הפתיחה.';
export const showScanFallback=(id:string,query:URLSearchParams,found:number)=>found<0&&query.has('scan')&&readers.has(id);
