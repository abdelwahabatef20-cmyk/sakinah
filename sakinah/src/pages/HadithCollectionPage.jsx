import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { hadithRepository } from '@/data';
import { sectionNameAr } from '@/data/hadith/sectionNamesAr';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { matchesArabic } from '@/lib/arabic';
import { useCopy } from '@/hooks/useCopy';
import { Chip } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/Button';
import { ErrorState, EmptyState, LoadingState } from '@/components/ui/StateMessage';
import { UnpublishedNotice } from '@/components/ui/UnpublishedNotice';
import { ArrowIcon, CheckIcon, CopyIcon, SearchIcon } from '@/components/icons';

/**
 * One collection: its books, and the hadith inside the selected book.
 * Search covers the Arabic text and the English translation at once.
 *
 * A search result links here with `?hadith=<number>`, so it opens on the book
 * that holds that hadith with the hadith in view instead of at the top of the
 * collection.
 */
export default function HadithCollectionPage() {
  const { collectionId } = useParams();
  const [searchParams] = useSearchParams();
  const requested = Number(searchParams.get('hadith'));
  const { t, lang } = useLocale();
  const { data, loading, error } = useAsync(
    () => hadithRepository.getCollection(collectionId),
    [collectionId],
  );
  const [sectionId, setSectionId] = useState(null);
  const [query, setQuery] = useState('');

  const sections = data?.sections ?? [];

  // The book a linked hadith sits in, when the link named one.
  const linkedSectionId = useMemo(() => {
    if (!Number.isFinite(requested) || requested <= 0) return null;
    const found = sections.find((section) =>
      (section.hadiths ?? []).some((hadith) => hadith.number === requested),
    );
    return found?.id ?? null;
  }, [sections, requested]);

  const activeSection =
    sections.find((section) => section.id === (sectionId ?? linkedSectionId)) ?? sections[0];

  useEffect(() => {
    if (!Number.isFinite(requested) || requested <= 0) return;
    const card = document.getElementById(`hadith-${requested}`);
    if (card) card.scrollIntoView({ block: 'center' });
  }, [requested, activeSection]);

  const hadiths = useMemo(() => {
    const pool = activeSection?.hadiths ?? [];
    const trimmed = query.trim();
    if (!trimmed) return pool;
    return pool.filter(
      (hadith) =>
        matchesArabic(hadith.textAr, trimmed) ||
        (hadith.textEn ?? '').toLowerCase().includes(trimmed.toLowerCase()),
    );
  }, [activeSection, query]);

  if (loading) return <LoadingState rows={5} />;
  if (data?.unpublished) return <UnpublishedNotice eyebrow={t('hadith.collections')} />;
  if (error || !data) return <ErrorState onRetry={() => window.location.reload()} />;

  return (
    <div className="container-page py-10">
      <Link
        to="/hadith"
        className="inline-flex items-center gap-1.5 text-[0.82rem] text-ink-3 transition-colors hover:text-gold"
      >
        <ArrowIcon size={13} className="rotate-180 rtl:rotate-0" />
        {t('hadith.collections')}
      </Link>

      <h1 className="mt-4 font-display text-display text-ink">
        {lang === 'ar' ? data.nameAr : data.nameEn}
      </h1>
      <p className="mt-1 text-[0.85rem] text-ink-3">{t('hadith.lead')}</p>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <SearchIcon
            size={16}
            className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('hadith.search')}
            aria-label={t('hadith.search')}
            className="h-11 w-full rounded-full border border-line bg-surface ps-10 pe-4 text-[0.9rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <Chip
              key={section.id}
              active={(activeSection?.id ?? null) === section.id}
              onClick={() => setSectionId(section.id)}
            >
              {lang === 'ar' ? sectionNameAr(section.nameAr) : section.nameEn}
              <span className="ms-1.5 text-[0.68rem] opacity-70">
                {formatNumber(section.hadiths.length, lang)}
              </span>
            </Chip>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {hadiths.length === 0 ? (
          <EmptyState title={t('hadith.empty')} />
        ) : (
          <ul className="space-y-4">
            {hadiths.map((hadith) => (
              <li key={hadith.number} id={`hadith-${hadith.number}`} className="scroll-mt-28">
                <HadithCard
                  hadith={hadith}
                  collectionName={lang === 'ar' ? data.nameAr : data.nameEn}
                  sectionLabel={
                    lang === 'ar' ? sectionNameAr(activeSection.nameAr) : activeSection.nameEn
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function HadithCard({ hadith, collectionName, sectionLabel }) {
  const { t, lang } = useLocale();
  const { copied, copy } = useCopy();

  return (
    <article className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        {hadith.grade ? (
          <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-[0.7rem] font-semibold text-gold">
            {t('hadith.sahihBadge')}
          </span>
        ) : null}
        <span className="text-[0.72rem] text-ink-3">
          {collectionName} · {sectionLabel} · {t('hadith.number')}{' '}
          {formatNumber(hadith.number, lang)}
        </span>
      </div>

      <p className="quran mt-4 text-[1.35rem] text-ink" lang="ar" dir="rtl">
        {hadith.textAr}
      </p>

      {lang === 'en' && hadith.textEn ? (
        <p className="mt-3 border-s-2 border-line ps-3 text-[0.86rem] leading-relaxed text-ink-2">
          {hadith.textEn}
        </p>
      ) : null}

      <div className="mt-4 flex items-center gap-2">
        <IconButton
          label={copied ? t('common.copied') : t('hadith.copy')}
          size="sm"
          onClick={() => copy(hadith.textAr)}
          className="h-8 w-8"
        >
          {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
        </IconButton>
        <span className="text-[0.7rem] text-ink-3">
          {hadith.gradeBy ? `${hadith.gradeBy}` : ''}
        </span>
      </div>
    </article>
  );
}
