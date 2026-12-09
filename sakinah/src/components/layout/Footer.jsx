import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { Ornament } from '@/components/ui/Ornament';
const SECTIONS = [
    { to: '/quran', key: 'nav.quran' },
    { to: '/listen', key: 'nav.listen' },
    { to: '/hadith', key: 'nav.hadith' },
    { to: '/gallery', key: 'nav.gallery' },
];
export function Footer() {
    const { t, lang } = useLocale();
    return (<footer className="mt-24 border-t border-line bg-bg-soft">
      <div className="container-page py-14">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="flex items-baseline gap-3">
              <span className="font-display text-2xl text-ink">{lang === 'ar' ? 'سَكِينَة' : 'Sakinah'}</span>
              <span data-latin className="text-[0.58rem] uppercase tracking-[0.3em] text-ink-3">
                {lang === 'ar' ? 'SAKINAH' : 'سَكِينَة'}
              </span>
            </div>
            <p className="mt-3 max-w-sm text-[0.88rem] leading-relaxed text-ink-2">
              {t('footer.tagline')}
            </p>
            <Ornament className="mt-6 max-w-xs"/>
          </div>

          <div>
            <h4 className="mb-3 text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-ink-3">
              {t('footer.sections')}
            </h4>
            <ul className="space-y-2">
              {SECTIONS.map((item) => (<li key={item.to}>
                  <Link to={item.to} className="text-[0.88rem] text-ink-2 transition-colors hover:text-gold">
                    {t(item.key)}
                  </Link>
                </li>))}
            </ul>
          </div>

        </div>

        <div className="mt-10 border-t border-line pt-6">
          <p className="text-[0.72rem] leading-relaxed text-ink-3">{t('footer.dataNote')}</p>
          <p className="mt-3 text-[0.72rem] text-ink-3">{t('footer.rights')}</p>
        </div>
      </div>
    </footer>);
}
