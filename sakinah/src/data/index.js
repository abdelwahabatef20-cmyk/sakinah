/**
 * Single entry point for data access.
 *
 * Components import from here (or from the specific repository module), never
 * from a JSON file directly. When the Express + PostgreSQL backend arrives,
 * each repository gets an `api*` implementation and only this file changes.
 */
export { quranRepository } from './quran';
export { audioRepository } from './audio/audioRepository';
export { RECITERS, DEFAULT_RECITER_ID } from './audio/reciters';
export { localHadithRepository as hadithRepository } from './hadith/hadithRepository';
export { tafsirRepository } from './tafsir/tafsirRepository';
export { azkarRepository } from './azkar/azkarRepository';
export { localGalleryRepository as galleryRepository } from './gallery/galleryRepository';
export * from './types';
