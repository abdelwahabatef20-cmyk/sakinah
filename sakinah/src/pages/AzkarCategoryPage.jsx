import { Link, useParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { azkarRepository } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { useCopy } from '@/hooks/useCopy';
import { useZikrFavourites } from '@/hooks/useZikrFavourites';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/Button';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { UnpublishedNotice } from '@/components/ui/UnpublishedNotice';
import {
  ArrowIcon,
  BookmarkFilledIcon,
  BookmarkIcon,
  CheckIcon,
  CopyIcon,
} from '@/components/icons';

/**
 * One adhkar section: every dhikr with its repeat count, a favourite toggle and
 * a copy button. The favourite is kept on the device and mirrored to the
 * account when one is signed in.
 */
export default function AzkarCategoryPage() {
  const { slug } = useParams();
  const { t, lang } = useLocale();
  const { quranFontSize } = usePreferences();
  const { isFavourite, toggle } = useZikrFavourites();
  const { copied, copy } = useCopy();
  const { data, loading, error } = useAsync(() => azkarRepository.getCategory(slug), [slug]);

  if (loading) return <LoadingState rows={5} />;
  if (error) return <ErrorState onRetry={() => window.location.reload()} />;
  if (data?.unpublished || (data?.zikrs ?? []).length === 0) {
    return (
      <UnpublishedNotice
        eyebrow={t('nav.azkar')}
        titleKey="azkar.unpublishedTitle"
        bodyKey="azkar.unpublishedBody"
      />
    );
  }

  const zikrs = data?.zikrs ?? [];
  const heading = data?.category
    ? lang === 'ar'
      ? data.category.nameAr
      : data.category.nameEn
    : slug;

  return (
    <div className="container-page py-10">
      <Link
        to="/azkar"
        className="inline-flex items-center gap-1.5 text-[0.82rem] text-ink-3 transition-colors hover:text-gold"
      >
        <ArrowIcon size={13} className="rotate-180 rtl:rotate-0" />
        {t('azkar.categories')}
      </Link>

      <header className="mt-4">
        <h1 className="font-display text-display text-ink">{heading}</h1>
        <p className="mt-2 text-[0.82rem] text-ink-3">
          {t('azkar.count').replace('{count}', formatNumber(zikrs.length, lang))}
        </p>
      </header>

      <ul className="mt-6 space-y-3">
        {zikrs.map((zikr) => {
          const favourite = isFavourite(zikr.id);
          return (
            <li key={zikr.id}>
              <Card className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[0.72rem] uppercase tracking-[0.14em] text-ink-3">
                    {t('azkar.repeat')} · {formatNumber(zikr.repeatCount ?? 1, lang)}×
                  </span>
                  <div className="flex items-center gap-1">
                    <IconButton
                      label={favourite ? t('azkar.unfavourite') : t('azkar.favourite')}
                      size="sm"
                      active={favourite}
                      onClick={() => toggle(zikr.id, { mirror: Boolean(zikr.remote) })}
                      className="h-8 w-8"
                    >
                      {favourite ? <BookmarkFilledIcon size={14} /> : <BookmarkIcon size={14} />}
                    </IconButton>
                    <IconButton
                      label={t('azkar.copy')}
                      size="sm"
                      onClick={() => copy(zikr.textAr)}
                      className={cn('h-8 w-8', copied && 'text-gold')}
                    >
                      {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                    </IconButton>
                  </div>
                </div>

                <p
                  className="quran mt-4 leading-loose text-ink"
                  style={{ fontSize: `${quranFontSize}px` }}
                  dir="rtl"
                >
                  {zikr.textAr}
                </p>
              </Card>
            </li>
          );
        })}
      </ul>

      {data?.source ? (
        <p className="mt-8 max-w-2xl text-[0.78rem] leading-relaxed text-ink-3">
          {t('azkar.source')}: {data.source.name}
        </p>
      ) : null}
    </div>
  );
}
