import { useLocale } from '@/i18n/LocaleProvider';
import { formatNumber } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/StateMessage';
import { CloseIcon } from '@/components/icons';

/** Every bookmark, newest first, with jump and delete. */
export function BookmarksPanel({ open, onClose, bookmarks, surahs, onJump, onDelete }) {
  const { t, lang } = useLocale();

  return (
    <Modal open={open} onClose={onClose} title={t('library.bookmarks')}>
      {bookmarks.length === 0 ? (
        <EmptyState title={t('library.emptyBookmarks')} body={t('library.emptyBookmarksBody')} />
      ) : (
        <ul className="divide-y divide-line">
          {bookmarks.map((bookmark) => {
            const surah = surahs.find((item) => item.number === bookmark.surahNumber);
            return (
              <li key={bookmark.id} className="flex items-center gap-3 py-3">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    bookmark.colour === 'green'
                      ? 'bg-[#3f8f6f]'
                      : bookmark.colour === 'blue'
                        ? 'bg-[#3f6f9f]'
                        : bookmark.colour === 'rose'
                          ? 'bg-[#a4516a]'
                          : 'bg-gold-2'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onJump(bookmark)}
                  className="min-w-0 flex-1 text-start"
                >
                  <span className="block truncate text-[0.92rem] text-ink">{bookmark.name}</span>
                  <span className="block truncate text-[0.72rem] text-ink-3">
                    {lang === 'ar' ? surah?.name : surah?.englishName} · {t('common.ayah')}{' '}
                    {formatNumber(bookmark.ayahNumber, lang)}
                    {bookmark.note ? ` · ${bookmark.note}` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={t('library.delete')}
                  onClick={() => onDelete(bookmark.id)}
                  className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-3 hover:text-ink"
                >
                  <CloseIcon size={13} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
