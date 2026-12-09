import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { ArrowIcon } from '@/components/icons';
/** A framed verse, chosen once per day by the data layer. */
export function VerseOfDay({ verse }) {
    const { t, lang } = useLocale();
    return (<Card className="relative overflow-hidden p-6 sm:p-8">
      <div className="pointer-events-none absolute inset-x-6 top-0 h-24 rounded-b-[100%] border-x border-b border-gold/20" aria-hidden="true"/>
      <div className="relative">
        <div className="flex items-center justify-between">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-gold">
            {t('home.verse.eyebrow')}
          </span>
          {verse ? (<span className="text-[0.7rem] text-ink-3">
              {t('common.juz')} {formatNumber(verse.juz, lang)}
            </span>) : null}
        </div>

        {verse ? (<>
            <p className="quran mt-6 text-center text-[1.55rem] leading-[2.3] text-ink sm:text-[1.9rem]">
              {verse.text}
            </p>
            {lang === 'en' ? (<p className="mt-5 text-center text-[0.85rem] leading-relaxed text-ink-2">
                {verse.translation}
              </p>) : null}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-[0.72rem] text-ink-2">
                {t('common.surah')} {lang === 'ar' ? verse.surahName : verse.surahEnglishName} ·{' '}
                {t('common.ayah')} {formatNumber(verse.ayahNumber, lang)}
              </span>
              <Link to={`/quran/${verse.surahNumber}?ayah=${verse.ayahNumber}`} className="inline-flex items-center gap-1 text-[0.8rem] text-gold hover:underline">
                {t('home.verse.cta')}
                <ArrowIcon size={14} className="rtl:rotate-180"/>
              </Link>
            </div>
          </>) : (<div className="mt-6 space-y-3">
            <div className="mx-auto h-4 w-4/5 animate-pulse rounded bg-surface-2"/>
            <div className="mx-auto h-4 w-3/5 animate-pulse rounded bg-surface-2"/>
          </div>)}
      </div>
    </Card>);
}
