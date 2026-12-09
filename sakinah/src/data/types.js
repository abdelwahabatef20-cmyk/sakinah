/**
 * Data shapes, documented as JSDoc typedefs.
 *
 * The project is JavaScript by decision (engineering brief, section 3): these
 * typedefs give editors and readers the shape of every payload without a build
 * step. They mirror what the Express/PostgreSQL API will return, so swapping
 * the bundled JSON for the API is an implementation change, not a UI change.
 */

/**
 * @typedef {'ar' | 'en'} Language
 * @typedef {'light' | 'dark'} Theme
 * @typedef {'rtl' | 'ltr'} Direction
 * @typedef {'Meccan' | 'Medinan'} RevelationType
 */

/**
 * One row of the surah index (`/data/quran/index.json`).
 * @typedef {object} SurahSummary
 * @property {number} number            1 to 114
 * @property {string} name              Arabic name without the "سورة" prefix
 * @property {string} englishName       Transliterated name, e.g. "Al-Faatiha"
 * @property {string} englishNameTranslation English meaning, e.g. "The Opening"
 * @property {RevelationType} revelationType
 * @property {number} numberOfAyahs
 * @property {number} firstJuz          Juz the surah starts in
 */

/**
 * One verse. `text` is the Uthmanic script with full tashkeel, imported once
 * and never edited; `translation` is the licensed English edition.
 * @typedef {object} Ayah
 * @property {number} numberInSurah
 * @property {number} globalNumber      1 to 6236, the canonical verse id
 * @property {string} text
 * @property {string} translation
 * @property {number} juz
 * @property {number} page
 * @property {number} hizbQuarter
 * @property {boolean} sajda
 */

/**
 * A full surah file (`/data/quran/surahs/001.json`).
 * @typedef {SurahSummary & { ayahs: Ayah[] }} Surah
 */

/**
 * The daily verse payload (`/data/quran/verses.json`), one entry per day.
 * @typedef {object} DailyVerse
 * @property {number} surahNumber
 * @property {number} ayahNumber
 * @property {string} surahName
 * @property {string} surahEnglishName
 * @property {string} text
 * @property {string} translation
 */

/**
 * A reciter, with the archive slugs used to build audio URLs.
 * @typedef {object} Reciter
 * @property {string} id
 * @property {string} nameAr
 * @property {string} nameEn
 * @property {string} originAr
 * @property {string} originEn
 * @property {string} bioAr
 * @property {string} bioEn
 * @property {{ surahCdnSlug: string, surahEdition: string, ayahFolder: string }} source
 */

/**
 * A hadith collection as listed in `/data/hadith/index.json`.
 * @typedef {object} HadithCollectionSummary
 * @property {string} id
 * @property {string} nameAr
 * @property {string} nameEn
 * @property {number} hadithCount
 * @property {number} sectionCount
 * @property {string[]} sectionNames
 */

/**
 * A book (chapter) inside a collection.
 * @typedef {object} HadithSection
 * @property {number} id
 * @property {string} nameAr
 * @property {string} nameEn
 * @property {Hadith[]} hadiths
 */

/**
 * @typedef {object} Hadith
 * @property {number} number
 * @property {string} textAr
 * @property {string} textEn
 * @property {string | null} grade     e.g. "Sahih"; null when the source has none
 * @property {string | null} gradeBy
 */

/**
 * One image in the library manifest (`/data/images/index.json`).
 * @typedef {object} GalleryImage
 * @property {string} id
 * @property {string} category
 * @property {string} title
 * @property {string} src
 * @property {string} thumb
 * @property {number} width
 * @property {number} height
 * @property {number} ratio
 * @property {string} credit
 * @property {string} license
 * @property {string} licenseUrl
 * @property {string} sourceUrl
 */

export {};
