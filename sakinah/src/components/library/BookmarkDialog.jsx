import { useEffect, useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { cn } from '@/lib/cn';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

const COLOURS = ['gold', 'green', 'blue', 'rose'];

/** Name, colour and note for a new bookmark. */
export function BookmarkDialog({ open, onClose, ayahNumber, onSave }) {
  const { t } = useLocale();
  const [name, setName] = useState('');
  const [colour, setColour] = useState('gold');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setName(t('library.defaultBookmark', { number: ayahNumber }));
      setColour('gold');
      setNote('');
    }
  }, [open, ayahNumber, t]);

  return (
    <Modal open={open} onClose={onClose} title={t('library.addBookmark')} size="sm">
      <label className="block text-[0.78rem] text-ink-3" htmlFor="bookmark-name">
        {t('library.bookmarkName')}
      </label>
      <input
        id="bookmark-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-[0.9rem] text-ink outline-none focus:border-gold"
      />

      <p className="mt-4 text-[0.78rem] text-ink-3">{t('library.colour')}</p>
      <div className="mt-2 flex gap-2">
        {COLOURS.map((item) => (
          <button
            key={item}
            type="button"
            aria-label={item}
            aria-pressed={colour === item}
            onClick={() => setColour(item)}
            className={cn(
              'h-7 w-7 rounded-full border transition-transform',
              colour === item ? 'scale-110 border-ink' : 'border-line',
              item === 'gold' && 'bg-gold-2',
              item === 'green' && 'bg-[#3f8f6f]',
              item === 'blue' && 'bg-[#3f6f9f]',
              item === 'rose' && 'bg-[#a4516a]',
            )}
          />
        ))}
      </div>

      <label className="mt-4 block text-[0.78rem] text-ink-3" htmlFor="bookmark-note">
        {t('library.note')}
      </label>
      <textarea
        id="bookmark-note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={2}
        className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 text-[0.9rem] text-ink outline-none focus:border-gold"
      />

      <div className="mt-5 flex gap-2">
        <Button
          className="flex-1 justify-center"
          onClick={() => onSave({ name: name.trim() || t('library.addBookmark'), colour, note })}
        >
          {t('library.save')}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          {t('library.cancel')}
        </Button>
      </div>
    </Modal>
  );
}
