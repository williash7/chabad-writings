# תיקוני הגרסה שמעל 9f6bdf7 — קובץ מסירה

**מצב:** גרסת בדיקה בלבד. לא פורסם, לא נדחף ל־`main`, והאתר החי נשאר r587.

## הקובץ

| | |
|---|---|
| קובץ | `writings-corrections.bundle` |
| SHA-256 | `64c25a7c8de81e3d34e789c552ecadea583747d791fd5ba2abfeb07461026ff4` |
| גודל | 826 KB |
| בסיס נדרש | `9f6bdf74c40360d139f05b5ff22a1b3f7f8880cf` |
| קצה | `afe131cc4a66badd1b949c63198a1811e04d1beb` |
| ענף בקובץ | `k67-parity` |
| שינוי | 38 קבצים, 1,442 שורות נוספו, 44 נמחקו |

הקובץ אינו כולל שינוי ב־`.github`. תהליך הפרסום נמסר בנפרד, כקובץ טקסט.

## הקומיטים, מהבסיס ואילך

```
8d20c8c29568  Writings split: hemshech5672iii public body and approved supplement
0e98de568b3f  Update catalog copy for all migrated books
70672b9f2d4a  Restore reader presentation parity with r587
740960569b39  Restore catalog controls and remaining reader chrome
c1fb0c7d55f1  Match r587 search result list and status
ddc21b9fae6f  Render search results as book cards like r587
623f8c18d409  Rebuild folio-level search destinations for tm51 and tm52 from the published index
525cb5fa4ab5  Add folio destinations for the remaining r587 folio rows
509b22c4eb11  Rebuild tm3 folio destinations from the published index
177c148bf107  Document folio-level search bridge and how to regenerate it
e8080c28fdfe  Record the private verification checkpoint
afe131cc4a66  Separate note numbers from words and index markup text
```

## איך לבדוק ולהחיל

```
git bundle verify writings-corrections.bundle
git fetch writings-corrections.bundle k67-parity:k67-parity
git log --oneline 9f6bdf7..k67-parity
npm ci && npm run check && npm run build
```

## מה נכלל

- תיקוני ק־5, ק־6 וק־7: הערות קבועות, כותרות הוספה, פרטי מקור ומצב הגהה, עמוד הבית, נביאים וכתובים ג׳, בחירת עמוד, דברי שלום, שערי אור התורה שמות וסריקות מקבילות באור התורה בראשית ב׳.
- חיפוש: תוצאות כרטיסים, 60 תוצאות, סדר ספר ואחר כך עמוד, וספירת תוצאות בפורמט של r587.
- יעדי חיפוש לפי דפים לכרכים שבהם r587 בנוי כך: נ״א, נ״ב, ג׳, ועוד דפים בודדים שהיו חסרים.
- שתי תקלות החיפוש מק־8: הפרדת מספרי הערות מן המילים, והכנסת `markup` למפתח.

## מה נבדק

- בנייה נקייה מייצרת 2,638 קבצים זהים בית לבית, עם אותם גיבובים.
- 342 מתוך 342 נתיבים נפתחים; כל 985 נתיבי התאימות הישנים נשמרים.
- 262 רשומות ליקוטי שיחות י״ב, 57 יחידות תורת מנחם ג׳ ו־239 עמודי נביאים וכתובים ג׳ תואמים לאתר החי.
- 7,001 יעדים ייחודיים של r587 בספרי החיפוש המיוחדים קיימים בגרסה.

## מה לא נכלל

- אין שינוי ב־`main`, אין פריסה ואין שינוי באתר החי.
- החומר המסומן הפרטי אינו נכלל. מצב המשך תער״ב ג׳ מפורט בקובץ הנפרד.
