import { Link } from 'react-router-dom';
import { useLocale } from '@/i18n/LocaleProvider';
import { usePlayer } from '@/providers/PlayerProvider';
import { RECITERS } from '@/data/audio/reciters';
import { cn } from '@/lib/cn';
import { formatDuration, formatNumber } from '@/lib/format';
import { IconButton } from '@/components/ui/Button';
import { ChevronIcon, CloseIcon, PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon, SpinnerIcon, VolumeIcon, } from '@/components/icons';
/**
 * The global player bar. Renders only when something is loaded, and reads all
 * of its state from PlayerProvider.
 */
export function PlayerBar() {
    const { t, lang } = useLocale();
    const player = usePlayer();
    if (!player.track)
        return null;
    const reciter = RECITERS.find((r) => r.id === player.reciterId) ?? RECITERS[0];
    const title = lang === 'ar' ? player.track.surahName : player.track.surahEnglishName;
    const subtitle = player.track.kind === 'surah'
        ? t('player.wholeSurah')
        : `${t('common.ayah')} ${formatNumber(player.track.ayahNumber ?? 1, lang)}`;
    const progress = player.duration > 0 ? (player.currentTime / player.duration) * 100 : 0;
    return (<div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="pointer-events-auto mx-auto max-w-[1180px] rounded-xl border border-line-strong/70 bg-surface/95 shadow-float backdrop-blur-xl">
        <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-3.5">
          <div className="flex items-center gap-3">
            <button type="button" onClick={player.toggle} aria-label={player.isPlaying ? t('common.pause') : t('common.play')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-brand-ink shadow-soft transition-colors hover:bg-brand-2">
              {player.status === 'loading' ? (<SpinnerIcon size={18}/>) : player.isPlaying ? (<PauseIcon size={18}/>) : (<PlayIcon size={18}/>)}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Link to={`/quran/${player.track.surahNumber}${player.track.ayahNumber ? `?ayah=${player.track.ayahNumber}` : ''}`} className="truncate text-[0.9rem] font-medium text-ink hover:text-gold">
                  {t('common.surah')} {title}
                </Link>
                <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[0.62rem] text-ink-3">
                  {subtitle}
                </span>
              </div>
              <p className="truncate text-[0.72rem] text-ink-3">
                {lang === 'ar' ? reciter.nameAr : reciter.nameEn}
              </p>
            </div>

            <div className="flex items-center gap-1 sm:hidden">
              <IconButton label={t('player.close')} size="sm" onClick={player.stop}>
                <CloseIcon size={15}/>
              </IconButton>
            </div>
          </div>

          <div className="flex flex-1 items-center gap-3">
            <div className="hidden items-center gap-0.5 sm:flex">
              <IconButton label={t('player.previous')} size="sm" onClick={player.previous}>
                <SkipBackIcon size={15} className="rtl:rotate-180"/>
              </IconButton>
              <IconButton label={t('player.next')} size="sm" onClick={player.next}>
                <SkipForwardIcon size={15} className="rtl:rotate-180"/>
              </IconButton>
            </div>

            <div className="flex flex-1 items-center gap-2">
              <span className="w-9 shrink-0 text-end text-[0.65rem] tabular-nums text-ink-3">
                {formatDuration(player.currentTime, lang)}
              </span>
              <div className="relative flex-1">
                <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-2"/>
                <div className="absolute top-1/2 start-0 h-1 -translate-y-1/2 rounded-full bg-gold/70" style={{ width: `${progress}%` }}/>
                <input type="range" min={0} max={player.duration || 0} step={0.5} value={player.currentTime} onChange={(event) => player.seek(Number(event.target.value))} aria-label={t('player.nowPlaying')} className="relative h-4 w-full cursor-pointer appearance-none bg-transparent accent-gold
                    [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none
                    [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gold"/>
              </div>
              <span className="w-9 shrink-0 text-[0.65rem] tabular-nums text-ink-3">
                {formatDuration(player.duration, lang)}
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <div className="relative">
              <select value={player.reciterId} onChange={(event) => player.setReciter(event.target.value)} aria-label={t('player.reciter')} className="h-8 appearance-none rounded-full border border-line bg-surface ps-3 pe-7 text-[0.75rem] text-ink-2 outline-none transition-colors hover:border-line-strong">
                {RECITERS.map((r) => (<option key={r.id} value={r.id}>
                    {lang === 'ar' ? r.nameAr : r.nameEn}
                  </option>))}
              </select>
              <ChevronIcon size={12} className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 rotate-90 text-ink-3"/>
            </div>

            <div className="flex items-center gap-1.5">
              <VolumeIcon size={15} className="text-ink-3"/>
              <input type="range" min={0} max={1} step={0.05} value={player.volume} onChange={(event) => player.setVolume(Number(event.target.value))} aria-label={t('player.volume')} className={cn('h-1 w-16 cursor-pointer appearance-none rounded-full bg-surface-2 accent-gold', '[&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none', '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gold')}/>
            </div>

            <IconButton label={t('player.close')} size="sm" onClick={player.stop}>
              <CloseIcon size={15}/>
            </IconButton>
          </div>
        </div>

        {player.status === 'error' ? (<p className="border-t border-line px-4 py-1.5 text-[0.7rem] text-gold">{t('player.error')}</p>) : null}
      </div>
    </div>);
}
