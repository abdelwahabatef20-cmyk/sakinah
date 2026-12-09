import { localQuranRepository } from './localQuranRepository';
/**
 * The single place the app decides where Quran data comes from.
 * Swap the right-hand side for `apiQuranRepository` when the backend lands.
 */
export const quranRepository = localQuranRepository;
