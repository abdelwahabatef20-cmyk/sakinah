import { useMemo } from 'react';
import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useFavourites } from '@/providers/FavouritesProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { quranRepository } from '@/data/quran';
import { useAsync } from '@/hooks/useAsync';
import { formatNumber } from '@/lib/format';
import { Button, IconButton } from '@/components/ui/Button';
import { Card, Eyebrow } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { CloseIcon } from '@/components/icons';

/**
 * Everything the reader has saved, newest first.
 *
 * The list itself lives on this device and, when signed in, in the account;
 * the status line says which one is holding it, so nobody has to guess whether
 * their favourites followed them to another device.
 */
export default function FavouritesPage() {
  const { t, lang } = useLocale();
  const { favorites, status, toggleFavorite } = useFavourites();
  const { showTranslation } = usePreferences();

  const { data: index, loading: indexLoading, error: indexError } = useAsync(() => quranRepository.getIndex(), []);

  const surahNumbers = useMemo(() => {
    const numbers = new Set(favorites.map((key) => Number(key.split(':')[0])));
    return [...numbers].sort((a, b) => a - b);
  }, [favorites]);

  const { data: surahs, loading: surahsLoading } = useAsync(
    async () => {
      const loaded = await Promise.all(surahNumbers.map((number) => quranRepository.getSurah(number)));
      return Object.fromEntries(loaded.map((surah) => [surah.number, surah]));
    },
    [surahNumbers.join(',')],
  );

  const surahList = useMemo(() => {
    if (!index) return [];
    return Array.isArray(index) ? index : (index.surahs ?? []);
  }, [index]);

  const surahName = (number) => {
    const surah = surahList.find((item) => item.number === number);
    return lang === 'ar' ? (surah?.name ?? '') : (surah?.englishName ?? '');
  };

  const statusText = {
    device: t('favourites.statusDevice'),
    synced: t('favourites.statusSynced'),
    offline: t('favourites.statusOffline'),
    syncing: t('favourites.statusSyncing'),
  }[status];

  const loading = indexLoading || (surahNumbers.length > 0 && surahsLoading && !surahs);

  return (
    <div className="container-page py-10 md:py-14">
      <header className="max-w-2xl">
        <Eyebrow>{t('favourites.eyebrow')}</Eyebrow>
        <h1 className="mt-3 font-display text-3xl text-ink md:text-4xl">{t('favourites.title')}</h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">{t('favourites.subtitle')}</p>
        <p className="mt-3 text-[0.8rem] text-ink-3" data-favourites-status={status}>
          {statusText}
        </p>
      </header>

      {indexError ? <ErrorState message={indexError.message} /> : null}

      {loading ? <LoadingState rows={3} /> : null}

      {!loading && favorites.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={t('favourites.empty')}
            body={t('favourites.emptyBody')}
            action={
              <Link to="/quran">
                <Button variant="primary" size="md">
                  {t('favourites.browse')}
                </Button>
              </Link>
            }
          />
        </div>
      ) : null}

      {!loading && favorites.length > 0 ? (
        <ul data-favourites-list className="mt-8 grid gap-4">
          {favorites.map((key) => {
            const [surahNumber, ayahNumber] = key.split(':').map(Number);
            const ayah = surahs?.[surahNumber]?.ayahs?.find((item) => item.numberInSurah === ayahNumber);
            return (
              <li key={key}>
                <Card className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        to={`/quran/${surahNumber}?ayah=${ayahNumber}`}
                        className="text-[0.8rem] font-medium text-gold hover:underline"
                      >
                        {t('favourites.verseOf', {
                          surah: surahName(surahNumber),
                          number: formatNumber(ayahNumber, lang),
                        })}
                      </Link>
                      <p dir="rtl" className="quran mt-2 line-clamp-2 text-[1.35rem] leading-[2.2] text-ink">
                        {ayah?.text ?? ''}
                      </p>
                      {showTranslation && ayah?.translation ? (
                        <p className="mt-2 line-clamp-2 text-[0.82rem] leading-relaxed text-ink-2">{ayah.translation}</p>
                      ) : null}
                    </div>
                    <IconButton
                      label={t('favourites.remove')}
                      size="sm"
                      className="h-8 w-8 shrink-0"
                      onClick={() => toggleFavorite(surahNumber, ayahNumber)}
                    >
                      <CloseIcon size={14} />
                    </IconButton>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
