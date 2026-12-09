import { useLocale } from '@/i18n/LocaleProvider';
import { Button } from '@/components/ui/Button';
import { counted } from '@/lib/counts';
import { formatNumber } from '@/lib/format';

/**
 * Page controls for the admin tables.
 *
 * The total is shown next to the controls, so "a page of 200" reads as a page of
 * a known number rather than as the end of the data.
 */
export function Pager({ page, pages, total, unit, onPage, busy = false }) {
  const { t, lang } = useLocale();
  if (!pages || pages <= 1) {
    return total ? (
      <p className="mt-3 text-[0.78rem] text-ink-3">{counted(total, unit, lang)}</p>
    ) : null;
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-[0.78rem] text-ink-3">
        {t('common.pageOf', { page: formatNumber(page, lang), pages: formatNumber(pages, lang) })}
        {' · '}
        {counted(total, unit, lang)}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => onPage(page - 1)} disabled={busy || page <= 1}>
          {t('common.prevPage')}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={() => onPage(page + 1)} disabled={busy || page >= pages}>
          {t('common.nextPage')}
        </Button>
      </div>
    </div>
  );
}
