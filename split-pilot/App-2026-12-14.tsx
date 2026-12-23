import React, { useState, useEffect, useRef } from 'react';
import { Callout, Closing, Facts, FileCard, Group, Header, NavLink, Link, Paragraph, Route, Routes, Row, Rows, TextLink } from './kit';
import { DATA } from './data';
import { TANYA } from './tanya';
import { linkify, NAV, goNav } from './refs';
import VERSE_IDX from './verseidx.json';
import VL from './vl.json';
const vlRender = (text: string, spans?: any[]) => {
    if (!spans || !spans.length) return text;
    const out: React.ReactNode[] = []; let pos = 0;
    spans.forEach(([a, b, ref]: [number, number, string], i: number) => {
        if (a < pos) return;
        out.push(text.slice(pos, a));
        out.push(<span key={i} onClick={e => e.stopPropagation()}><TextLink href={`https://www.sefaria.org/${ref}?lang=he`}>{text.slice(a, b)}</TextLink></span>);
        pos = b;
    });
    out.push(text.slice(pos));
    return <>{out}</>;
};

type Status = 'verified' | 'checked' | 'mapped' | 'imported';
const STATUS_LABEL: Record<Status, string> = {
    imported: 'OCR לא הוגה. ההערות מוצגות כפי שהן במקור הדיגיטלי ולא נבדקו מול הסריקה',
    verified: 'הערות 17–18 הוגו ואומתו מול הסריקה בשתי הדפסות. הנוסח עצמו: OCR לא הוגה',
    checked: 'נבדק מול הסריקה (מקורות ומספור). הנוסח עצמו: OCR לא הוגה',
    mapped: 'הערות מופו מול הסריקה. הנוסח עצמו: OCR לא הוגה',
};
const pageStatus = (p: any): Status => p.importedOCR ? 'imported' : p.id === '1600100304' ? 'verified' : (p.unit === 3 && p.printed <= 17 ? 'checked' : 'mapped');
// תיקונים מאומתים מול הסריקה (מסמך התיאום, CH-09-19)
const NOTE_FIX: Record<string, Record<number, string>> = { '1600100304': { 18: 'זע פירש״י דאָרט: „יחי׳ ביראתך״' } };
const noteText = (p: any, n: any) => NOTE_FIX[p.id]?.[n.n] ?? n.t;
// הרחבות עתידיות: פירושים לפי פסקה, ולוח תיקון לכרך. מפתח: "מזהה עמוד:מספר פסקה"
const COMMENTARIES: Record<string, { by: string; text: string }[]> = {};
const ERRATA: { page: string; text: string }[] = [];
const WORKS = [
    { name: 'ספר השיחות אדמו״ר הריי״צ, תש״ו–ה׳שי״ת', state: 'loaded', pages: 557, unit: 'יחידות קריאה', to: '/rayatzsichos5706-10' },
    { name: 'ספר השיחות אדמו״ר הריי״צ, תרפ״ח–תרצ״א', state: 'loaded', pages: 432, unit: 'יחידות קריאה', to: '/rayatzsichos5688-91' },
    { name: 'ספר השיחות אדמו״ר הריי״צ, תר״פ–תרפ״ז', state: 'loaded', pages: 324, unit: 'יחידות קריאה', to: '/rayatzsichos5680-87' },
    { name: 'אגרות קודש אדמו״ר האמצעי', state: 'loaded', pages: 126, unit: 'יחידות קריאה', to: '/igmittel' },
    { name: 'מגיד דבריו ליעקב', state: 'loaded', pages: 133, unit: 'יחידות קריאה', to: '/maggiddevarav' },
    { name: 'אור תורה לרב המגיד ממזריטש', state: 'loaded', pages: 522, unit: 'יחידות קריאה', to: '/maggidortorah' },
    { name: 'צוואת הריב״ש', state: 'loaded', pages: 143, unit: 'סימנים', to: '/tzavaat' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״א', state: 'loaded', pages: 283, unit: 'עמודי סריקה', to: '/rashab5651' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרמ״ו–תר״נ', state: 'loaded', pages: 602, unit: 'עמודי סריקה', to: '/rashab5646-5650' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרמ״ג–תרמ״ה', state: 'loaded', pages: 316, unit: 'עמודי סריקה', to: '/rashab5643-5645' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, פר״ת', state: 'loaded', pages: 361, unit: 'עמודי סריקה', to: '/rashab5680' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, עטר״ת', state: 'loaded', pages: 683, unit: 'עמודי סריקה', to: '/rashab5679' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרע״ח', state: 'loaded', pages: 487, unit: 'עמודי סריקה', to: '/rashab5678' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, עזר״ת', state: 'loaded', pages: 244, unit: 'עמודי סריקה', to: '/rashab5677' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תער״ב–תרע״ו', state: 'loaded', pages: 387, unit: 'עמודי סריקה', to: '/rashab5672-5676' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, אעת״ר', state: 'loaded', pages: 264, unit: 'עמודי סריקה', to: '/rashab5671' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, עת״ר', state: 'loaded', pages: 379, unit: 'עמודי סריקה', to: '/rashab5670' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ט', state: 'loaded', pages: 462, unit: 'עמודי סריקה', to: '/rashab5669' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ח', state: 'loaded', pages: 332, unit: 'עמודי סריקה', to: '/rashab5668' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ה', state: 'loaded', pages: 365, unit: 'עמודי סריקה', to: '/rashab5665' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ד', state: 'loaded', pages: 297, unit: 'עמודי סריקה', to: '/rashab5664' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ג', state: 'loaded', pages: 559, unit: 'עמודי סריקה', to: '/rashab5663' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תר״ס–תרס״ב', state: 'loaded', pages: 437, unit: 'עמודי סריקה', to: '/rashab5660-5662' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ב–תרנ״ג', state: 'loaded', pages: 348, unit: 'עמודי סריקה', to: '/rashab5652-5653' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ח', state: 'loaded', pages: 257, unit: 'עמודי סריקה', to: '/rashab5658' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ז', state: 'loaded', pages: 317, unit: 'עמודי סריקה', to: '/rashab5657' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ה–תרנ״ו', state: 'loaded', pages: 450, unit: 'עמודי סריקה', to: '/rashab5655-5656' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ד', state: 'loaded', pages: 370, unit: 'עמודי סריקה', to: '/rashab5654' },
    { name: 'אור התורה, דברים, כרך א׳', state: 'loaded', pages: 435, unit: 'עמודי סריקה', to: '/ordevarimi' },
    { name: 'אור התורה, במדבר, כרך ד׳', state: 'loaded', pages: 258, unit: 'עמודי סריקה', to: '/orbamidbariv' },
    { name: 'אור התורה, במדבר, כרך ג׳', state: 'loaded', pages: 463, unit: 'עמודי סריקה', to: '/orbamidbariii' },
    { name: 'אור התורה, במדבר, כרך ב׳', state: 'loaded', pages: 401, unit: 'עמודי סריקה', to: '/orbamidbarii' },
    { name: 'אור התורה, במדבר, כרך א׳', state: 'loaded', pages: 291, unit: 'עמודי סריקה', to: '/orbamidbari' },
    { name: 'אור התורה, בראשית, כרך ב׳', state: 'loaded', pages: 488, unit: 'עמודי סריקה', to: '/orbereishitii' },
    { name: 'אור התורה, בראשית, כרך א׳', state: 'loaded', pages: 465, unit: 'עמודי סריקה', to: '/orbereishiti' },
    { name: 'אור התורה, נביאים וכתובים, כרך א׳', state: 'loaded', pages: 717, unit: 'עמודי סריקה', to: '/ornach1' },
    { name: 'אור התורה, נביאים וכתובים, כרך ג׳', state: 'loaded', pages: 239, unit: 'עמודי סריקה', to: '/ornach3' },
    { name: 'אור התורה, נביאים וכתובים, כרך ב׳', state: 'loaded', pages: 406, unit: 'עמודי סריקה', to: '/ornach2' },
    { name: 'אור התורה, מגילת אסתר', state: 'loaded', pages: 309, unit: 'עמודי סריקה', to: '/orester' },
    { name: 'אגרות קודש אדמו״ר הריי״צ, כרך טו', state: 'loaded', pages: 378, unit: 'עמודי סריקה', to: '/igrayscan15' },
    { name: 'מאמרי אדמו״ר הזקן, תקע״ג', state: 'loaded', pages: 23, unit: 'עמודי סריקה', to: '/mmyear5573' },
    { name: 'מאמרי אדמו״ר הזקן, תקע״ב', state: 'loaded', pages: 287, unit: 'עמודי סריקה', to: '/mmyear5572' },
    { name: 'מאמרי אדמו״ר הזקן, תקע״א', state: 'loaded', pages: 307, unit: 'עמודי סריקה', to: '/mmyear5571' },
    { name: 'אגרות קודש הרבי, כרך יט', state: 'loaded', pages: 451, unit: 'עמודי סריקה', to: '/igscan19' },
    { name: 'אגרות קודש הרבי, כרך כ', state: 'loaded', pages: 340, unit: 'עמודי סריקה', to: '/igscan20' },
    { name: 'אגרות קודש הרבי, כרך כא', state: 'loaded', pages: 463, unit: 'עמודי סריקה', to: '/igscan21' },
    { name: 'אגרות קודש הרבי, כרך כב', state: 'loaded', pages: 509, unit: 'עמודי סריקה', to: '/igscan22' },
    { name: 'אגרות קודש הרבי, כרך כג', state: 'loaded', pages: 453, unit: 'עמודי סריקה', to: '/igscan23' },
    { name: 'אגרות קודש הרבי, כרך כד', state: 'loaded', pages: 403, unit: 'עמודי סריקה', to: '/igscan24' },
    { name: 'אגרות קודש הרבי, כרך כה', state: 'loaded', pages: 259, unit: 'עמודי סריקה', to: '/igscan25' },
    { name: 'אגרות קודש הרבי, כרך כו', state: 'loaded', pages: 500, unit: 'עמודי סריקה', to: '/igscan26' },
    { name: 'אגרות קודש הרבי, כרך כז', state: 'loaded', pages: 561, unit: 'עמודי סריקה', to: '/igscan27' },
    { name: 'אגרות קודש הרבי, כרך כח', state: 'loaded', pages: 355, unit: 'עמודי סריקה', to: '/igscan28' },
    { name: 'אגרות קודש הרבי, כרך כט', state: 'loaded', pages: 285, unit: 'עמודי סריקה', to: '/igscan29' },
    { name: 'אגרות קודש הרבי, כרך ל', state: 'loaded', pages: 313, unit: 'עמודי סריקה', to: '/igscan30' },
    { name: 'אגרות קודש הרבי, כרך לא', state: 'loaded', pages: 342, unit: 'עמודי סריקה', to: '/igscan31' },
    { name: 'אגרות קודש הרבי, כרך לב', state: 'loaded', pages: 326, unit: 'עמודי סריקה', to: '/igscan32' },
    { name: 'אגרות קודש הרבי, כרך יא', state: 'loaded', pages: 424, unit: 'עמודי סריקה', to: '/igscan11' },
    { name: 'אגרות קודש הרבי, כרך יב', state: 'loaded', pages: 456, unit: 'עמודי סריקה', to: '/igscan12' },
    { name: 'אגרות קודש הרבי, כרך יג', state: 'loaded', pages: 494, unit: 'עמודי סריקה', to: '/igscan13' },
    { name: 'אגרות קודש הרבי, כרך יד', state: 'loaded', pages: 538, unit: 'עמודי סריקה', to: '/igscan14' },
    { name: 'אגרות קודש הרבי, כרך טו', state: 'loaded', pages: 451, unit: 'עמודי סריקה', to: '/igscan15' },
    { name: 'אגרות קודש הרבי, כרך טז', state: 'loaded', pages: 367, unit: 'עמודי סריקה', to: '/igscan16' },
    { name: 'אגרות קודש הרבי, כרך יז', state: 'loaded', pages: 356, unit: 'עמודי סריקה', to: '/igscan17' },
    { name: 'אגרות קודש הרבי, כרך יח', state: 'loaded', pages: 560, unit: 'עמודי סריקה', to: '/igscan18' },
    { name: 'אגרות קודש הרבי, כרך ו', state: 'loaded', pages: 360, unit: 'עמודי סריקה', to: '/igscan06' },
    { name: 'אגרות קודש הרבי, כרך ז', state: 'loaded', pages: 378, unit: 'עמודי סריקה', to: '/igscan07' },
    { name: 'אגרות קודש הרבי, כרך ח', state: 'loaded', pages: 361, unit: 'עמודי סריקה', to: '/igscan08' },
    { name: 'אגרות קודש הרבי, כרך ט', state: 'loaded', pages: 331, unit: 'עמודי סריקה', to: '/igscan09' },
    { name: 'אגרות קודש הרבי, כרך י', state: 'loaded', pages: 414, unit: 'עמודי סריקה', to: '/igscan10' },
    { name: 'אגרות קודש הרבי, כרך ג', state: 'loaded', pages: 485, unit: 'עמודי סריקה', to: '/igscan03' },
    { name: 'אגרות קודש הרבי, כרך ד', state: 'loaded', pages: 506, unit: 'עמודי סריקה', to: '/igscan04' },
    { name: 'אגרות קודש הרבי, כרך ה', state: 'loaded', pages: 333, unit: 'עמודי סריקה', to: '/igscan05' },
    { name: 'אגרות קודש אדמו״ר הריי״צ, כרך יז', state: 'loaded', pages: 506, unit: 'איגרות', to: '/igray17' },
    { name: 'אגרות קודש אדמו״ר הריי״צ, כרך טז', state: 'loaded', pages: 559, unit: 'איגרות', to: '/igray16' },
    { name: 'אגרות קודש הרבי, כרך ב', state: 'loaded', pages: 240, unit: 'איגרות', to: '/igreb2' },
    { name: 'אגרות קודש אדמו״ר הריי״צ, כרך יד', state: 'loaded', pages: 371, unit: 'איגרות', to: '/igray14' },
    { name: 'אגרות קודש הרבי, כרך א', state: 'loaded', pages: 169, unit: 'איגרות', to: '/igreb1' },
    { name: 'סידור עם דא״ח', state: 'loaded', pages: 675, unit: 'עמודי סריקה', to: '/siddurdach' },
    { name: 'מאמרי אדמו״ר הזקן, תק״ע', state: 'loaded', pages: 301, unit: 'עמודי סריקה', to: '/mmyear5570' },
    { name: 'מאמרי אדמו״ר הזקן, תקס״ח (חלקים א וב)', state: 'loaded', pages: 933, unit: 'עמודי סריקה', to: '/mmyear5568' },
    { name: 'מאמרי אדמו״ר הזקן, תקס״ז', state: 'loaded', pages: 488, unit: 'עמודי סריקה', to: '/mmyear5567' },
    { name: 'מאמרי אדמו״ר הזקן, תקס״ה (חלקים א וב)', state: 'loaded', pages: 1111, unit: 'עמודי סריקה', to: '/mmyear5565' },
    { name: 'מאמרי אדמו״ר הזקן, תקס״ד', state: 'loaded', pages: 353, unit: 'עמודי סריקה', to: '/mmyear5564' },
    { name: 'מאמרי אדמו״ר הזקן, תקס״ג (חלקים א וב)', state: 'loaded', pages: 831, unit: 'עמודי סריקה', to: '/mmyear5563' },
    { name: 'מאמרי אדמו״ר הזקן, תקס״ב (חלקים א וב)', state: 'loaded', pages: 725, unit: 'עמודי סריקה', to: '/mmyear5562' },
    { name: 'כתר שם טוב השלם (הבעל שם טוב)', state: 'loaded', pages: 957, unit: 'יחידות קריאה', to: '/kst' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ו–תרס״ז (קה״ת, תשע״ד)', state: 'loaded', pages: 402, unit: 'עמודים', to: '/rashab566667' },
    { name: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ט (קה״ת, תשע״ג)', state: 'loaded', pages: 468, unit: 'עמודים', to: '/rashab5659' },
    { name: 'ספר המאמרים לאדמו״ר הריי״צ, תר״פ–תרפ״א (קה״ת, תשע״ד)', state: 'loaded', pages: 372, unit: 'עמודים', to: '/rayatz568081' },
    { name: 'ספר המאמרים לאדמו״ר הריי״צ, תרפ״ב–תרפ״ג (אוצר החסידים־קה״ת, תשמ״ז)', state: 'loaded', pages: 289, unit: 'עמודים', to: '/rayatz568283' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ח (קה״ת, תשס״ב)', state: 'loaded', pages: 533, unit: 'עמודים', to: '/torasshmuel5638' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרמ״ב (קה״ת, תשע״א)', state: 'loaded', pages: 502, unit: 'עמודים', to: '/torasshmuel5642' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרמ״א (קה״ת, תשס״ו)', state: 'loaded', pages: 583, unit: 'עמודים', to: '/torasshmuel5641' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תר״ם (קה״ת, תשס״ד, חלקים א וב)', state: 'loaded', pages: 934, unit: 'עמודים', to: '/torasshmuel5640' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ט (קה״ת, תשס״ד–תשס״ה, חלקים א וב)', state: 'loaded', pages: 707, unit: 'עמודים', to: '/torasshmuel5639' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ז (קה״ת, תשע״ג, חלקים א וב)', state: 'loaded', pages: 963, unit: 'עמודים', to: '/torasshmuel5637' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ו (קה״ת, חלק א תש״ו, חלק ב תשמ״ג)', state: 'loaded', pages: 619, unit: 'עמודים', to: '/torasshmuel5636' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ה (קה״ת, תשנ״א, חלקים א וב)', state: 'loaded', pages: 560, unit: 'עמודים', to: '/torasshmuel5635' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ד (קה״ת, תשמ״ח)', state: 'loaded', pages: 391, unit: 'עמודים', to: '/torasshmuel5634' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ג (קה״ת, תשנ״ד, חלקים א וב)', state: 'loaded', pages: 617, unit: 'עמודים', to: '/torasshmuel5633' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״ב (קה״ת, חלק א תשנ״ט, חלק ב תש״ס)', state: 'loaded', pages: 623, unit: 'עמודים', to: '/torasshmuel5632' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרל״א (קה״ת, חלק א תשס״ה, חלק ב תשע״ג)', state: 'loaded', pages: 677, unit: 'עמודים', to: '/torasshmuel5631' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תר״ל (קה״ת, הוצאה שניה עם הוספות, תשמ״ג)', state: 'loaded', pages: 362, unit: 'עמודים', to: '/torasshmuel5630' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרכ״ט (קה״ת, תשנ״ב)', state: 'loaded', pages: 414, unit: 'עמודים', to: '/torasshmuel5629' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרכ״ח (קה״ת, מהדורה מתוקנת תשע״ט)', state: 'loaded', pages: 380, unit: 'עמודים', to: '/torasshmuel5628' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרכ״ז (אוצר החסידים־קה״ת, תש״ס)', state: 'loaded', pages: 506, unit: 'עמודים', to: '/torasshmuel5627' },
    { name: 'תורת שמואל לאדמו״ר מהר״ש, תרכ״ו (קה״ת, תשע״ט)', state: 'loaded', pages: 420, unit: 'עמודים', to: '/torasshmuel5626' },
    { name: 'המשך יום טוב של ראש השנה תרס״ו (הוצאה שישית, תשע״ז)', state: 'loaded', pages: 759, unit: 'עמודים', to: '/hemshech5666' },
    { name: 'המשך תער״ב, חלק ראשון (73 המאמרים)', state: 'loaded', pages: 688, unit: 'יחידות', to: '/hemshech5672' },
    { name: 'המשך תער״ב, חלק שלישי (המשך בכתב, שלא נאמר)', state: 'loaded', pages: 271, unit: 'יחידות', to: '/hemshech5672iii' },
    { name: 'המשך תער״ב, חלק שני (67 המאמרים)', state: 'loaded', pages: 618, unit: 'יחידות', to: '/hemshech5672ii' },
    { name: 'לקוטי שיחות, כרך לט (דברים)', state: 'loaded', pages: 458, unit: 'יחידות קריאה', to: '/lksy39' },
    { name: 'לקוטי שיחות, כרך לח (במדבר)', state: 'loaded', pages: 233, unit: 'יחידות קריאה', to: '/lksy38' },
    { name: 'לקוטי שיחות, כרך לז (ויקרא)', state: 'loaded', pages: 208, unit: 'יחידות קריאה', to: '/lksy37' },
    { name: 'לקוטי שיחות, כרך לו (שמות)', state: 'loaded', pages: 334, unit: 'יחידות קריאה', to: '/lksy36' },
    { name: 'לקוטי שיחות, כרך לה (בראשית)', state: 'loaded', pages: 346, unit: 'יחידות קריאה', to: '/lksy35' },
    { name: 'לקוטי שיחות, כרך לד (דברים)', state: 'loaded', pages: 338, unit: 'יחידות קריאה', to: '/lksy34' },
    { name: 'לקוטי שיחות, כרך לג (במדבר)', state: 'loaded', pages: 300, unit: 'יחידות קריאה', to: '/lksy33' },
    { name: 'לקוטי שיחות, כרך לב (ויקרא)', state: 'loaded', pages: 277, unit: 'יחידות קריאה', to: '/lksy32' },
    { name: 'לקוטי שיחות, כרך לא (שמות)', state: 'loaded', pages: 283, unit: 'יחידות קריאה', to: '/lksy31' },
    { name: 'לקוטי שיחות, כרך ל (בראשית)', state: 'loaded', pages: 317, unit: 'יחידות קריאה', to: '/lksy30' },
    { name: 'לקוטי שיחות, כרך כט (דברים)', state: 'loaded', pages: 530, unit: 'יחידות קריאה', to: '/lksy29' },
    { name: 'לקוטי שיחות, כרך כח (במדבר)', state: 'loaded', pages: 339, unit: 'יחידות קריאה', to: '/lksy28' },
    { name: 'לקוטי שיחות, כרך כז (ויקרא)', state: 'loaded', pages: 376, unit: 'יחידות קריאה', to: '/lksy27' },
    { name: 'לקוטי שיחות, כרך כו (שמות)', state: 'loaded', pages: 443, unit: 'יחידות קריאה', to: '/lksy26' },
    { name: 'לקוטי שיחות, כרך כה (בראשית)', state: 'loaded', pages: 508, unit: 'יחידות קריאה', to: '/lksy25' },
    { name: 'לקוטי שיחות, כרך כד (דברים)', state: 'loaded', pages: 642, unit: 'יחידות קריאה', to: '/lksy24' },
    { name: 'לקוטי שיחות, כרך כג (במדבר)', state: 'loaded', pages: 541, unit: 'יחידות קריאה', to: '/lksy23' },
    { name: 'לקוטי שיחות, כרך כב (ויקרא)', state: 'loaded', pages: 429, unit: 'יחידות קריאה', to: '/lksy22' },
    { name: 'לקוטי שיחות, כרך כא (שמות)', state: 'loaded', pages: 498, unit: 'יחידות קריאה', to: '/lksy21' },
    { name: 'לקוטי שיחות, כרך כ (בראשית)', state: 'loaded', pages: 637, unit: 'יחידות קריאה', to: '/lksy20' },
    { name: 'לקוטי שיחות, כרך יט (דברים)', state: 'loaded', pages: 612, unit: 'יחידות קריאה', to: '/lksy19' },
    { name: 'לקוטי שיחות, כרך יח (במדבר)', state: 'loaded', pages: 499, unit: 'יחידות קריאה', to: '/lksy18' },
    { name: 'לקוטי שיחות, כרך יז (ויקרא)', state: 'loaded', pages: 523, unit: 'יחידות קריאה', to: '/lksy17' },
    { name: 'לקוטי שיחות, כרך טז (שמות)', state: 'loaded', pages: 644, unit: 'יחידות קריאה', to: '/lksy16' },
    { name: 'לקוטי שיחות, כרך טו (בראשית)', state: 'loaded', pages: 562, unit: 'יחידות קריאה', to: '/lksy15' },
    { name: 'לקוטי שיחות, כרך יד (דברים)', state: 'loaded', pages: 475, unit: 'יחידות קריאה', to: '/lksy14' },
    { name: 'לקוטי שיחות, כרך יג (במדבר)', state: 'loaded', pages: 298, unit: 'יחידות קריאה', to: '/lksy13' },
    { name: 'לקוטי שיחות, כרך יב (ויקרא)', state: 'loaded', pages: 262, unit: 'יחידות קריאה', to: '/lksy12' },
    { name: 'לקוטי שיחות, כרך יא (שמות)', state: 'loaded', pages: 356, unit: 'יחידות קריאה', to: '/lksy11' },
    { name: 'לקוטי שיחות, כרך י (בראשית)', state: 'loaded', pages: 321, unit: 'יחידות קריאה', to: '/lksy10' },
    { name: 'לקוטי שיחות (אידיש) כרך ט', state: 'loaded', pages: 498, unit: 'יחידות קריאה', to: '/lksy9' },
    { name: 'לקוטי שיחות (אידיש) כרך ח', state: 'loaded', pages: 368, unit: 'יחידות קריאה', to: '/lksy8' },
    { name: 'לקוטי שיחות (אידיש) כרך ז', state: 'loaded', pages: 370, unit: 'יחידות קריאה', to: '/lksy7' },
    { name: 'לקוטי שיחות (אידיש) כרך ו', state: 'loaded', pages: 412, unit: 'יחידות קריאה', to: '/lksy6' },
    { name: 'לקוטי שיחות (אידיש) כרך ה', state: 'loaded', pages: 458, unit: 'יחידות קריאה', to: '/lksy5' },
    { name: 'לקוטי שיחות (אידיש) כרך ד', state: 'loaded', pages: 409, unit: 'יחידות קריאה', to: '/lksy4' },
    { name: 'לקוטי שיחות (אידיש) כרך ג', state: 'loaded', pages: 302, unit: 'יחידות קריאה', to: '/lksy3' },
    { name: 'לקוטי שיחות (אידיש) כרך ב', state: 'loaded', pages: 465, unit: 'יחידות קריאה', to: '/lksy2' },
    { name: 'לקוטי שיחות (אידיש) כרך א', state: 'loaded', pages: DATA.pages.length },
    { name: 'תניא: ליקוטי אמרים, שער היחוד והאמונה, איגרת התשובה, איגרת הקודש, קונטרס אחרון', state: 'loaded', pages: TANYA.length, unit: 'פרקים' },
    { name: 'תורה אור (היכל ג׳, שער ג׳)', state: 'loaded', pages: 524, unit: 'יחידות', to: '/torahor' },
    { name: 'שולחן ערוך אדמו״ר הזקן (היכל ג׳, שער ב׳)', state: 'loaded', pages: 8534, unit: 'יחידות', to: '/sa' },
    { name: 'מאמרי אדמו״ר הזקן: תקס״ו ח״א, ח״ב, תקס״ט, תקע״ב (היכל ג׳, שערים ז׳ ואילך). טקסט לא מוגה', state: 'loaded', pages: 1484, unit: 'עמודים', to: '/mm' },
    { name: 'ביאורי הזהר (היכל ג׳, שער ה׳): סריקת HebrewBooks 20661, OCR לא מוגה', state: 'loaded', pages: 334, unit: 'עמודים', to: '/bz' },
    { name: 'אגרות קודש אדמו״ר הזקן (היכל ג׳, שער י״ג): טקסט לא מוגה', state: 'loaded', pages: 233, unit: 'עמודים', to: '/igrot' },
    { name: 'שו״ת אדמו״ר הזקן: טקסט לא מוגה', state: 'loaded', pages: 79, unit: 'עמודים', to: '/shut' },
    { name: 'פסקי הסידור: טקסט לא מוגה', state: 'loaded', pages: 64, unit: 'עמודים', to: '/piskei' },
    { name: 'שולחן ערוך אדמו״ר הזקן עם ביאור דברי שלום: הלכות תשרי, השכמת הבוקר, ציצית, תפילין, ברכות השחר וק״ש, שבת, יום טוב ופסח (היכל ג׳, שער ב׳). טקסט לא מוגה', state: 'loaded', pages: 474, unit: 'עמודים (סימנים)', to: '/dshalom' },
    { name: 'אמרי בינה (אדמו״ר האמצעי): טקסט לא מוגה', state: 'loaded', pages: 433, unit: 'עמודים', to: '/imrei' },
    { name: 'מאמרי אדמו״ר האמצעי: טקסט לא מוגה', state: 'loaded', pages: 1163, unit: 'עמודים', to: '/maem' },
    { name: 'שערי אורה (אדמו״ר האמצעי): טקסט לא מוגה', state: 'loaded', pages: 285, unit: 'עמודים', to: '/ora' },
    { name: 'דרך מצותיך (הצמח צדק): טקסט לא מוגה, מפנימי', state: 'loaded', pages: 474, unit: 'עמודים', to: '/dmz' },
    { name: 'יהל אור על תהלים (הצמח צדק): טקסט לא מוגה, מפנימי', state: 'loaded', pages: 626, unit: 'עמודים', to: '/yahel' },
    { name: 'מאמרי אדמו״ר הצמח צדק: טקסט לא מוגה, מפנימי', state: 'loaded', pages: 312, unit: 'עמודים', to: '/maamtz' },
    { name: 'ספר החקירה (הצמח צדק): טקסט לא מוגה, מפנימי', state: 'loaded', pages: 360, unit: 'עמודים', to: '/chakira' },
    { name: 'אגרות קודש אדמו״ר הצמח צדק: טקסט לא מוגה, מפנימי', state: 'loaded', pages: 125, unit: 'עמודים', to: '/igrottz' },
    { name: 'תורת חיים (אדמו״ר האמצעי): טקסט לא מוגה, מפנימי', state: 'loaded', pages: 3130, unit: 'עמודים', to: '/torathaim' },
    { name: 'אור התורה: ויקרא, כרכים א–ד (כולל הוספות שנסרקו; טקסט לא מוגה)', state: 'loaded', pages: 1466, unit: 'עמודים', to: '/orvayikra' },
    { name: 'אור התורה: בראשית כרך ג, טקסט פנימי וסריקה לא מוגהת', state: 'loaded', pages: 410, unit: 'עמודים', to: '/orbereishitiii' },
    { name: 'אור התורה: בראשית כרך ד, לך לך עד תולדות (OCR לא מוגה)', state: 'loaded', pages: 313, unit: 'עמודים', to: '/orbereishitiv' },
    { name: 'אור התורה: בראשית כרך ה (אוצר החסידים, ברוקלין תשל״א; טקסט לא מוגה)', state: 'loaded', pages: 364, unit: 'עמודים', to: '/orbereishitv' },
    { name: 'אור התורה: בראשית כרך ה, חנוכה (אוצר החסידים, ברוקלין תשל״א; טקסט לא מוגה)', state: 'loaded', pages: 114, unit: 'עמודים', to: '/chanukahor' },
    { name: 'אור התורה: בראשית כרך ו, סריקה לא מוגהת', state: 'loaded', pages: 247, unit: 'עמודים', to: '/orbereishitvi' },
    { name: 'אור התורה: בראשית כרך ז, סריקה חלקית ולא מוגהת', state: 'loaded', pages: 235, unit: 'עמודים', to: '/orbereishitvii' },
    { name: 'אור התורה: שמות כרך ג, סריקה לא מוגהת', state: 'loaded', pages: 334, unit: 'עמודים', to: '/orshemotiii' },
    { name: 'אור התורה: שמות כרך ה, סריקה לא מוגהת', state: 'loaded', pages: 448, unit: 'עמודים', to: '/orshemotv' },
    { name: 'אור התורה: דברים כרך ו, סריקה לא מוגהת', state: 'loaded', pages: 436, unit: 'עמודים', to: '/ordevarimvi' },
    { name: 'אור התורה: שמות כרך א, סריקה לא מוגהת', state: 'loaded', pages: 348, unit: 'עמודים', to: '/orshemoti' },
    { name: 'אור התורה: שמות כרך ב, סריקה לא מוגהת', state: 'loaded', pages: 358, unit: 'עמודים', to: '/orshemotii' },
    { name: 'אור התורה: במדבר כרך ה, סריקה לא מוגהת', state: 'loaded', pages: 135, unit: 'עמודים', to: '/orbamidbarv' },
    { name: 'אור התורה: שמות כרך ד, סריקה לא מוגהת', state: 'loaded', pages: 248, unit: 'עמודים', to: '/orshemotiv' },
    { name: 'אור התורה: שמות כרך ז, סריקה לא מוגהת', state: 'loaded', pages: 331, unit: 'עמודים', to: '/orshemotvii' },
    { name: 'אור התורה: במדבר כרך ו, סריקה לא מוגהת', state: 'loaded', pages: 293, unit: 'עמודים', to: '/orbamidbarvi' },
    { name: 'אור התורה: שמות כרך ו, סריקה לא מוגהת', state: 'loaded', pages: 429, unit: 'עמודים', to: '/orshemotvi' },
    { name: 'אור התורה: דברים כרך ה, סריקה לא מוגהת', state: 'loaded', pages: 182, unit: 'עמודים', to: '/ordevarimv' },
    { name: 'אור התורה: דברים כרך ב, סריקה לא מוגהת', state: 'loaded', pages: 695, unit: 'עמודים', to: '/ordevarimii' },
    { name: 'אור התורה: דברים כרך ד, סריקה לא מוגהת', state: 'loaded', pages: 352, unit: 'עמודים', to: '/ordevarimiv' },
    { name: 'אור התורה: דברים כרך ג, סריקה לא מוגהת', state: 'loaded', pages: 433, unit: 'עמודים', to: '/ordevarimiii' },
    { name: 'אור התורה: שמות כרך ח, סריקה לא מוגהת', state: 'loaded', pages: 305, unit: 'עמודים', to: '/orshemotviii' },
    { name: 'אור התורה (הצמח צדק): מבחר חלקי, טקסט לא מוגה', state: 'loaded', pages: 3417, unit: 'עמודים', to: '/orhatorah' },
    { name: 'לקוטי תורה (היכל ג׳, שער ד׳)', state: 'loaded', pages: 1295, unit: 'יחידות', to: '/lt' },
];
const pageById = (id: string) => DATA.pages.find((p: any) => p.id === id);
const pageLabel = (p: any) => `${DATA.units[p.unit - 1].name}, עמוד ${p.printed}`;

const sefaria = (r: any) => `https://www.sefaria.org/${r.en}.${r.c}.${r.v}`;

function NotePanel({ p, n, onClose }: { p: any; n: any; onClose: () => void }) {
    return <div className="chs-panel" dir="rtl">
        <p className="chs-panel-h">הערה {n.label} · {pageLabel(p)}</p>
        <p className="chs-text">{linkify(noteText(p, n))}</p>
        {n.ref && <p><TextLink href={sefaria(n.ref)}>פתיחת המקור: {n.ref.book} {n.ref.c}:{n.ref.v}</TextLink></p>}
        {n.tanya && <p><Link to={`/tanya/${n.tanya}`}>פתיחה בספרייה: תניא, {TANYA[n.tanya - 1].part === 1 ? 'ליקוטי אמרים, ' : ''}{TANYA[n.tanya - 1].title}</Link></p>}
        {!n.ref && !n.tanya && <p className="chs-dim">המקור הזה טרם בספרייה, ולכן אין קישור. הוא יקושר כשהספר ייכנס.</p>}
        {n.tscan && <p className="chs-dim">נוסח ההערה נקרא מהסריקה (פנימי מיזג או השמיט אותה) ולא הוגה.</p>}
        {n.anchored && n.src === 'scan' && <p className="chs-dim">מקום העוגן אומת מול הסריקה (הדפסה 9).</p>}
        {n.anchored && n.src !== 'scan' && <p className="chs-dim">מקום העוגן נלקח מספרת ה-OCR ולא אומת מול הסריקה. ספרות OCR טועות לפעמים.</p>}
        {!n.anchored && <p className="chs-dim">העוגן של ההערה בגוף הדף לא זוהה. נרשם בסוף הדף.</p>}
        <button type="button" className="file-button is-compact" data-variant="secondary" onClick={onClose}>סגירה</button>
    </div>;
}

function Reader({ id }: { id: string }) {
    const p = pageById(id);
    const [jumpId, setJumpId] = useState(id);
    const [sel, setSel] = useState<number | null>(null);
    const [para, setPara] = useState<number | null>(null);
    const idx = DATA.pages.indexOf(p);
    const prev = DATA.pages[idx - 1], next = DATA.pages[idx + 1];
    const selNote = p.notes.find((x: any) => x.n === sel);
    const st = pageStatus(p);
    const paraNotes = para === null ? [] : p.paras[para].filter((s: any) => s.k === 'n').map((s: any) => p.notes.find((x: any) => x.n === s.n));
    const comm = para === null ? [] : (COMMENTARIES[`${p.id}:${para}`] ?? []);
    return <>
        <Header title="לקוטי שיחות, כרך א (יידיש)" />
        <div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary><label className="chs-part">דילוג בקריאה<select value={jumpId} onChange={e => { setPara(null); setSel(null); setJumpId(e.target.value); }}>{DATA.pages.map((x: any) => <option key={x.id} value={x.id}>{pageLabel(x)}</option>)}</select></label><Link className="chs-go" to={`/read/${jumpId}`} onClick={readerTop}>מעבר לעמוד</Link></details><span className="chs-dim">טקסט לא מוגה</span></div>
        <Group label={pageLabel(p)} heading>
            <Paragraph>מקור: <TextLink href={`https://pnimi.org/page/${p.id}`}>ספריית פנימי, לקוטי שיחות כרך א</TextLink>.</Paragraph>
            <Callout title="טקסט לא מוגה (OCR)" tone="warning">הנוסח כאן הופק בזיהוי תווים מסריקה ויש בו שגיאות. מצב העמוד: {STATUS_LABEL[st]}.</Callout>
            <p className="chs-nav">
                {prev ? <Link className="file-button is-compact" data-variant="secondary" to={`/read/${prev.id}`}>העמוד הקודם</Link> : <span />}
                {next ? <Link className="file-button is-compact" data-variant="secondary" to={`/read/${next.id}`}>העמוד הבא</Link> : <span />}
            </p>
            <div key={id}>
                {p.paras.map((segs: any[], pi: number) => <p key={pi} className={'chs-body' + (para === pi ? ' is-sel' : '')} onClick={() => setPara(pi === para ? null : pi)}>
                    {segs.map((s, si) => s.k === 't' ? <span key={si}>{s.v}</span> :
                        <button key={si} type="button" className="chs-mark" onClick={e => { e.stopPropagation(); setSel(s.n); }}>{p.notes.find((x: any) => x.n === s.n)?.label}</button>)}
                </p>)}
            </div>
            {selNote && <NotePanel p={p} n={selNote} onClose={() => setSel(null)} />}
            {para !== null && <div className="chs-panel" dir="rtl">
                <p className="chs-panel-h">פסקה {para + 1}: הערות ופירושים</p>
                {paraNotes.length === 0 && comm.length === 0 && <p className="chs-dim">אין הערות מעוגנות בפסקה הזו, ואין עדיין פירושים עליה.</p>}
                {paraNotes.map((n: any) => <p key={n.n}><button type="button" className="chs-link" onClick={() => setSel(n.n)}>הערה {n.n}</button>: {noteText(p, n).slice(0, 90)}</p>)}
                {comm.map((c, i) => <p key={i}><b>{c.by}:</b> {c.text}</p>)}
            </div>}
        </Group>
        <Group label={`הערות העמוד (${p.notes.length})`} heading>
            <Rows>{p.notes.map((n: any) => <Row key={n.n} name={`הערה ${n.label}${n.anchored ? (n.src === 'scan' ? ' · עוגן מאומת' : ' · עוגן לפי OCR') : ' · עוגן לא זוהה'}`} detail={linkify(noteText(p, n)) as any} />)}</Rows>
        </Group>
    </>;
}


// --- full-corpus search (assets: shard-<hex>.zip + searchmeta.zip at site root)
const SHARD_CACHE: Record<string, any> = {};
let SEARCH_META: any = null;
let LKSY10_INDEX: Record<string, number[]> | null = null;
let LKSY11_INDEX: Record<string, number[]> | null = null;
const shardKey = (word: string) => /^[0-9\u05d0-\u05ea]/.test(word) ? word.codePointAt(0)!.toString(16) : '78';
async function fetchGzJson(url: string): Promise<any> {
    const stream = (await fetch(url)).body!.pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(stream).text());
}
const SEARCH_FINALS: Record<string, string> = { '\u05da': '\u05db', '\u05dd': '\u05de', '\u05df': '\u05e0', '\u05e3': '\u05e4', '\u05e5': '\u05e6' };
function searchNorm(s: string): string {
    return s.normalize('NFKD').replace(/[\u0591-\u05c7\u0300-\u036f]/g, '')
        .replace(/[\u05f3\u05f4'"]/g, '')
        .replace(/[^0-9A-Za-z\u05d0-\u05ea\s]/g, ' ')
        .replace(/[\u05da\u05dd\u05df\u05e3\u05e5]/g, c => SEARCH_FINALS[c] ?? c)
        .toLowerCase();
}
let VOLUME_ONE_INDEX: Map<string, number[]> | null = null;
function volumeOneIndex() {
    if (VOLUME_ONE_INDEX) return VOLUME_ONE_INDEX;
    const idx = new Map<string, number[]>();
    DATA.pages.forEach((p: any, i: number) => {
        const text = p.paras.map((para: any[]) => para.map((seg: any) => seg.k === 't' ? seg.v : ' ').join('')).join(' ');
        for (const word of new Set(searchNorm(text).split(/\s+/).filter(w => w.length >= 2))) {
            const hits = idx.get(word);
            if (hits) hits.push(i);
            else idx.set(word, [i]);
        }
    });
    VOLUME_ONE_INDEX = idx;
    return idx;
}
const SA_PI: Record<string, number> = { sa_oh1: 0, sa_oh2: 1, sa_oh3: 2, sa_oh4: 3, sa_yd: 4, sa_hm: 5, sa_ko: 6, sa_ko2: 7, sa_ko3: 8, sa_ko4: 9, sa_ko5: 10, sa_ko6: 11, sa_mp: 12 };
type NewBookSearch = Record<string, { rows: {sec:string, pg:string}[]; post: Record<string, number[]> }>;
let CH005Search: Promise<NewBookSearch> | null = null;
function loadCH005Search() {
    if (!CH005Search) CH005Search = fetchGzJson(new URL('./search-newbooks.zip', import.meta.url).href).catch(() => { CH005Search = null; return {}; });
    return CH005Search;
}
function SearchAll() {
    const [q, setQ] = useState('');
    const [st, setSt] = useState<'idle' | 'busy' | 'done' | 'err'>('idle');
    const [rows, setRows] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const go = async () => {
        const terms = Array.from(new Set(searchNorm(q).split(/\s+/).filter(w => w.length >= 2)));
        if (!terms.length) { setRows([]); setTotal(0); setSt('done'); return; }
        setSt('busy');
        const newBooksPromise = loadCH005Search();
        try {
            if (!SEARCH_META) SEARCH_META = await fetchGzJson('./searchmeta.zip?v=2');
            if (!LKSY10_INDEX) LKSY10_INDEX = await fetchGzJson('./search-lksy10-r192idx1.zip');
            if (!LKSY11_INDEX) LKSY11_INDEX = await fetchGzJson('./search-lksy11-7b8b2f15.zip');
            const corrected = new Map<number, Record<string, number[]> | null>([
                [SEARCH_META.books.findIndex((book: {name: string}) => book.name === 'lksy10'), LKSY10_INDEX],
                [SEARCH_META.books.findIndex((book: {name: string}) => book.name === 'lksy11'), LKSY11_INDEX],
            ]);
            if (corrected.has(-1) || [...corrected.values()].some(index => !index)) throw new Error('Missing corrected volume index');
            const hexes = Array.from(new Set(terms.map(shardKey)));
            await Promise.all(hexes.map(async h => { SHARD_CACHE[h] ??= await fetchGzJson(`./shard-${h}.zip?v=2`); }));
            const hits = new Map<string, number>();
            for (const t of terms) {
                const post: [number, number[]][] = SHARD_CACHE[shardKey(t)]?.[t] ?? [];
                const pairs: unknown[] = Array.isArray(post) ? (typeof post[0] === 'number' ? [post] : post) : [];
                const active = pairs.filter((pair): pair is [number, number[]] => Array.isArray(pair) && typeof pair[0] === 'number' && Array.isArray(pair[1]) && !corrected.has(pair[0]));
                for (const [bi, index] of corrected) {
                    if (index && Object.prototype.hasOwnProperty.call(index, t)) active.push([bi, index[t]]);
                }
                for (const [bi, pis] of active) for (const pi of pis) {
                    const k = bi + ':' + pi;
                    hits.set(k, (hits.get(k) ?? 0) + 1);
                }
            }
            const out: any[] = [];
            for (const [k, c] of hits) {
                if (c !== terms.length) continue;
                const [bi, pi] = k.split(':').map(Number);
                const book = SEARCH_META.books[bi];
                if (!book) continue;
                const m = book.meta?.[pi] ?? {};
                const saPi = SA_PI[book.name];
                const title = saPi !== undefined ? 'שולחן ערוך אדמו״ר הזקן · ' + SA_PARTS[saPi].name : (BOOKS[book.name]?.title ?? book.name);
                out.push({ k, to: saPi !== undefined ? '/sa' : '/' + book.name, nav: saPi !== undefined ? { book: 'sa', pi: saPi, ui: pi } : { book: book.name, ui: pi }, title, sec: m.sec ?? '', pg: m.pg ?? ('עמוד ' + (pi + 1)) });
            }
            const v1 = volumeOneIndex();
            const wanted = (v1.get(terms[0]) ?? []).filter(i => terms.slice(1).every(w => v1.get(w)?.includes(i)));
            for (const i of wanted) {
                const p = DATA.pages[i];
                out.push({ k: 'v1:' + p.id, to: '/read/' + p.id, nav: null, title: 'לקוטי שיחות, כרך א (יידיש)', sec: DATA.units[p.unit - 1].name, pg: 'עמוד ' + p.printed });
            }
            const newBooks = await newBooksPromise;
            for (const [name, entry] of Object.entries(newBooks)) {
                const first = Object.hasOwn(entry.post, terms[0]) ? entry.post[terms[0]] : [];
                for (const i of first) {
                    if (!terms.slice(1).every(t => Object.hasOwn(entry.post, t) && entry.post[t].includes(i))) continue;
                    const r = entry.rows[i];
                    if (r) out.push({k: name + ':' + i, to: '/' + name, nav: {book: name, ui: i}, title: BOOKS[name].title, sec: r.sec, pg: r.pg});
                }
            }
            out.sort((a, b) => a.title.localeCompare(b.title, 'he') || String(a.pg).localeCompare(String(b.pg), 'he'));
            setTotal(out.length); setRows(out.slice(0, 60)); setSt('done');
        } catch { setSt('err'); }
    };
    return <Group label="חיפוש בכל המאגר" heading>
        <label className="chs-search"><span>חיפוש בטקסט של כל הספרים</span><input type="search" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') go(); }} placeholder="מילה או כמה מילים, למשל: מאלמים אלומים" /></label>
        <p><button className="file-button is-compact" type="button" onClick={go} disabled={st === 'busy'}>{st === 'busy' ? 'מחפש…' : 'חיפוש'}</button></p>
        {st === 'err' && <Paragraph>החיפוש נכשל. נסו שוב.</Paragraph>}
        {st === 'done' && <Paragraph>{total === 0 ? 'לא נמצאו תוצאות.' : `${new Intl.NumberFormat('he').format(total)} תוצאות${total > rows.length ? `, מוצגות ${rows.length} ראשונות` : ''}:`}</Paragraph>}
        <div className="chs-books">{rows.map(r => <Link key={r.k} to={r.to} className="chs-book" onClick={() => { readerTop(); if (r.nav) goNav(r.nav); }}>
            <span><strong className="file-hover-underline">{r.title}</strong><small>{r.sec ? r.sec + ' · ' : ''}{r.pg}</small></span><span aria-hidden="true">‹</span>
        </Link>)}</div>
    </Group>;
}

function Library() {
    const [query, setQuery] = useState('');
    const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0591-\u05c7׳״'"’]/g, '').replace(/ליקוט/g, 'לקוט');
    const groups = ['אדמו״ר הזקן', 'אדמו״ר האמצעי', 'הצמח צדק', 'הרבי', 'אדמו״ר הרש״ב', 'אדמו״ר הריי״צ', 'אדמו״ר מהר״ש', 'הבעל שם טוב', 'המגיד ממזריטש'];
    const mids = ['/imrei', '/maem', '/ora', '/torathaim'];
    const tz = ['/ordevarimi', '/orbamidbariv', '/orbamidbariii', '/orbamidbarii', '/orbamidbari', '/orbereishitii', '/orbereishiti', '/ornach1', '/ornach3', '/ornach2', '/orester', '/ordevarimiv', '/ordevarimiii', '/ordevarimii', '/ordevarimv', '/orshemotvi', '/orbamidbarvi', '/orshemotvii', '/orshemotviii', '/orshemotiv', '/orbamidbarv', '/orshemotii', '/orshemoti', '/ordevarimvi', '/orshemotv', '/orshemotiii', '/orbereishitvii', '/orbereishitvi', '/orbereishitiv', '/orbereishitiii', '/dmz', '/yahel', '/maamtz', '/chakira', '/igrottz', '/orvayikra', '/orbereishitv', '/chanukahor', '/orhatorah'];
    const titles: Record<string, string> = { '/tanya/1': 'תניא', '/sa': 'שולחן ערוך אדמו״ר הזקן', '/dshalom': 'שולחן ערוך עם ביאור דברי שלום' };
    const books = WORKS.map(w => {
        const to = w.to ?? (w.name.startsWith('תניא') ? `/tanya/${TANYA[0].n}` : `/read/${DATA.pages[0].id}`);
        const title = titles[to] ?? (to.startsWith('/read/') ? 'לקוטי שיחות, כרך א (יידיש)' : BOOKS[to.slice(1)]?.title ?? w.name);
        const group = to === '/rayatzsichos5706-10' ? groups[5] : to === '/rayatzsichos5688-91' ? groups[5] : to === '/rayatzsichos5680-87' ? groups[5] : to === '/igmittel' ? groups[1] : to === '/tzavaat' ? groups[7] : ['/maggidortorah', '/maggiddevarav'].includes(to) ? groups[8] : to.startsWith('/igray') ? groups[5] : (to.startsWith('/igreb') || to.startsWith('/igscan')) ? groups[3] : to === '/kst' ? groups[7] : (to === '/torasshmuel5642' || to === '/torasshmuel5641' || to === '/torasshmuel5640' || to === '/torasshmuel5639' || to === '/torasshmuel5638' || to === '/torasshmuel5637' || to === '/torasshmuel5636' || to === '/torasshmuel5635' || to === '/torasshmuel5634' || to === '/torasshmuel5633' || to === '/torasshmuel5632' || to === '/torasshmuel5631' || to === '/torasshmuel5630' || to === '/torasshmuel5626' || to === '/torasshmuel5627' || to === '/torasshmuel5628' || to === '/torasshmuel5629') ? groups[6] : (to === '/rayatz568081' || to === '/rayatz568283') ? groups[5] : (to.startsWith('/read/') || to === '/lksy2' || to === '/lksy3' || to === '/lksy4' || to === '/lksy5' || to === '/lksy6' || to === '/lksy7' || to === '/lksy8' || to === '/lksy9' || to === '/lksy10' || to === '/lksy11' || to === '/lksy12' || to === '/lksy13' || to === '/lksy14' || to === '/lksy15' || to === '/lksy16' || to === '/lksy17' || to === '/lksy18' || to === '/lksy19' || to === '/lksy20' || to === '/lksy21' || to === '/lksy22' || to === '/lksy23' || to === '/lksy24' || to === '/lksy25' || to === '/lksy26' || to === '/lksy27' || to === '/lksy28' || to === '/lksy29' || to === '/lksy30' || to === '/lksy31' || to === '/lksy32' || to === '/lksy33' || to === '/lksy34' || to === '/lksy35' || to === '/lksy36' || to === '/lksy37' || to === '/lksy38' || to === '/lksy39') ? groups[3] : (to.startsWith('/rashab') || to === '/hemshech5666' || to === '/hemshech5672' || to === '/hemshech5672ii' || to === '/hemshech5672iii') ? groups[4] : mids.includes(to) ? groups[1] : tz.includes(to) ? groups[2] : groups[0];
        return {...w, title, to, group};
    }).filter(b => normalize(`${b.title} ${b.name} ${b.group}`).includes(normalize(query.trim()))).sort((a,b) => {
        const vol = (p: string) => p.match(/^\/(igreb|igscan|igrayscan|igray)(\d+)$/);
        const aa = vol(a.to), bb = vol(b.to);
        if (aa && bb) return groups.indexOf(a.group) - groups.indexOf(b.group) || Number(aa[2]) - Number(bb[2]);
        return Number(!!bb) - Number(!!aa);
    });
    return <>
        <Header title="מאגר כתבי חסידות חב״ד" intro="בחרו ספר והתחילו לקרוא." />
        <label className="chs-search"><span>חיפוש ספר</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="שם הספר או האדמו״ר" /></label>
        <SearchAll />
        {books.length === 0 && <Paragraph>לא נמצאו ספרים שמתאימים לחיפוש.</Paragraph>}
        {[groups[7], groups[8], ...groups.slice(0,3), groups[6], groups[4], groups[5], groups[3]].map(g => {
            const list = books.filter(b => b.group === g);
            return list.length ? <Group key={g} label={g} heading><div className="chs-books">{list.map(b => <Link key={b.to} to={b.to} className="chs-book" onClick={readerTop}>
                <span><strong className="file-hover-underline">{b.title}</strong><small>{new Intl.NumberFormat('he').format(b.pages)} {b.unit ?? 'עמודים'}{b.to === '/orvayikra' ? ' · כולל OCR בהוספות כרך א' : ''}</small></span><span aria-hidden="true">‹</span>
            </Link>)}</div></Group> : null;
        })}
        <nav className="file-nav" aria-label="מפתחות ומקורות"><NavLink to="/verses" onClick={readerTop}>מפתח פסוקים</NavLink><NavLink to="/sections" onClick={readerTop}>מפתח סעיפים</NavLink><NavLink to="/arch" onClick={readerTop}>על המאגר והמקורות</NavLink></nav>
    </>;
}

const readerTop = () => window.scrollTo(0, 0);
const firstReadable = (rows: any[], id = '') => {
    const preferred: Record<string, string> = {orvayikra: 'ויקרא כרך א › ויקרא', orbereishitv: 'בראשית כרך ה › ויצא'};
    const good = (r: any) => Array.isArray(r.paras) && r.paras.join(' ').trim().length >= 100;
    if (id === 'kst') return rows.findIndex(r => r.sec === 'חלק ראשון' && r.printed === 'א');
    if (id === 'siddurdach') { const b = rows.findIndex(r => r.scanPage === 11); if(b >= 0) return b; }
    if (id.startsWith('mmyear')) { const b = rows.findIndex(r => r.sec === 'מאמרים' || r.sec.endsWith(' › מאמרים')); if(b >= 0) return b; }
    const n = rows.findIndex(r => good(r) && (preferred[id] ? r.sec === preferred[id] : !/פתח דבר|מפתח|דף השער|מראי מקומות|שער פנימי/.test(r.sec ?? '')));
    return n >= 0 ? n : 0;
};
function JumpMenus({ units, sec, cur, selectSection, goto, label = "עמוד" }: any) {
    const secs: string[] = Array.from(new Set(units.map((x: any) => x.sec))) as string[];
    return <div className="chs-jumps">
        <label>חלק בספר<select value={sec ?? ''} onChange={e => selectSection(e.target.value)}>{secs.map(s => <option key={s} value={s}>{s}</option>)}</select></label>
        <label>{label}<select value={cur ?? ''} onChange={e => goto(+e.target.value)}>{units.map((x: any, i: number) => x.sec === sec ? <option key={i} value={i}>{x.pg}</option> : null)}</select></label>
    </div>;
}

function TanyaReader({ n }: { n: number }) {
    const c = TANYA[n - 1];
    const [jumpChapter, setJumpChapter] = useState(String(n));
    const [para, setPara] = useState<number | null>(null);
    const here = para === null ? [] : c.biur.filter((b: any) => b.p === para);
    const loose = c.biur.filter((b: any) => b.p === null);
    return <>
        <Header title="תניא" />
        <div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary><label className="chs-part">דילוג בקריאה<select value={jumpChapter} onChange={e => { setPara(null);  setJumpChapter(e.target.value); }}>{TANYA.map((x: any) => <option key={x.n} value={x.n}>{x.title}</option>)}</select></label><Link className="chs-go" to={`/tanya/${jumpChapter}`} onClick={readerTop}>מעבר לפרק</Link></details><span className="chs-dim">טקסט לא מוגה</span></div>
        <Group label={`תניא, ${c.part === 1 ? 'ליקוטי אמרים, ' : ''}${c.title}`} heading>
            <Callout title="ביאורים נפתחים מהטקסט" tone="note">לחיצה על פסקה פותחת את הביאורים שנקשרו אליה ({c.biur.filter((b: any) => b.p !== null).length} מתוך {c.biur.length} בפרק זה). ביאורים שלא נקשרו לפסקה מופיעים בסוף הפרק.</Callout>
            <p className="chs-nav">
                {n > 1 ? <Link className="file-button is-compact" data-variant="secondary" to={`/tanya/${n - 1}`}>הפרק הקודם</Link> : <span />}
                {n < TANYA.length ? <Link className="file-button is-compact" data-variant="secondary" to={`/tanya/${n + 1}`}>הפרק הבא</Link> : <span />}
            </p>
            <div key={n}>{c.paras.map((p: any, i: number) => <p key={i} className={'chs-body' + (para === i ? ' is-sel' : '')} onClick={() => setPara(i === para ? null : i)}>
                {p.g ? <b>הגהה: </b> : null}{vlRender(p.t, (VL as any).tanya?.[String(n - 1)]?.[String(i)])}{c.biur.some((b: any) => b.p === i) ? <span className="chs-mark">{c.biur.filter((b: any) => b.p === i).length}</span> : null}
            </p>)}</div>
            {para !== null && <div className="chs-panel" dir="rtl">
                <p className="chs-panel-h">ביאורי תניא (שימחוביץ) לפסקה {para + 1}: {here.length}</p>
                {here.length === 0 && <p className="chs-dim">לא נקשרו ביאורים לפסקה הזו.</p>}
                {here.map((b: any, i: number) => <p key={i}>{b.t}</p>)}
            </div>}
        </Group>
        {loose.length > 0 && <Group label={`ביאורים בפרק שלא נקשרו לפסקה (${loose.length})`} heading>
            <Rows>{loose.map((b: any, i: number) => <Row key={i} name={`ביאור ${i + 1}`} detail={b.t} />)}</Rows>
        </Group>}
        <Paragraph>מצוטט ב-{c.cit} עמודים בפנימי. מקור: <TextLink href={`https://pnimi.org/page/${c.pid}`}>ספריית פנימי, עמוד {c.pid}</TextLink>.</Paragraph>
    </>;
}


async function unzb(p: Promise<any>): Promise<any[]> {
    const url: string = (await p).default;
    const stream = (await fetch(url)).body!.pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(stream).text());
}
async function unz(p: Promise<any>): Promise<any[]> {
    const b64: string = (await p).default;
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
    return JSON.parse(await new Response(stream).text());
}

const PN = ['rashab5651', 'rashab5646-5650', 'rashab5643-5645', 'rashab5680', 'rashab5679', 'rashab5678', 'rashab5677', 'rashab5672-5676', 'rashab5671', 'rashab5670', 'rashab5669', 'rashab5668', 'rashab5665', 'rashab5664', 'rashab5663', 'rashab5660-5662', 'rashab5652-5653', 'rashab5658', 'rashab5657', 'rashab5655-5656', 'rashab5654', 'ordevarimi', 'orbamidbariv', 'orbamidbariii', 'orbamidbarii', 'orbamidbari', 'orbereishitii', 'orbereishiti', 'ornach1', 'ornach3', 'ornach2', 'orester', 'igrayscan15', 'mmyear5573', 'mmyear5572', 'mmyear5571', 'igscan19', 'igscan20', 'igscan21', 'igscan22', 'igscan23', 'igscan24', 'igscan25', 'igscan26', 'igscan27', 'igscan28', 'igscan29', 'igscan30', 'igscan31', 'igscan32', 'igscan11', 'igscan12', 'igscan13', 'igscan14', 'igscan15', 'igscan16', 'igscan17', 'igscan18', 'igscan06', 'igscan07', 'igscan08', 'igscan09', 'igscan10', 'igscan03', 'igscan04', 'igscan05', 'igray17', 'igray16', 'igreb2', 'igray14', 'igreb1', 'siddurdach', 'mmyear5570', 'mmyear5568', 'mmyear5567', 'mmyear5565', 'mmyear5564', 'mmyear5563', 'mmyear5562', 'kst', 'lksy39', 'lksy38', 'lksy37', 'lksy36', 'lksy35', 'lksy34', 'lksy33', 'lksy32', 'lksy31', 'lksy30', 'lksy29', 'lksy28', 'lksy27', 'lksy26', 'lksy25', 'lksy24', 'lksy23', 'lksy22', 'lksy21', 'lksy20', 'lksy19', 'lksy18', 'lksy17', 'lksy16', 'lksy15', 'lksy14', 'lksy13', 'lksy12', 'lksy11', 'lksy10', 'lksy9', 'lksy8', 'lksy7', 'lksy6', 'lksy5', 'lksy4', 'lksy3', 'lksy2', 'torasshmuel5642', 'torasshmuel5641', 'torasshmuel5640', 'torasshmuel5639', 'torasshmuel5638', 'torasshmuel5637', 'torasshmuel5636', 'torasshmuel5635', 'torasshmuel5634', 'torasshmuel5633', 'torasshmuel5632', 'torasshmuel5631', 'torasshmuel5630', 'torasshmuel5629', 'torasshmuel5628', 'torasshmuel5627', 'torasshmuel5626', 'rayatz568283', 'rayatz568081', 'rashab5659', 'rashab566667', 'hemshech5666', 'ordevarimiv', 'ordevarimiii', 'ordevarimii', 'ordevarimv', 'orshemotvi', 'orbamidbarvi', 'orshemotvii', 'hemshech5672iii', 'orshemotviii', 'hemshech5672ii', 'orshemotiv', 'orbamidbarv', 'orshemotii', 'orshemoti', 'ordevarimvi', 'orshemotv', 'orshemotiii', 'hemshech5672', 'orbereishitvii', 'orbereishitvi', 'orbereishitiv', 'orbereishitiii', 'orvayikra', 'orbereishitv', 'chanukahor', 'orhatorah', 'torathaim', 'igrottz', 'chakira', 'maamtz', 'yahel', 'dmz', 'ora', 'maem', 'imrei', 'dshalom', 'mm', 'bz', 'shut', 'piskei', 'igrot'];
const BOOKS: Record<string, { title: string; load: () => Promise<any[]>; loadC: () => Promise<any[]> }> = {
    'rayatzsichos5706-10': { title: 'ספר השיחות אדמו״ר הריי״צ, תש״ו–ה׳שי״ת', load: () => unzb(Promise.resolve({default:new URL('./rayatzsichos5706-10.zip', import.meta.url).href})), loadC: async () => [] },
    'rayatzsichos5688-91': { title: 'ספר השיחות אדמו״ר הריי״צ, תרפ״ח–תרצ״א', load: () => unzb(Promise.resolve({default:new URL('./rayatzsichos5688-91.zip', import.meta.url).href})), loadC: async () => [] },
    'rayatzsichos5680-87': { title: 'ספר השיחות אדמו״ר הריי״צ, תר״פ–תרפ״ז', load: () => unzb(Promise.resolve({default:new URL('./rayatzsichos5680-87.zip', import.meta.url).href})), loadC: async () => [] },
    'igmittel': { title: 'אגרות קודש אדמו״ר האמצעי', load: () => unzb(Promise.resolve({default:new URL('./igmittel.zip', import.meta.url).href})), loadC: async () => [] },
    maggiddevarav: { title: 'מגיד דבריו ליעקב', load: () => unzb(Promise.resolve({default:new URL('./maggiddevarav.zip', import.meta.url).href})), loadC: async () => [] },
    maggidortorah: { title: 'אור תורה לרב המגיד ממזריטש', load: () => unzb(Promise.resolve({default:new URL('./maggidortorah.zip', import.meta.url).href})), loadC: async () => [] },
    tzavaat: { title: 'צוואת הריב״ש', load: () => unzb(Promise.resolve({default:new URL('./tzavaat.zip', import.meta.url).href})), loadC: async () => [] },
    hemshech5672ii: { title: 'המשך תער״ב, חלק שני', load: () => unzb(Promise.resolve({default:new URL('./hemshech5672ii.zip', import.meta.url).href})), loadC: async () => [] },
    hemshech5672iii: { title: 'המשך תער״ב, חלק שלישי', load: () => unzb(Promise.resolve({default:new URL('./hemshech5672iii.zip', import.meta.url).href})), loadC: async () => [] },
    rashab566667: { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ו–תרס״ז', load: () => unzb(Promise.resolve({default:new URL('./rashab566667.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5655-5656': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ה–תרנ״ו', load: () => unzb(Promise.resolve({default:new URL('./rashab5655-5656.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5657': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ז', load: () => unzb(Promise.resolve({default:new URL('./rashab5657.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5658': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ח', load: () => unzb(Promise.resolve({default:new URL('./rashab5658.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5652-5653': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ב–תרנ״ג', load: () => unzb(Promise.resolve({default:new URL('./rashab5652-5653.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5660-5662': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תר״ס–תרס״ב', load: () => unzb(Promise.resolve({default:new URL('./rashab5660-5662.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5663': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ג', load: () => unzb(Promise.resolve({default:new URL('./rashab5663.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5664': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ד', load: () => unzb(Promise.resolve({default:new URL('./rashab5664.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5665': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ה', load: () => unzb(Promise.resolve({default:new URL('./rashab5665.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5668': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ח', load: () => unzb(Promise.resolve({default:new URL('./rashab5668.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5669': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרס״ט', load: () => unzb(Promise.resolve({default:new URL('./rashab5669.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5670': { title: 'ספר המאמרים לאדמו״ר הרש״ב, עת״ר', load: () => unzb(Promise.resolve({default:new URL('./rashab5670.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5671': { title: 'ספר המאמרים לאדמו״ר הרש״ב, אעת״ר', load: () => unzb(Promise.resolve({default:new URL('./rashab5671.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5672-5676': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תער״ב–תרע״ו', load: () => unzb(Promise.resolve({default:new URL('./rashab5672-5676.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5677': { title: 'ספר המאמרים לאדמו״ר הרש״ב, עזר״ת', load: () => unzb(Promise.resolve({default:new URL('./rashab5677.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5678': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרע״ח', load: () => unzb(Promise.resolve({default:new URL('./rashab5678.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5679': { title: 'ספר המאמרים לאדמו״ר הרש״ב, עטר״ת', load: () => unzb(Promise.resolve({default:new URL('./rashab5679.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5680': { title: 'ספר המאמרים לאדמו״ר הרש״ב, פר״ת', load: () => unzb(Promise.resolve({default:new URL('./rashab5680.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5643-5645': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרמ״ג–תרמ״ה', load: () => unzb(Promise.resolve({default:new URL('./rashab5643-5645.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5646-5650': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרמ״ו–תר״נ', load: () => unzb(Promise.resolve({default:new URL('./rashab5646-5650.zip', import.meta.url).href})), loadC: async () => [] },
    'rashab5651': { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״א', load: () => unzb(Promise.resolve({default:new URL('./rashab5651.zip', import.meta.url).href})), loadC: async () => [] },
    rashab5654: { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ד', load: () => unzb(Promise.resolve({default:new URL('./rashab5654.zip', import.meta.url).href})), loadC: async () => [] },
    rashab5659: { title: 'ספר המאמרים לאדמו״ר הרש״ב, תרנ״ט', load: () => unzb(Promise.resolve({default:new URL('./rashab5659.zip', import.meta.url).href})), loadC: async () => [] },
    rayatz568081: { title: 'ספר המאמרים לאדמו״ר הריי״צ, תר״פ–תרפ״א', load: () => unzb(Promise.resolve({default:new URL('./rayatz568081.zip', import.meta.url).href})), loadC: async () => [] },
    rayatz568283: { title: 'ספר המאמרים לאדמו״ר הריי״צ, תרפ״ב–תרפ״ג', load: () => unzb(Promise.resolve({default:new URL('./rayatz568283.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5638: { title: 'תורת שמואל, תרל״ח', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5638.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5562: { title: 'מאמרי אדמו״ר הזקן, תקס״ב (חלקים א וב)', load: () => unzb(Promise.resolve({default:new URL('./mmyear5562.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5563: { title: 'מאמרי אדמו״ר הזקן, תקס״ג (חלקים א וב)', load: () => unzb(Promise.resolve({default:new URL('./mmyear5563.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5564: { title: 'מאמרי אדמו״ר הזקן, תקס״ד', load: () => unzb(Promise.resolve({default:new URL('./mmyear5564.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5565: { title: 'מאמרי אדמו״ר הזקן, תקס״ה (חלקים א וב)', load: () => unzb(Promise.resolve({default:new URL('./mmyear5565.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5567: { title: 'מאמרי אדמו״ר הזקן, תקס״ז', load: () => unzb(Promise.resolve({default:new URL('./mmyear5567.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5568: { title: 'מאמרי אדמו״ר הזקן, תקס״ח (חלקים א וב)', load: () => unzb(Promise.resolve({default:new URL('./mmyear5568.zip', import.meta.url).href})), loadC: async () => [] },
    igreb1: { title: 'אגרות קודש הרבי, כרך א', load: () => unzb(Promise.resolve({default:new URL('./igreb1.zip', import.meta.url).href})), loadC: async () => [] },
    igray14: { title: 'אגרות קודש אדמו״ר הריי״צ, כרך יד', load: () => unzb(Promise.resolve({default:new URL('./igray14.zip', import.meta.url).href})), loadC: async () => [] },
    igreb2: { title: 'אגרות קודש הרבי, כרך ב', load: () => unzb(Promise.resolve({default:new URL('./igreb2.zip', import.meta.url).href})), loadC: async () => [] },
    igray16: { title: 'אגרות קודש אדמו״ר הריי״צ, כרך טז', load: () => unzb(Promise.resolve({default:new URL('./igray16.zip', import.meta.url).href})), loadC: async () => [] },
    igray17: { title: 'אגרות קודש אדמו״ר הריי״צ, כרך יז', load: () => unzb(Promise.resolve({default:new URL('./igray17.zip', import.meta.url).href})), loadC: async () => [] },
    igscan05: { title: 'אגרות קודש הרבי, כרך ה', load: () => unzb(Promise.resolve({default:new URL('./igscan05.zip', import.meta.url).href})), loadC: async () => [] },
    igscan04: { title: 'אגרות קודש הרבי, כרך ד', load: () => unzb(Promise.resolve({default:new URL('./igscan04.zip', import.meta.url).href})), loadC: async () => [] },
    igscan03: { title: 'אגרות קודש הרבי, כרך ג', load: () => unzb(Promise.resolve({default:new URL('./igscan03.zip', import.meta.url).href})), loadC: async () => [] },
    igscan10: { title: 'אגרות קודש הרבי, כרך י', load: () => unzb(Promise.resolve({default:new URL('./igscan10.zip', import.meta.url).href})), loadC: async () => [] },
    igscan09: { title: 'אגרות קודש הרבי, כרך ט', load: () => unzb(Promise.resolve({default:new URL('./igscan09.zip', import.meta.url).href})), loadC: async () => [] },
    igscan08: { title: 'אגרות קודש הרבי, כרך ח', load: () => unzb(Promise.resolve({default:new URL('./igscan08.zip', import.meta.url).href})), loadC: async () => [] },
    igscan07: { title: 'אגרות קודש הרבי, כרך ז', load: () => unzb(Promise.resolve({default:new URL('./igscan07.zip', import.meta.url).href})), loadC: async () => [] },
    igscan06: { title: 'אגרות קודש הרבי, כרך ו', load: () => unzb(Promise.resolve({default:new URL('./igscan06.zip', import.meta.url).href})), loadC: async () => [] },
    igscan18: { title: 'אגרות קודש הרבי, כרך יח', load: () => unzb(Promise.resolve({default:new URL('./igscan18.zip', import.meta.url).href})), loadC: async () => [] },
    igscan17: { title: 'אגרות קודש הרבי, כרך יז', load: () => unzb(Promise.resolve({default:new URL('./igscan17.zip', import.meta.url).href})), loadC: async () => [] },
    igscan16: { title: 'אגרות קודש הרבי, כרך טז', load: () => unzb(Promise.resolve({default:new URL('./igscan16.zip', import.meta.url).href})), loadC: async () => [] },
    igscan15: { title: 'אגרות קודש הרבי, כרך טו', load: () => unzb(Promise.resolve({default:new URL('./igscan15.zip', import.meta.url).href})), loadC: async () => [] },
    igscan14: { title: 'אגרות קודש הרבי, כרך יד', load: () => unzb(Promise.resolve({default:new URL('./igscan14.zip', import.meta.url).href})), loadC: async () => [] },
    igscan13: { title: 'אגרות קודש הרבי, כרך יג', load: () => unzb(Promise.resolve({default:new URL('./igscan13.zip', import.meta.url).href})), loadC: async () => [] },
    igscan12: { title: 'אגרות קודש הרבי, כרך יב', load: () => unzb(Promise.resolve({default:new URL('./igscan12.zip', import.meta.url).href})), loadC: async () => [] },
    igscan11: { title: 'אגרות קודש הרבי, כרך יא', load: () => unzb(Promise.resolve({default:new URL('./igscan11.zip', import.meta.url).href})), loadC: async () => [] },
    igscan32: { title: 'אגרות קודש הרבי, כרך לב', load: () => unzb(Promise.resolve({default:new URL('./igscan32.zip', import.meta.url).href})), loadC: async () => [] },
    igscan31: { title: 'אגרות קודש הרבי, כרך לא', load: () => unzb(Promise.resolve({default:new URL('./igscan31.zip', import.meta.url).href})), loadC: async () => [] },
    igscan30: { title: 'אגרות קודש הרבי, כרך ל', load: () => unzb(Promise.resolve({default:new URL('./igscan30.zip', import.meta.url).href})), loadC: async () => [] },
    igscan29: { title: 'אגרות קודש הרבי, כרך כט', load: () => unzb(Promise.resolve({default:new URL('./igscan29.zip', import.meta.url).href})), loadC: async () => [] },
    igscan28: { title: 'אגרות קודש הרבי, כרך כח', load: () => unzb(Promise.resolve({default:new URL('./igscan28.zip', import.meta.url).href})), loadC: async () => [] },
    igscan27: { title: 'אגרות קודש הרבי, כרך כז', load: () => unzb(Promise.resolve({default:new URL('./igscan27.zip', import.meta.url).href})), loadC: async () => [] },
    igscan26: { title: 'אגרות קודש הרבי, כרך כו', load: () => unzb(Promise.resolve({default:new URL('./igscan26.zip', import.meta.url).href})), loadC: async () => [] },
    igscan25: { title: 'אגרות קודש הרבי, כרך כה', load: () => unzb(Promise.resolve({default:new URL('./igscan25.zip', import.meta.url).href})), loadC: async () => [] },
    igscan24: { title: 'אגרות קודש הרבי, כרך כד', load: () => unzb(Promise.resolve({default:new URL('./igscan24.zip', import.meta.url).href})), loadC: async () => [] },
    igscan23: { title: 'אגרות קודש הרבי, כרך כג', load: () => unzb(Promise.resolve({default:new URL('./igscan23.zip', import.meta.url).href})), loadC: async () => [] },
    igscan22: { title: 'אגרות קודש הרבי, כרך כב', load: () => unzb(Promise.resolve({default:new URL('./igscan22.zip', import.meta.url).href})), loadC: async () => [] },
    igscan21: { title: 'אגרות קודש הרבי, כרך כא', load: () => unzb(Promise.resolve({default:new URL('./igscan21.zip', import.meta.url).href})), loadC: async () => [] },
    igscan20: { title: 'אגרות קודש הרבי, כרך כ', load: () => unzb(Promise.resolve({default:new URL('./igscan20.zip', import.meta.url).href})), loadC: async () => [] },
    igscan19: { title: 'אגרות קודש הרבי, כרך יט', load: () => unzb(Promise.resolve({default:new URL('./igscan19.zip', import.meta.url).href})), loadC: async () => [] },
    siddurdach: { title: 'סידור עם דא״ח', load: () => unzb(Promise.resolve({default:new URL('./siddurdach.zip', import.meta.url).href})), loadC: async () => [] },
    igrayscan15: { title: 'אגרות קודש אדמו״ר הריי״צ, כרך טו', load: () => unzb(Promise.resolve({default:new URL('./igrayscan15.zip', import.meta.url).href})), loadC: async () => [] },
    orester: { title: 'אור התורה, מגילת אסתר', load: () => unzb(Promise.resolve({default:new URL('./orester.zip', import.meta.url).href})), loadC: async () => [] },
    ornach2: { title: 'אור התורה, נביאים וכתובים, כרך ב׳', load: () => unzb(Promise.resolve({default:new URL('./ornach2.zip', import.meta.url).href})), loadC: async () => [] },
    ornach3: { title: 'אור התורה, נביאים וכתובים, כרך ג׳', load: () => unzb(Promise.resolve({default:new URL('./ornach3.zip', import.meta.url).href})), loadC: async () => [] },
    ornach1: { title: 'אור התורה, נביאים וכתובים, כרך א׳', load: () => unzb(Promise.resolve({default:new URL('./ornach1.zip', import.meta.url).href})), loadC: async () => [] },
    orbereishiti: { title: 'אור התורה, בראשית, כרך א׳', load: () => unzb(Promise.resolve({default:new URL('./orbereishiti.zip', import.meta.url).href})), loadC: async () => [] },
    orbereishitii: { title: 'אור התורה, בראשית, כרך ב׳', load: () => unzb(Promise.resolve({default:new URL('./orbereishitii.zip', import.meta.url).href})), loadC: async () => [] },
    orbamidbari: { title: 'אור התורה, במדבר, כרך א׳', load: () => unzb(Promise.resolve({default:new URL('./orbamidbari.zip', import.meta.url).href})), loadC: async () => [] },
    orbamidbarii: { title: 'אור התורה, במדבר, כרך ב׳', load: () => unzb(Promise.resolve({default:new URL('./orbamidbarii.zip', import.meta.url).href})), loadC: async () => [] },
    orbamidbariii: { title: 'אור התורה, במדבר, כרך ג׳', load: () => unzb(Promise.resolve({default:new URL('./orbamidbariii.zip', import.meta.url).href})), loadC: async () => [] },
    orbamidbariv: { title: 'אור התורה, במדבר, כרך ד׳', load: () => unzb(Promise.resolve({default:new URL('./orbamidbariv.zip', import.meta.url).href})), loadC: async () => [] },
    ordevarimi: { title: 'אור התורה, דברים, כרך א׳', load: () => unzb(Promise.resolve({default:new URL('./ordevarimi.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5573: { title: 'מאמרי אדמו״ר הזקן, תקע״ג', load: () => unzb(Promise.resolve({default:new URL('./mmyear5573.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5572: { title: 'מאמרי אדמו״ר הזקן, תקע״ב', load: () => unzb(Promise.resolve({default:new URL('./mmyear5572.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5571: { title: 'מאמרי אדמו״ר הזקן, תקע״א', load: () => unzb(Promise.resolve({default:new URL('./mmyear5571.zip', import.meta.url).href})), loadC: async () => [] },
    mmyear5570: { title: 'מאמרי אדמו״ר הזקן, תק״ע', load: () => unzb(Promise.resolve({default:new URL('./mmyear5570.zip', import.meta.url).href})), loadC: async () => [] },
    kst: { title: 'כתר שם טוב השלם', load: () => unzb(Promise.resolve({default:new URL('./kst.zip', import.meta.url).href})), loadC: async () => [] },
    lksy39: { title: 'לקוטי שיחות, כרך לט (דברים)', load: () => unzb(Promise.resolve({default:new URL('./lksy39.zip', import.meta.url).href})), loadC: async () => [] },
    lksy38: { title: 'לקוטי שיחות, כרך לח (במדבר)', load: () => unzb(Promise.resolve({default:new URL('./lksy38.zip', import.meta.url).href})), loadC: async () => [] },
    lksy37: { title: 'לקוטי שיחות, כרך לז (ויקרא)', load: () => unzb(Promise.resolve({default:new URL('./lksy37.zip', import.meta.url).href})), loadC: async () => [] },
    lksy36: { title: 'לקוטי שיחות, כרך לו (שמות)', load: () => unzb(Promise.resolve({default:new URL('./lksy36.zip', import.meta.url).href})), loadC: async () => [] },
    lksy35: { title: 'לקוטי שיחות, כרך לה (בראשית)', load: () => unzb(Promise.resolve({default:new URL('./lksy35.zip', import.meta.url).href})), loadC: async () => [] },
    lksy34: { title: 'לקוטי שיחות, כרך לד (דברים)', load: () => unzb(Promise.resolve({default:new URL('./lksy34.zip', import.meta.url).href})), loadC: async () => [] },
    lksy33: { title: 'לקוטי שיחות, כרך לג (במדבר)', load: () => unzb(Promise.resolve({default:new URL('./lksy33.zip', import.meta.url).href})), loadC: async () => [] },
    lksy32: { title: 'לקוטי שיחות, כרך לב (ויקרא)', load: () => unzb(Promise.resolve({default:new URL('./lksy32.zip', import.meta.url).href})), loadC: async () => [] },
    lksy31: { title: 'לקוטי שיחות, כרך לא (שמות)', load: () => unzb(Promise.resolve({default:new URL('./lksy31.zip', import.meta.url).href})), loadC: async () => [] },
    lksy30: { title: 'לקוטי שיחות, כרך ל (בראשית)', load: () => unzb(Promise.resolve({default:new URL('./lksy30.zip', import.meta.url).href})), loadC: async () => [] },
    lksy29: { title: 'לקוטי שיחות, כרך כט (דברים)', load: () => unzb(Promise.resolve({default:new URL('./lksy29.zip', import.meta.url).href})), loadC: async () => [] },
    lksy28: { title: 'לקוטי שיחות, כרך כח (במדבר)', load: () => unzb(Promise.resolve({default:new URL('./lksy28.zip', import.meta.url).href})), loadC: async () => [] },
    lksy27: { title: 'לקוטי שיחות, כרך כז (ויקרא)', load: () => unzb(Promise.resolve({default:new URL('./lksy27.zip', import.meta.url).href})), loadC: async () => [] },
    lksy26: { title: 'לקוטי שיחות, כרך כו (שמות)', load: () => unzb(Promise.resolve({default:new URL('./lksy26.zip', import.meta.url).href})), loadC: async () => [] },
    lksy25: { title: 'לקוטי שיחות, כרך כה (בראשית)', load: () => unzb(Promise.resolve({default:new URL('./lksy25.zip', import.meta.url).href})), loadC: async () => [] },
    lksy24: { title: 'לקוטי שיחות, כרך כד (דברים)', load: () => unzb(Promise.resolve({default:new URL('./lksy24.zip', import.meta.url).href})), loadC: async () => [] },
    lksy23: { title: 'לקוטי שיחות, כרך כג (במדבר)', load: () => unzb(Promise.resolve({default:new URL('./lksy23.zip', import.meta.url).href})), loadC: async () => [] },
    lksy22: { title: 'לקוטי שיחות, כרך כב (ויקרא)', load: () => unzb(Promise.resolve({default:new URL('./lksy22.zip', import.meta.url).href})), loadC: async () => [] },
    lksy21: { title: 'לקוטי שיחות, כרך כא (שמות)', load: () => unzb(Promise.resolve({default:new URL('./lksy21.zip', import.meta.url).href})), loadC: async () => [] },
    lksy20: { title: 'לקוטי שיחות, כרך כ (בראשית)', load: () => unzb(Promise.resolve({default:new URL('./lksy20.zip', import.meta.url).href})), loadC: async () => [] },
    lksy19: { title: 'לקוטי שיחות, כרך יט (דברים)', load: () => unzb(Promise.resolve({default:new URL('./lksy19.zip', import.meta.url).href})), loadC: async () => [] },
    lksy18: { title: 'לקוטי שיחות, כרך יח (במדבר)', load: () => unzb(Promise.resolve({default:new URL('./lksy18.zip', import.meta.url).href})), loadC: async () => [] },
    lksy17: { title: 'לקוטי שיחות, כרך יז (ויקרא)', load: () => unzb(Promise.resolve({default:new URL('./lksy17.zip', import.meta.url).href})), loadC: async () => [] },
    lksy16: { title: 'לקוטי שיחות, כרך טז (שמות)', load: () => unzb(Promise.resolve({default:new URL('./lksy16.zip', import.meta.url).href})), loadC: async () => [] },
    lksy15: { title: 'לקוטי שיחות, כרך טו (בראשית)', load: () => unzb(Promise.resolve({default:new URL('./lksy15.zip', import.meta.url).href})), loadC: async () => [] },
    lksy14: { title: 'לקוטי שיחות, כרך יד (דברים)', load: () => unzb(Promise.resolve({default:new URL('./lksy14.zip', import.meta.url).href})), loadC: async () => [] },
    lksy13: { title: 'לקוטי שיחות, כרך יג (במדבר)', load: () => unzb(Promise.resolve({default:new URL('./lksy13.zip', import.meta.url).href})), loadC: async () => [] },
    lksy12: { title: 'לקוטי שיחות, כרך יב (ויקרא)', load: () => unzb(Promise.resolve({default:new URL('./lksy12.zip', import.meta.url).href})), loadC: async () => [] },
    lksy11: { title: 'לקוטי שיחות, כרך יא (שמות)', load: () => unzb(Promise.resolve({default:new URL('./lksy11.zip', import.meta.url).href})), loadC: async () => [] },
    lksy10: { title: 'לקוטי שיחות, כרך י (בראשית)', load: () => unzb(Promise.resolve({default:new URL('./lksy10.zip', import.meta.url).href})), loadC: async () => [] },
    lksy9: { title: 'לקוטי שיחות, כרך ט (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy9.zip', import.meta.url).href})), loadC: async () => [] },
    lksy8: { title: 'לקוטי שיחות, כרך ח (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy8.zip', import.meta.url).href})), loadC: async () => [] },
    lksy7: { title: 'לקוטי שיחות, כרך ז (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy7.zip', import.meta.url).href})), loadC: async () => [] },
    lksy6: { title: 'לקוטי שיחות, כרך ו (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy6.zip', import.meta.url).href})), loadC: async () => [] },
    lksy5: { title: 'לקוטי שיחות, כרך ה (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy5.zip', import.meta.url).href})), loadC: async () => [] },
    lksy4: { title: 'לקוטי שיחות, כרך ד (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy4.zip', import.meta.url).href})), loadC: async () => [] },
    lksy3: { title: 'לקוטי שיחות, כרך ג (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy3.zip', import.meta.url).href})), loadC: async () => [] },
    lksy2: { title: 'לקוטי שיחות, כרך ב (יידיש)', load: () => unzb(Promise.resolve({default:new URL('./lksy2.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5642: { title: 'תורת שמואל, תרמ״ב', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5642.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5641: { title: 'תורת שמואל, תרמ״א', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5641.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5640: { title: 'תורת שמואל, תר״ם', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5640.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5639: { title: 'תורת שמואל, תרל״ט', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5639.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5637: { title: 'תורת שמואל, תרל״ז', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5637.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5636: { title: 'תורת שמואל, תרל״ו', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5636.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5635: { title: 'תורת שמואל, תרל״ה', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5635.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5634: { title: 'תורת שמואל, תרל״ד', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5634.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5633: { title: 'תורת שמואל, תרל״ג', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5633.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5632: { title: 'תורת שמואל, תרל״ב', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5632.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5631: { title: 'תורת שמואל, תרל״א', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5631.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5630: { title: 'תורת שמואל, תר״ל', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5630.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5629: { title: 'תורת שמואל, תרכ״ט', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5629.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5628: { title: 'תורת שמואל, תרכ״ח', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5628.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5627: { title: 'תורת שמואל, תרכ״ז', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5627.zip', import.meta.url).href})), loadC: async () => [] },
    torasshmuel5626: { title: 'תורת שמואל, תרכ״ו', load: () => unzb(Promise.resolve({default:new URL('./torasshmuel5626.zip', import.meta.url).href})), loadC: async () => [] },
    hemshech5666: { title: 'המשך יום טוב של ראש השנה תרס״ו', load: () => unzb(Promise.resolve({default:new URL('./hemshech5666.zip', import.meta.url).href})), loadC: async () => [] },
    hemshech5672: { title: 'המשך תער״ב, חלק ראשון', load: () => unzb(Promise.resolve({default:new URL('./hemshech5672.zip', import.meta.url).href})), loadC: async () => [] },
    torahor: { title: 'תורה אור', load: () => unzb(Promise.resolve({default:new URL('./torahor.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./torahor_c.zip', import.meta.url).href})) },
    mm: { title: 'מאמרי אדמו״ר הזקן', load: () => unzb(Promise.resolve({default:new URL('./mm.zip', import.meta.url).href})), loadC: async () => [] },
    bz: { title: 'ביאורי הזהר', load: () => unzb(Promise.resolve({default:new URL('./bz.zip', import.meta.url).href})), loadC: async () => [] },
    dshalom: { title: 'שוע״ר עם ביאור דברי שלום', load: () => unzb(Promise.resolve({default:new URL('./dshalom.zip', import.meta.url).href})), loadC: async () => [] },
    imrei: { title: 'אמרי בינה', load: () => unzb(Promise.resolve({default:new URL('./imrei.zip', import.meta.url).href})), loadC: async () => [] },
    maem: { title: 'מאמרי אדמו״ר האמצעי', load: () => unzb(Promise.resolve({default:new URL('./maem.zip', import.meta.url).href})), loadC: async () => [] },
    ora: { title: 'שערי אורה', load: () => unzb(Promise.resolve({default:new URL('./ora.zip', import.meta.url).href})), loadC: async () => [] },
    shut: { title: 'שו״ת אדמו״ר הזקן', load: () => unzb(Promise.resolve({default:new URL('./shut.zip', import.meta.url).href})), loadC: async () => [] },
    piskei: { title: 'פסקי הסידור', load: () => unzb(Promise.resolve({default:new URL('./piskei.zip', import.meta.url).href})), loadC: async () => [] },
    igrot: { title: 'אגרות קודש אדמו״ר הזקן', load: () => unzb(Promise.resolve({default:new URL('./igrot.zip', import.meta.url).href})), loadC: async () => [] },
    dmz: { title: 'דרך מצותיך (הצמח צדק)', load: () => unzb(Promise.resolve({default:new URL('./dmz.zip', import.meta.url).href})), loadC: async () => [] },
    yahel: { title: 'יהל אור על תהלים (הצמח צדק)', load: () => unzb(Promise.resolve({default:new URL('./yahel.zip', import.meta.url).href})), loadC: async () => [] },
    maamtz: { title: 'מאמרי אדמו״ר הצמח צדק', load: () => unzb(Promise.resolve({default:new URL('./maamtz.zip', import.meta.url).href})), loadC: async () => [] },
    chakira: { title: 'ספר החקירה (הצמח צדק)', load: () => unzb(Promise.resolve({default:new URL('./chakira.zip', import.meta.url).href})), loadC: async () => [] },
    igrottz: { title: 'אגרות קודש אדמו״ר הצמח צדק', load: () => unzb(Promise.resolve({default:new URL('./igrottz.zip', import.meta.url).href})), loadC: async () => [] },
    torathaim: { title: 'תורת חיים (אדמו״ר האמצעי)', load: () => unzb(Promise.resolve({default:new URL('./torathaim.zip', import.meta.url).href})), loadC: async () => [] },
    orvayikra: { title: 'אור התורה, ויקרא כרכים א–ד', load: () => unzb(Promise.resolve({default:new URL('./orvayikra.zip', import.meta.url).href})), loadC: async () => [] },
    orbereishitiii: { title: 'אור התורה, בראשית כרך ג', load: () => unzb(Promise.resolve({default:new URL('./orbereishitiii.zip', import.meta.url).href})), loadC: async () => [] },
    orbereishitiv: { title: 'אור התורה, בראשית כרך ד', load: () => unzb(Promise.resolve({default:new URL('./orbereishitiv.zip', import.meta.url).href})), loadC: async () => [] },
    orbereishitv: { title: 'אור התורה, בראשית כרך ה', load: () => unzb(Promise.resolve({default:new URL('./orbereishitv.zip', import.meta.url).href})), loadC: async () => [] },
    orbereishitvi: { title: 'אור התורה, בראשית כרך ו', load: () => unzb(Promise.resolve({default:new URL('./orbereishitvi.zip', import.meta.url).href})), loadC: async () => [] },
    orbereishitvii: { title: 'אור התורה, בראשית כרך ז', load: () => unzb(Promise.resolve({default:new URL('./orbereishitvii.zip', import.meta.url).href})), loadC: async () => [] },
    orshemotiii: { title: 'אור התורה, שמות כרך ג', load: () => unzb(Promise.resolve({default:new URL('./orshemotiii.zip', import.meta.url).href})), loadC: async () => [] },
    orshemotv: { title: 'אור התורה, שמות כרך ה', load: () => unzb(Promise.resolve({default:new URL('./orshemotv.zip', import.meta.url).href})), loadC: async () => [] },
    ordevarimvi: { title: 'אור התורה, דברים כרך ו', load: () => unzb(Promise.resolve({default:new URL('./ordevarimvi.zip', import.meta.url).href})), loadC: async () => [] },
    orshemoti: { title: 'אור התורה, שמות כרך א', load: () => unzb(Promise.resolve({default:new URL('./orshemoti.zip', import.meta.url).href})), loadC: async () => [] },
    orshemotii: { title: 'אור התורה, שמות כרך ב', load: () => unzb(Promise.resolve({default:new URL('./orshemotii.zip', import.meta.url).href})), loadC: async () => [] },
    orbamidbarv: { title: 'אור התורה, במדבר כרך ה', load: () => unzb(Promise.resolve({default:new URL('./orbamidbarv.zip', import.meta.url).href})), loadC: async () => [] },
    orshemotiv: { title: 'אור התורה, שמות כרך ד', load: () => unzb(Promise.resolve({default:new URL('./orshemotiv.zip', import.meta.url).href})), loadC: async () => [] },
    orshemotvii: { title: 'אור התורה, שמות כרך ז', load: () => unzb(Promise.resolve({default:new URL('./orshemotvii.zip', import.meta.url).href})), loadC: async () => [] },
    orbamidbarvi: { title: 'אור התורה, במדבר כרך ו', load: () => unzb(Promise.resolve({default:new URL('./orbamidbarvi.zip', import.meta.url).href})), loadC: async () => [] },
    orshemotvi: { title: 'אור התורה, שמות כרך ו', load: () => unzb(Promise.resolve({default:new URL('./orshemotvi.zip', import.meta.url).href})), loadC: async () => [] },
    ordevarimiv: { title: 'אור התורה, דברים כרך ד', load: () => unzb(Promise.resolve({default:new URL('./ordevarimiv.zip', import.meta.url).href})), loadC: async () => [] },
    ordevarimiii: { title: 'אור התורה, דברים כרך ג', load: () => unzb(Promise.resolve({default:new URL('./ordevarimiii.zip', import.meta.url).href})), loadC: async () => [] },
    ordevarimii: { title: 'אור התורה, דברים כרך ב', load: () => unzb(Promise.resolve({default:new URL('./ordevarimii.zip', import.meta.url).href})), loadC: async () => [] },
    ordevarimv: { title: 'אור התורה, דברים כרך ה', load: () => unzb(Promise.resolve({default:new URL('./ordevarimv.zip', import.meta.url).href})), loadC: async () => [] },
    orshemotviii: { title: 'אור התורה, שמות כרך ח', load: () => unzb(Promise.resolve({default:new URL('./orshemotviii.zip', import.meta.url).href})), loadC: async () => [] },
    chanukahor: { title: 'אור התורה, בראשית כרך ה: חנוכה', load: () => unzb(Promise.resolve({default:new URL('./chanukahor.zip', import.meta.url).href})), loadC: async () => [] },
    orhatorah: { title: 'אור התורה (הצמח צדק, חלקי)', load: () => unzb(Promise.resolve({default:new URL('./orhatorah.zip', import.meta.url).href})), loadC: async () => [] },
    lt: { title: 'לקוטי תורה', load: () => unzb(Promise.resolve({default:new URL('./lt.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./lt_c.zip', import.meta.url).href})) },
};

type ActiveMark = { para: number; mark: number; label: string };
const notePrefix = /^([0-9]+\*{0,2}|\*|[א-ת׳״'"]{1,6})\.\s+/u;
const normalizeNoteLabel = (s: string) => s.replace(/[׳״'"]/g, '');
function OpenNote({label, text, context}: {label: string; text: string; context?: 'oh' | 'x'}) {
    const el = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const panel = el.current;
        if (!panel) return;
        const rect = panel.getBoundingClientRect();
        if (rect.top > window.innerHeight - 110 || rect.top < 0) panel.scrollIntoView({block: 'start'});
    }, [label, text]);
    return <div ref={el} className="chs-panel chs-inline-note" role="status" dir="rtl"><p className="chs-panel-h">הערה {label}</p><p className="chs-footnote-text">{linkify(text, context)}</p></div>;
}
function InlineNotes({unit, selected, onSelect}: {unit: any; selected: ActiveMark | null; onSelect: (v: ActiveMark | null) => void}) {
    const notes = new Map<string, string | null>();
    for (const nt of (unit.notes || []) as string[]) {
        const m = nt.match(notePrefix);
        if (!m) continue;
        const k = normalizeNoteLabel(m[1]);
        const text = nt.slice(m[0].length).trim();
        if (text) notes.set(k, notes.has(k) ? null : text);
    }
    const unlinked = 'לא נמצא נוסח תואם להערה זו בעמוד';
    return <>{unit.paras.map((t: string, i: number) => <React.Fragment key={i}>
        <p className="chs-body">{t.replace(/\[(?:oldpage_[א-ת׳״'"]+|[א-ת׳״'"]+_oldpage)\]\s*/g, '').split(/⟦([0-9]+\*{0,2}|\*|[א-ת׳״'"]{1,6})⟧/u).map((x, j) => {
            if (j % 2 === 0) return <React.Fragment key={j}>{x}</React.Fragment>;
            const k = normalizeNoteLabel(x);
            const text = notes.get(k);
            const visibleLabel = unit.noteLabels?.[k] ?? x;
            if (!text) return <sup key={j} className="chs-mark-missing" title={notes.has(k) ? 'כמה הערות נושאות סימן זה. נוסחן מופיע בהערות העמוד.' : unlinked}>{x}</sup>;
            const open = selected?.para === i && selected.mark === j;
            return <button key={j} type="button" className="chs-mark" aria-label={`הערה ${visibleLabel}`} aria-expanded={open} onClick={() => onSelect(open ? null : {para: i, mark: j, label: k})}>{visibleLabel}</button>;
        })}</p>
        {selected?.para === i && notes.get(selected.label) && <OpenNote label={unit.noteLabels?.[selected.label] ?? selected.label} text={notes.get(selected.label)!} />}
    </React.Fragment>)}</>;
}

const PROOF: Record<string, number> = { lksy10: 184, lksy11: 120 };

function BookReader({ id }: { id: string }) {
    const B = BOOKS[id];
    const [units, setUnits] = useState<any[] | null>(null);
    const [cites, setCites] = useState<any[] | null>(null);
    const [sec, setSec] = useState<string | null>(null);
    const [cur, setCur] = useState<number | null>(null);
    const [openN, setOpenN] = useState<{ para: number; mark: number; label: string } | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let live = true;
        B.load().then(rows => {
            if (!live) return;
            if (!rows.length) { setFailed(true); return; }
            const n = firstReadable(rows, id);
            setUnits(rows); setCur(n); setSec(rows[n].sec);
        }).catch(() => { if (live) setFailed(true); });
        return () => { live = false; };
    }, [id]);
    useEffect(() => { setOpenN(null); }, [cur]);
    useEffect(() => {
        if (!units) return;
        const take = () => { const w = NAV.pending; if (w && w.book === id && units[w.ui]) { NAV.pending = null; setCur(w.ui); setSec(units[w.ui].sec); window.scrollTo?.(0, 0); } };
        take(); window.addEventListener('chs-nav', take); return () => window.removeEventListener('chs-nav', take);
    }, [units, id]);
    if (!units) return <Group label={B.title} heading><Paragraph>{failed ? 'לא ניתן לטעון את הטקסט. נסו לרענן את הדף.' : 'טוען את הטקסט…'}</Paragraph></Group>;
    const u = cur === null ? null : units[cur];
    const pageProofread = !!u && PROOF[id] >= u.n;
    const libraryBook = ['rayatzsichos5706-10', 'rayatzsichos5688-91', 'igmittel', 'rayatzsichos5680-87'].includes(id);
    const newDigitalBook = ['rayatzsichos5706-10', 'rayatzsichos5688-91', 'rayatzsichos5680-87', 'igmittel', 'tzavaat', 'maggidortorah', 'maggiddevarav'].includes(id);
    const igros = (id.startsWith('igray') && !id.startsWith('igrayscan')) || id.startsWith('igreb');
    const igScan = id.startsWith('igscan') || id.startsWith('igrayscan');
    const scanFirst = igScan || id === 'rashab5643-5645' || id === 'rashab5646-5650' || id === 'rashab5651' || id === 'rashab5680' || id === 'rashab5679' || id === 'rashab5678' || id === 'rashab5677' || id === 'rashab5672-5676' || id === 'rashab5671' || id === 'rashab5670' || id === 'rashab5669' || id === 'rashab5668' || id === 'rashab5665' || id === 'rashab5664' || id === 'rashab5663' || id === 'rashab5660-5662' || id === 'rashab5652-5653' || id === 'rashab5658' || id === 'rashab5657' || id === 'rashab5655-5656' || id === 'rashab5654' || id === 'ordevarimi' || id === 'orbamidbariv' || id === 'orbamidbariii' || id === 'orbamidbarii' || id === 'orbamidbari' || id === 'orbereishitii' || id === 'orbereishiti' || id === 'ornach1' || id === 'ornach3' || id === 'ornach2' || id === 'orester' || id === 'mmyear5573' || id === 'mmyear5572' || id === 'mmyear5571' || (id === 'mmyear5570' && !!u?.edition?.includes('קונטרס הוספות'));
    const goto = (n: number) => { setCur(n); setSec(units[n].sec); window.scrollTo?.(0, 0); };
    const openCites = () => { if (!cites) B.loadC().then(setCites); };
    return <>
        <Header title={B.title} />
        <div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary>
            <JumpMenus units={units} sec={sec} cur={cur} selectSection={(part: string) => goto(units.findIndex((x: any) => x.sec === part))} goto={goto} label={igros ? "איגרת" : id === 'igmittel' ? 'יחידה' : (id === "kst" || (newDigitalBook && !libraryBook)) ? "סימן" : "עמוד"} />
        </details><span className="chs-dim">{pageProofread ? 'הוגה מול הסריקה' : 'טקסט לא מוגה'}</span></div>
        {u && <Group label={`${u.sec === u.pg ? u.sec : u.sec + ' · ' + u.pg}${u.of ? ` (${u.k} מתוך ${u.of})` : ''}`} heading>
            <p className="chs-nav">
                {cur! > 0 ? <button type="button" className="file-button is-compact" data-variant="secondary" onClick={() => goto(cur! - 1)}>הקודם</button> : <span />}
                {cur! < units.length - 1 ? <button type="button" className="file-button is-compact" data-variant="secondary" onClick={() => goto(cur! + 1)}>הבא</button> : <span />}
            </p>
            {newDigitalBook && <Paragraph>מקור: {u.edition}. <TextLink href={u.sourceUrl}>{(id === 'maggidortorah' || libraryBook) ? 'ספריית חב״ד ליובאוויטש' : 'ספריא'}</TextLink>{u.editionUrl && <> · <TextLink href={u.editionUrl}>הדפוס שבבסיס התמלול</TextLink></>}</Paragraph>}
            {id === 'maggiddevarav' && <Callout title="זמינות הנוסח" tone="note">בספריא, במהדורת קורץ תקמ״א, לא מופיע טקסט לסימנים 61 ו־128. הם לא הושלמו ממקור אחר.</Callout>}
            {igros && <Paragraph>מקור: {u.edition}. <TextLink href={u.sourceUrl || u.libUrl}>האיגרת באתר המקור</TextLink>{u.sourceUrl && u.sourceUrl !== u.libUrl ? <> · <TextLink href={u.libUrl}>האיגרת בספריית ליובאוויטש</TextLink></> : null}. טקסט לא מוגה.</Paragraph>}
            {scanFirst && <Callout title="לקריאה, פתחו את הסריקה המקורית" tone="note">{(igScan || id === 'rashab5643-5645' || id === 'rashab5646-5650' || id === 'rashab5651' || id === 'rashab5680' || id === 'rashab5679' || id === 'rashab5678' || id === 'rashab5677' || id === 'rashab5672-5676' || id === 'rashab5671' || id === 'rashab5670' || id === 'rashab5669' || id === 'rashab5668' || id === 'rashab5665' || id === 'rashab5664' || id === 'rashab5663' || id === 'rashab5660-5662' || id === 'rashab5652-5653' || id === 'rashab5658' || id === 'rashab5657' || id === 'rashab5655-5656' || id === 'rashab5654' || id === 'ordevarimi' || id === 'orbamidbariv' || id === 'orbamidbariii' || id === 'orbamidbarii' || id === 'orbamidbari' || id === 'orbereishitii' || id === 'orbereishiti' || id === 'ornach1' || id === 'ornach3' || id === 'ornach2' || id === 'orester' || id === 'mmyear5573' || id === 'mmyear5572' || id === 'mmyear5571') ? 'טקסט לא מוגה. ה־OCR עשוי להיות משובש. ' : 'ה־OCR בקונטרס משובש ואינו תחליף לסריקה. '}<TextLink href={(id === 'rashab5643-5645' || id === 'rashab5646-5650' || id === 'rashab5651' || id === 'rashab5680' || id === 'rashab5679' || id === 'rashab5678' || id === 'rashab5677' || id === 'rashab5672-5676' || id === 'rashab5671' || id === 'rashab5670' || id === 'rashab5669' || id === 'rashab5668' || id === 'rashab5665' || id === 'rashab5664' || id === 'rashab5663' || id === 'rashab5652-5653' || id === 'rashab5658' || id === 'mmyear5573' || id.startsWith('igrayscan')) ? u.scanUrl : `${u.scanUrl}#page=${u.scanPage}`}>{(id === 'rashab5643-5645' || id === 'rashab5646-5650' || id === 'rashab5651' || id === 'rashab5680' || id === 'rashab5679' || id === 'rashab5678' || id === 'rashab5677' || id === 'rashab5672-5676' || id === 'rashab5671' || id === 'rashab5670' || id === 'rashab5669' || id === 'rashab5668' || id === 'rashab5665' || id === 'rashab5664' || id === 'rashab5663' || id === 'rashab5652-5653' || id === 'rashab5658') ? 'לקובץ הסריקה, עמוד PDF ' : (id === 'mmyear5573' || id.startsWith('igrayscan')) ? 'לסריקה, דף ' : 'לסריקה, עמוד PDF '}{u.scanPage}</TextLink>. {u.edition}.{id === 'rashab5660-5662' && (u.scanPage === 174 || u.scanPage === 173) && ' שני עמודים נסרקו בקובץ בסדר הפוך. כאן הם מסודרים לפי הדפוס.'}{id === 'ornach3' && u.scanPage === 2 && ' מקור הסריקה שיבץ דף זה בתחילת הקובץ. כאן הוא מופיע לפי סדר הדפוס.'}{id === 'ornach1' && u.n === 1 && ' כפילויות שבקובץ הסריקה מופיעות בקורא פעם אחת בלבד.'}</Callout>}
            <details key={`ocr-${u.n}`} open={!scanFirst} className={scanFirst ? 'chs-ocr-fallback' : 'chs-ocr-normal'}><summary hidden={!scanFirst}>הצגת טקסט OCR משובש (לא מוגה)</summary>
            <div key={u.n}>{igros ? u.paras.map((t: string, i: number) => <p key={i} className="chs-body" dir="auto">{t}</p>) : libraryBook ? <InlineNotes unit={u} selected={openN} onSelect={setOpenN} /> : newDigitalBook ? u.paras.map((t: string, i: number) => <p key={i} className="chs-body" dir="auto">{t}</p>) : PN.includes(id) ? <InlineNotes unit={u} selected={openN} onSelect={setOpenN} /> : u.paras.map((t: string, i: number) => <p key={i} className="chs-body">{vlRender(t, (VL as any)[id === 'lt' ? 'lt' : 'to']?.[String(cur)]?.[String(i)])}</p>)}</div></details>
            {!newDigitalBook && !PN.includes(id) && <details onToggle={e => (e.target as HTMLDetailsElement).open && openCites()}>
                <summary>הפניות לעמוד זה מתוך פנימי ({u.cit})</summary>
                {!cites ? <p className="chs-dim">טוען...</p> : (cites[cur!] || []).map((c: any, i: number) => <div key={i}><p className="chs-panel-h">{c.h}</p>{c.l.map((l: string, j: number) => <p key={j} className="chs-dim">{l}</p>)}</div>)}
            </details>}
            {u.notes?.length > 0 && <details key={`notes-${u.n}`}><summary>{id === "kst" ? "הערות ומראי מקומות" : "כל הערות העמוד"} ({u.notes.length})</summary>{u.notes.map((nt: string, i: number) => <p key={i} className="chs-footnote-text">{linkify(libraryBook ? nt.replace(/^([0-9]+)\.\s*/, (_: string, key: string) => `${u.noteLabels?.[key] ?? key}. `) : nt)}</p>)}</details>}
            {u.looseNotes?.length > 0 && <details><summary>{newDigitalBook ? 'הערות ומראי מקומות במהדורה הדיגיטלית' : 'הערות מהסריקה, לא מוגהות ולא מקושרות'} ({u.looseNotes.length})</summary>{u.looseNotes.map((nt: string, i: number) => <p key={i} className="chs-dim">{nt}</p>)}</details>}
            {igros && u.igNotes?.length > 0 && <details key={`ig-notes-${u.n}`}><summary>הערות המהדורה ({u.igNotes.length})</summary>{u.igNotes.map((t: string, i: number) => <p key={i} className="chs-footnote-text" dir="auto">{t}</p>)}</details>}
            {!newDigitalBook && !igros && !igScan && id !== 'rashab5655-5656' && id !== 'rashab5658' && id !== 'rashab5657' && id !== 'rashab5658' && id !== 'rashab5643-5645' && id !== 'rashab5646-5650' && id !== 'rashab5651' && id !== 'rashab5680' && id !== 'rashab5679' && id !== 'rashab5678' && id !== 'rashab5677' && id !== 'rashab5672-5676' && id !== 'rashab5671' && id !== 'rashab5670' && id !== 'rashab5669' && id !== 'rashab5668' && id !== 'rashab5665' && id !== 'rashab5664' && id !== 'rashab5663' && id !== 'rashab5660-5662' && id !== 'rashab5652-5653' && id !== 'rashab5654' && id !== 'ordevarimi' && id !== 'orbamidbariv' && id !== 'orbamidbariii' && id !== 'orbamidbarii' && id !== 'orbamidbari' && id !== 'orbereishitii' && id !== 'orbereishiti' && id !== 'ornach1' && id !== 'ornach3' && id !== 'ornach2' && id !== 'orester' && id !== 'mmyear5573' && id !== 'mmyear5572' && id !== 'mmyear5571' && <Paragraph>{id === 'siddurdach' ? <>מקור הטקסט: {u.edition}. <TextLink href={u.scanUrl}>סריקת מקדש מלך, עמוד PDF {u.scanPage}</TextLink>. טקסט לא מוגה.</> : id.startsWith('mmyear') ? <>מקור הטקסט: {u.edition}. <TextLink href={`${u.scanUrl}#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. טקסט לא מוגה.</> : id === 'kst'  ? <>מקור הטקסט וההערות: <TextLink href={`https://www.chabadlibrary.org/books/${u.libIds[0]}`}>ספריית חב״ד ליובאוויטש, כתר שם טוב, {u.sec}, {u.pg}</TextLink>. מהדורת דפוס להשוואה: <TextLink href="https://hebrewbooks.org/pdfpager.aspx?pgnum=1&amp;req=16081">כתר שם טוב השלם, קה״ת, ברוקלין, תשס״ד (2004), HebrewBooks מס׳ 16081</TextLink>. טקסט לא מוגה.</> : id === 'lksy39'  ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לט ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://media.col.org.il/files/uploads/original/2018/11/15403109595bcf47af6643e905757.pdf#page=${u.scanPage}`}>סריקת חב״ד און ליין (COL), עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, הדפסה שלישית (2006), © 2001. טקסט לא מוגה.</> : <>מקור הטקסט: תעתיק בעזרת OCR והשוואה לסריקה מתוך <TextLink href={`https://media.col.org.il/files/uploads/original/2018/11/15403109595bcf47af6643e905757.pdf#page=${u.scanPage}`}>סריקת חב״ד און ליין (COL), עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, הדפסה שלישית (2006), © 2001. טקסט לא מוגה.</>) : id === 'lksy38' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לח ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/2/28/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, ועד להפצת שיחות, ברוקלין, תשנ״ט (1999). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/2/28/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, ועד להפצת שיחות, ברוקלין, תשנ״ט (1999). טקסט לא מוגה.</>) : id === 'lksy37' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לז ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/a/a9/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/a/a9/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</>) : id === 'lksy36' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לו ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/5/58/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, ועד להפצת שיחות / קה״ת, ברוקלין, תשנ״ז (1996). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/5/58/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, ועד להפצת שיחות / קה״ת, ברוקלין, תשנ״ז (1996). טקסט לא מוגה.</>) : id === 'lksy35' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לה ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/d/d9/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%94.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ו (1996). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/d/d9/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%94.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ו (1996). טקסט לא מוגה.</>) : id === 'lksy34' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לד ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/c/c0/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%93.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ה (1995). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/c/c0/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%93.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ה (1995). טקסט לא מוגה.</>) : id === 'lksy33' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לג ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/0/03/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%92.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ד (1994). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/0/03/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%92.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ד (1994). טקסט לא מוגה.</>) : id === 'lksy32' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לב ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/0/0a/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%91.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה שנייה, ועד להפצת שיחות / קה״ת, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/0/0a/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%91.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה שנייה, ועד להפצת שיחות / קה״ת, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy31' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך לא ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/b/b3/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ב (1992). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/b/b3/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C%22%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ב (1992). טקסט לא מוגה.</>) : id === 'lksy30' ? (u.libIds?.length ? <>מקור הטקסט: ספריית חב״ד ליובאוויטש, לקוטי שיחות כרך ל ({u.libIds.map((key: string, i: number) => <React.Fragment key={key}>{i > 0 ? ", " : ""}<TextLink href={`https://www.chabadlibrary.org/books/${key}`}>{u.libIds.length > 1 ? `מקור ${i+1}` : "מקור"}</TextLink></React.Fragment>)}). סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/9/9c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C'.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ב (1992). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/9/9c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9C'.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, קה״ת, ברוקלין, תשנ״ב (1992). טקסט לא מוגה.</>) : id === 'lksy29' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כט (יידיש)</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/c/c5/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%98.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/c/c5/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%98.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy28' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כח (יידיש)</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/3/3c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/3/3c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy27' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כז (יידיש)</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/6/62/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/6/62/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy26' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כו (יידיש)</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/8/8e/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה שלישית, ועד להפצת שיחות, ברוקלין, תש״ס (2000); נדפס בארץ ישראל. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/8/8e/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה שלישית, ועד להפצת שיחות, ברוקלין, תש״ס (2000); נדפס בארץ ישראל. טקסט לא מוגה.</>) : id === 'lksy25' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כה (יידיש)</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/1/11/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%94.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/1/11/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%94.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שנייה, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy24' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כד (יידיש)</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/1/1c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%93.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הוצאה חדשה ומתוקנת עם הוספות, מערכת אוצר החסידים, ברוקלין, תשמ״ה (5745). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/1/1c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%93.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הוצאה חדשה ומתוקנת עם הוספות, מערכת אוצר החסידים, ברוקלין, תשמ״ה (5745). טקסט לא מוגה.</>) : id === 'lksy23' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כג (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/d/df/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%92.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הוצאה שנייה, מתוקנת עם הוספות, קה״ת, ברוקלין, תש״נ (1990), נדפס בארה״ב. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/d/df/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%92.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הוצאה שנייה, מתוקנת עם הוספות, קה״ת, ברוקלין, תש״נ (1990), נדפס בארה״ב. טקסט לא מוגה.</>) : id === 'lksy22' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כב (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/5/5d/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%91.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הוצאה שנייה, מתוקנת עם הוספות, ברוקלין, תשנ״ה בשער; ועד להפצת שיחות, תשנ״ח (1998) בעמוד הזכויות, נדפס בארה״ב. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/5/5d/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%91.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הוצאה שנייה, מתוקנת עם הוספות, ברוקלין, תשנ״ה בשער; ועד להפצת שיחות, תשנ״ח (1998) בעמוד הזכויות, נדפס בארה״ב. טקסט לא מוגה.</>) : id === 'lksy21' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כא (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/d/d9/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997), נדפס בארה״ב. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/d/d9/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%22%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997), נדפס בארה״ב. טקסט לא מוגה.</>) : id === 'lksy20' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך כ (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/0/08/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ט. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/0/08/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%9B%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ט. טקסט לא מוגה.</>) : id === 'lksy19' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך יט (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/3/3f/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%98.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, י״א בניסן תשנ״ז (1997), נדפס בארה״ב. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/3/3f/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%98.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, י״א בניסן תשנ״ז (1997), נדפס בארה״ב. טקסט לא מוגה.</>) : id === 'lksy18' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך יח (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/0/0d/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997), נדפס בארה״ב. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/0/0d/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997), נדפס בארה״ב. טקסט לא מוגה.</>) : id === 'lksy17' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך יז (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/8/81/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ט (1999), נדפס בארץ ישראל. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/8/81/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ט (1999), נדפס בארץ ישראל. טקסט לא מוגה.</>) : id === 'lksy16' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך טז (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/9/93/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%98%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/9/93/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%98%22%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy15' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך טו (יידיש), עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/9/9f/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%98%22%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/9/9f/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%98%22%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה שלישית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy14' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך יד, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/d/d5/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%93.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/d/d5/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%93.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</>) : id === 'lksy13' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך יג, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/d/d6/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%92.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/d/d6/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%92.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</>) : id === 'lksy12' ? (u.pid ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך יב, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/6/61/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%91.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/6/61/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%91.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). טקסט לא מוגה.</>) : id === 'lksy11' ? (u.pid ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות, כרך יא, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/f/f1/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). {pageProofread ? 'הנוסח והערות השוליים הוגהו מול הסריקה.' : 'טקסט לא מוגה.'}</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/f/f1/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%22%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). {pageProofread ? 'הנוסח והערות השוליים הוגהו מול הסריקה.' : 'טקסט לא מוגה.'}</>) : id === 'lksy10' ? (u.pid ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך י, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/8/86/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). {pageProofread ? 'עמוד זה הוגה מול הסריקה; אין זו מהדורה רשמית.' : 'טקסט לא מוגה.'}</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/8/86/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%99%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ח (1998). {pageProofread ? 'עמוד זה הוגה מול הסריקה; אין זו מהדורה רשמית.' : 'טקסט לא מוגה.'}</>) : id === 'lksy9' ? (u.pid ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ט, {u.scanPage < 30 ? u.printed : `עמ׳ ${u.printed}`}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/4/45/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%98%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה שלישית, קה״ת, ברוקלין, תשנ״ד (1993 לפי דף הזכויות). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/4/45/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%98%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, {u.scanPage < 30 ? 'שיחת מוצאי שבת בראשית, ה׳תשל״ה' : `עמ׳ מודפס ${u.printed}`}, מהדורה שלישית, קה״ת, ברוקלין, תשנ״ד (1993 לפי דף הזכויות). טקסט לא מוגה.</>) : id === 'lksy8' ? (u.pid ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ח, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/0/0e/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%97%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/0/0e/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%97%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy7' ? (u.pid ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ז, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/5/5c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%96%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/5/5c/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%96%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy6' ? (u.pid ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ו, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/9/94/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%95%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, הדפסה חמישית, ועד להפצת שיחות, ברוקלין, תשנ״ט (1998), נדפס בארץ ישראל. טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/9/94/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%95%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, הדפסה חמישית, ועד להפצת שיחות, ברוקלין, תשנ״ט (1998), נדפס בארץ ישראל. טקסט לא מוגה.</>) : id === 'lksy5' ? (u.pid ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ה, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://chabadpedia.co.il/images/e/e7/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%94%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, מהדורה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</> : <>מקור הטקסט: OCR ישירות מתוך <TextLink href={`https://chabadpedia.co.il/images/e/e7/%D7%9C%D7%A7%D7%95%D7%98%D7%99_%D7%A9%D7%99%D7%97%D7%95%D7%AA_%D7%9B%D7%A8%D7%9A_%D7%94%27.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>, עמ׳ מודפס {u.printed}, מהדורה רביעית, ועד להפצת שיחות, ברוקלין, תשנ״ז (1997). טקסט לא מוגה.</>) : id === 'lksy4' && !u.pid ? <>מקור הטקסט: OCR מהסריקה של <TextLink href={`https://www.hebrewbooks.org/pdfpager.aspx?req=14927&pgnum=${u.scanPage}`}>HebrewBooks מס׳ 14927, עמ׳ PDF {u.scanPage}, עמ׳ מודפס {u.printed}</TextLink>, הוצאה עשירית, אוצר החסידים־קה״ת, ברוקלין, תשס״ו (2006). טקסט לא מוגה.</> : id === 'lksy4' ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ד, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://www.hebrewbooks.org/pdfpager.aspx?req=14927&pgnum=${u.scanPage}`}>HebrewBooks מס׳ 14927, עמ׳ PDF {u.scanPage}</TextLink>, הוצאה עשירית, אוצר החסידים־קה״ת, ברוקלין, תשס״ו (2006). טקסט לא מוגה.</> : id === 'lksy3' ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ג, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://www.hebrewbooks.org/pdfpager.aspx?req=14926&pgnum=${u.scanPage}`}>HebrewBooks מס׳ 14926, עמ׳ PDF {u.scanPage}</TextLink>, הוצאה עשירית, אוצר החסידים־קה״ת, ברוקלין, תשס״ו (2006). טקסט לא מוגה.</> : id === 'lksy2' ? <>מקור הטקסט: OCR של <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, לקוטי שיחות (אידיש), כרך ב, עמ׳ {u.printed}</TextLink>. סריקה להשוואה: <TextLink href={`https://www.hebrewbooks.org/pdfpager.aspx?req=14925&pgnum=${u.scanPage}`}>HebrewBooks מס׳ 14925, עמ׳ PDF {u.scanPage}</TextLink>, הוצאה עשירית, אוצר החסידים־קה״ת, ברוקלין, תשס״ו (2006). טקסט לא מוגה.</> : id === 'rashab566667' ? <>מקור הטקסט: שכבת הטקסט של סריקת ספר המאמרים תרס״ו–תרס״ז, קה״ת, ברוקלין, תשע״ד (זכויות יוצרים: 2013), עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/58847">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 58847</TextLink>. טקסט לא מוגה.</> : id === 'rashab5659' ? <>מקור הטקסט: שכבת הטקסט של סריקת ספר המאמרים תרנ״ט, קה״ת, ברוקלין, הדפסה שנייה של ההוצאה המתוקנת, תשע״ג (נובמבר 2012), עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/58846">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 58846</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5638' ? <>מקור הטקסט: שכבת הטקסט של הסריקה, לקוטי תורה, תורת שמואל תרל״ח, מהדורה ראשונה, אוצר החסידים־קה״ת, ברוקלין, תשס״ב (זכויות יוצרים 2001), עמ׳ PDF {u.scanPage}. <TextLink href={`https://hebrewbooks.org/pdfpager.aspx?req=16041&pgnum=${u.scanPage}`}>הסריקה ב־HebrewBooks</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5642' ? <>מקור הטקסט: שכבת הטקסט של סריקת HebrewBooks (עותק מ־Google Drive), לקוטי תורה, תורת שמואל תרמ״ב, מהדורה ראשונה, אוצר החסידים־קה״ת, ברוקלין, תשע״א (2011), עמ׳ PDF {u.scanPage}. <TextLink href={`https://hebrewbooks.org/pdfpager.aspx?req=58814&pgnum=${u.scanPage}`}>הסריקה ב־HebrewBooks</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5641' ? <>מקור הטקסט: שכבת הטקסט של סריקת HebrewBooks (עותק מאתר COL), לקוטי תורה, תורת שמואל תרמ״א, מהדורה ראשונה, אוצר החסידים־קה״ת, ברוקלין, תשס״ו (זכויות יוצרים 2006), עמ׳ PDF {u.scanPage}. <TextLink href={`https://hebrewbooks.org/pdfpager.aspx?req=16064&pgnum=${u.scanPage}`}>הסריקה ב־HebrewBooks</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5640' ? <>מקור הטקסט: שכבת הטקסט של הסריקה, לקוטי תורה, תורת שמואל תר״ם, חלק {u.source === 'b' ? 'ב' : 'א'}, מהדורה ראשונה, אוצר החסידים־קה״ת, ברוקלין, תשס״ד (זכויות יוצרים 2004), עמ׳ PDF {u.scanPage}. <TextLink href={`https://hebrewbooks.org/pdfpager.aspx?req=${u.source === 'b' ? 16026 : 16014}&pgnum=${u.scanPage}`}>הסריקה ב־HebrewBooks</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5639' ? <>מקור הטקסט: שכבת הטקסט של הסריקה, לקוטי תורה, תורת שמואל תרל״ט, {u.source === 'b' ? 'חלק ב, תשס״ה' : 'חלק א, תשס״ד'}, מהדורה ראשונה, אוצר החסידים־קה״ת, ברוקלין (זכויות יוצרים 2004), עמ׳ PDF {u.scanPage}. <TextLink href={`https://hebrewbooks.org/pdfpager.aspx?req=${u.source === 'b' ? 15894 : 15934}&pgnum=${u.scanPage}`}>הסריקה ב־HebrewBooks</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5637' ? <>מקור הטקסט: זיהוי תווים (OCR) של הסריקה, לקוטי תורה, תורת שמואל תרל״ז, {u.source === 'a' ? 'חלק א, מהדורה ראשונה' : 'חלק ב, המשך וככה תרל״ז, מהדורה מסודרת מחדש עם תיקונים והוספות'}, אוצר החסידים־קה״ת, ברוקלין, תשע״ג (2013), עמוד PDF {u.scanPage}. <TextLink href={`https://hebrewbooks.org/pdfpager.aspx?req=${u.source === 'a' ? 57652 : 57653}&pgnum=${u.scanPage}`}>הסריקה ב־HebrewBooks, חלק {u.source === 'a' ? 'א' : 'ב'}</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5636' ? <>מקור הטקסט: {u.source === 'b' ? 'שכבת הטקסט של הסריקה' : 'זיהוי תווים (OCR) של הסריקה'}, {u.source === 'a' ? <>לקוטי תורה, תורת שמואל, מים רבים תרל״ו, אוצר החסידים־קה״ת, ברוקלין, תש״ו, עמוד PDF {u.scanPage}. <TextLink href={`https://chabadpedia.co.il/images/c/c3/%D7%A1%D7%94%22%D7%9E_%D7%AA%D7%A8%D7%9C%22%D7%95_%D7%97%22%D7%90_(%D7%9E%D7%99%D7%9D_%D7%A8%D7%91%D7%99%D7%9D).pdf#page=${u.scanPage}`}>הסריקה בחב״דפדיה, חלק א</TextLink></> : <>לקוטי תורה, תורת שמואל תרל״ו, חלק ב עם הוספות, קה״ת, ברוקלין, תשמ״ג (1982), עמוד PDF {u.scanPage}. <TextLink href={`https://chabadpedia.co.il/images/2/25/%D7%A1%D7%94%22%D7%9E_%D7%AA%D7%A8%D7%9C%22%D7%95_%D7%97%22%D7%91.pdf#page=${u.scanPage}`}>הסריקה בחב״דפדיה, חלק ב</TextLink></>}. טקסט לא מוגה.</> : id === 'torasshmuel5635' ? <>מקור הטקסט: שכבת הטקסט של סריקת לקוטי תורה, תורת שמואל תרל״ה, {u.source === 'a' ? 'חלק א' : 'חלק ב'}, קה״ת, ברוקלין, תשנ״א (1991), עמוד PDF {u.scanPage}. {u.source === 'a' ? <TextLink href="https://www.hebrewbooks.org/15866">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 15866</TextLink> : <TextLink href="https://www.hebrewbooks.org/15858">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 15858</TextLink>}. טקסט לא מוגה.</> : id === 'torasshmuel5634' ? <>מקור הטקסט: שכבת הטקסט של סריקת לקוטי תורה, תורת שמואל תרל״ד, קה״ת, ברוקלין, תשמ״ח (1988), עמוד PDF {u.scanPage}. <TextLink href="https://www.hebrewbooks.org/15938">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 15938</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5633' ? <>מקור הטקסט: שכבת הטקסט של סריקת לקוטי תורה, תורת שמואל תרל״ג, {u.source === 'a' ? 'חלק א' : 'חלק ב'}, קה״ת, ברוקלין, תשנ״ד (1994), עמוד PDF {u.scanPage}. {u.source === 'a' ? <TextLink href="https://www.hebrewbooks.org/15908">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 15908</TextLink> : <TextLink href="https://beta.hebrewbooks.org/32950">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 32950</TextLink>}. טקסט לא מוגה.</> : id === 'torasshmuel5632' ? <>מקור הטקסט: שכבת הטקסט של סריקת לקוטי תורה, תורת שמואל תרל״ב, {u.source === 'a' ? <>חלק א, קה״ת, ברוקלין, תשנ״ט (1999), עמוד PDF {u.scanPage}. <TextLink href="https://www.hebrewbooks.org/15933">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 15933</TextLink></> : <>חלק ב, קה״ת, ברוקלין, תש״ס (זכויות יוצרים: 2000), עמוד PDF {u.scanPage}. <TextLink href="https://www.hebrewbooks.org/15909">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 15909</TextLink></>}. טקסט לא מוגה.</> : id === 'torasshmuel5631' ? <>{u.source === 'b' ? <>מקור הטקסט: שכבת הטקסט של סריקת תורת שמואל תרל״א חלק ב (לקוטי תורה), קה״ת, ברוקלין, תשע״ג (זכויות יוצרים: 2013), עמוד PDF {u.scanPage} של חלק ב. <TextLink href="https://hebrewbooks.org/58813">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 58813</TextLink>. טקסט לא מוגה.</> : u.source === 'ah' ? <>מקור הטקסט: שכבת הטקסט של סריקת תורת שמואל תרל״א חלק א (לקוטי תורה), קה״ת, ברוקלין, תשס״ה (זכויות יוצרים: 2004), עמוד PDF {u.scanPage} של חלק א, לפי הסריקה ב־HebrewBooks. <TextLink href="https://hebrewbooks.org/15796">רשומת הספר ב־HebrewBooks, מס׳ 15796</TextLink>. טקסט לא מוגה.</> : <>מקור הטקסט: OCR לא מוגה של סריקת תורת שמואל תרל״א חלק א (לקוטי תורה), קה״ת, ברוקלין, תשס״ה (זכויות יוצרים: 2004; הסריקה שבידינו היא ייצוא אוצר החכמה ללא שכבת טקסט), עמוד PDF {u.scanPage} של חלק א. <TextLink href="https://hebrewbooks.org/15796">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 15796</TextLink>. טקסט לא מוגה.</>}</> : id === 'torasshmuel5630' ? <>מקור הטקסט: שכבת הטקסט של סריקת תורת שמואל תר״ל (לקוטי תורה), קה״ת, ברוקלין, הוצאה שניה עם הוספות, תשמ״ג (זכויות יוצרים: 1973, 1983), עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/15963">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 15963</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5629' ? <>מקור הטקסט: שכבת הטקסט של סריקת תורת שמואל תרכ״ט (לקוטי תורה), קה״ת, ברוקלין, תשנ״ב (זכויות יוצרים: 1992), עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/15917">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 15917</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5628' ? <>מקור הטקסט: שכבת הטקסט של סריקת תורת שמואל תרכ״ח (לקוטי תורה), קה״ת, ברוקלין, מהדורה מתוקנת תשע״ט (זכויות יוצרים: 1957, מהדורה מתוקנת 2019), עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/60801">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 60801</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5627' ? <>מקור הטקסט: שכבת הטקסט של סריקת תורת שמואל תרכ״ז (לקוטי תורה), אוצר החסידים־קה״ת, ברוקלין, תש״ס (זכויות יוצרים: 2000), עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/16012">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 16012</TextLink>. טקסט לא מוגה.</> : id === 'torasshmuel5626' ? <>מקור הטקסט: שכבת הטקסט של סריקת תורת שמואל תרכ״ו (לקוטי תורה), קה״ת, ברוקלין, מהדורה מתוקנת תשמ״ט (זכויות יוצרים: 1989), הדפסה שניה תשע״ט / 2019, עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/60800">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 60800</TextLink>. טקסט לא מוגה.</> : id === 'rayatz568283' ? <>{u.source === 'hb15884' ? <>מקור הטקסט: OCR לא מוגה של סריקת ספר המאמרים תרפ״ב–תרפ״ג (קובץ שלשלת האור, היכל ח׳ שער א׳), אוצר החסידים־קה״ת, ברוקלין, תשמ״ז / 1987, עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/15884">רשומת הספר והסריקה ב־HebrewBooks, מס׳ 15884</TextLink>. טקסט לא מוגה.</> : <>מקור הטקסט: שכבת הטקסט של סריקת ספר המאמרים תרפ״ג (החלק השני של הכרך תרפ״ב–תרפ״ג), אוצר החסידים־קה״ת, ברוקלין, הוצאה שניה, תשמ״ז / 1987, עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/15884">רשומת הכרך והסריקה המקבילה ב־HebrewBooks, מס׳ 15884</TextLink>. טקסט לא מוגה.</>}</> : id === 'rayatz568081' ? <>מקור הטקסט: שכבת הטקסט של סריקת ספר המאמרים תר״פ–תרפ״א, קה״ת, ברוקלין, הדפסה שלישית, תשע״ד / 2014, עמוד PDF {u.scanPage}. <TextLink href="https://hebrewbooks.org/58843">רשומת הספר והסריקה המקבילה ב־HebrewBooks, מס׳ 58843</TextLink>. טקסט לא מוגה.</> : id === 'hemshech5666' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/3/30/%D7%94%D7%9E%D7%A9%D7%9A_%D7%99%D7%95%D7%9D_%D7%98%D7%95%D7%91_%D7%A9%D7%9C_%D7%A8%D7%90%D7%A9_%D7%94%D7%A9%D7%A0%D7%94_%D7%AA%D7%A8%D7%A1%22%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, ברוקלין, תשע״ז / 2017, הוצאה שישית עם תיקונים והוספות; הטקסט מתוך שכבת הטקסט שבסריקה). טקסט לא מוגה.</> : id === 'hemshech5672iii' ? <>מקור הטקסט: <TextLink href={`https://chabadlibrary.org/books/${u.pid}`}>ספריית חב״ד ליובאוויטש, העמוד המקביל</TextLink>. <TextLink href="https://chabadlibrary.org/books/3601330003">חלק ג במקור</TextLink>. טקסט לא מוגה.</> : id === 'hemshech5672ii' ? <>מקור הטקסט: <TextLink href={`https://chabadlibrary.org/books/${u.pid}`}>ספריית חב״ד ליובאוויטש, העמוד המקביל</TextLink>. <TextLink href="https://chabadlibrary.org/books/3601330002">תוכן העניינים של חלק ב במקור</TextLink>. טקסט לא מוגה.</> : id === 'hemshech5672' ? <>מקור הטקסט: <TextLink href={`https://chabadlibrary.org/books/${u.pid}`}>ספריית חב״ד ליובאוויטש, העמוד המקביל</TextLink>. <TextLink href="https://chabadlibrary.org/books/3601330001">תוכן העניינים של חלק א במקור</TextLink>. טקסט לא מוגה.</> : id === 'orbereishitvi' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/5/52/%D7%95._%D7%91%D7%A8%D7%90%D7%A9%D7%99%D7%AA_-_%D7%9C%D7%9A_%D7%9C%D7%9A%2C_%D7%95%D7%99%D7%A9%D7%91_-_%D7%95%D7%99%D7%97%D7%99.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. להשוואה: <TextLink href="https://www.hebrewbooks.org/31653">קטלוג HebrewBooks, 1972</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orbereishitvii' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/d/d6/%D7%96.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. להשוואה: <TextLink href="https://hebrewbooks.org/15901">קטלוג HebrewBooks, 1983</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemotiii' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/c/c9/%D7%92_%D7%99%D7%AA%D7%A8%D7%95.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. <TextLink href="https://chabadpedia.co.il/images/c/c9/%D7%92_%D7%99%D7%AA%D7%A8%D7%95.pdf#page=340">מראי המקומות בסריקה</TextLink>. להשוואה: <TextLink href="https://www.hebrewbooks.org/31655">קטלוג HebrewBooks, 1967</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemotv' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/4/4a/%D7%94_%D7%AA%D7%A8%D7%95%D7%9E%D7%94_%D7%AA%D7%A6%D7%95%D7%94_%D7%96%D7%9B%D7%95%D7%A8.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. <TextLink href="https://chabadpedia.co.il/images/4/4a/%D7%94_%D7%AA%D7%A8%D7%95%D7%9E%D7%94_%D7%AA%D7%A6%D7%95%D7%94_%D7%96%D7%9B%D7%95%D7%A8.pdf#page=457">מראי המקומות בסריקה</TextLink>. להשוואה: <TextLink href="https://www.hebrewbooks.org/31595">קטלוג HebrewBooks, 1968</TextLink>. טקסט לא מוגה (OCR).</> : id === 'ordevarimvi' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/1/18/%D7%95._%D7%93%D7%91%D7%A8%D7%99%D7%9D_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. <TextLink href="https://chabadpedia.co.il/images/1/18/%D7%95._%D7%93%D7%91%D7%A8%D7%99%D7%9D_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=446">מפתח העניינים בסריקה</TextLink>. להשוואה: <TextLink href="https://www.hebrewbooks.org/15978">קטלוג HebrewBooks, 1985</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemoti' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/a/a3/%D7%90_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%91%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. <TextLink href="https://chabadpedia.co.il/images/a/a3/%D7%90_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%91%D7%90.pdf#page=5">תוכן העניינים בסריקה</TextLink>. להשוואה: <TextLink href="https://hebrewbooks.org/31630">קטלוג HebrewBooks, 1967</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemotii' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/4/4f/%D7%91_%D7%91%D7%A9%D7%9C%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. <TextLink href="https://chabadpedia.co.il/images/4/4f/%D7%91_%D7%91%D7%A9%D7%9C%D7%97.pdf#page=365">מראי המקומות בסריקה</TextLink>. להשוואה: <TextLink href="https://www.hebrewbooks.org/31652">קטלוג HebrewBooks, 1967</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orbamidbarv' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/7/74/%D7%94_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%98%D7%95%D7%AA.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשל״ד / 1974). <TextLink href="https://chabadpedia.co.il/images/7/74/%D7%94_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%98%D7%95%D7%AA.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/7/74/%D7%94_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%98%D7%95%D7%AA.pdf#page=144">הערות וציונים בסריקה</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemotiv' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/b/b5/%D7%93_%D7%9E%D7%A9%D7%A4%D7%98%D7%99%D7%9D.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשכ״ז / 1967). <TextLink href="https://chabadpedia.co.il/images/b/b5/%D7%93_%D7%9E%D7%A9%D7%A4%D7%98%D7%99%D7%9D.pdf#page=4">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/b/b5/%D7%93_%D7%9E%D7%A9%D7%A4%D7%98%D7%99%D7%9D.pdf#page=262">מראי מקומות בסריקה</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemotvii' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/0/0a/%D7%96_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%95%D7%99%D7%A7%D7%94%D7%9C.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשל״ג / 1973). <TextLink href="https://chabadpedia.co.il/images/0/0a/%D7%96_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%95%D7%99%D7%A7%D7%94%D7%9C.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/0/0a/%D7%96_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%95%D7%99%D7%A7%D7%94%D7%9C.pdf#page=6">לוח המפתחות</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orbamidbarvi' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/d/d2/%D7%95_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%A1%D7%A2%D7%99.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשמ״ד / 1984). <TextLink href="https://chabadpedia.co.il/images/d/d2/%D7%95_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%A1%D7%A2%D7%99.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/d/d2/%D7%95_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%A1%D7%A2%D7%99.pdf#page=6">לוח המפתחות</TextLink> · <TextLink href="https://chabadpedia.co.il/images/d/d2/%D7%95_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%A1%D7%A2%D7%99.pdf#page=314">מפתח העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/d/d2/%D7%95_%D7%91%D7%9E%D7%93%D7%91%D7%A8_-_%D7%9E%D7%A1%D7%A2%D7%99.pdf#page=324">מפתח כללי לששת כרכי במדבר</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemotvi' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/6/60/%D7%95_%D7%AA%D7%A9%D7%90_%D7%95%D7%99%D7%A7%D7%94%D7%9C_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשכ״ח / 1968). <TextLink href="https://chabadpedia.co.il/images/6/60/%D7%95_%D7%AA%D7%A9%D7%90_%D7%95%D7%99%D7%A7%D7%94%D7%9C_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/6/60/%D7%95_%D7%AA%D7%A9%D7%90_%D7%95%D7%99%D7%A7%D7%94%D7%9C_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=6">לוח המפתחות</TextLink> · <TextLink href="https://chabadpedia.co.il/images/6/60/%D7%95_%D7%AA%D7%A9%D7%90_%D7%95%D7%99%D7%A7%D7%94%D7%9C_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=441">מראה מקומות לפסוקי תנ״ך</TextLink> · <TextLink href="https://chabadpedia.co.il/images/6/60/%D7%95_%D7%AA%D7%A9%D7%90_%D7%95%D7%99%D7%A7%D7%94%D7%9C_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=447">מראה מקומות למאמרי רז״ל</TextLink>. טקסט לא מוגה (OCR).</> : id === 'ordevarimiv' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/d/da/%D7%93_%D7%94%D7%90%D7%96%D7%99%D7%A0%D7%95_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשכ״ו / 1966). <TextLink href="https://chabadpedia.co.il/images/d/da/%D7%93_%D7%94%D7%90%D7%96%D7%99%D7%A0%D7%95_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=3">פתח דבר</TextLink> · <TextLink href="https://chabadpedia.co.il/images/d/da/%D7%93_%D7%94%D7%90%D7%96%D7%99%D7%A0%D7%95_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=5">לוח המפתחות</TextLink>. טקסט לא מוגה (OCR).</> : id === 'ordevarimiii' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/1/12/%D7%92_%D7%A0%D7%99%D7%A6%D7%91%D7%99%D7%9D_-_%D7%99%D7%95%D7%94_%D7%9B.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשכ״ו / 1966). <TextLink href="https://chabadpedia.co.il/images/1/12/%D7%92_%D7%A0%D7%99%D7%A6%D7%91%D7%99%D7%9D_-_%D7%99%D7%95%D7%94_%D7%9B.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/1/12/%D7%92_%D7%A0%D7%99%D7%A6%D7%91%D7%99%D7%9D_-_%D7%99%D7%95%D7%94_%D7%9B.pdf#page=6">לוח המפתחות</TextLink> · <TextLink href="https://chabadpedia.co.il/images/1/12/%D7%92_%D7%A0%D7%99%D7%A6%D7%91%D7%99%D7%9D_-_%D7%99%D7%95%D7%94_%D7%9B.pdf#page=5">לוח המפתחות</TextLink> · <TextLink href="https://chabadpedia.co.il/images/1/12/%D7%92_%D7%A0%D7%99%D7%A6%D7%91%D7%99%D7%9D_-_%D7%99%D7%95%D7%94_%D7%9B.pdf#page=2">תוכן העניינים</TextLink>. טקסט לא מוגה (OCR).</> : id === 'ordevarimii' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/b/b3/%D7%91_%D7%A2%D7%A7%D7%91_-_%D7%AA%D7%91%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשכ״ה / 1965). <TextLink href="https://chabadpedia.co.il/images/b/b3/%D7%91_%D7%A2%D7%A7%D7%91_-_%D7%AA%D7%91%D7%90.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/b/b3/%D7%91_%D7%A2%D7%A7%D7%91_-_%D7%AA%D7%91%D7%90.pdf#page=6">לוח המפתחות</TextLink> · <TextLink href="https://chabadpedia.co.il/images/b/b3/%D7%91_%D7%A2%D7%A7%D7%91_-_%D7%AA%D7%91%D7%90.pdf#page=674">הערות כ״ק אדמו״ר</TextLink> · <TextLink href="https://chabadpedia.co.il/images/b/b3/%D7%91_%D7%A2%D7%A7%D7%91_-_%D7%AA%D7%91%D7%90.pdf#page=676">מראה מקומות</TextLink>. טקסט לא מוגה (OCR).</> : id === 'ordevarimv' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/1/18/%D7%95._%D7%93%D7%91%D7%A8%D7%99%D7%9D_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשל״ז / 1977). <TextLink href="https://chabadpedia.co.il/images/1/18/%D7%95._%D7%93%D7%91%D7%A8%D7%99%D7%9D_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/1/18/%D7%95._%D7%93%D7%91%D7%A8%D7%99%D7%9D_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=6">לוח המפתחות</TextLink> · <TextLink href="https://chabadpedia.co.il/images/1/18/%D7%95._%D7%93%D7%91%D7%A8%D7%99%D7%9D_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=193">הערות וציונים ומראה מקום החב״ד י״ד</TextLink> · <TextLink href="https://chabadpedia.co.il/images/1/18/%D7%95._%D7%93%D7%91%D7%A8%D7%99%D7%9D_-_%D7%91%D7%A8%D7%9B%D7%94.pdf#page=2">תוכן העניינים</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orshemotviii' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/7/7a/%D7%97_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> (קה״ת, תשמ״ג / 1983). <TextLink href="https://chabadpedia.co.il/images/7/7a/%D7%97_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=2">תוכן העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/7/7a/%D7%97_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=322">מפתח העניינים</TextLink> · <TextLink href="https://chabadpedia.co.il/images/7/7a/%D7%97_%D7%A9%D7%9E%D7%95%D7%AA_-_%D7%A4%D7%A7%D7%95%D7%93%D7%99.pdf#page=340">מפתח כללי לשמונת כרכי שמות</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orbereishitiv' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/f/fe/%D7%93_%D7%9C%D7%9A_%D7%9C%D7%9A_-_%D7%AA%D7%95%D7%9C%D7%93%D7%95%D7%AA.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. להשוואה: <TextLink href="https://hebrewbooks.org/31649">קטלוג HebrewBooks, ניו יורק 1970</TextLink>. טקסט לא מוגה (OCR).</> : id === 'orbereishitiii' ? <>מקור הטקסט: {u.source === 'scan-ber3' ? <TextLink href={`https://chabadpedia.co.il/images/a/a5/%D7%92_%D7%91%D7%A8%D7%90%D7%A9%D7%99%D7%AA_-_%D7%A0%D7%97.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink> : <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי</TextLink>}. להשוואה: <TextLink href="https://www.hebrewbooks.org/31656">קטלוג HebrewBooks, מהדורת 1970</TextLink>. טקסט לא מוגה{u.source === 'scan-ber3' ? ' (OCR)' : ''}.</> : id === 'orvayikra' && u.source === 'scan-vayikra1' ? <>מקור הטקסט: <TextLink href={`https://chabadpedia.co.il/images/a/aa/%D7%95%D7%99%D7%A7%D7%A8%D7%90_%D7%90.pdf#page=${u.scanPage}`}>סריקת חב״דפדיה, עמוד PDF {u.scanPage}</TextLink>. טקסט לא מוגה (OCR); הערות שוליים עשויות להופיע בתוך הטקסט. <TextLink href={`https://pnimi.org/page/${u.pid}`}>העמוד המקביל בפנימי</TextLink>.</> : id === 'orvayikra' ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי</TextLink>. סריקות להשוואה, לפי סדר הכרכים: <TextLink href="https://hebrewbooks.org/16008">א (ניו יורק, 1992)</TextLink>, <TextLink href="https://hebrewbooks.org/15994">ב (ניו יורק, 1993)</TextLink>, <TextLink href="https://hebrewbooks.org/15920">ג (ניו יורק, 1993)</TextLink>, <TextLink href="https://hebrewbooks.org/15811">ד (ניו יורק, 1984)</TextLink>. טקסט לא מוגה.</> : (id === 'chanukahor' || id === 'orbereishitv') ? <>מקור הטקסט: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי</TextLink>. מהדורה: אוצר החסידים, ברוקלין תשל״א (1971), לפי <TextLink href="https://www.hebrewbooks.org/pdfpager.aspx?pgnum=1&amp;req=31648">סריקת HebrewBooks מס׳ 31648</TextLink>. טקסט לא מוגה.</> : id === 'bz' ? <>מקור: <TextLink href="https://hebrewbooks.org/20661">סריקת HebrewBooks מס׳ 20661</TextLink>, עמוד {u.n}. OCR לא מוגה, איכות נמוכה. לפי קטלוג HebrewBooks: ניו יורק, תשט״ז.</> : <>מקור: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, עמוד {u.pid}</TextLink>. טקסט לא מוגה.</>}</Paragraph>}
        </Group>}
            {!igScan && !(pageProofread) && <Callout title="טקסט לא מוגה" tone="note">{newDigitalBook ? 'הטקסט מובא מהמהדורה הדיגיטלית המצוינת לעיל ולא הוגה מול הדפוס.' : igros ? 'הטקסט לא הוגה מחדש. בראש כל איגרת מצוינים מקור הטקסט והקישור המדויק לנוסח הדיגיטלי.' : id === 'siddurdach' ? 'זיהוי תווים אוטומטי מתוך הסריקה. הטקסט וסדר הקריאה עלולים לכלול שיבושים, במיוחד בעמודים עם שני טורים. לעיון מדויק יש לפתוח את סריקת המקור. מספרי הדפים כאן הם מספרי PDF ולא מספרי הדפוס.' : id.startsWith('mmyear') ? (u?.freshOCR ? 'דף זה עבר זיהוי תווים אוטומטי (OCR) מחדש מתוך הסריקה. הטקסט עשוי לכלול שיבושים. הקישור מצביע לדף המדויק בקובץ PDF.' : 'הטקסט הופק בזיהוי אוטומטי של הסריקה ועשוי לכלול שיבושים. הקישור לעיל מפנה למספר הדף בסריקה, לא למספר העמוד המודפס.') : id === 'kst'  ? 'הטקסט, ההערות ומראי המקומות הועתקו מהמקור הדיגיטלי. הניווט כאן לפי סימני המקור, לא לפי עמודי הדפוס. הקישור לסריקה מצביע למהדורת הדפוס להשוואה; לא בוצעה הגהה מול הסריקה.' : id === 'lksy39'  ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות, רשימת הדפוסים ודפי השער אינם כלולים.' : 'הערת המו״ל למהדורה החדשה תועתקה מהסריקה בעזרת OCR ובהשוואה חזותית לדף; הטקסט אינו מוגה.') : id === 'lksy38' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות, רשימת הדפוסים ותקציר מקוון שאינו מופיע בעמודי הדפוס אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy37' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy36' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy35' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy34' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy33' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy32' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy31' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy30' ? (u.libIds?.length ? 'הטקסט וההערות הועתקו מאתר ספריית חב״ד ליובאוויטש. מספרי העמודים כאן לפי הדפוס, גם במקום שבו המספור באתר הספרייה שונה. הטקסט לא הוגה. המפתחות וההקדשה אינם כלולים.' : 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.') : id === 'lksy29' ? (!u.pid ? 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה. 141 עמודים חסרים במדורי ההוספות הושלמו מהסריקה. דף ההקדשה בסוף הכרך אינו כלול.') : id === 'lksy28' ? (!u.pid ? 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה. 72 עמודים חסרים במדורי ההוספות הושלמו מהסריקה. דף ההקדשה בסוף הכרך אינו כלול.') : id === 'lksy27' ? (!u.pid ? 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה. 66 עמודים חסרים במדורי ההוספות הושלמו מהסריקה. דף ההקדשה בסוף הכרך אינו כלול.') : id === 'lksy26' ? (!u.pid ? 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה. 37 עמודים חסרים במדורי ההוספות הושלמו מהסריקה. דף ההקדשה בסוף הכרך אינו כלול.') : id === 'lksy25' ? (!u.pid ? 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה. 79 עמודים חסרים במדורי ההוספות הושלמו מהסריקה. המפתחות בסוף הכרך אינם כלולים.') : id === 'lksy24' ? (!u.pid ? 'הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק. המספור לפי הדפוס, ובכללו הדילוג מעמ׳ 647 לעמ׳ 650 בסוף הכרך.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה. המספור לפי הדפוס; בחלק ח״י אלול הוא שונה מן המספור בתעתיק המקוון. שלושת מדורי ההוספות, 384 דפים, הושלמו מהסריקה.') : id === 'lksy23' ? (!u.pid ? 'שלושת מדורי ההוספות הועתקו מהסריקה כדי לכלול את כל הדפים, לרבות המכתבים שאינם מופיעים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 307 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy22' ? (!u.pid ? 'שלושת מדורי ההוספות הועתקו מהסריקה כדי לכלול את כל הדפים, לרבות המכתבים שאינם מופיעים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 257 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy21' ? (!u.pid ? 'שני מדורי ההוספות הועתקו מהסריקה כדי לכלול את כל הדפים, לרבות המכתבים שאינם מופיעים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 231 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy20' ? (!u.pid ? 'כל מדורי ההוספות הועתקו מהסריקה כדי לשמור על רצף הדפים והטקסט, לרבות המכתבים שאינם מופיעים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 388 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy19' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 183 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy18' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 79 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy17' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 108 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy16' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 156 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy15' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 96 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy14' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי, שחלק מתעתיקיה בכרך הופקו ב־OCR, ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 305 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy13' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 171 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy12' ? (!u.pid ? 'דפי ההוספות הועתקו מהסריקה כדי לכלול גם את הקטעים ביידיש שחסרים בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 125 דפי ההוספות הושלמו מהסריקה.') : id === 'lksy11' ? (!u.pid ? 'עמוד זה אינו זמין בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 237 דפי שיחות והוספות הושלמו מהסריקה.') : id === 'lksy10' ? (!u.pid ? 'עמוד זה אינו זמין בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. בסך הכול 261 דפי שיחות והוספות הושלמו מהסריקה.') : id === 'lksy9' ? (!u.pid ? 'עמוד זה חסר בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. 50 דפי שיחות והוספות הושלמו מהסריקה. שלושה דפים בשיחת מוצאי שבת בראשית תשל״ה הועברו למקומם בדפוס, ו-28 רשומות כפולות או חופפות אוחדו.') : id === 'lksy8' ? (!u.pid ? 'עמוד זה חסר בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. 28 עמודי הוספות הושלמו מהסריקה. חמש כפילויות בעמודים שבהם מתחילה שיחה חדשה אוחדו, תוך שימור נוסחי ההערות.') : id === 'lksy7' ? (!u.pid ? 'עמוד זה חסר בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. 81 עמודי הוספות הושלמו מהסריקה. חמש כפילויות בעמודים שבהם מתחילה שיחה חדשה אוחדו, תוך שימור נוסחי ההערות.') : id === 'lksy6' ? (!u.pid ? 'עמוד זה חסר בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. 75 עמודי הוספות הושלמו מהסריקה. שלושה עמודי ההוספה לשיחה הראשונה הועברו למקומם בדפוס (413–415), וכפילות בעמוד 368 אוחדה.') : id === 'lksy5' ? (!u.pid ? 'עמוד זה חסר בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR מהסריקה המקושרת, ללא הגהה; ההערות מופיעות בגוף התעתיק.' : 'הטקסט וההערות הועתקו מספריית פנימי ולא הוגהו מול הדפוס. הסריקה מקושרת להשוואה ואינה מקור הטקסט בעמוד זה. עמודים 415–421 ו־431–457 הושלמו מהסריקה. מספרי פתיחת ההוספות הותאמו לדפוס, ועמודים כפולים 354–355 אוחדו.') : id === 'lksy4' && !u.pid ? 'עמוד זה אינו מופיע בתעתיק ספריית פנימי. הטקסט וההערות הופקו ב־OCR ישירות מהסריקה המקושרת, ללא הגהה. ההערות מופיעות בגוף התעתיק.' : id === 'lksy4' ? 'עמ׳ 1340–1341 חסרים בתעתיק ספריית פנימי והושלמו ב־OCR ישירות מהסריקה; ההערות בעמודים אלה מופיעות בגוף התעתיק. הטקסט וההערות הועתקו מספריית פנימי כפי שסומנו שם, ללא הגהה מול הדפוס. חלק מעמודי הדפוס מחולקים ליותר מיחידת קריאה אחת. הסריקה מקושרת להשוואה ואינה מקור הטקסט כאן.' : id === 'lksy3' ? 'הטקסט וההערות הועתקו מספריית פנימי כפי שסומנו שם, ללא הגהה מול הדפוס. חלק מעמודי הדפוס מחולקים ליותר מיחידת קריאה אחת. הסריקה מקושרת להשוואה ואינה מקור הטקסט כאן.' : id === 'lksy2' ? 'הטקסט וההערות הועתקו מספריית פנימי כפי שסומנו שם, ללא הגהה מול הדפוס. חלק מעמודי הדפוס מחולקים ליותר מיחידת קריאה אחת. הסריקה מקושרת להשוואה ואינה מקור הטקסט כאן.' : id === 'rashab566667' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. הפקסימיליות ודפי השער אינם מוצגים כאן.' : id === 'rashab5659' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. הפקסימיליות ודפי השער אינם מוצגים כאן.' : id === 'torasshmuel5638' ? 'המאמרים, ההנחות וההוספות הטקסטואליות מתוך שכבת הטקסט של סריקת מהדורת תשס״ב. המספור לפי קובץ ה־PDF. הטקסט אינו מוגה; סדר הערות השוליים וסימני הפיסוק עשוי להיות משובש. דפי שער, מפתחות, חוצצים, דפים ריקים ופקסימיליות אינם מוצגים.' : id === 'torasshmuel5642' ? 'המאמרים משנת תרמ״ב והטקסט המודפס שבהוספות, לרבות הליקוט והסקירה על חתונת הרמ״מ. המספור לפי ה־PDF של המהדורה הראשונה, תשע״א. הטקסט אינו מוגה; הערות השוליים וסימני הפיסוק עשויים להיות משובשים. דפי שער, מפתחות, חוצצים ופקסימיליות אינם מוצגים.' : id === 'torasshmuel5641' ? 'המאמרים, ההנחות והליקוט שבהוספות מתוך שכבת הטקסט של סריקת המהדורה הראשונה, תשס״ו. הספר כולל גם מאמרים מראשית תרמ״ב כפי שנדפסו במהדורה זו. המספור לפי ה־PDF. הטקסט אינו מוגה; הערות השוליים וסימני הפיסוק עשויים להיות משובשים. דפי שער, מפתחות, חוצצים ופקסימיליות אינם מוצגים.' : id === 'torasshmuel5640' ? 'שני חלקי מהדורת תשס״ד: מאמרים, הנחות וההוספה הטקסטואלית על הנסיעה למאנטרע. חלק ב כולל גם מאמרים והנחות מתרמ״א כפי שנדפסו במהדורה זו. המספור מתחיל מחדש בחלק ב. הטקסט מתוך שכבות הטקסט של הסריקות ואינו מוגה; סדר הערות השוליים וסימני הפיסוק עשוי להיות משובש. דפי שער, מפתחות, חוצצים, דפים ריקים ותמונות אינם מוצגים.' : id === 'torasshmuel5639' ? 'המאמרים, ההנחות וההוספות הטקסטואליות משני חלקי מהדורת תשס״ד–תשס״ה, מתוך שכבות הטקסט של הסריקות. מספור ה־PDF מתחיל מחדש בחלק ב. הטקסט אינו מוגה; סדר הערות השוליים וסימני הפיסוק עשוי להיות משובש. דפי שער, מפתחות, חוצצים, דפים ריקים, פקסימיליות ורשימת הספרים אינם מוצגים.' : id === 'torasshmuel5637' ? 'שני חלקי מהדורת תשע״ג ברצף אחד, לרבות המשך וככה והוספות טקסטואליות. הטקסט הופק בזיהוי תווים (OCR) ואינו מוגה. המספור לפי קובצי ה־PDF. הערות שוליים וסימני פיסוק עשויים להיות משובשים. דפי שער, רשימות מאמרים, מפתחות, חוצצים, דפים ריקים ופקסימיליות אינם מוצגים.' : id === 'torasshmuel5636' ? 'שני החלקים ברצף אחד. חלק א (מים רבים) ועמוד PDF 152 בחלק ב הופקו בזיהוי תווים (OCR); יתר חלק ב מתוך שכבת הטקסט של הסריקה. המספור לפי קובצי ה־PDF. הערות שוליים וסימני פיסוק עשויים להיות משובשים. מאמרים, הנחות והוספות נכללים. דפי שער, מפתחות, חוצצים, דפים ריקים ופקסימיליות אינם מוצגים.' : id === 'torasshmuel5635' ? 'שני חלקי הכרך ברצף אחד, מתוך שכבת הטקסט של הסריקות. מספרי העמודים הם לפי ה־PDF של כל חלק בנפרד. סימני הערות ומראי מקומות עשויים להיות משובשים. המאמרים וההוספות נכללים. דפי השער, המפתחות, החוצצים, הפקסימיליות ורשימת ספרי המהר״ש אינם מוצגים.' : id === 'torasshmuel5634' ? 'טקסט לא מוגה משכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. מדור ההוספות נכלל; דפי שער, מפתחות, חוצץ, פקסימיליות והקדשות אינם מוצגים.' : id === 'torasshmuel5633' ? 'שני חלקי הכרך ברצף אחד, מתוך שכבת הטקסט של הסריקות. מספרי העמודים הם לפי ה־PDF של כל חלק בנפרד. סימני הערות ומראי מקומות עשויים להיות משובשים. המאמרים וההוספות נכללים. דפי השער, המפתחות, החוצצים, הפקסימיליות ורשימת ספרי המהר״ש אינם מוצגים.' : id === 'torasshmuel5632' ? 'שני חלקי הכרך ברצף אחד, מתוך שכבת הטקסט של הסריקות. מספרי העמודים הם לפי ה־PDF של כל חלק בנפרד. סימני הערות ומראי מקומות עשויים להיות משובשים. מאמרים, הנחות, הוספות, מילואים ולוח התיקון נכללים. דפי השער, המפתחות, החוצצים, הפקסימיליות, ההקדשות ורשימת ספרי המהר״ש אינם מוצגים.' : id === 'torasshmuel5631' ? 'שני חלקי הכרך בכניסה אחת, ברצף אחד. חלק ב מתוך שכבת הטקסט של הסריקה. חלק א הופק בזיהוי תווים (OCR) של הסריקה, מלבד עמודים שהמקור שלהם מצוין כ־HebrewBooks (שכבת הטקסט של הסריקה המקבילה שם). המספור לפי עמודי ה־PDF של כל חלק בנפרד. סימני הערות ומראי מקומות עשויים להיות משובשים. דפי שער, פתח דבר, הקדשה, מפתחות, פקסימיליות ורשימת ספרי המהר״ש אינם מוצגים כאן; מדורי ההוספות והמילואים נכללים.' : id === 'torasshmuel5630' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. דפי שער, פתח דבר והמפתחות אינם מוצגים כאן; מאמרי ההוספות של ההוצאה השניה נכללים בסדר הדפוס. הפקסימיליות אינן מוצגות כאן.' : id === 'torasshmuel5629' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. דפי שער, פתח דבר והמפתחות אינם מוצגים כאן; מדור ההוספות (אגרת קודש וליקוט שיחות ורשימות) נכלל. הפקסימיליות אינן מוצגות כאן.' : id === 'torasshmuel5628' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. דפי שער, פתח דבר, מפתח כללי, שני דפים ריקים (עמודי PDF 304 ו־342), המפתחות, הפקסימיליות וההקדשה אינם מוצגים כאן.' : id === 'torasshmuel5627' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. דפי שער, פתח דבר, מפתח המאמרים, הפקסימיליות, רשימת ספרי המהר״ש וההקדשה אינם מוצגים כאן.' : id === 'torasshmuel5626' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. דפי שער, פתח דבר, מפתח כללי, דף ריק אחד (עמוד PDF 314), הפקסימיליות וההקדשות אינם מוצגים כאן.' : id === 'rayatz568283' ? 'טקסט לא מוגה. מדור תרפ״ב הופק בזיהוי תווים (OCR) של הסריקה, ושאר הכרך מתוך שכבת הטקסט שבסריקה. המספור לפי עמודי ה־PDF של הסריקות. מדור השיחות מודפס בשני טורים וסדר השורות בו עלול להיות משובש. דפי שער, חוצצים ודפים ריקים הושמטו. הפקסימיליות אינן מוצגות כאן.' : id === 'rayatz568081' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. סימני הערות ומראי מקומות עשויים להיות משובשים. הפקסימיליות ודפי השער אינם מוצגים כאן.' : id === 'hemshech5666' ? 'טקסט לא מוגה, מתוך שכבת הטקסט של הסריקה. המספור לפי עמודי ה־PDF. דפי שער, חוצצים, דפי פקסימיליה וחלק מדפי המפתחות הושמטו. כותרות העמודים והערות השוליים עשויות להופיע בצורה חלקית או משובשת.' : id === 'hemshech5672iii' ? 'המשך בכתב, שלא נאמר: כל 271 יחידות הטקסט בחלק ג לפי החלוקה והמספור בספריית חב״ד. לא סופקו הערות נפרדות.' : id === 'hemshech5672ii' ? 'כל 67 המאמרים של חלק ב לפי ספריית חב״ד, מליל ב׳ דראש השנה תרע״ה עד שבת פרשת וירא תרע״ו. החלוקה והמספור לפי ספריית חב״ד; לא סופקו הערות נפרדות ליחידות האלה.' : id === 'hemshech5672' ? 'כל 73 המאמרים של חלק א לפי ספריית חב״ד, מחג השבועות תער״ב עד שבת פרשת ניצבים־וילך תרד״ע. החלוקה והמספור לפי המקור המקוון. לא נכללו הערות נפרדות במקור ליחידות האלה.' : id === 'orbereishitvi' ? 'קריאה משכבת הטקסט האוטומטית בסריקת חב״דפדיה, ללא הגהה. המספור לפי עמודי ה־PDF. הערות שוליים לא הופרדו מן הטקסט.' : id === 'orbereishitvii' ? 'הסריקה שבידינו מתחילה באמצע פרשת בראשית. מפתחות הכרך בסריקה בלבד. הטקסט הופק משכבת ה־OCR של הסריקה ולא הוגה. המספור לפי עמודי ה־PDF; הערות שוליים לא הופרדו.' : id === 'orshemotiii' ? 'טקסט לא מוגה מתוך שכבת ה־OCR של הסריקה. המספור לפי עמודי ה־PDF. הערות שוליים לא הופרדו מן הטקסט; תוכן העניינים ומראי המקומות זמינים בסריקה.' : id === 'orshemotv' ? 'טקסט לא מוגה מתוך שכבת ה־OCR של הסריקה. המספור לפי עמודי ה־PDF. הערות שוליים לא הופרדו מן הטקסט; תוכן העניינים ומראי המקומות זמינים בסריקה.' : id === 'ordevarimvi' ? 'טקסט לא מוגה מתוך שכבת ה־OCR של הסריקה. המספור לפי עמודי ה־PDF. הערות שוליים לא הופרדו מן הטקסט; תוכן העניינים, המפתחות והפקסימיליות זמינים בסריקה.' : id === 'orshemoti' ? 'טקסט לא מוגה מתוך OCR של הסריקה. המספור לפי עמודי ה־PDF. הערות שוליים לא הופרדו מן הטקסט; החומר הנלווה נגיש בסריקה.' : id === 'orshemotii' ? 'טקסט לא מוגה מתוך OCR של הסריקה. המספור לפי עמודי ה־PDF. הערות שוליים לא הופרדו מן הטקסט; החומר הנלווה נגיש בסריקה.' : id === 'orbamidbarv' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. הושמטו שני דפי צילום כפולים (14–15). הערות שבתחתית העמוד לא עוגנו בנפרד; נספח הערות וציונים נגיש בסריקה.' : id === 'orshemotiv' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי צילום כפולים הושמטו. הערות שבתחתית העמוד לא עוגנו בנפרד; מראי המקומות נגישים בסריקה.' : id === 'orshemotvii' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי שער לפרשות וצילומים כפולים הושמטו. הערות וציונים שבסוף הכרך נגישים כחלק נפרד; הערות שבתחתית העמוד לא עוגנו בנפרד.' : id === 'orbamidbarvi' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. צילומים כפולים הושמטו. המפתחות נגישים בסריקה; הערות שבתחתית העמוד לא עוגנו בנפרד.' : id === 'orshemotvi' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי שער וצילומים כפולים הושמטו. מראי המקומות מופיעים בסוף הכרך; הערות שבתחתית העמוד לא עוגנו בנפרד.' : id === 'ordevarimiv' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי שער, חוצצים וצילומים כפולים הושמטו. מראי המקומות מופיעים בסוף הכרך; הערות שבתחתית העמוד לא עוגנו בנפרד.' : id === 'ordevarimiii' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי שער, חוצצים וצילומים כפולים הושמטו. מראי המקומות מופיעים בסוף הכרך; הערות שבתחתית העמוד לא עוגנו בנפרד.' : id === 'ordevarimii' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי שער, חוצצים וצילומים כפולים הושמטו. מראי המקומות מופיעים בסוף הכרך; הערות שבתחתית העמוד לא עוגנו בנפרד.' : id === 'ordevarimv' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי שער וצילומים כפולים הושמטו; הערות שבתחתית העמוד לא עוגנו בנפרד.' : id === 'orshemotviii' ? 'טקסט לא מוגה מתוך OCR. המספור לפי עמודי ה־PDF. דפי צילום כפולים הושמטו. עמוד PDF 317, בין ג׳קכג לג׳קכה, אינו קריא בסריקה ולא נכלל. הערות שבתחתית העמוד לא עוגנו בנפרד, והמפתחות נגישים בסריקה.' : id === 'orbereishitiv' ? 'קריאה מסריקה לפי עמודי ה־PDF. עמודי שער, תוכן עניינים וכפילויות סריקה אינם נכללים. הערות שוליים טרם הופרדו מגוף הטקסט.' : id === 'orbereishitiii' ? '140 העמודים הראשונים מתוך פנימי. המשך הכרך נסרק מחב״דפדיה; המספור בקטע זה הוא לפי עמודי ה־PDF, והטקסט וההערות לא הוגהו מול הדפוס.' : id === 'orvayikra' ? 'נכללים כל ארבעת הכרכים. במדור ההוספות בכרך א נוספו 99 עמודים בזיהוי תווים מסריקה. עמודים 341, 342 ו־353 לא זוהו בבירור בסריקה ולא נכללו. חלק מההערות מוצגות בנפרד.' : id === 'chanukahor' ? 'מדור חנוכה בכרך ה, עמודים 1825–1938, לפי תוכן העניינים ומספרי העמודים בפנימי. הערות שזוהו בדפוס מופיעות בנפרד; עדיין אין קישור בגוף הטקסט.' : id === 'orbereishitv' ? 'העמודים הזמינים בפנימי, כולל מפתחות. הערות מדור חנוכה שנקלטו מוצגות בנפרד; שאר ההערות טרם נקלטו.' : id === 'bz' ? 'OCR לא מוגה מסריקת HebrewBooks. בדקו את הסריקה אם מילה אינה ברורה.' : (id === 'orester' || id === 'ornach2' || id === 'ornach3' || id === 'ornach1' || id === 'orbereishiti' || id === 'orbereishitii' || id === 'orbereishitii' || id === 'orbamidbari' || id === 'orbamidbarii' || id === 'orbamidbariii' || id === 'orbamidbariv' || id === 'ordevarimi' || id === 'rashab5654' || id === 'rashab5655-5656' || id === 'rashab5643-5645' || id === 'rashab5646-5650' || id === 'rashab5651' || id === 'rashab5680' || id === 'rashab5679' || id === 'rashab5678' || id === 'rashab5677' || id === 'rashab5672-5676' || id === 'rashab5671' || id === 'rashab5670' || id === 'rashab5669' || id === 'rashab5668' || id === 'rashab5665' || id === 'rashab5664' || id === 'rashab5663' || id === 'rashab5660-5662' || id === 'rashab5652-5653' || id === 'rashab5658' || id === 'rashab5657') ? ((id === 'rashab5643-5645' || id === 'rashab5646-5650' || id === 'rashab5651' || id === 'rashab5680' || id === 'rashab5679' || id === 'rashab5678' || id === 'rashab5677' || id === 'rashab5672-5676' || id === 'rashab5671' || id === 'rashab5670' || id === 'rashab5669' || id === 'rashab5668' || id === 'rashab5665' || id === 'rashab5664' || id === 'rashab5663' || id === 'rashab5652-5653' || id === 'rashab5658') ? 'הטקסט הופק בזיהוי אוטומטי ועשוי לכלול שיבושים. יש להוריד את הסריקה ולפתוח בה את עמוד ה־PDF המצוין.' : 'הטקסט הופק בזיהוי אוטומטי של הסריקה ועשוי לכלול שיבושים. הקישור מפנה לדף בקובץ הסרוק, לא למספר העמוד המודפס.') : 'טקסט פנימי ללא הגהה מול הדפוס. יחידה היא עמוד או חלק עמוד כפי שפנימי מחלק.'}</Callout>}
    </>;
}


const SA_PARTS: { key: string; name: string; units: number; load: () => Promise<any[]>; loadC: () => Promise<any[]> }[] = [
    { key: 'oh1', name: 'אורח חיים חלק א', units: 1629, load: () => unzb(Promise.resolve({default:new URL('./sa_oh1.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_oh1_c.zip', import.meta.url).href})) },
    { key: 'oh2', name: 'אורח חיים חלק ב', units: 1986, load: () => unzb(Promise.resolve({default:new URL('./sa_oh2.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_oh2_c.zip', import.meta.url).href})) },
    { key: 'oh3', name: 'אורח חיים חלק ג', units: 1173, load: () => unzb(Promise.resolve({default:new URL('./sa_oh3.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_oh3_c.zip', import.meta.url).href})) },
    { key: 'oh4', name: 'אורח חיים חלק ד', units: 1177, load: () => unzb(Promise.resolve({default:new URL('./sa_oh4.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_oh4_c.zip', import.meta.url).href})) },
    { key: 'yd', name: 'יורה דעה', units: 799, load: () => unzb(Promise.resolve({default:new URL('./sa_yd.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_yd_c.zip', import.meta.url).href})) },
    { key: 'hm', name: 'חושן משפט', units: 351, load: () => unzb(Promise.resolve({default:new URL('./sa_hm.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_hm_c.zip', import.meta.url).href})) },
    { key: 'ko', name: 'קונטרס אחרון אורח חיים א', units: 106, load: () => unzb(Promise.resolve({default:new URL('./sa_ko.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_ko_c.zip', import.meta.url).href})) },
    { key: 'ko2', name: 'קונטרס אחרון אורח חיים ב', units: 275, load: () => unzb(Promise.resolve({default:new URL('./sa_ko2.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_ko2_c.zip', import.meta.url).href})) },
    { key: 'ko3', name: 'קונטרס אחרון אורח חיים ג', units: 101, load: () => unzb(Promise.resolve({default:new URL('./sa_ko3.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_ko3_c.zip', import.meta.url).href})) },
    { key: 'ko4', name: 'קונטרס אחרון אורח חיים ד', units: 94, load: () => unzb(Promise.resolve({default:new URL('./sa_ko4.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_ko4_c.zip', import.meta.url).href})) },
    { key: 'ko5', name: 'קונטרס אחרון יורה דעה', units: 90, load: () => unzb(Promise.resolve({default:new URL('./sa_ko5.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_ko5_c.zip', import.meta.url).href})) },
    { key: 'ko6', name: 'קונטרס אחרון חושן משפט', units: 53, load: () => unzb(Promise.resolve({default:new URL('./sa_ko6.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_ko6_c.zip', import.meta.url).href})) },
    { key: 'mp', name: 'מפתח ענינים', units: 700, load: () => unzb(Promise.resolve({default:new URL('./sa_mp.zip', import.meta.url).href})), loadC: () => unzb(Promise.resolve({default:new URL('./sa_mp_c.zip', import.meta.url).href})) },
];
const noteLabel = (t: string) => (t.match(/^([א-ת"׳\']+)\./) || [])[1] || '';
// מציב כפתור הערה אחרי המילה שמתאימה לאות ההערה הבאה לפי הסדר (שיטה אוטומטית, לא נבדקה מול הדפוס)
function withMarks(text: string, labels: string[]) {
    const toks = text.split(' '); const out: { t: string; k?: number }[] = []; let k = 0;
    toks.forEach(w => { if (k < labels.length && w === labels[k]) { out.push({ t: w, k }); k++; } else out.push({ t: w }); });
    return { out, placed: k };
}
const cleanTok = (w: string) => w.replace(/^[("\[]+|[)",.:;!?\]]+$/g, '');
// התאמה סובלנית: על פני כל הפסקאות, מתעלמת מפיסוק ודולגת על אות שלא נמצאה
function marksAll(paras: string[], labels: string[], pg?: string) {
    const res: { t: string; k?: number }[][] = paras.map(p => p.split(' ').map(t => ({ t })));
    const flat: { pi: number; ti: number; c: string }[] = [];
    res.forEach((r, pi) => r.forEach((w, ti) => flat.push({ pi, ti, c: cleanTok(w.t) })));
    let pos = 0; if (flat.length && pg && flat[0].c === pg) pos = 1; else if (pg) { const j = flat.findIndex(f => f.ti === 0 && f.pi > 0 && f.c === pg); if (j >= 0) pos = j + 1; }
    labels.forEach((l, k) => { if (!l) return; for (let j = pos; j < flat.length; j++) { if (flat[j].c === l) { res[flat[j].pi][flat[j].ti].k = k; pos = j + 1; break; } } });
    return res;
}
function SAReader() {
    const [pi, setPi] = useState(0);
    const [units, setUnits] = useState<any[] | null>(null);
    const [cites, setCites] = useState<any[] | null>(null);
    const [sec, setSec] = useState<string | null>(null);
    const [cur, setCur] = useState<number | null>(null);
    const [openNote, setOpenNote] = useState<number | null>(null);
    const [want, setWant] = useState<{ pi: number; ui: number } | null>(null);
    const P = SA_PARTS[pi];
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let live = true;
        setUnits(null); setCites(null); setSec(null); setCur(null); setFailed(false);
        P.load().then(rows => { if (!live) return; if (!rows.length) { setFailed(true); return; }
            const n = firstReadable(rows); setUnits(rows); setCur(n); setSec(rows[n].sec); setOpenNote(null);
        }).catch(() => { if (live) setFailed(true); });
        return () => { live = false; };
    }, [pi]);
    useEffect(() => { if (units && want && want.pi === pi && units[want.ui]) { setCur(want.ui); setSec(units[want.ui].sec); setOpenNote(null); setWant(null); window.scrollTo(0, 0); } }, [units, want]);
    useEffect(() => {
        const take = () => { const w = NAV.pending; if (w && w.book === 'sa') { NAV.pending = null; if (w.pi === pi && units?.[w.ui]) { setCur(w.ui); setSec(units[w.ui].sec); setOpenNote(null); window.scrollTo(0, 0); } else { setWant({ pi: w.pi, ui: w.ui }); setPi(w.pi); } } };
        take(); window.addEventListener('chs-nav', take); return () => window.removeEventListener('chs-nav', take);
    }, [units, pi]);
    const nctx = (pi <= 3 || (pi >= 6 && pi <= 9)) ? 'oh' : 'x';
    const jump = (tp: number, ui: number) => { if (tp === pi && units?.[ui]) { setCur(ui); setSec(units[ui].sec); setOpenNote(null); window.scrollTo(0, 0); } else { setWant({ pi: tp, ui }); setPi(tp); } };
    const u = units && cur !== null ? units[cur] : null;
    const goto = (n: number) => { setCur(n); setSec(units![n].sec); setOpenNote(null); };
    const labels: string[] = u ? u.notes.map(noteLabel) : [];
    const allMarks = u && !u.segs ? marksAll(u.paras, labels, u.pg) : [];
    return <>
        <Header title="שולחן ערוך אדמו״ר הזקן" />
        <div className="chs-reader-tools"><details className="chs-contents"><summary>תוכן עניינים</summary>
            <label className="chs-part">כרך<select value={pi} onChange={e => setPi(+e.target.value)}>{SA_PARTS.map((p, i) => <option value={i} key={p.key}>{p.name}</option>)}</select></label>
            {units && <JumpMenus units={units} sec={sec} cur={cur} selectSection={(part: string) => goto(units.findIndex((x: any) => x.sec === part))} goto={goto} />}
        </details><span className="chs-dim">טקסט לא מוגה</span></div>
        {!units && <Paragraph>{failed ? 'לא ניתן לטעון את הטקסט. נסו לרענן את הדף.' : 'טוען את הטקסט…'}</Paragraph>}
        {u && <Group label={`${u.sec} ${u.pg}`} heading>
            <p className="chs-nav">
                {cur! > 0 ? <button type="button" className="file-button is-compact" data-variant="secondary" onClick={() => goto(cur! - 1)}>הקודם</button> : <span />}
                {cur! < units!.length - 1 ? <button type="button" className="file-button is-compact" data-variant="secondary" onClick={() => goto(cur! + 1)}>הבא</button> : <span />}
            </p>
            <div key={u.n}>{u.segs ? u.segs.map((ps: any[], i: number) => <p key={i} className="chs-body">{ps.map((sg: any[], j: number) => sg.length === 3 ? <button key={j} type="button" className="chs-mark" onClick={() => jump(sg[1], sg[2])}>{sg[0]}</button> : <React.Fragment key={j}>{sg[0]}</React.Fragment>)}</p>) : u.paras.map((t: string, i: number) => { const out = allMarks[i]; return <React.Fragment key={i}><p className="chs-body">{out.map((w, j) => w.k !== undefined ? <React.Fragment key={j}><button type="button" className="chs-mark" aria-expanded={openNote === w.k} aria-label={`הערה ${labels[w.k] || w.t}`} onClick={() => setOpenNote(openNote === w.k ? null : w.k!)}>{w.t}</button> </React.Fragment> : <React.Fragment key={j}>{w.t} </React.Fragment>)}</p>{openNote !== null && u.notes[openNote] && out.some(w => w.k === openNote) && <OpenNote label={labels[openNote]} text={u.notes[openNote]} context={nctx} />}</React.Fragment>; })}</div>
            {u.notes.length > 0 && <details><summary>כל ההערות ({u.notes.length})</summary>{u.notes.map((n: string, i: number) => <p key={i} className="chs-dim">{linkify(n, nctx)}</p>)}</details>}
            <details onToggle={e => { if ((e.target as HTMLDetailsElement).open && !cites) P.loadC().then(setCites); }}>
                <summary>הפניות לעמוד זה מתוך פנימי ({u.cit})</summary>
                {!cites ? <p className="chs-dim">טוען...</p> : (cites[cur!] || []).map((c: any, i: number) => <div key={i}><p className="chs-panel-h">{c.h}</p>{c.l.map((l: string, j: number) => <p key={j} className="chs-dim">{l}</p>)}</div>)}
            </details>
            <Paragraph>מקור: <TextLink href={`https://pnimi.org/page/${u.pid}`}>ספריית פנימי, עמוד {u.pid}</TextLink>. טקסט לא מוגה.</Paragraph>
        </Group>}
    </>;
}

const BOOK_ORDER = ['בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים', 'יהושע', 'שופטים', 'שמואל א', 'שמואל ב', 'מלכים א', 'מלכים ב', 'ישעיה', 'ירמיה', 'יחזקאל', 'הושע', 'יואל', 'עמוס', 'עובדיה', 'יונה', 'מיכה', 'נחום', 'חבקוק', 'צפניה', 'חגי', 'זכריה', 'מלאכי', 'תהלים', 'משלי', 'איוב', 'שיר השירים', 'רות', 'איכה', 'קהלת', 'אסתר', 'דניאל', 'עזרא', 'נחמיה', 'דברי הימים א', 'דברי הימים ב'];
function Verses() {
    const VI: any = VERSE_IDX;
    const books = BOOK_ORDER.filter(b => VI[b]);
    const [bk, setBk] = useState<string | null>(null);
    const count = (b: string) => Object.values(VI[b]).reduce((a: number, c: any) => a + Object.keys(c).length, 0) as number;
    const total = books.reduce((a, b) => a + count(b), 0);
    const rows: { c: number; v: number; es: any[] }[] = [];
    if (bk) Object.keys(VI[bk]).forEach(c => Object.keys(VI[bk][c]).forEach(v => rows.push({ c: +c, v: +v, es: VI[bk][c][v] })));
    rows.sort((a, b) => a.c - b.c || a.v - b.v);
    return <Group label={`מפתח פסוקים (${total} פסוקים, ${books.length} ספרים)`} heading>
        <Paragraph>נבנה אוטומטית משלושה מקורות. (1) הערות שו״ע אדמו״ר הזקן וליקוטי שיחות: הפניה בצורת שם ספר, פרק ופסוק. (2) גוף הטקסט של תניא, תורה אור ולקוטי תורה: ציטוט של לפחות ארבע מילים רצופות שזהה לפסוק (לפי הנוסח בספריא; ה׳ נקרא כשם הוי׳). בטקסט עצמו הציטוט מסומן כקישור לספריא. זיהוי אוטומטי שלא נבדק פסוק אחר פסוק, ויתכנו שגיאות והחמצות (למשל כתיב שונה). נוסח התנ״ך: Miqra according to the Masorah, ספריא, רישיון CC-BY-SA. (3) מאמרי אדמו״ר הזקן (הטקסט המוקלד): ציטוט של חמש מילים רצופות לפחות שזהה לפסוק אחד בלבד, ושנמצא זהה גם בשני נוסחי התנ״ך שנבדקו. הקישור פותח את המאמר עצמו. התאמות עם פסוק לא חד־משמעי לא נכללו. נוסח התנ״ך למאמרי אדה״ז: Tanach with Text Only (tanach.us), דרך ספריא, נחלת הכלל. גוף הטקסט של ליקוטי שיחות ושו״ע טרם נסרק.</Paragraph>
        <div className="chs-chips">{books.map(b => <button key={b} type="button" className="file-button is-compact" data-variant={b === bk ? 'primary' : 'secondary'} onClick={() => setBk(b)}>{b} ({count(b)})</button>)}</div>
        {bk && <Rows>{rows.map((r, i) => <Row key={i} name={`${bk} ${r.c}:${r.v}`} detail={<span>{r.es.map((e: any, j: number) => <React.Fragment key={j}>{j > 0 ? ' · ' : ''}{e[0] === 'ls'
            ? <Link to={`/read/${e[1]}`}>ליקוטי שיחות, עמוד {e[3]}, הערה {e[2]}</Link>
            : e[0] === 'tx' ? (e[1] === 'tanya' ? <Link to={`/tanya/${e[2] + 1}`}>{e[3]}</Link> : e[1] === 'mm' ? <Link to="/mm" onClick={() => goNav({ book: 'mm', ui: e[2] })}>{e[3]}</Link> : <Link to={e[1] === 'to' ? '/torahor' : '/lt'} onClick={() => goNav({ book: e[1] === 'to' ? 'torahor' : 'lt', ui: e[2] })}>{e[3]}</Link>)
            : <Link to="/sa" onClick={() => goNav({ book: 'sa', pi: e[1], ui: e[2] })}>{e[3]}</Link>}</React.Fragment>)}</span> as any} value={`${r.es.length}`} />)}</Rows>}
    </Group>;
}

function Sections() {
    return <Group label={`מפתח סעיפים (${DATA.sections.length})`} heading>
        <Paragraph>זהו הבסיס למפתח ענינים: כל סעיף (א׳, ב׳...) בכל שיחה, עם קישור למקומו. ענינים לפי נושא יתווספו מעל, כשיוגדרו.</Paragraph>
        <Rows>{DATA.sections.map((s: any, i: number) => { const p = pageById(s.page); return <Row key={i} name={`${DATA.units[s.unit - 1].name}, סעיף ${s.letter}׳`} detail={`${s.snippet}…`} value={<Link to={`/read/${s.page}`}>לעמוד {p.printed}</Link> as any} />; })}</Rows>
    </Group>;
}

function Arch() {
    return <>
        <Group label="איך הספרייה בנויה" heading>
            <Rows numbered>
                <Row name="ספר ← יחידה ← עמוד מודפס ← פסקאות" detail="כל עמוד שומר את מספרו המודפס ואת מזהה המקור בפנימי." />
                <Row name="הערות עם עוגן" detail="מספר ההערה בגוף הדף הופך לכפתור שפותח את ההערה. הערה שהעוגן שלה לא זוהה מופיעה בסוף הדף ומסומנת." />
                <Row name="מקורות" detail="הערה שמקורה בתנ״ך מקבלת קישור לפסוק. מקור שאינו בספרייה מסומן כ״טרם בספרייה״ ויקושר כשהספר ייכנס." />
                <Row name="פירושים על הטקסט" detail="לחיצה על פסקה פותחת את ההערות שבה ואת הפירושים שמוצמדים אליה. המבנה קיים, ופירושים עדיין לא נטענו." />
                <Row name="לוח תיקון" detail={`מבנה לרשימת תיקונים לפי עמוד. נטענו ${ERRATA.length}.`} />
                <Row name="מפתחות" detail="מפתח פסוקים ומפתח סעיפים נוצרים מהנתונים. מפתח ענינים לפי נושא דורש הגדרה ידנית." />
                <Row name="מצב הגהה לכל עמוד" detail="מאומת, נבדק, הערות מופו. אף עמוד לא מסומן מאומת בלי בדיקה מול הסריקה." />
            </Rows>
        </Group>
        <Group label="מקורות וייחוס" heading>
            <Paragraph>כל הטקסטים באתר נלקחו מאתרים ומהדורות קיימים, ולא נכתבו מחדש. ליד כל ספר מצוין מאין נלקח הטקסט, ובעמוד הקריאה מופיע קישור למקור. כשלא זוהתה מהדורה מדויקת, הייחוס הוא לעותק שבאתר המקור.</Paragraph>
            <Rows>
                <Row name="ספרי אדמו״ר הזקן (תניא, תורה אור, לקוטי תורה, שולחן ערוך, מאמרים, אגרות, שו״ת, פסקי הסידור, שוע״ר עם דברי שלום)" detail={<TextLink href="https://pnimi.org/sifrei-admur-hazaken">ספריית פנימי: ספרי אדמו״ר הזקן</TextLink>} />
                <Row name="ספרי אדמו״ר האמצעי (אמרי בינה, מאמרים, שערי אורה, תורת חיים)" detail={<TextLink href="https://pnimi.org/sifrei-admur-haemtzai">ספריית פנימי: ספרי אדמו״ר האמצעי</TextLink>} />
                <Row name="ספרי הצמח צדק (דרך מצותיך, יהל אור, מאמרים, ספר החקירה, אגרות קודש, אור התורה)" detail={<TextLink href="https://pnimi.org/sifrei-tzemach-tzedek">ספריית פנימי: ספרי הצמח צדק</TextLink>} />
                <Row name="לקוטי שיחות (אידיש)" detail={<TextLink href="https://pnimi.org/likutei-sichot-yiddish">ספריית פנימי: לקוטי שיחות באידיש</TextLink>} />
                <Row name="ביאורי הזהר" detail={<TextLink href="https://hebrewbooks.org/20661">HebrewBooks מס׳ 20661</TextLink>} />
                <Row name="פסוקים" detail={<TextLink href="https://www.sefaria.org">ספריא (Sefaria)</TextLink>} />
            </Rows>
        </Group>
        <Group label="אגרות קודש: מה נמצא במאגר" heading>
            <Paragraph>אגרות קודש הרבי: כרכים א׳–ב׳ לפי המהדורה הדיגיטלית, וכרכים ג׳–ל״ב עם קישור לעמוד הסריקה ודפוס המקור. בכרכים ג׳–ל״ב מומלץ לקרוא בסריקה. הטקסט שזוהה אוטומטית אינו מוגה ועלול להיות משובש.</Paragraph>
            <Paragraph>אגרות קודש אדמו״ר הריי״צ: כרכים י״ד, ט״ז וי״ז לפי <TextLink href="https://www.chabadlibrary.org/books/3500000000">המהדורה הדיגיטלית של ספריית ליובאוויטש</TextLink>. כרך ט״ו לפי סריקת דפוס קה״ת, ברוקלין, תשע״א (2011). כרכים א׳–י״ג טרם נוספו. אפשר למצוא הפניות לכרכים נוספים ב<TextLink href="https://chassidushub.org/igros-kodesh-frierdiker-rebbe?lang=he">קטלוג ChassidusHub</TextLink>; <TextLink href="https://beta.hebrewbooks.org/58795">המהדורה הסרוקה של כרך ט״ו ב-HebrewBooks</TextLink>. הקישורים החיצוניים אינם כרכים שנטענו למאגר.</Paragraph>
        </Group>
        <Callout title="מה עדיין חסר" tone="note">תוכן עניינים ולוח תיקון של הכרך עצמו, קישור בין הערות לעמודים בספרים אחרים, מפתח ענינים לפי נושא, וקישור מפסוקים שבגוף הטקסט.</Callout>
    </>;
}

export function App() {
    return <FileCard lang="he" dir="rtl">
        <Routes>
            <Route path="/" element={null} />
            <Route path="*" element={<nav className="chs-back" aria-label="חזרה לספרייה"><Link to="/" onClick={readerTop}>חזרה לספרייה <span aria-hidden="true">→</span></Link></nav>} />
        </Routes>
        <Routes>
            <Route path="/" element={<Library />} />
            <Route path="/verses" element={<Verses />} />
            <Route path="/sections" element={<Sections />} />
            <Route path="/arch" element={<Arch />} />

            <Route path="/tzavaat" element={<BookReader key="tzavaat" id="tzavaat" />} />

            <Route path="/maggidortorah" element={<BookReader key="maggidortorah" id="maggidortorah" />} />

            <Route path="/maggiddevarav" element={<BookReader key="maggiddevarav" id="maggiddevarav" />} />
            <Route path="/igmittel" element={<BookReader key="igmittel" id="igmittel" />} />
            <Route path="/rayatzsichos5680-87" element={<BookReader key="rayatzsichos5680-87" id="rayatzsichos5680-87" />} />
            <Route path="/rayatzsichos5688-91" element={<BookReader key="rayatzsichos5688-91" id="rayatzsichos5688-91" />} />
            <Route path="/rayatzsichos5706-10" element={<BookReader key="rayatzsichos5706-10" id="rayatzsichos5706-10" />} />
            <Route path="/torahor" element={<BookReader key="torahor" id="torahor" />} />
            <Route path="/mm" element={<BookReader key="mm" id="mm" />} />
            <Route path="/bz" element={<BookReader key="bz" id="bz" />} />
            <Route path="/igrot" element={<BookReader key="igrot" id="igrot" />} />
            <Route path="/hemshech5672iii" element={<BookReader key="hemshech5672iii" id="hemshech5672iii" />} />
            <Route path="/hemshech5672ii" element={<BookReader key="hemshech5672ii" id="hemshech5672ii" />} />
            <Route path="/hemshech5672" element={<BookReader key="hemshech5672" id="hemshech5672" />} />
            <Route path="/shut" element={<BookReader key="shut" id="shut" />} />
            <Route path="/piskei" element={<BookReader key="piskei" id="piskei" />} />
            <Route path="/dshalom" element={<BookReader key="dshalom" id="dshalom" />} />
            <Route path="/imrei" element={<BookReader key="imrei" id="imrei" />} />
            <Route path="/maem" element={<BookReader key="maem" id="maem" />} />
            <Route path="/ora" element={<BookReader key="ora" id="ora" />} />
            <Route path="/dmz" element={<BookReader key="dmz" id="dmz" />} />
            <Route path="/yahel" element={<BookReader key="yahel" id="yahel" />} />
            <Route path="/maamtz" element={<BookReader key="maamtz" id="maamtz" />} />
            <Route path="/chakira" element={<BookReader key="chakira" id="chakira" />} />
            <Route path="/igrottz" element={<BookReader key="igrottz" id="igrottz" />} />
            <Route path="/torathaim" element={<BookReader key="torathaim" id="torathaim" />} />
            <Route path="/orvayikra" element={<BookReader key="orvayikra" id="orvayikra" />} />
            <Route path="/orbereishitiii" element={<BookReader key="orbereishitiii" id="orbereishitiii" />} />
            <Route path="/orbereishitiv" element={<BookReader key="orbereishitiv" id="orbereishitiv" />} />
            <Route path="/orbereishitv" element={<BookReader key="orbereishitv" id="orbereishitv" />} />
            <Route path="/orbereishitvi" element={<BookReader key="orbereishitvi" id="orbereishitvi" />} />
            <Route path="/orbereishitvii" element={<BookReader key="orbereishitvii" id="orbereishitvii" />} />
            <Route path="/orshemotiii" element={<BookReader key="orshemotiii" id="orshemotiii" />} />
            <Route path="/orshemotv" element={<BookReader key="orshemotv" id="orshemotv" />} />
            <Route path="/ordevarimvi" element={<BookReader key="ordevarimvi" id="ordevarimvi" />} />
            <Route path="/orshemoti" element={<BookReader key="orshemoti" id="orshemoti" />} />
            <Route path="/orshemotii" element={<BookReader key="orshemotii" id="orshemotii" />} />
            <Route path="/orbamidbarv" element={<BookReader key="orbamidbarv" id="orbamidbarv" />} />
            <Route path="/orshemotiv" element={<BookReader key="orshemotiv" id="orshemotiv" />} />
            <Route path="/orshemotvii" element={<BookReader key="orshemotvii" id="orshemotvii" />} />
            <Route path="/orbamidbarvi" element={<BookReader key="orbamidbarvi" id="orbamidbarvi" />} />
            <Route path="/orshemotvi" element={<BookReader key="orshemotvi" id="orshemotvi" />} />
            <Route path="/ordevarimv" element={<BookReader key="ordevarimv" id="ordevarimv" />} />
            <Route path="/ordevarimii" element={<BookReader key="ordevarimii" id="ordevarimii" />} />
            <Route path="/rashab566667" element={<BookReader key="rashab566667" id="rashab566667" />} />
            <Route path="/rashab5655-5656" element={<BookReader key="rashab5655-5656" id="rashab5655-5656" />} />
            <Route path="/rashab5657" element={<BookReader key="rashab5657" id="rashab5657" />} />
            <Route path="/rashab5658" element={<BookReader key="rashab5658" id="rashab5658" />} />
            <Route path="/rashab5652-5653" element={<BookReader key="rashab5652-5653" id="rashab5652-5653" />} />
            <Route path="/rashab5660-5662" element={<BookReader key="rashab5660-5662" id="rashab5660-5662" />} />
            <Route path="/rashab5663" element={<BookReader key="rashab5663" id="rashab5663" />} />
            <Route path="/rashab5664" element={<BookReader key="rashab5664" id="rashab5664" />} />
            <Route path="/rashab5665" element={<BookReader key="rashab5665" id="rashab5665" />} />
            <Route path="/rashab5668" element={<BookReader key="rashab5668" id="rashab5668" />} />
            <Route path="/rashab5669" element={<BookReader key="rashab5669" id="rashab5669" />} />
            <Route path="/rashab5670" element={<BookReader key="rashab5670" id="rashab5670" />} />
            <Route path="/rashab5671" element={<BookReader key="rashab5671" id="rashab5671" />} />
            <Route path="/rashab5672-5676" element={<BookReader key="rashab5672-5676" id="rashab5672-5676" />} />
            <Route path="/rashab5677" element={<BookReader key="rashab5677" id="rashab5677" />} />
            <Route path="/rashab5678" element={<BookReader key="rashab5678" id="rashab5678" />} />
            <Route path="/rashab5679" element={<BookReader key="rashab5679" id="rashab5679" />} />
            <Route path="/rashab5680" element={<BookReader key="rashab5680" id="rashab5680" />} />
            <Route path="/rashab5643-5645" element={<BookReader key="rashab5643-5645" id="rashab5643-5645" />} />
            <Route path="/rashab5646-5650" element={<BookReader key="rashab5646-5650" id="rashab5646-5650" />} />
            <Route path="/rashab5651" element={<BookReader key="rashab5651" id="rashab5651" />} />
            <Route path="/rashab5654" element={<BookReader key="rashab5654" id="rashab5654" />} />
            <Route path="/rashab5659" element={<BookReader key="rashab5659" id="rashab5659" />} />
            <Route path="/rayatz568081" element={<BookReader key="rayatz568081" id="rayatz568081" />} />
            <Route path="/rayatz568283" element={<BookReader key="rayatz568283" id="rayatz568283" />} />
            <Route path="/torasshmuel5638" element={<BookReader key="torasshmuel5638" id="torasshmuel5638" />} />
            <Route path="/mmyear5562" element={<BookReader key="mmyear5562" id="mmyear5562" />} />
            <Route path="/mmyear5563" element={<BookReader key="mmyear5563" id="mmyear5563" />} />
            <Route path="/mmyear5564" element={<BookReader key="mmyear5564" id="mmyear5564" />} />
            <Route path="/mmyear5565" element={<BookReader key="mmyear5565" id="mmyear5565" />} />
            <Route path="/mmyear5567" element={<BookReader key="mmyear5567" id="mmyear5567" />} />
            <Route path="/mmyear5568" element={<BookReader key="mmyear5568" id="mmyear5568" />} />
            <Route path="/igreb1" element={<BookReader key="igreb1" id="igreb1" />} />
            <Route path="/igray14" element={<BookReader key="igray14" id="igray14" />} />
            <Route path="/igreb2" element={<BookReader key="igreb2" id="igreb2" />} />
            <Route path="/igray16" element={<BookReader key="igray16" id="igray16" />} />
            <Route path="/igray17" element={<BookReader key="igray17" id="igray17" />} />
            <Route path="/igscan05" element={<BookReader key="igscan05" id="igscan05" />} />
            <Route path="/igscan04" element={<BookReader key="igscan04" id="igscan04" />} />
            <Route path="/igscan03" element={<BookReader key="igscan03" id="igscan03" />} />
            <Route path="/igscan10" element={<BookReader key="igscan10" id="igscan10" />} />
            <Route path="/igscan09" element={<BookReader key="igscan09" id="igscan09" />} />
            <Route path="/igscan08" element={<BookReader key="igscan08" id="igscan08" />} />
            <Route path="/igscan07" element={<BookReader key="igscan07" id="igscan07" />} />
            <Route path="/igscan06" element={<BookReader key="igscan06" id="igscan06" />} />
            <Route path="/igscan18" element={<BookReader key="igscan18" id="igscan18" />} />
            <Route path="/igscan17" element={<BookReader key="igscan17" id="igscan17" />} />
            <Route path="/igscan16" element={<BookReader key="igscan16" id="igscan16" />} />
            <Route path="/igscan15" element={<BookReader key="igscan15" id="igscan15" />} />
            <Route path="/igscan14" element={<BookReader key="igscan14" id="igscan14" />} />
            <Route path="/igscan13" element={<BookReader key="igscan13" id="igscan13" />} />
            <Route path="/igscan12" element={<BookReader key="igscan12" id="igscan12" />} />
            <Route path="/igscan11" element={<BookReader key="igscan11" id="igscan11" />} />
            <Route path="/igscan32" element={<BookReader key="igscan32" id="igscan32" />} />
            <Route path="/igscan31" element={<BookReader key="igscan31" id="igscan31" />} />
            <Route path="/igscan30" element={<BookReader key="igscan30" id="igscan30" />} />
            <Route path="/igscan29" element={<BookReader key="igscan29" id="igscan29" />} />
            <Route path="/igscan28" element={<BookReader key="igscan28" id="igscan28" />} />
            <Route path="/igscan27" element={<BookReader key="igscan27" id="igscan27" />} />
            <Route path="/igscan26" element={<BookReader key="igscan26" id="igscan26" />} />
            <Route path="/igscan25" element={<BookReader key="igscan25" id="igscan25" />} />
            <Route path="/igscan24" element={<BookReader key="igscan24" id="igscan24" />} />
            <Route path="/igscan23" element={<BookReader key="igscan23" id="igscan23" />} />
            <Route path="/igscan22" element={<BookReader key="igscan22" id="igscan22" />} />
            <Route path="/igscan21" element={<BookReader key="igscan21" id="igscan21" />} />
            <Route path="/igscan20" element={<BookReader key="igscan20" id="igscan20" />} />
            <Route path="/igscan19" element={<BookReader key="igscan19" id="igscan19" />} />
            <Route path="/siddurdach" element={<BookReader key="siddurdach" id="siddurdach" />} />
            <Route path="/igrayscan15" element={<BookReader key="igrayscan15" id="igrayscan15" />} />
            <Route path="/orester" element={<BookReader key="orester" id="orester" />} />
            <Route path="/ornach2" element={<BookReader key="ornach2" id="ornach2" />} />
            <Route path="/ornach3" element={<BookReader key="ornach3" id="ornach3" />} />
            <Route path="/ornach1" element={<BookReader key="ornach1" id="ornach1" />} />
            <Route path="/orbereishiti" element={<BookReader key="orbereishiti" id="orbereishiti" />} />
            <Route path="/orbereishitii" element={<BookReader key="orbereishitii" id="orbereishitii" />} />
            <Route path="/orbamidbari" element={<BookReader key="orbamidbari" id="orbamidbari" />} />
            <Route path="/orbamidbarii" element={<BookReader key="orbamidbarii" id="orbamidbarii" />} />
            <Route path="/orbamidbariii" element={<BookReader key="orbamidbariii" id="orbamidbariii" />} />
            <Route path="/orbamidbariv" element={<BookReader key="orbamidbariv" id="orbamidbariv" />} />
            <Route path="/ordevarimi" element={<BookReader key="ordevarimi" id="ordevarimi" />} />
            <Route path="/mmyear5573" element={<BookReader key="mmyear5573" id="mmyear5573" />} />
            <Route path="/mmyear5572" element={<BookReader key="mmyear5572" id="mmyear5572" />} />
            <Route path="/mmyear5571" element={<BookReader key="mmyear5571" id="mmyear5571" />} />
            <Route path="/mmyear5570" element={<BookReader key="mmyear5570" id="mmyear5570" />} />
            <Route path="/kst" element={<BookReader key="kst" id="kst" />} />
            <Route path="/lksy39" element={<BookReader key="lksy39" id="lksy39" />} />
            <Route path="/lksy38" element={<BookReader key="lksy38" id="lksy38" />} />
            <Route path="/lksy37" element={<BookReader key="lksy37" id="lksy37" />} />
            <Route path="/lksy36" element={<BookReader key="lksy36" id="lksy36" />} />
            <Route path="/lksy35" element={<BookReader key="lksy35" id="lksy35" />} />
            <Route path="/lksy34" element={<BookReader key="lksy34" id="lksy34" />} />
            <Route path="/lksy33" element={<BookReader key="lksy33" id="lksy33" />} />
            <Route path="/lksy32" element={<BookReader key="lksy32" id="lksy32" />} />
            <Route path="/lksy31" element={<BookReader key="lksy31" id="lksy31" />} />
            <Route path="/lksy30" element={<BookReader key="lksy30" id="lksy30" />} />
            <Route path="/lksy29" element={<BookReader key="lksy29" id="lksy29" />} />
            <Route path="/lksy28" element={<BookReader key="lksy28" id="lksy28" />} />
            <Route path="/lksy27" element={<BookReader key="lksy27" id="lksy27" />} />
            <Route path="/lksy26" element={<BookReader key="lksy26" id="lksy26" />} />
            <Route path="/lksy25" element={<BookReader key="lksy25" id="lksy25" />} />
            <Route path="/lksy24" element={<BookReader key="lksy24" id="lksy24" />} />
            <Route path="/lksy23" element={<BookReader key="lksy23" id="lksy23" />} />
            <Route path="/lksy22" element={<BookReader key="lksy22" id="lksy22" />} />
            <Route path="/lksy21" element={<BookReader key="lksy21" id="lksy21" />} />
            <Route path="/lksy20" element={<BookReader key="lksy20" id="lksy20" />} />
            <Route path="/lksy19" element={<BookReader key="lksy19" id="lksy19" />} />
            <Route path="/lksy18" element={<BookReader key="lksy18" id="lksy18" />} />
            <Route path="/lksy17" element={<BookReader key="lksy17" id="lksy17" />} />
            <Route path="/lksy16" element={<BookReader key="lksy16" id="lksy16" />} />
            <Route path="/lksy15" element={<BookReader key="lksy15" id="lksy15" />} />
            <Route path="/lksy14" element={<BookReader key="lksy14" id="lksy14" />} />
            <Route path="/lksy13" element={<BookReader key="lksy13" id="lksy13" />} />
            <Route path="/lksy12" element={<BookReader key="lksy12" id="lksy12" />} />
            <Route path="/lksy11" element={<BookReader key="lksy11" id="lksy11" />} />
            <Route path="/lksy10" element={<BookReader key="lksy10" id="lksy10" />} />
            <Route path="/lksy9" element={<BookReader key="lksy9" id="lksy9" />} />
            <Route path="/lksy8" element={<BookReader key="lksy8" id="lksy8" />} />
            <Route path="/lksy7" element={<BookReader key="lksy7" id="lksy7" />} />
            <Route path="/lksy6" element={<BookReader key="lksy6" id="lksy6" />} />
            <Route path="/lksy5" element={<BookReader key="lksy5" id="lksy5" />} />
            <Route path="/lksy4" element={<BookReader key="lksy4" id="lksy4" />} />
            <Route path="/lksy3" element={<BookReader key="lksy3" id="lksy3" />} />
            <Route path="/lksy2" element={<BookReader key="lksy2" id="lksy2" />} />
            <Route path="/torasshmuel5642" element={<BookReader key="torasshmuel5642" id="torasshmuel5642" />} />
            <Route path="/torasshmuel5641" element={<BookReader key="torasshmuel5641" id="torasshmuel5641" />} />
            <Route path="/torasshmuel5640" element={<BookReader key="torasshmuel5640" id="torasshmuel5640" />} />
            <Route path="/torasshmuel5639" element={<BookReader key="torasshmuel5639" id="torasshmuel5639" />} />
            <Route path="/torasshmuel5637" element={<BookReader key="torasshmuel5637" id="torasshmuel5637" />} />
            <Route path="/torasshmuel5636" element={<BookReader key="torasshmuel5636" id="torasshmuel5636" />} />
            <Route path="/torasshmuel5635" element={<BookReader key="torasshmuel5635" id="torasshmuel5635" />} />
            <Route path="/torasshmuel5634" element={<BookReader key="torasshmuel5634" id="torasshmuel5634" />} />
            <Route path="/torasshmuel5633" element={<BookReader key="torasshmuel5633" id="torasshmuel5633" />} />
            <Route path="/torasshmuel5632" element={<BookReader key="torasshmuel5632" id="torasshmuel5632" />} />
            <Route path="/torasshmuel5631" element={<BookReader key="torasshmuel5631" id="torasshmuel5631" />} />
            <Route path="/torasshmuel5630" element={<BookReader key="torasshmuel5630" id="torasshmuel5630" />} />
            <Route path="/torasshmuel5629" element={<BookReader key="torasshmuel5629" id="torasshmuel5629" />} />
            <Route path="/torasshmuel5628" element={<BookReader key="torasshmuel5628" id="torasshmuel5628" />} />
            <Route path="/torasshmuel5627" element={<BookReader key="torasshmuel5627" id="torasshmuel5627" />} />
            <Route path="/torasshmuel5626" element={<BookReader key="torasshmuel5626" id="torasshmuel5626" />} />
            <Route path="/hemshech5666" element={<BookReader key="hemshech5666" id="hemshech5666" />} />
            <Route path="/ordevarimiv" element={<BookReader key="ordevarimiv" id="ordevarimiv" />} />
            <Route path="/ordevarimiii" element={<BookReader key="ordevarimiii" id="ordevarimiii" />} />
            <Route path="/orshemotviii" element={<BookReader key="orshemotviii" id="orshemotviii" />} />
            <Route path="/chanukahor" element={<BookReader key="chanukahor" id="chanukahor" />} />
            <Route path="/orhatorah" element={<BookReader key="orhatorah" id="orhatorah" />} />
            <Route path="/lt" element={<BookReader key="lt" id="lt" />} />
            <Route path="/sa" element={<SAReader />} />
            {TANYA.map((c: any) => <Route key={'t' + c.n} path={`/tanya/${c.n}`} element={<TanyaReader key={c.n} n={c.n} />} />)}
            {DATA.pages.map((p: any) => <Route key={p.id} path={`/read/${p.id}`} element={<Reader key={p.id} id={p.id} />} />)}
        </Routes>
        <Closing>מקורות הטקסט לפי הספר: <TextLink href="https://pnimi.org">ספריית פנימי</TextLink>, <TextLink href="https://chabadlibrary.org/books/3601330001">ספריית חב״ד</TextLink>, סריקות חב״דפדיה ו־<TextLink href="https://hebrewbooks.org/20661">HebrewBooks מס׳ 20661 (ביאורי הזהר)</TextLink>. המקור המדויק מופיע בעמוד הקריאה. מצב ההגהה מצוין בעמוד הקריאה. הטקסטים אינם מהדורה רשמית; לעיון וללימוד בלבד. הזכויות שמורות לבעליהן.</Closing>
    </FileCard>;
}
