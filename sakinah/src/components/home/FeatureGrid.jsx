import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { Card } from '@/components/ui/Card';
import { BookIcon, HeadphonesIcon, ImageIcon, ScrollIcon, SparkleIcon, TrophyIcon, } from '@/components/icons';
const FEATURES = [
    { to: '/quran', title: 'feature.quran.title', body: 'feature.quran.body', icon: <BookIcon size={19}/> },
    { to: '/listen', title: 'feature.audio.title', body: 'feature.audio.body', icon: <HeadphonesIcon size={19}/> },
    { to: '/hadith', title: 'feature.hadith.title', body: 'feature.hadith.body', icon: <ScrollIcon size={19}/> },
    { to: '/gallery', title: 'feature.gallery.title', body: 'feature.gallery.body', icon: <ImageIcon size={19}/> },
    { title: 'feature.tafsir.title', body: 'feature.tafsir.body', icon: <SparkleIcon size={19}/> },
    { title: 'feature.competitions.title', body: 'feature.competitions.body', icon: <TrophyIcon size={19}/> },
];
export function FeatureGrid() {
    const { t } = useLocale();
    return (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {FEATURES.map((feature) => {
            const inner = (<Card className={'group flex h-full flex-col p-6 ' +
                    (feature.to ? 'hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-card' : 'opacity-95')}>
            <span className="grid h-11 w-11 place-items-center rounded-lg border border-gold/25 bg-gold-soft text-gold">
              {feature.icon}
            </span>
            <h3 className="mt-5 font-display text-[1.15rem] text-ink">{t(feature.title)}</h3>
            <p className="mt-2 flex-1 text-[0.86rem] leading-relaxed text-ink-2">{t(feature.body)}</p>
            <span className="mt-5 text-[0.72rem] font-medium uppercase tracking-[0.12em] text-gold">
              {feature.to ? t('common.viewAll') : t('common.comingSoon')}
            </span>
          </Card>);
            return feature.to ? (<Link key={feature.title} to={feature.to} className="block">
            {inner}
          </Link>) : (<div key={feature.title}>{inner}</div>);
        })}
    </div>);
}
