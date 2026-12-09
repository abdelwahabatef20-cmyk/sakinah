import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { RECITERS } from '@/data/audio/reciters';
import { Card } from '@/components/ui/Card';
import { PatternBackdrop } from '@/components/ui/Ornament';
import { ArrowIcon, HeadphonesIcon } from '@/components/icons';
export function ReciterStrip() {
    const { t, lang } = useLocale();
    return (<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {RECITERS.map((reciter) => (<Card key={reciter.id} className="group relative overflow-hidden p-5">
          <PatternBackdrop className="opacity-[0.05]"/>
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate font-display text-[1.1rem] text-ink">
                  {lang === 'ar' ? reciter.nameAr : reciter.nameEn}
                </h3>
                <p className="mt-0.5 text-[0.72rem] text-ink-3">
                  {lang === 'ar' ? reciter.originAr : reciter.originEn}
                </p>
              </div>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/30 text-gold">
                <HeadphonesIcon size={16}/>
              </span>
            </div>
            <p className="mt-3 line-clamp-2 text-[0.8rem] leading-relaxed text-ink-2">
              {lang === 'ar' ? reciter.bioAr : reciter.bioEn}
            </p>
            <Link to={`/listen?reciter=${reciter.id}`} className="mt-4 inline-flex items-center gap-1.5 text-[0.8rem] text-gold hover:underline">
              {t('home.cta.listen')}
              <ArrowIcon size={14} className="rtl:rotate-180"/>
            </Link>
          </div>
        </Card>))}
    </div>);
}
