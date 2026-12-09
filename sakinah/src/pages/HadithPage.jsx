import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { hadithRepository } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { UnpublishedNotice } from '@/components/ui/UnpublishedNotice';
import { ArrowIcon } from '@/components/icons';

/** The hadith collections. Each card opens the collection's books. */
export default function HadithPage() {
  const { t, lang } = useLocale();
  const { data, loading, error } = useAsync(() => hadithRepository.getIndex(), []);

  if (loading) return <LoadingState rows={4} />;
  if (error) return <ErrorState onRetry={() => window.location.reload()} />;
  if (data?.unpublished) return <UnpublishedNotice eyebrow={t('hadith.collections')} />;

  return (
    <div className="container-page py-12">
      <SectionHeading eyebrow={t('hadith.collections')} title={t('hadith.title')} lead={t('hadith.lead')} />

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.collections ?? []).map((collection) => (
          <li key={collection.id}>
            <Link to={`/hadith/${collection.id}`} className="block h-full">
              <Card className="flex h-full flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft">
                <p className="font-display text-[1.35rem] leading-snug text-ink">
                  {lang === 'ar' ? collection.nameAr : collection.nameEn}
                </p>
                <p className="mt-2 flex-1 text-[0.82rem] text-ink-3">
                  {counted(collection.hadithCount, 'hadiths', lang)} ·{' '}
                  {counted(collection.sectionCount, 'books', lang)}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-gold">
                  {t('hadith.openCollection')}
                  <ArrowIcon size={14} className="rtl:rotate-180" />
                </span>
              </Card>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 max-w-2xl text-[0.78rem] leading-relaxed text-ink-3">
        {data?.note} {data?.source?.name ? `— ${data.source.name}` : ''}
      </p>
    </div>
  );
}
