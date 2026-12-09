import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/lib/format';
import { buttonClass } from '@/components/ui/Button';
import { Ornament, PatternBackdrop } from '@/components/ui/Ornament';
import { BookIcon, HeadphonesIcon } from '@/components/icons';
import { RECITERS } from '@/data/audio/reciters';
export function Hero({ index }) {
    const { t, lang } = useLocale();
    const stats = index
        ? [
            { value: index.totals.surahs, label: t('home.stats.surahs') },
            { value: index.totals.ayahs, label: t('home.stats.ayahs') },
            { value: index.totals.juz, label: t('home.stats.juz') },
            { value: RECITERS.length, label: t('home.stats.reciters') },
        ]
        : [];
    return (<section className="relative overflow-hidden border-b border-line">
      <div className="absolute inset-0" style={{ background: 'var(--hero-glow)' }} aria-hidden="true"/>
      <PatternBackdrop />
      <div className="container-page relative py-14 text-center md:py-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-surface/70 px-4 py-1.5 text-[0.72rem] font-medium text-gold backdrop-blur">
          <span className="h-1.5 w-1.5 rotate-45 bg-gold/80"/>
          {t('home.eyebrow')}
        </span>

        <h1 className="mt-7 font-display text-hero font-normal text-ink">
          {lang === 'ar' ? 'سَكِينَة' : 'Sakinah'}
        </h1>
        <p className="mt-1 font-display text-xl text-gold md:text-2xl">{t('home.tagline')}</p>

        <p className="mx-auto mt-6 max-w-xl text-[0.95rem] leading-relaxed text-ink-2">
          {t('home.lead')}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link to="/quran" className={buttonClass('primary', 'lg')}>
            <BookIcon size={17}/>
            {t('home.cta.read')}
          </Link>
          <Link to="/listen" className={buttonClass('secondary', 'lg')}>
            <HeadphonesIcon size={17}/>
            {t('home.cta.listen')}
          </Link>
        </div>

        {stats.length ? (<dl className="mx-auto mt-14 grid max-w-2xl grid-cols-2 gap-y-6 sm:grid-cols-4">
            {stats.map((stat, i) => (<div key={stat.label} className={'flex flex-col items-center gap-1 border-line sm:border-s sm:first:border-s-0 ' +
                    (i > 0 ? 'sm:ps-2' : '')}>
                <dt className="order-2 text-[0.72rem] text-ink-3">{stat.label}</dt>
                <dd className="order-1 font-display text-2xl text-ink">
                  {formatNumber(stat.value, lang)}
                </dd>
              </div>))}
          </dl>) : null}

        <Ornament className="mx-auto mt-12 max-w-xs"/>
      </div>
    </section>);
}
