import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { quranRepository } from '@/data/quran';
import { useAsync } from '@/hooks/useAsync';
import { buttonClass } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Hero } from '@/components/home/Hero';
import { ContinueReadingCard } from '@/components/home/ContinueReadingCard';
import { VerseOfDay } from '@/components/home/VerseOfDay';
import { FeatureGrid } from '@/components/home/FeatureGrid';
import { ReciterStrip } from '@/components/home/ReciterStrip';
import { ClosingBand } from '@/components/home/ClosingBand';
/**
 * Home page composition. Each block is a component under
 * src/components/home so the page file stays a readable outline.
 */
export default function HomePage() {
    const { t } = useLocale();
    const { data: index } = useAsync(() => quranRepository.getIndex(), []);
    const { data: verse } = useAsync(() => quranRepository.getDailyVerse(), []);
    return (<>
      <Hero index={index}/>

      <section className="container-page -mt-6 pb-4 pt-10">
        <div className="grid gap-4 lg:grid-cols-[1fr_1.35fr]">
          <ContinueReadingCard index={index}/>
          <VerseOfDay verse={verse}/>
        </div>
      </section>

      <section className="container-page py-16">
        <SectionHeading eyebrow={t('home.features.eyebrow')} title={t('home.features.title')} lead={t('home.features.lead')} action={<Link to="/quran" className={buttonClass('secondary', 'sm')}>
              {t('home.cta.read')}
            </Link>}/>
        <div className="mt-8">
          <FeatureGrid />
        </div>
      </section>

      <section className="border-y border-line bg-bg-soft">
        <div className="container-page py-16">
          <SectionHeading eyebrow={t('home.reciters.eyebrow')} title={t('home.reciters.title')} lead={t('home.reciters.lead')} action={<Link to="/listen" className={buttonClass('secondary', 'sm')}>
                {t('home.reciters.cta')}
              </Link>}/>
          <div className="mt-8">
            <ReciterStrip />
          </div>
        </div>
      </section>

      <ClosingBand />
    </>);
}
