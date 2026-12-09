import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errorMessage';
import { formatDate, formatNumber } from '@/lib/format';
import { useAsync } from '@/hooks/useAsync';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Card';
import { FormError, FormNotice } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';

/**
 * What the reader has been told.
 *
 * Every row carries its own Arabic and English title, written when the event
 * happened, so switching language never rewrites history and nothing here is
 * translated on the fly. Reading is FR-10-05; marking one read is FR-10-06.
 */
export default function NotificationsPage() {
  const { t, lang } = useLocale();
  const { user, ready, configured } = useAuth();
  const [nonce, setNonce] = useState(0);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const state = useAsync(
    () => (user ? api.notifications() : Promise.resolve(null)),
    [user?.id, nonce],
  );

  const refresh = useCallback(() => setNonce((value) => value + 1), []);

  if (!configured) {
    return (
      <div className="container-page py-16">
        <p className="mx-auto max-w-xl rounded-lg border border-line bg-surface px-4 py-6 text-center text-[0.9rem] text-ink-2">
          {t('auth.notConnected')}
        </p>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="container-page py-16">
        <LoadingState rows={4} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display text-2xl text-ink">{t('notifications.signInTitle')}</h1>
        <p className="mx-auto mt-3 max-w-md text-[0.9rem] leading-relaxed text-ink-2">
          {t('notifications.signInBody')}
        </p>
        <Link to="/signin?next=/notifications" className="mt-6 inline-block">
          <Button variant="primary" size="md">{t('auth.signIn')}</Button>
        </Link>
      </div>
    );
  }

  const markRead = async (row) => {
    if (row.readAt) return;
    setBusy(row.id);
    setError('');
    try {
      await api.markNotificationRead(row.id);
      refresh();
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy('');
    }
  };

  const markAll = async () => {
    setBusy('all');
    setError('');
    setNotice('');
    try {
      const result = await api.markAllNotificationsRead();
      setNotice(
        result.marked > 0
          ? t('notifications.markedAll', { count: formatNumber(result.marked, lang) })
          : t('notifications.allRead'),
      );
      refresh();
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy('');
    }
  };

  const unread = state.data?.unread ?? 0;
  const rows = state.data?.notifications ?? [];

  return (
    <div className="container-page py-10 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>{t('notifications.eyebrow')}</Eyebrow>
          <h1 className="mt-3 font-display text-3xl text-ink md:text-4xl">{t('notifications.title')}</h1>
          <p className="mt-3 max-w-2xl text-[0.9rem] leading-relaxed text-ink-2">
            {unread > 0
              ? t('notifications.unreadCount', { count: formatNumber(unread, lang) })
              : t('notifications.allRead')}
          </p>
        </div>
        {unread > 0 ? (
          <Button variant="secondary" size="sm" onClick={markAll} disabled={busy === 'all'}>
            {busy === 'all' ? t('auth.working') : t('notifications.markAll')}
          </Button>
        ) : null}
      </header>

      {notice ? <div className="mt-5"><FormNotice>{notice}</FormNotice></div> : null}
      {error ? <div className="mt-5"><FormError>{error}</FormError></div> : null}

      {state.loading ? (
        <div className="mt-8"><LoadingState rows={3} /></div>
      ) : state.error ? (
        <div className="mt-8">
          <ErrorState message={errorMessage(state.error, t)} onRetry={refresh} />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={t('notifications.emptyTitle')} body={t('notifications.emptyBody')} />
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {rows.map((row) => {
            const title = lang === 'ar' ? row.titleAr : row.titleEn;
            const body = lang === 'ar' ? row.bodyAr : row.bodyEn;
            return (
              <li
                key={row.id}
                className={
                  row.readAt
                    ? 'rounded-xl border border-line bg-surface p-4 sm:p-5'
                    : 'rounded-xl border border-gold/40 bg-gold-soft/40 p-4 sm:p-5'
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[0.9rem] font-medium text-ink">{title}</p>
                    {body ? <p className="mt-1.5 text-[0.82rem] leading-relaxed text-ink-2">{body}</p> : null}
                    <p className="mt-2 text-[0.72rem] text-ink-3">
                      {formatDate(row.createdAt, lang)}
                      {row.readAt ? ` · ${t('notifications.read')}` : ` · ${t('notifications.unread')}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {row.link ? (
                      <Link to={row.link}>
                        <Button variant="ghost" size="sm">{t('notifications.open')}</Button>
                      </Link>
                    ) : null}
                    {row.readAt ? null : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => markRead(row)}
                        disabled={busy === row.id}
                      >
                        {busy === row.id ? t('auth.working') : t('notifications.markRead')}
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
