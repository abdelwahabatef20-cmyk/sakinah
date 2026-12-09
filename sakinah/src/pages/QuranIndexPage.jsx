import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { quranRepository } from '@/data/quran';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { matchesArabic } from '@/lib/arabic';
import { Chip } from '@/components/ui/Card';
import { StarNumber } from '@/components/ui/Ornament';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { SearchIcon } from '@/components/icons';

/**
 * The 114 surahs, searchable by name or number in either language and
 * filterable by revelation type. This is the entry point to the reader.
 */
export default function QuranIndexPage() {
  const { t, lang } = useLocale();
  const { data, loading, error } = useAsync(() => quranRepository.getIndex(), []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const surahs = data?.surahs ?? [];

  const filtered = useMemo(() => {
    const trimmed = query.trim();
    const asNumber = Number(trimmed);
    return surahs.filter((surah) => {
      if (filter !== 'all' && surah.revelationType.toLowerCase() !== filter) return false;
      if (!trimmed) return true;
      return (
        (Number.isFinite(asNumber) && surah.number === asNumber) ||
        matchesArabic(surah.name, trimmed) ||
        surah.englishName.toLowerCase().includes(trimmed.toLowerCase()) ||
        surah.englishNameTranslation.toLowerCase().includes(trimmed.toLowerCase())
      );
    });
  }, [surahs, query, filter]);

  if (loading) return <LoadingState rows={6} />;
  if (error) return <ErrorState onRetry={() => window.location.reload()} />;

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow={t('home.eyebrow')}
        title={t('quran.title')}
        lead={t('quran.lead')}
      />

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon
            size={17}
            className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('quran.search')}
            aria-label={t('quran.search')}
            className="h-12 w-full rounded-full border border-line bg-surface ps-11 pe-4 text-[0.95rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            {t('quran.filter.all')}
          </Chip>
          <Chip active={filter === 'meccan'} onClick={() => setFilter('meccan')}>
            {t('common.meccan')}
          </Chip>
          <Chip active={filter === 'medinan'} onClick={() => setFilter('medinan')}>
            {t('common.medinan')}
          </Chip>
          <span className="ms-1 self-center text-[0.8rem] text-ink-3">{counted(filtered.length, 'surahs', lang)}</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10">
          <EmptyState title={t('quran.empty')} />
        </div>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((surah) => (
            <li key={surah.number}>
              <Link
                to={`/quran/${surah.number}`}
                className={cn(
                  'group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-all duration-200',
                  'hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft',
                )}
              >
                <StarNumber value={surah.number} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[1.15rem] leading-snug text-ink">
                    {lang === 'ar' ? surah.name : surah.englishName}
                  </span>
                  <span className="mt-0.5 block truncate text-[0.8rem] text-ink-3">
                    {lang === 'ar' ? surah.englishName : surah.englishNameTranslation}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1 text-[0.72rem] text-ink-3">
                  <span className="rounded-full bg-surface-2 px-2 py-0.5">
                    {surah.revelationType === 'Meccan' ? t('common.meccan') : t('common.medinan')}
                  </span>
                  <span>
                    {counted(surah.numberOfAyahs, 'ayahs', lang)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
