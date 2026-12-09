import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { quranRepository } from '@/data/quran';
import { tafsirRepository } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { matchesArabic } from '@/lib/arabic';
import { Card } from '@/components/ui/Card';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { UnpublishedNotice } from '@/components/ui/UnpublishedNotice';
import { ArrowIcon, SearchIcon } from '@/components/icons';

/**
 * One tafsir edition: the surah list on the rail, and every ayah of the chosen
 * surah with its commentary beneath it. Where the source has no commentary for
 * an ayah, the page says so rather than leaving a gap.
 */
export default function TafsirReaderPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, lang } = useLocale();
  const { quranFontSize } = usePreferences();
  const requested = Number(searchParams.get('surah') ?? 1);
  const number = Number.isFinite(requested) ? Math.min(114, Math.max(1, Math.trunc(requested))) : 1;
  const [query, setQuery] = useState('');

  const { data: index } = useAsync(() => quranRepository.getIndex(), []);
  const { data: surah, loading: surahLoading, error: surahError } = useAsync(
    () => quranRepository.getSurah(number),
    [number],
  );
  const {
    data: tafsir,
    loading: tafsirLoading,
    error: tafsirError,
  } = useAsync(() => tafsirRepository.getSurah(slug, number), [slug, number]);

  const commentary = useMemo(() => {
    const map = new Map();
    for (const entry of tafsir?.entries ?? []) map.set(entry.ayahNumber, entry.text);
    return map;
  }, [tafsir]);

  const surahs = useMemo(() => {
    const pool = index?.surahs ?? [];
    const trimmed = query.trim();
    if (!trimmed) return pool;
    return pool.filter(
      (row) =>
        matchesArabic(row.name, trimmed) ||
        String(row.number) === trimmed ||
        (row.englishName ?? '').toLowerCase().includes(trimmed.toLowerCase()),
    );
  }, [index, query]);

  if (tafsir?.unpublished) {
    return (
      <UnpublishedNotice
        eyebrow={t('nav.tafsir')}
        titleKey="tafsir.unpublishedTitle"
        bodyKey="tafsir.unpublishedBody"
      />
    );
  }
  if (surahLoading || tafsirLoading) return <LoadingState rows={6} />;
  if (surahError || tafsirError) return <ErrorState onRetry={() => window.location.reload()} />;
  if (!surah) return <ErrorState onRetry={() => window.location.reload()} />;

  return (
    <div className="container-page py-10">
      <Link
        to="/tafsir"
        className="inline-flex items-center gap-1.5 text-[0.82rem] text-ink-3 transition-colors hover:text-gold"
      >
        <ArrowIcon size={13} className="rotate-180 rtl:rotate-0" />
        {t('tafsir.editions')}
      </Link>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_18rem]">
        <div>
          <header>
            <h1 className="font-display text-display text-ink">
              {lang === 'ar' ? surah.name : surah.englishName}
            </h1>
            <p className="mt-2 text-[0.82rem] text-ink-3">
              {t('tafsir.surah')} {formatNumber(surah.number, lang)} ·{' '}
              {formatNumber(surah.ayahs.length, lang)} {t('tafsir.ayahs')}
            </p>
          </header>

          <ul className="mt-6 space-y-3">
            {surah.ayahs.map((ayah) => {
              const text = commentary.get(ayah.numberInSurah);
              return (
                <li key={ayah.numberInSurah} id={`ayah-${ayah.numberInSurah}`} className="scroll-mt-28">
                  <Card className="p-5 sm:p-6">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[0.72rem] uppercase tracking-[0.14em] text-ink-3">
                        {t('tafsir.ayah')} {formatNumber(ayah.numberInSurah, lang)}
                      </span>
                      <Link
                        to={`/quran/${surah.number}?ayah=${ayah.numberInSurah}`}
                        className="text-[0.75rem] text-gold transition-colors hover:text-gold/80"
                      >
                        {t('tafsir.openInReader')}
                      </Link>
                    </div>

                    <p className="quran mt-3 text-ink" style={{ fontSize: `${quranFontSize}px` }}>
                      {ayah.text}
                    </p>

                    {text ? (
                      <p className="mt-4 border-s-2 border-gold/40 bg-surface-2/60 px-4 py-3 text-[0.9rem] leading-loose text-ink-2">
                        {text}
                      </p>
                    ) : (
                      <p className="mt-4 text-[0.82rem] text-ink-3">{t('tafsir.noCommentary')}</p>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-[calc(100dvh-8rem)] lg:overflow-y-auto">
          <div className="relative">
            <SearchIcon
              size={16}
              className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-3"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('tafsir.searchSurah')}
              aria-label={t('tafsir.searchSurah')}
              className="h-11 w-full rounded-full border border-line bg-surface ps-10 pe-4 text-[0.9rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold"
            />
          </div>

          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {surahs.map((row) => (
              <li key={row.number}>
                <button
                  type="button"
                  onClick={() => setSearchParams({ surah: String(row.number) })}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition-colors',
                    row.number === number ? 'bg-gold-soft text-gold' : 'text-ink-2 hover:bg-surface-2',
                  )}
                  aria-current={row.number === number ? 'true' : undefined}
                >
                  <span className="text-[0.9rem]">{lang === 'ar' ? row.name : row.englishName}</span>
                  <span className="text-[0.72rem] text-ink-3">{formatNumber(row.number, lang)}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
