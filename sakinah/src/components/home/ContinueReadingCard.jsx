import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { formatNumber } from '@/lib/format';
import { Card, Eyebrow } from '@/components/ui/Card';
import { buttonClass } from '@/components/ui/Button';
import { ArrowIcon, BookmarkIcon } from '@/components/icons';
/** Shows the saved reading position, or a first-run invitation. */
export function ContinueReadingCard({ index }) {
    const { t, lang } = useLocale();
    const { lastRead } = usePreferences();
    const surah = lastRead && index ? index.surahs.find((s) => s.number === lastRead.surahNumber) : null;
    const surahName = surah ? (lang === 'ar' ? surah.name : surah.englishName) : null;
    return (<Card className="relative flex flex-col justify-between overflow-hidden p-6">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent"/>
      <div>
        <Eyebrow>{t('home.continue.eyebrow')}</Eyebrow>
        <h3 className="mt-3 font-display text-title text-ink">
          {lastRead ? t('home.continue.title') : t('home.continue.start')}
        </h3>
        <p className="mt-2 text-[0.88rem] leading-relaxed text-ink-2">
          {lastRead && surahName
            ? t('home.continue.body', {
                surah: surahName,
                ayah: formatNumber(lastRead.ayahNumber, lang),
            })
            : t('home.continue.startBody')}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link to={lastRead
            ? `/quran/${lastRead.surahNumber}?ayah=${lastRead.ayahNumber}`
            : '/quran/1'} className={buttonClass('primary', 'sm')}>
          <BookmarkIcon size={15}/>
          {lastRead ? t('home.continue.cta') : t('home.cta.read')}
        </Link>
        <Link to="/quran" className={buttonClass('ghost', 'sm')}>
          {t('nav.quran')}
          <ArrowIcon size={15} className="rtl:rotate-180"/>
        </Link>
      </div>
    </Card>);
}
