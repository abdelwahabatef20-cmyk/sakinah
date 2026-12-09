import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { azkarRepository } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { matchesArabic } from '@/lib/arabic';
import { formatNumber } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ErrorState, LoadingState, EmptyState } from '@/components/ui/StateMessage';
import { UnpublishedNotice } from '@/components/ui/UnpublishedNotice';
import { ArrowIcon, SearchIcon } from '@/components/icons';

/** The adhkar sections. Each card opens the adhkar of that occasion. */
export default function AzkarPage() {
  const { t, lang } = useLocale();
  const { data, loading, error } = useAsync(() => azkarRepository.getCategories(), []);
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const pool = data?.categories ?? [];
    const trimmed = query.trim();
    if (!trimmed) return pool;
    return pool.filter(
      (category) =>
        matchesArabic(category.nameAr, trimmed) ||
        (category.nameEn ?? '').toLowerCase().includes(trimmed.toLowerCase()),
    );
  }, [data, query]);

  if (loading) return <LoadingState rows={6} />;
  if (error) return <ErrorState onRetry={() => window.location.reload()} />;
  if (data?.unpublished || (data?.categories ?? []).length === 0) {
    return (
      <UnpublishedNotice
        eyebrow={t('nav.azkar')}
        titleKey="azkar.unpublishedTitle"
        bodyKey="azkar.unpublishedBody"
      />
    );
  }

  return (
    <div className="container-page py-12">
      <SectionHeading eyebrow={t('azkar.categories')} title={t('azkar.title')} lead={t('azkar.lead')} />

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <div className="relative sm:w-80">
          <SearchIcon
            size={16}
            className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('azkar.search')}
            aria-label={t('azkar.search')}
            className="h-11 w-full rounded-full border border-line bg-surface ps-10 pe-4 text-[0.9rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold"
          />
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={t('azkar.empty')} />
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link to={`/azkar/${category.slug}`} className="block h-full">
                <Card className="flex h-full flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft">
                  <p className="font-display text-[1.1rem] leading-snug text-ink">
                    {lang === 'ar' ? category.nameAr : category.nameEn}
                  </p>
                  <p className="mt-2 flex-1 text-[0.78rem] text-ink-3">
                    {t('azkar.count').replace('{count}', formatNumber(category.count, lang))}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-gold">
                    {t('azkar.open')}
                    <ArrowIcon size={13} className="rtl:rotate-180" />
                  </span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data?.source ? (
        <p className="mt-8 max-w-2xl text-[0.78rem] leading-relaxed text-ink-3">
          {t('azkar.source')}: {data.source.name}
        </p>
      ) : null}
    </div>
  );
}
