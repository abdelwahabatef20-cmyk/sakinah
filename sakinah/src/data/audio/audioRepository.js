import { RECITERS } from './reciters';
const pad3 = (n) => String(n).padStart(3, '0');
function reciterOrFirst(id) {
    return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}
export const audioRepository = {
    getReciters() {
        return RECITERS;
    },
    getReciter(id) {
        return reciterOrFirst(id);
    },
    getSurahAudioUrl(reciterId, surahNumber) {
        const { source } = reciterOrFirst(reciterId);
        return `https://cdn.mp3quran.net/audio/${source.surahCdnSlug}/${source.surahEdition}/${pad3(surahNumber)}.mp3`;
    },
    getAyahAudioUrl(reciterId, surahNumber, ayahNumber) {
        const { source } = reciterOrFirst(reciterId);
        return `https://everyayah.com/data/${source.ayahFolder}/${pad3(surahNumber)}${pad3(ayahNumber)}.mp3`;
    },
};
