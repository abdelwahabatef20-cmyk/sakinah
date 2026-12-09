import { Button } from './Button';
import { useLocale } from '@/i18n/LocaleProvider';
import { Ornament } from './Ornament';

/**
 * The three states every data screen can be in.
 *
 * They are real components, not placeholders: a screen that is loading shows
 * a skeleton with the same rhythm as its content, a screen that failed offers
 * a retry that actually refetches, and an empty screen says what would be here
 * and offers the one action that fills it.
 */

/** Skeleton block with the page's rhythm. */
export function LoadingState({ rows = 4 }) {
  const { t } = useLocale();
  return (
    <div className="container-page py-16" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t('common.loading')}</span>
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="h-8 w-1/3 animate-pulse rounded-full bg-surface-2" />
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="h-20 animate-pulse rounded-2xl border border-line bg-surface"
            style={{ animationDelay: `${index * 90}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

/** Failure with a working retry. */
export function ErrorState({ onRetry, message }) {
  const { t } = useLocale();
  return (
    <div className="container-page py-20 text-center">
      <div className="mx-auto max-w-md">
        <Ornament className="mx-auto mb-6 text-gold" />
        <h2 className="font-display text-title text-ink">{t('common.errorTitle')}</h2>
        <p className="mt-2 text-[0.95rem] text-ink-2">{message ?? t('common.errorBody')}</p>
        {onRetry ? (
          <Button variant="secondary" className="mt-6" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Nothing here, and a reason. */
export function EmptyState({ title, body, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
      <Ornament className="mx-auto mb-4 text-gold" />
      <p className="font-display text-title text-ink">{title}</p>
      {body ? <p className="mx-auto mt-2 max-w-sm text-[0.92rem] text-ink-3">{body}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
