import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { PatternBackdrop } from '@/components/ui/Ornament';
import { buttonClass } from '@/components/ui/Button';
import { BookIcon } from '@/components/icons';
/** Full-bleed emerald band that closes the home page. */
export function ClosingBand() {
    const { t } = useLocale();
    return (<section className="relative mt-24 overflow-hidden bg-brand text-brand-ink">
      <PatternBackdrop className="opacity-[0.09]"/>
      <div className="container-page relative flex flex-col items-center gap-6 py-16 text-center">
        <h2 className="max-w-xl font-display text-display">{t('home.closing.title')}</h2>
        <p className="max-w-md text-[0.92rem] text-brand-ink/75">{t('home.closing.body')}</p>
        <Link to="/quran" className={buttonClass('gold', 'lg')}>
          <BookIcon size={17}/>
          {t('home.closing.cta')}
        </Link>
      </div>
    </section>);
}
