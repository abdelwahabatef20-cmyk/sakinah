import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BookIcon, PauseIcon } from '@/components/icons';
/** The framed title block at the top of a surah. */
export function SurahHeader({ surah, isPlaying, onPlay, onJump, }) {
    const { t, lang } = useLocale();
    const revelation = t(surah.revelationType === 'Meccan' ? 'common.meccan' : 'common.medinan');
    return (<Card className="relative overflow-hidden px-5 py-8 text-center sm:px-8">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-20 rounded-b-[100%] border-x border-b border-gold/20" aria-hidden="true"/>
      <div className="relative">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold">
          {revelation} · {t('common.juz')} {formatNumber(surah.firstJuz, lang)}
        </p>

        <h1 className="mt-3 font-display text-display text-ink">
          {t('common.surah')} {lang === 'ar' ? surah.name : surah.englishName}
        </h1>
        <p className="mt-1 text-[0.85rem] text-ink-3">
          {lang === 'ar'
            ? `${surah.englishName} — ${surah.englishNameTranslation}`
            : surah.englishNameTranslation}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-[0.72rem] text-ink-2">
            {counted(surah.numberOfAyahs, 'ayahs', lang)}
          </span>
          <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-[0.72rem] text-ink-2">
            {t('common.juz')} {formatNumber(surah.firstJuz, lang)}
          </span>
          <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-[0.72rem] text-ink-2">
            {revelation}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={onPlay} size="md">
            {isPlaying ? <PauseIcon size={16}/> : <BookIcon size={16}/>}
            {isPlaying ? t('common.pause') : t('reader.playSurah')}
          </Button>

          <label className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.8rem] text-ink-2">
            {t('reader.jumpTo')}
            <select value="" onChange={(event) => {
            const value = Number(event.target.value);
            if (value)
                onJump(value);
        }} className="rounded-full border border-line bg-bg px-2 py-1 text-[0.8rem] text-ink outline-none">
              <option value="">—</option>
              {Array.from({ length: surah.numberOfAyahs }, (_, index) => index + 1).map((n) => (<option key={n} value={n}>
                  {formatNumber(n, lang)}
                </option>))}
            </select>
          </label>
        </div>
      </div>
    </Card>);
}
