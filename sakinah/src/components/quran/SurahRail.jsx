import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { matchesArabic } from '@/lib/arabic';
import { StarNumber } from '@/components/ui/Ornament';
import { SearchIcon } from '@/components/icons';
/**
 * The 114-surah navigation list. Used twice: as the sticky sidebar on desktop
 * and inside a dialog on phones.
 */
export function SurahRail({ surahs, activeNumber, onNavigate, }) {
    const { t, lang } = useLocale();
    const [query, setQuery] = useState('');
    const filtered = useMemo(() => {
        const trimmed = query.trim();
        if (!trimmed)
            return surahs;
        const asNumber = Number(trimmed);
        return surahs.filter((surah) => (Number.isFinite(asNumber) && surah.number === asNumber) ||
            matchesArabic(surah.name, trimmed) ||
            surah.englishName.toLowerCase().includes(trimmed.toLowerCase()) ||
            surah.englishNameTranslation.toLowerCase().includes(trimmed.toLowerCase()));
    }, [surahs, query]);
    return (<div className="flex h-full min-h-0 flex-col">
      <div className="relative mb-3">
        <SearchIcon size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-3"/>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('quran.search')} aria-label={t('quran.search')} className="h-10 w-full rounded-full border border-line bg-surface ps-9 pe-4 text-[0.85rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold"/>
      </div>

      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pe-1">
        {filtered.map((surah) => {
            const active = surah.number === activeNumber;
            return (<li key={surah.number}>
              <Link to={`/quran/${surah.number}`} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={cn('flex items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-150', active ? 'bg-gold-soft' : 'hover:bg-surface-2')}>
                <StarNumber value={surah.number} size={30} active={active}/>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate font-display text-[0.95rem]', active ? 'text-gold' : 'text-ink')}>
                    {lang === 'ar' ? surah.name : surah.englishName}
                  </span>
                  <span className="block truncate text-[0.65rem] text-ink-3">
                    {counted(surah.numberOfAyahs, 'ayahs', lang)} ·{' '}
                    {t(surah.revelationType === 'Meccan' ? 'common.meccan' : 'common.medinan')}
                  </span>
                </span>
              </Link>
            </li>);
        })}
        {filtered.length === 0 ? (<li className="px-3 py-6 text-center text-[0.8rem] text-ink-3">{t('quran.empty')}</li>) : null}
      </ul>
    </div>);
}
