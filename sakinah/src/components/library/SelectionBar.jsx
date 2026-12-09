import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

const COLOURS = ['gold', 'green', 'blue', 'rose'];

/**
 * Appears when a reader selects text inside a verse. Saving stores the
 * character range, the colour and an optional note.
 */
export function SelectionBar({ selection, onSave, onCancel }) {
  const { t } = useLocale();
  const [colour, setColour] = useState('gold');
  const [note, setNote] = useState('');

  if (!selection) return null;

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 px-4">
      <div className="glass mx-auto flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-line px-4 py-3 shadow-float">
        <span className="text-[0.8rem] text-ink-3">{t('library.highlight')}</span>
        <div className="flex items-center gap-1.5">
          {COLOURS.map((item) => (
            <button
              key={item}
              type="button"
              aria-label={item}
              aria-pressed={colour === item}
              onClick={() => setColour(item)}
              className={cn(
                'h-6 w-6 rounded-full border transition-transform',
                colour === item ? 'scale-110 border-ink' : 'border-line',
                item === 'gold' && 'bg-gold-2',
                item === 'green' && 'bg-[#3f8f6f]',
                item === 'blue' && 'bg-[#3f6f9f]',
                item === 'rose' && 'bg-[#a4516a]',
              )}
            />
          ))}
        </div>
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t('library.note')}
          className="h-9 min-w-0 flex-1 rounded-full border border-line bg-surface px-3 text-[0.82rem] text-ink outline-none focus:border-gold"
        />
        <button
          type="button"
          onClick={() => {
            onSave({ ...selection, colour, note });
            setNote('');
          }}
          className="h-9 rounded-full bg-brand px-4 text-[0.82rem] font-medium text-brand-ink"
        >
          {t('library.save')}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-9 rounded-full border border-line px-4 text-[0.82rem] text-ink-2"
        >
          {t('library.cancel')}
        </button>
      </div>
    </div>
  );
}
