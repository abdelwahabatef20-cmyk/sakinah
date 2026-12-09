import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { formatNumber } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { Pager } from '@/components/ui/Pager';
import { actionLabel, entityLabel } from '@/pages/admin/auditMeta';

function Stat({ label, value, lang, none }) {
  return (
    <Card className="p-4">
      <p className="text-[0.72rem] text-ink-3">{label}</p>
      <p className={`mt-1 font-display text-2xl ${value === 0 ? 'text-ink-3' : 'text-ink'}`}>
        {value === 0 ? none : formatNumber(value, lang)}
      </p>
    </Card>
  );
}

export default function AuditPage() {
  const { t, lang } = useLocale();
  const stats = useAsync(() => api.adminStats(), []);
  const [logPage, setLogPage] = useState(1);
  const logs = useAsync(() => api.auditLogs(logPage), [logPage]);

  return (
    <div className="space-y-8">
      <section>
        {stats.loading ? <LoadingState rows={1} /> : null}
        {stats.error ? <ErrorState message={stats.error.message} /> : null}
        {stats.data ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label={t('admin.statUsers')} value={stats.data.users} lang={lang} none={t('admin.statNone')} />
            <Stat label={t('admin.statUnverified')} value={stats.data.unverifiedLicenses} lang={lang} none={t('admin.statNone')} />
            <Stat label={t('admin.statCleared')} value={stats.data.clearedLicenses} lang={lang} none={t('admin.statNone')} />
            <Stat label={t('admin.statSubmissions')} value={stats.data.pendingSubmissions} lang={lang} none={t('admin.statNone')} />
            <Stat label={t('admin.statCompetitions')} value={stats.data.activeCompetitions} lang={lang} none={t('admin.statNone')} />
          </div>
        ) : null}
      </section>

      <section>
        <h2 className="font-display text-xl text-ink">{t('admin.auditTitle')}</h2>
        <p className="mt-2 text-[0.82rem] text-ink-2">{t('admin.auditSubtitle')}</p>
        <div className="mt-4">
          {logs.loading ? <LoadingState rows={4} /> : null}
          {logs.error ? <ErrorState message={logs.error.message} /> : null}
          {!logs.loading && !logs.error && logs.data?.entries?.length === 0 ? (
            <EmptyState title={t('admin.auditEmpty')} body={t('admin.auditEmptyBody')} />
          ) : null}
          {logs.data?.entries?.length ? (
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-[0.78rem]">
                <thead className="bg-surface-2 text-ink-2">
                  <tr>
                    <th className="px-3 py-2 text-start font-medium">{t('admin.colWhen')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('admin.colAction')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('admin.colEntity')}</th>
                    <th className="px-3 py-2 text-start font-medium">{t('admin.colActor')}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.data.entries.map((entry) => (
                    <tr key={entry.id} className="border-t border-line bg-surface">
                      <td className="px-3 py-2 text-ink-3" dir="ltr">
                        {new Date(entry.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB')}
                      </td>
                      <td className="px-3 py-2 text-ink">{actionLabel(entry.action, lang)}</td>
                      <td className="px-3 py-2 text-ink-2">
                        {entityLabel(entry.entity, lang)}
                        {entry.entityId ? <span className="ms-1 text-ink-3">#{String(entry.entityId).slice(0, 8)}</span> : null}
                      </td>
                      <td className="px-3 py-2 text-ink-3">
                        {entry.actor?.fullName ? entry.actor.fullName : (
                          entry.actor?.email ? <span dir="ltr">{entry.actor.email}</span> : '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {logs.data?.entries?.length ? (
            <Pager page={logs.data.page} pages={logs.data.pages} total={logs.data.total} unit="records" onPage={setLogPage} />
          ) : null}
        </div>
      </section>
    </div>
  );
}
