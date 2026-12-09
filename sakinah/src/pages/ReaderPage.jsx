import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { usePlayer } from '@/providers/PlayerProvider';
import { useLibrary } from '@/providers/LibraryProvider';
import { useFavourites } from '@/providers/FavouritesProvider';
import { quranRepository } from '@/data/quran';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { Button, IconButton } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { SurahHeader } from '@/components/quran/SurahHeader';
import { SurahRail } from '@/components/quran/SurahRail';
import { AyahBlock } from '@/components/quran/AyahBlock';
import { ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { BookmarkIcon, ChevronIcon, ListIcon, MinusIcon, PlusIcon } from '@/components/icons';
import { SelectionBar } from '@/components/library/SelectionBar';
import { BookmarkDialog } from '@/components/library/BookmarkDialog';
import { BookmarksPanel } from '@/components/library/BookmarksPanel';

/**
 * The reader.
 *
 * Reading position is saved from what the reader actually does: the verse
 * nearest the top of the viewport after scrolling settles, or the verse they
 * choose to play. Nothing is written before they have read something.
 */
export default function ReaderPage() {
  const { surahNumber } = useParams();
  const number = Number(surahNumber);
  const [searchParams] = useSearchParams();
  const { t, lang } = useLocale();

  const { data: index } = useAsync(() => quranRepository.getIndex(), []);
  const { data: surah, loading, error } = useAsync(() => quranRepository.getSurah(number), [number]);

  const {
    quranFontSize,
    increaseFontSize,
    decreaseFontSize,
    showTranslation,
    toggleTranslation,
    saveLastRead,
  } = usePreferences();
  const { isFavorite, toggleFavorite } = useFavourites();
  const player = usePlayer();
  const { bookmarks, addBookmark, removeBookmark, addHighlight, removeHighlight, highlightsFor, addSession } =
    useLibrary();
  const [railOpen, setRailOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [bookmarkAyah, setBookmarkAyah] = useState(null);
  const [selection, setSelection] = useState(null);

  // The build withholds the translation until its licence is cleared, so the
  // toggle only appears when the loaded surah actually carries one.
  const hasTranslation = useMemo(
    () => Boolean(surah?.ayahs?.some((ayah) => ayah.translation)),
    [surah],
  );

  const scrollTimer = useRef(null);
  const lastAyahRef = useRef(1);
  const sessionRef = useRef(null);

  // Deep link: /quran/67?ayah=2 opens with that verse in view.
  useEffect(() => {
    if (!surah) return;
    const target = Number(searchParams.get('ayah'));
    if (!target) return;
    const element = document.getElementById(`ayah-${target}`);
    if (element) element.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [surah, searchParams]);

  // Reading position: the last verse whose top has passed the header.
  useEffect(() => {
    if (!surah) return undefined;
    const onScroll = () => {
      window.clearTimeout(scrollTimer.current);
      scrollTimer.current = window.setTimeout(() => {
        const blocks = document.querySelectorAll('[data-ayah]');
        let current = 1;
        blocks.forEach((block) => {
          if (block.getBoundingClientRect().top < 240) {
            current = Number(block.getAttribute('data-ayah'));
          }
        });
        lastAyahRef.current = current;
        saveLastRead(surah.number, current);
      }, 700);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(scrollTimer.current);
    };
  }, [surah, saveLastRead]);

  // A reading session: opened with the surah, flushed when the tab is hidden
  // or the reader closes. Pages come from the canonical page of each verse.
  useEffect(() => {
    if (!surah) return undefined;
    sessionRef.current = { startedAt: new Date().toISOString(), t0: Date.now() };

    const flush = () => {
      const session = sessionRef.current;
      if (!session) return;
      sessionRef.current = null;
      const to = Math.max(1, lastAyahRef.current);
      const fromAyah = surah.ayahs[0];
      const toAyah = surah.ayahs[to - 1] ?? fromAyah;
      const pages = Math.abs(toAyah.page - fromAyah.page) + 1;
      addSession({
        surahNumber: surah.number,
        fromAyah: 1,
        toAyah: to,
        seconds: (Date.now() - session.t0) / 1000,
        pages,
        startedAt: session.startedAt,
        endedAt: new Date().toISOString(),
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, [surah, addSession]);

  const jumpToAyah = useCallback((ayahNumber) => {
    const element = document.getElementById(`ayah-${ayahNumber}`);
    if (element) element.scrollIntoView({ block: 'start', behavior: 'smooth' });
    setRailOpen(false);
  }, []);

  const playSurah = useCallback(() => {
    if (!surah) return;
    if (player.track?.surahNumber === surah.number && player.track.kind === 'surah') {
      player.toggle();
      return;
    }
    player.playSurah(surah);
  }, [player, surah]);

  const playAyah = useCallback(
    (ayah) => {
      if (!surah) return;
      const sameAyah =
        player.track?.surahNumber === surah.number &&
        player.track.kind === 'ayah' &&
        player.track.ayahNumber === ayah.numberInSurah;
      if (sameAyah) {
        player.toggle();
        return;
      }
      player.playAyah(surah, ayah.numberInSurah);
      saveLastRead(surah.number, ayah.numberInSurah);
    },
    [player, surah, saveLastRead],
  );

  if (loading) return <LoadingState rows={5} />;
  if (error || !surah) return <ErrorState onRetry={() => window.location.reload()} />;

  const surahs = index?.surahs ?? [];
  const isThisSurahPlaying = player.track?.surahNumber === surah.number && player.isPlaying;
  const activeAyah =
    player.track?.surahNumber === surah.number && player.track.kind === 'ayah'
      ? player.track.ayahNumber
      : null;

  return (
    <div className="container-page py-8">
      <div className="grid gap-8 lg:grid-cols-[276px_1fr] lg:items-start">
        <aside className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] lg:block">
          <SurahRail surahs={surahs} activeNumber={surah.number} />
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setRailOpen(true)}
              aria-haspopup="dialog"
            >
              <ListIcon size={15} />
              {t('reader.surahList')}
            </Button>

            <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
              <IconButton
                label={t('reader.decrease')}
                size="sm"
                onClick={decreaseFontSize}
                className="h-8 w-8 border-0"
              >
                <MinusIcon size={14} />
              </IconButton>
              <span className="px-1 text-[0.72rem] text-ink-3">{t('reader.fontSize')}</span>
              <IconButton
                label={t('reader.increase')}
                size="sm"
                onClick={increaseFontSize}
                className="h-8 w-8 border-0"
              >
                <PlusIcon size={14} />
              </IconButton>
            </div>

            {hasTranslation ? (
              <Chip active={showTranslation} onClick={toggleTranslation}>
                {t('reader.translation')}
              </Chip>
            ) : null}

            <Button variant="ghost" size="sm" onClick={() => setBookmarksOpen(true)}>
              <BookmarkIcon size={15} />
              {t('library.bookmarks')}
              {bookmarks.length ? (
                <span className="ms-1 rounded-full bg-gold-soft px-1.5 text-[0.68rem] text-gold">
                  {bookmarks.length}
                </span>
              ) : null}
            </Button>

            <div className="ms-auto flex items-center gap-2">
              <Link
                to={`/quran/${Math.max(1, surah.number - 1)}`}
                aria-label={t('reader.prevSurah')}
                className={cn(
                  'grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong',
                  surah.number === 1 && 'pointer-events-none opacity-40',
                )}
              >
                <ChevronIcon size={15} className="rtl:rotate-180" />
              </Link>
              <span className="text-[0.75rem] text-ink-3">
                {formatNumber(surah.number, lang)} / {formatNumber(114, lang)}
              </span>
              <Link
                to={`/quran/${Math.min(114, surah.number + 1)}`}
                aria-label={t('reader.nextSurah')}
                className={cn(
                  'grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong',
                  surah.number === 114 && 'pointer-events-none opacity-40',
                )}
              >
                <ChevronIcon size={15} className="ltr:rotate-180" />
              </Link>
            </div>
          </div>

          <SurahHeader
            surah={surah}
            isPlaying={isThisSurahPlaying && player.track?.kind === 'surah'}
            onPlay={playSurah}
            onJump={jumpToAyah}
          />

          <div className="mt-6 space-y-1">
            {surah.ayahs.map((ayah) => (
              <AyahBlock
                key={ayah.numberInSurah}
                surah={surah}
                ayah={ayah}
                fontSize={quranFontSize}
                showTranslation={showTranslation}
                isActive={activeAyah === ayah.numberInSurah}
                isPlaying={player.isPlaying}
                isFavorite={isFavorite(surah.number, ayah.numberInSurah)}
                onPlay={() => playAyah(ayah)}
                onToggleFavorite={() => toggleFavorite(surah.number, ayah.numberInSurah)}
                highlights={highlightsFor(surah.number, ayah.numberInSurah)}
                onSelect={(start, end) =>
                  setSelection({ surahNumber: surah.number, ayahNumber: ayah.numberInSurah, start, end })
                }
                onBookmark={() => setBookmarkAyah(ayah.numberInSurah)}
                onHighlightClick={(highlight) => {
                  if (window.confirm(t('library.removeHighlight'))) removeHighlight(highlight.id);
                }}
              />
            ))}
          </div>

          <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
            <Link
              to={`/quran/${Math.max(1, surah.number - 1)}`}
              className={cn(
                'text-[0.9rem] text-ink-2 transition-colors hover:text-gold',
                surah.number === 1 && 'pointer-events-none opacity-40',
              )}
            >
              {t('reader.prevSurah')}
            </Link>
            <Link
              to={`/quran/${Math.min(114, surah.number + 1)}`}
              className={cn(
                'text-[0.9rem] text-ink-2 transition-colors hover:text-gold',
                surah.number === 114 && 'pointer-events-none opacity-40',
              )}
            >
              {t('reader.nextSurah')}
            </Link>
          </div>
        </div>
      </div>

      <SelectionBar
        selection={selection}
        onCancel={() => setSelection(null)}
        onSave={(values) => {
          addHighlight({ ...values });
          setSelection(null);
          window.getSelection()?.removeAllRanges();
        }}
      />

      <BookmarkDialog
        open={bookmarkAyah !== null}
        ayahNumber={bookmarkAyah ?? 1}
        onClose={() => setBookmarkAyah(null)}
        onSave={(values) => {
          addBookmark({ surahNumber: surah.number, ayahNumber: bookmarkAyah, ...values });
          setBookmarkAyah(null);
        }}
      />

      <BookmarksPanel
        open={bookmarksOpen}
        onClose={() => setBookmarksOpen(false)}
        bookmarks={bookmarks}
        surahs={surahs}
        onJump={(bookmark) => {
          setBookmarksOpen(false);
          jumpToAyah(bookmark.ayahNumber);
        }}
        onDelete={removeBookmark}
      />

      <Modal open={railOpen} onClose={() => setRailOpen(false)} title={t('reader.surahList')}>
        <div className="h-[60vh]">
          <SurahRail
            surahs={surahs}
            activeNumber={surah.number}
            onNavigate={() => setRailOpen(false)}
          />
        </div>
      </Modal>
    </div>
  );
}
