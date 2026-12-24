# מסירת חבילות הפיצול: קבוצה 1

בסיס: `26b3486e8b3cc8ac4ad73b2799338ab9573f2d08`
סוף הקבוצה: `d2a71a45c22e7b4cea2ac4032cc58a090bbaaa32`

יש להחיל את שני הקבצים לפי הסדר, באותו מאגר Git מקומי. יש לבדוק SHA-256 ו־`git bundle verify` לפני החלת כל קובץ. אין צורך לשנות ענף במאגר הציבורי.

| סדר | קובץ | בתים | SHA-256 | קומיט בסיס | קומיט סיום |
|---:|---|---:|---|---|---|
| 1 | [writings-review2-fixes.bundle](writings-review2-fixes.bundle) | 8421846 | `b83a85e40caf50bcab43804fd79d7f7180b5740dc411f1ba9ec2352f4397bc87` | `26b3486e8b3cc8ac4ad73b2799338ab9573f2d08` | `9be1b0ee6337f40d097aefdf6f9daef1d57db314` |
| 2 | [writings-sectioned-01.bundle](writings-sectioned-01.bundle) | 3545923 | `8aa6fc793b3577c5dbfac3abc3192309015bf2e0c75680db653e7a5c0e6f609a` | `9be1b0ee6337f40d097aefdf6f9daef1d57db314` | `d2a71a45c22e7b4cea2ac4032cc58a090bbaaa32` |

ספרים ששונו בקבוצה:

- ספר החקירה (הצמח צדק) (`chakira`)
- דרך מצותיך (הצמח צדק) (`dmz`)
- שולחן ערוך עם ביאור דברי שלום (`dshalom`)
- אגרות קודש אדמו״ר הזקן (`igrot`)
- אמרי בינה (`imrei`)
- לקוטי שיחות, כרך יב (ויקרא) (`lksy12`)
- מאמרי אדמו״ר האמצעי (`maem`)
- שערי אורה (`ora`)
- פסקי הסידור (`piskei`)
- שולחן ערוך אדמו״ר הזקן (`sa`)
- שו״ת אדמו״ר הזקן (`shut`)

בדיקה בסוף הקבוצה, מעותק נקי: `npm ci`, `npm run build` ו־`npm run check` עברו. פיצול מפתח החיפוש מיועד לקבוצה האחרונה.
