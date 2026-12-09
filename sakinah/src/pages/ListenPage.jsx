import { useMemo, useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { usePlayer } from '@/providers/PlayerProvider';
import { RECITERS } from '@/data/audio/reciters';
import { quranRepository } from '@/data/quran';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { matchesArabic } from '@/lib/arabic';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { CheckIcon, PauseIcon, PlayIcon, SearchIcon } from '@/components/icons';

/**
 * Recitations. Pick a reciter, then a surah; the player bar takes over and
 * keeps playing while the reader browses.
 */
export default function ListenPage() {
  const { t, lang } = useLocale();
  const { reciterId, setReciterId } = usePreferences();
  const player = usePlayer();
  const { data, loading, error } = useAsync(() => quranRepository.getIndex(), []);
  const [query, setQuery] = useState('');

  const surahs = useMemo(() => {
    const list = data?.surahs ?? [];
    const trimmed = query.trim();
    if (!trimmed) return list;
    const asNumber = Number(trimmed);
    return list.filter(
      (surah) =>
        (Number.isFinite(asNumber) && surah.number === asNumber) ||
        matchesArabic(surah.name, trimmed) ||
        surah.englishName.toLowerCase().includes(trimmed.toLowerCase()),
    );
  }, [data, query]);

  if (loading) return <LoadingState rows={5} />;
  if (error) return <ErrorState onRetry={() => window.location.reload()} />;

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow={t('home.reciters.eyebrow')}
        title={t('listen.title')}
        lead={t('listen.lead')}
      />

      <h2 className="mt-10 text-[0.78rem] font-semibold uppercase tracking-[0.18em] text-ink-3">
        {t('listen.reciters')}
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {RECITERS.map((reciter) => {
          const selected = reciter.id === reciterId;
          return (
            <li key={reciter.id}>
              <Card
                className={cn(
                  'flex h-full flex-col p-5 transition-all duration-200',
                  selected ? 'border-gold/60 shadow-soft' : 'hover:border-line-strong',
                )}
              >
                <p className="font-display text-[1.1rem] leading-snug text-ink">
                  {lang === 'ar' ? reciter.nameAr : reciter.nameEn}
                </p>
                <p className="mt-0.5 text-[0.72rem] uppercase tracking-[0.14em] text-gold">
                  {lang === 'ar' ? reciter.originAr : reciter.originEn}
                </p>
                <p className="mt-2 flex-1 text-[0.82rem] leading-relaxed text-ink-3">
                  {lang === 'ar' ? reciter.bioAr : reciter.bioEn}
                </p>
                <Button
                  variant={selected ? 'primary' : 'secondary'}
                  size="sm"
                  className="mt-4 w-full justify-center"
                  onClick={() => setReciterId(reciter.id)}
                  aria-pressed={selected}
                >
                  {selected ? <CheckIcon size={14} /> : null}
                  {selected ? t('listen.playing') : t('common.play')}
                </Button>
              </Card>
            </li>
          );
        })}
      </ul>

      <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <div className="relative sm:w-72">
          <SearchIcon
            size={16}
            className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('listen.searchSurah')}
            aria-label={t('listen.searchSurah')}
            className="h-11 w-full rounded-full border border-line bg-surface ps-10 pe-4 text-[0.9rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold"
          />
        </div>
      </div>

      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {surahs.map((surah) => {
          const playing =
            player.track?.surahNumber === surah.number &&
            player.track.kind === 'surah' &&
            player.isPlaying;
          return (
            <li key={surah.number}>
              <button
                type="button"
                onClick={() => {
                  if (player.track?.surahNumber === surah.number && player.track.kind === 'surah') {
                    player.toggle();
                    return;
                  }
                  player.playSurah(surah);
                }}
                className="flex w-full items-center gap-4 px-4 py-3 text-start transition-colors hover:bg-surface-2"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-[0.75rem] tabular-nums text-ink-2">
                  {formatNumber(surah.number, lang)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[1rem] text-ink">
                    {lang === 'ar' ? surah.name : surah.englishName}
                  </span>
                  <span className="block truncate text-[0.72rem] text-ink-3">
                    {counted(surah.numberOfAyahs, 'ayahs', lang)} ·{' '}
                    {surah.revelationType === 'Meccan' ? t('common.meccan') : t('common.medinan')}
                  </span>
                </span>
                <span
                  className={cn(
                    'grid h-9 w-9 shrink-0 place-items-center rounded-full',
                    playing ? 'bg-brand text-brand-ink' : 'border border-line text-ink-2',
                  )}
                >
                  {playing ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
