import React from 'react';
import { Link } from './kit';
import REF from './refmap.json';

const V: Record<string, number> = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ך': 20, 'ל': 30, 'מ': 40, 'ם': 40, 'נ': 50, 'ן': 50, 'ס': 60, 'ע': 70, 'פ': 80, 'ף': 80, 'צ': 90, 'ץ': 90, 'ק': 100, 'ר': 200, 'ש': 300, 'ת': 400 };
export const norm = (s: string) => s.replace(/["'׳״]/g, '');
export function gem(s: string): number | null { const t = norm(s); if (!t) return null; let n = 0; for (const c of t) { if (!(c in V)) return null; n += V[c]; } return n; }

// ניווט בין קוראים: הקישור קובע יעד, הקורא הרלוונטי פותח אותו
export const NAV: { pending: any } = { pending: null };
export const goNav = (n: any) => { NAV.pending = n; window.dispatchEvent(new Event('chs-nav')); };

const R: any = REF;
const PARSHAS = (m: any) => Object.keys(m).sort((a, b) => b.length - a.length);
const LTP = PARSHAS(R.lt), TOP = PARSHAS(R.to);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BOOK_RE = (ps: string[], names: string) => new RegExp('(?:' + names + ')\\s+(?:פ\'\\s*|פרשת\\s+)?(' + ps.map(esc).join('|') + ')\\s+([א-ת"׳\']{1,5}),\\s*([א-ד])(?![א-ת"׳\'])', 'g');
const LT_RE = BOOK_RE(LTP, 'לקו"ת|לקוטי תורה'), TO_RE = BOOK_RE(TOP, 'תו"א|תורה אור');
const H = '[א-ת"׳\']';
const RULES: { re: RegExp; ctx?: string; make: (m: RegExpExecArray) => any }[] = [
    // שולחן ערוך אדמו"ר הזקן, הפניה פנימית מפורשת (רק בהערות לאורח חיים)
    { re: new RegExp('(?:לעיל|לקמן)\\s+(?:או"ח\\s+)?סי\'\\s*(' + H + '{1,5}?)\\s+(?:ס"|סע\'\\s*|סעיף\\s+)(' + H + '{1,3})(?![א-ת])', 'g'), ctx: 'oh', make: m => { const s = gem(m[1]), f = gem(m[2]); const pi = s ? Object.keys(R.sa).find(p => R.sa[p][String(s)]) : undefined; const ui = pi && f ? R.sa[pi][String(s)][String(f)] : undefined; return ui === undefined ? null : { nav: { book: 'sa', pi: +pi!, ui } }; } },
    // קונטרס אחרון
    { re: new RegExp('(?:לעיל|לקמן)\\s+סי\'\\s*(' + H + '{1,5}?)\\s+קו"א\\s+ס"ק\\s*(' + H + '{1,3})(?![א-ת])', 'g'), ctx: 'oh', make: m => { const s = gem(m[1]), q = gem(m[2]); const e = s && q ? R.ko[String(s)]?.[String(q)] : undefined; return e ? { nav: { book: 'sa', pi: e[0], ui: e[1] } } : null; } },
    // תניא
    { re: /(?<!ד"ה |ביאורי |ספר )תניא\s+(?:ליקוטי אמרים\s+)?(?:ח"א\s+)?פ(?:רק\s+|"|')?([א-ת"]{1,4})(?![א-ת])/g, make: m => { const g = gem(m[1]); const n = g ? R.tanya.t1[String(g)] : undefined; return n ? { to: '/tanya/' + n } : null; } },
    { re: /(?:תניא\s+)?אגה"ק\s+(?:סי'|סימן)\s*([א-ת"]{1,4})(?![א-ת])/g, make: m => { const g = gem(m[1]); const n = g ? R.tanya.ik[String(g)] : undefined; return n ? { to: '/tanya/' + n } : null; } },
    { re: /(?:תניא\s+)?אגה"ת\s+(?:פ"|פרק\s+|פ')\s*([א-ת"]{1,4})(?![א-ת])/g, make: m => { const g = gem(m[1]); const n = g ? R.tanya.it[String(g)] : undefined; return n ? { to: '/tanya/' + n } : null; } },
    // לקוטי תורה ותורה אור: רק עמוד ועמודה באותיות א-ד
    { re: LT_RE, make: m => { const ui = R.lt[m[1]]?.[norm(m[2]) + '|' + m[3]]; return ui === undefined ? null : { to: '/lt', nav: { book: 'lt', ui } }; } },
    { re: TO_RE, make: m => { const ui = R.to[m[1]]?.[norm(m[2]) + '|' + m[3]]; return ui === undefined ? null : { to: '/torahor', nav: { book: 'torahor', ui } }; } },
];

export type LinkStats = { found: number };
export function linkify(text: string, ctx?: string): React.ReactNode[] {
    const hits: { s: number; e: number; t: any }[] = [];
    for (const r of RULES) {
        if (r.ctx && r.ctx !== ctx) continue;
        r.re.lastIndex = 0; let m: RegExpExecArray | null;
        while ((m = r.re.exec(text))) { const t = r.make(m); if (t) hits.push({ s: m.index, e: m.index + m[0].length, t }); if (m[0].length === 0) r.re.lastIndex++; }
    }
    hits.sort((a, b) => a.s - b.s);
    const out: React.ReactNode[] = []; let pos = 0;
    hits.forEach((h, i) => {
        if (h.s < pos) return;
        if (h.s > pos) out.push(text.slice(pos, h.s));
        const label = text.slice(h.s, h.e);
        out.push(h.t.to ? <Link key={i} className="chs-link" to={h.t.to} onClick={() => h.t.nav && goNav(h.t.nav)}>{label}</Link>
            : <button key={i} type="button" className="chs-link" onClick={() => goNav(h.t.nav)}>{label}</button>);
        pos = h.e;
    });
    if (pos < text.length) out.push(text.slice(pos));
    return out;
}
export function countLinks(text: string, ctx?: string) { return linkify(text, ctx).filter(x => typeof x !== 'string').length; }
