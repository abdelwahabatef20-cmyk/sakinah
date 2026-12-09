# Hadith chapter names

The hadith source ships English chapter titles only, so every `hadith_books`
row currently carries the English title in `name_ar` as well. The Arabic UI
therefore shows "Purification (Kitab Al-Taharah)" where it should show
كتاب الطهارة.

These are conventional chapter names, not authored text, but they are still a
naming decision for the project owner: nothing here is written to the database
until he approves the list.

Twenty chapters, in eight collections. The collection names themselves are
already Arabic and are not in this list.

## صحيح البخاري

| English as it stands | Proposed Arabic |
|---|---|
| Revelation | كتاب بدء الوحي |
| Belief | كتاب الإيمان |
| Knowledge | كتاب العلم |

## صحيح مسلم

| English as it stands | Proposed Arabic |
|---|---|
| The Book of Faith | كتاب الإيمان |
| The Book of Purification | كتاب الطهارة |
| The Book of Menstruation | كتاب الحيض |

## سنن أبي داود

| English as it stands | Proposed Arabic |
|---|---|
| Purification (Kitab Al-Taharah) | كتاب الطهارة |
| Prayer (Kitab Al-Salat) | كتاب الصلاة |
| The Book Of The Prayer For Rain (Kitab al-Istisqa') | كتاب صلاة الاستسقاء |

## سنن الترمذي

| English as it stands | Proposed Arabic |
|---|---|
| The Book on Purification | كتاب الطهارة |
| The Book on Salat (Prayer) | كتاب الصلاة |
| The Book on Al-Witr | كتاب الوتر |

## سنن النسائي

| English as it stands | Proposed Arabic |
|---|---|
| The Book of Purification | كتاب الطهارة |
| The Book of Water | كتاب المياه |
| The Book of Menstruation and Istihadah | كتاب الحيض والاستحاضة |

## سنن ابن ماجه

| English as it stands | Proposed Arabic |
|---|---|
| The Book of Purification and its Sunnah | كتاب الطهارة وسننها |
| The Book of the Prayer | كتاب الصلاة |
| The Book of the Adhan and the Sunnah Regarding It | كتاب الأذان والسنة فيها |

## الأربعون النووية

| English as it stands | Proposed Arabic |
|---|---|
| Forty Hadith of an-Nawawi | متن الأربعين النووية |

## الأحاديث القدسية

| English as it stands | Proposed Arabic |
|---|---|
| Forty Hadith Qudsi | الأربعون القدسية |

## Applying it

`scripts/apply-chapter-names.mjs` reads this file and prints the SQL that
updates `hadith_books.name_ar`, matched on the collection name and the English
title as it stands today. It changes nothing until its output is piped into the
database:

```
node scripts/apply-chapter-names.mjs | psql "$DATABASE_URL"
```

Running it twice is harmless: each statement sets the same value again.
