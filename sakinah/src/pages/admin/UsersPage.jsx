import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { counted } from '@/lib/counts';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { Pager } from '@/components/ui/Pager';

const FILTERS = ['all', 'verified', 'unverified'];

/** Who is on the platform: name, address, whether the address was confirmed. */
export default function UsersPage() {
  const { t, lang } = useLocale();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, loading, error } = useAsync(
    () => api.adminUsers({ q: query.trim(), filter: filter === 'all' ? '' : filter, page }),
    [query, filter, page],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-80">
          <input
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }}
            placeholder={t('admin.usersSearch')}
            aria-label={t('admin.usersSearch')}
            className="h-11 w-full rounded-full border border-line bg-surface px-4 text-[0.9rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => { setFilter(value); setPage(1); }}
              className={`rounded-full border px-3.5 py-1.5 text-[0.82rem] transition-colors ${
                filter === value ? 'border-gold bg-gold-soft text-gold' : 'border-line text-ink-2 hover:text-ink'
              }`}
            >
              {t(`admin.usersFilter.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {data ? (
        <p className="text-[0.82rem] text-ink-2">
          {t('admin.usersCount', { count: counted(data.total, 'people', lang) })}
          {' · '}
          {t('admin.usersVerifiedCount', { count: counted(data.verified, 'people', lang) })}
          {' · '}
          {t('admin.usersUnverifiedCount', { count: counted(data.unverified, 'people', lang) })}
        </p>
      ) : null}

      {loading ? <LoadingState rows={4} /> : null}
      {error ? <ErrorState message={error.message} /> : null}

      {!loading && !error && data?.users?.length === 0 ? (
        <EmptyState title={t('admin.usersEmpty')} body={t('admin.usersEmptyBody')} />
      ) : null}

      {data?.users?.length ? (
        <Card className="overflow-x-auto p-0">
          <table className="w-full border-collapse text-[0.82rem]">
            <thead className="bg-surface-2 text-ink-2">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t('admin.colName')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('admin.colEmail')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('admin.colVerified')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('admin.colJoined')}</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((user) => (
                <tr key={user.id} className="border-t border-line">
                  <td className="px-4 py-2.5 text-ink">{user.fullName}</td>
                  <td className="px-4 py-2.5 text-ink-2" dir="ltr">{user.email}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full border px-2 py-0.5 text-[0.72rem] ${
                      user.emailVerifiedAt
                        ? 'border-brand/40 bg-brand/5 text-brand'
                        : 'border-gold/50 bg-gold-soft text-gold'
                    }`}>
                      {user.emailVerifiedAt ? t('admin.usersFilter.verified') : t('admin.usersFilter.unverified')}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-ink-3">
                    {new Date(user.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : null}

      {data?.users?.length ? (
        <Pager page={data.page} pages={data.pages} total={data.total} unit="people" onPage={setPage} />
      ) : null}
    </div>
  );
}
