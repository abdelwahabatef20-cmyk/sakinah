import { useLocale } from '@/i18n/LocaleProvider';
import { cn } from '@/lib/cn';
import { ayahKey, formatNumber } from '@/lib/format';
import { useCopy } from '@/hooks/useCopy';
import { IconButton } from '@/components/ui/Button';
import { StarNumber } from '@/components/ui/Ornament';
import { AyahText } from './AyahText';
import { BookmarkFilledIcon, BookmarkIcon, CheckIcon, LinkIcon, PauseIcon, PlayIcon, PlusIcon } from '@/components/icons';
/**
 * One verse: the Arabic text with its number, an optional translation, and the
 * verse actions (play, favourite, copy link).
 */
export function AyahBlock({ surah, ayah, fontSize, showTranslation, isActive, isPlaying, isFavorite, onPlay, onToggleFavorite, highlights = [], onSelect, onBookmark, onHighlightClick, }) {
    const { t, lang } = useLocale();
    const { copied, copy } = useCopy();
    const shareLink = () => copy(`${window.location.origin}/quran/${surah.number}?ayah=${ayah.numberInSurah}`);
    return (<article id={`ayah-${ayah.numberInSurah}`} data-ayah={ayah.numberInSurah} className={cn('group scroll-mt-32 rounded-xl border px-4 py-5 transition-colors duration-300 sm:px-6', isActive
            ? 'border-gold/50 bg-gold-soft'
            : 'border-transparent hover:border-line hover:bg-surface/60')}>
      <div className="flex items-start gap-3 sm:gap-4">
        <StarNumber value={ayah.numberInSurah} size={34} active={isActive} className="mt-2"/>

        <div className="min-w-0 flex-1">
          <AyahText text={ayah.text} highlights={highlights} onSelect={onSelect} onHighlightClick={onHighlightClick} className="quran text-ink" style={{ fontSize: `${fontSize}px` }}/>

          {showTranslation && ayah.translation ? (<p className="mt-3 border-s-2 border-line ps-3 text-[0.85rem] leading-relaxed text-ink-2">
              {ayah.translation}
            </p>) : null}

          <div className="mt-3 flex items-center gap-1 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <IconButton label={t('reader.playAyah')} size="sm" active={isActive} onClick={onPlay} className="h-8 w-8">
              {isActive && isPlaying ? <PauseIcon size={13}/> : <PlayIcon size={13}/>}
            </IconButton>
            <IconButton label={isFavorite ? t('reader.bookmarked') : t('reader.bookmark')} size="sm" active={isFavorite} onClick={onToggleFavorite} className="h-8 w-8">
              {isFavorite ? <BookmarkFilledIcon size={14}/> : <BookmarkIcon size={14}/>}
            </IconButton>
            {onBookmark ? (
              <IconButton
                label={t('library.addBookmark')}
                size="sm"
                onClick={onBookmark}
                className="h-8 w-8"
              >
                <PlusIcon size={14} />
              </IconButton>
            ) : null}
            <IconButton label={t('reader.share')} size="sm" onClick={shareLink} className="h-8 w-8">
              {copied ? <CheckIcon size={14}/> : <LinkIcon size={14}/>}
            </IconButton>
            <span className="ms-1 text-[0.68rem] text-ink-3">
              {copied
            ? t('common.copied')
            : `${ayahKey(surah.number, ayah.numberInSurah)} · ${t('common.page')} ${formatNumber(ayah.page, lang)}`}
            </span>
          </div>
        </div>
      </div>
    </article>);
}
