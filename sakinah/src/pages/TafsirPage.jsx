import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { tafsirRepository } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { counted } from '@/lib/counts';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { UnpublishedNotice } from '@/components/ui/UnpublishedNotice';
import { ArrowIcon } from '@/components/icons';

/** The tafsir editions. Each card opens the commentary, surah by surah. */
export default function TafsirPage() {
  const { t, lang } = useLocale();
  const { data, loading, error } = useAsync(() => tafsirRepository.getEditions(), []);

  if (loading) return <LoadingState rows={3} />;
  if (error) return <ErrorState onRetry={() => window.location.reload()} />;

  // An edition with nothing published is the gate holding, not an empty shelf.
  const editions = (data?.editions ?? []).filter((edition) => (edition.ayahCount ?? 0) > 0);

  if (data?.unpublished || editions.length === 0) {
    return (
      <UnpublishedNotice
        eyebrow={t('nav.tafsir')}
        titleKey="tafsir.unpublishedTitle"
        bodyKey="tafsir.unpublishedBody"
      />
    );
  }

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow={t('tafsir.editions')}
        title={t('tafsir.title')}
        lead={t('tafsir.lead')}
      />

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {editions.map((edition) => (
          <li key={edition.id}>
            <Link to={`/tafsir/${edition.id}`} className="block h-full">
              <Card className="flex h-full flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft">
                <p className="font-display text-[1.35rem] leading-snug text-ink">
                  {lang === 'ar' ? edition.nameAr : edition.nameEn}
                </p>
                {edition.authorAr || edition.authorEn ? (
                  <p className="mt-1 text-[0.78rem] text-gold">
                    {lang === 'ar' ? edition.authorAr : edition.authorEn}
                  </p>
                ) : null}
                <p className="mt-2 flex-1 text-[0.82rem] text-ink-3">
                  {counted(edition.ayahCount ?? 0, 'ayahs', lang)}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-gold">
                  {t('tafsir.open')}
                  <ArrowIcon size={14} className="rtl:rotate-180" />
                </span>
              </Card>
            </Link>
          </li>
        ))}
      </ul>

      {data?.source ? (
        <p className="mt-8 max-w-2xl text-[0.78rem] leading-relaxed text-ink-3">
          {t('tafsir.source')}: {data.source.name}
        </p>
      ) : null}
    </div>
  );
}
