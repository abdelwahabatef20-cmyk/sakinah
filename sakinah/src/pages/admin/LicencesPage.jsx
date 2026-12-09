import { useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { counted } from '@/lib/counts';
import { formatNumber } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Card, Chip } from '@/components/ui/Card';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { Pager } from '@/components/ui/Pager';
import { contentLabel, licenceNameLabel, STATUS_TONE } from '@/pages/admin/licenceMeta';
import { errorMessage } from '@/lib/errorMessage';

const FILTERS = ['all', 'unverified', 'cleared', 'rejected'];
const SOURCE_STATUSES = ['unverified', 'cleared', 'rejected'];

const MODES = {
  cleared: { label: 'admin.sourceDecideClear', confirm: 'admin.sourceConfirmClear', variant: 'primary' },
  rejected: { label: 'admin.sourceDecideReject', confirm: 'admin.sourceConfirmReject', variant: 'secondary' },
  unverified: { label: 'admin.sourceDecideUnverify', confirm: 'admin.sourceConfirmUnverify', variant: 'ghost' },
};

const when = (iso, lang) => new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB');

/**
 * One source, one decision.
 *
 * The card says what the reviewer is deciding about: the terms as recorded, the
 * evidence link, how many rows depend on it and which collections or surahs they
 * cover. The confirm step repeats the row count, because this is the button that
 * unblocks thousands of rows at once.
 */
function SourceCard({ source, onDecided }) {
  const { t, lang } = useLocale();
  const [mode, setMode] = useState(null);
  const [permissionRef, setPermissionRef] = useState('');
  const [licenseUrl, setLicenseUrl] = useState(source.licenseUrl ?? '');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const needsEvidence = mode === 'cleared' && !source.hasEvidence && !permissionRef.trim() && !licenseUrl.trim();

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const result = await api.decideLicenceSource({
        sourceName: source.sourceName,
        sourceUrl: source.sourceUrl,
        fromStatus: source.status,
        status: mode,
        ...(permissionRef.trim() ? { permissionRef: permissionRef.trim() } : {}),
        ...(licenseUrl.trim() ? { licenseUrl: licenseUrl.trim() } : {}),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      setDone(result);
      setMode(null);
      onDecided();
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy(false);
    }
  };

  const labels = source.types.flatMap((entry) => entry.labels ?? []);
  const shown = labels.slice(0, 6);
  const hidden = labels.length - shown.length;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p dir="ltr" className="truncate font-medium text-ink">{source.sourceName}</p>
          {source.sourceUrl ? (
            <a
              dir="ltr"
              href={source.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 block truncate text-[0.78rem] text-gold hover:underline"
            >
              {source.sourceUrl}
            </a>
          ) : null}
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] ${STATUS_TONE[source.status] ?? 'border-line text-ink-2'}`}>
          {t(`admin.status.${source.status}`)}
        </span>
      </div>

      <dl className="mt-4 space-y-3 text-[0.82rem]">
        <div>
          <dt className="text-[0.7rem] uppercase tracking-[0.12em] text-ink-3">{t('admin.colLicence')}</dt>
          <dd dir="auto" className="mt-1 text-ink">{licenceNameLabel(source.licenseName, lang)}</dd>
        </div>
        {source.termsSummary ? (
          <div>
            <dt className="text-[0.7rem] uppercase tracking-[0.12em] text-ink-3">{t('admin.sourceTerms')}</dt>
            <dd dir="auto" className="mt-1 leading-relaxed text-ink-2">{source.termsSummary}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-[0.7rem] uppercase tracking-[0.12em] text-ink-3">{t('admin.bulkEvidence')}</dt>
          <dd className="mt-1">
            {source.licenseUrl ? (
              <a dir="ltr" href={source.licenseUrl} target="_blank" rel="noreferrer" className="text-gold hover:underline">
                {source.licenseUrl}
              </a>
            ) : null}
            {source.permissionRef ? <span dir="ltr" className="block text-ink-2">{source.permissionRef}</span> : null}
            {!source.hasEvidence ? (
              <span className="text-[0.78rem] text-danger">{t('admin.sourceNoEvidence')}</span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-[0.7rem] uppercase tracking-[0.12em] text-ink-3">{t('admin.colContent')}</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-1.5">
            {source.types.map((entry) => (
              <Chip key={entry.type}>
                {contentLabel(entry.type, lang)} · {counted(entry.rows, entry.type === 'HADITH' ? 'hadiths' : entry.type === 'QURAN_AYAH' ? 'ayahs' : 'licences', lang)}
              </Chip>
            ))}
          </dd>
          {shown.length ? (
            <dd className="mt-2 text-[0.78rem] leading-relaxed text-ink-3">
              {shown.map((item, index) => (
                <span key={`${item.label}-${index}`} dir="auto">
                  {index > 0 ? ' · ' : ''}
                  {lang === 'ar' ? item.label : item.labelEn}
                </span>
              ))}
              {hidden > 0 ? ` · ${t('admin.sourceMore', { count: formatNumber(hidden, lang) })}` : ''}
            </dd>
          ) : null}
        </div>
        <div className="text-[0.78rem] text-ink-3">
          {t('admin.sourceRows', { count: counted(source.rows, 'licences', lang) })}
          {source.verifiedAt ? ` · ${t('admin.sourceDecided', { status: when(source.verifiedAt, lang) })}` : ''}
        </div>
      </dl>

      {done ? (
        <p className="mt-4 rounded-lg border border-brand/40 bg-brand/5 px-3 py-2 text-[0.8rem] text-brand">
          {t('admin.sourceDone', { changed: counted(done.changed, 'licences', lang) })}
          {done.skipped?.length ? ` · ${t('admin.sourceSkipped', { count: counted(done.skipped.length, 'licences', lang) })}` : ''}
        </p>
      ) : null}

      {mode ? (
        <div className="mt-4 space-y-3 rounded-lg border border-line bg-surface-2 p-3">
          <p className="text-[0.82rem] leading-relaxed text-ink">
            {t(MODES[mode].confirm, { rows: counted(source.rows, 'licences', lang), name: source.sourceName })}
          </p>
          {mode === 'cleared' ? (
            <>
              <Field
                id={`ref-${source.key}`}
                label={t('admin.permissionRef')}
                value={permissionRef}
                onChange={setPermissionRef}
                hint={t('admin.permissionRefHint')}
                dir="ltr"
              />
              <Field
                id={`url-${source.key}`}
                label={t('admin.licenseUrl')}
                value={licenseUrl}
                onChange={setLicenseUrl}
                hint={t('admin.licenseUrlHint')}
                dir="ltr"
              />
            </>
          ) : null}
          {mode === 'rejected' ? (
            <Field
              id={`reason-${source.key}`}
              label={t('admin.reason')}
              value={reason}
              onChange={setReason}
              hint={t('admin.reasonHint')}
            />
          ) : null}
          <FormError>{error}</FormError>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant={MODES[mode].variant} size="sm" onClick={submit} disabled={busy || needsEvidence}>
              {busy ? t('auth.working') : t('admin.sourceConfirm')}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setMode(null); setError(''); }} disabled={busy}>
              {t('admin.sourceCancel')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {source.status !== 'cleared' ? (
            <Button type="button" variant="primary" size="sm" onClick={() => { setMode('cleared'); setDone(null); }}>
              {t('admin.sourceDecideClear')}
            </Button>
          ) : null}
          {source.status !== 'rejected' ? (
            <Button type="button" variant="secondary" size="sm" onClick={() => { setMode('rejected'); setDone(null); }}>
              {t('admin.sourceDecideReject')}
            </Button>
          ) : null}
          {source.status === 'rejected' ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => { setMode('unverified'); setDone(null); }}>
              {t('admin.sourceDecideUnverify')}
            </Button>
          ) : null}
        </div>
      )}
    </Card>
  );
}

export default function LicencesPage() {
  const { t, lang } = useLocale();
  const [filter, setFilter] = useState('all');
  const [sourceStatus, setSourceStatus] = useState('unverified');
  const [version, setVersion] = useState(0);
  const [rowPage, setRowPage] = useState(1);
  const sources = useAsync(() => api.licenceSources(sourceStatus), [version, sourceStatus]);
  const rows = useAsync(() => api.licences(filter === 'all' ? null : filter, rowPage), [filter, version, rowPage]);

  return (
    <div className="space-y-10">
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl text-ink">{t('admin.sourcesHeading')}</h2>
          {sources.data ? (
            <p className="text-[0.8rem] text-ink-2">
              {counted(sources.data.count, 'sources', lang)} · {counted(sources.data.totalRows, 'licences', lang)}
              {sourceStatus === 'unverified' ? ` · ${t('admin.sourcesWaiting')}` : ''}
            </p>
          ) : null}
        </div>
        <p className="mt-2 max-w-3xl text-[0.82rem] leading-relaxed text-ink-2">{t('admin.sourcesLead')}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {SOURCE_STATUSES.map((value) => (
            <Chip key={value} active={sourceStatus === value} onClick={() => setSourceStatus(value)}>
              {t(`admin.status.${value}`)}
            </Chip>
          ))}
        </div>

        <div className="mt-4">
          {sources.loading ? <LoadingState rows={2} /> : null}
          {sources.error ? <ErrorState message={sources.error.message} /> : null}
          {!sources.loading && !sources.error && sources.data?.count === 0 ? (
            <EmptyState
              title={sourceStatus === 'unverified' ? t('admin.sourcesEmpty') : t('admin.noLicences')}
              body={sourceStatus === 'unverified' ? t('admin.sourcesEmptyBody') : t('admin.noLicencesBody')}
            />
          ) : null}
          {sources.data?.sources?.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {sources.data.sources.map((source) => (
                <SourceCard key={source.key} source={source} onDecided={() => setVersion((value) => value + 1)} />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl text-ink">{t('admin.rowsHeading')}</h2>
        <p className="mt-2 max-w-3xl text-[0.82rem] leading-relaxed text-ink-2">{t('admin.rowsLead')}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {FILTERS.map((value) => (
            <Chip key={value} active={filter === value} onClick={() => { setFilter(value); setRowPage(1); }}>
              {t(`admin.filter.${value}`)}
            </Chip>
          ))}
        </div>

        <div className="mt-4">
          {rows.loading ? <LoadingState rows={5} /> : null}
          {rows.error ? <ErrorState message={rows.error.message} /> : null}
          {!rows.loading && !rows.error && rows.data?.licenses?.length === 0 ? (
            <EmptyState title={t('admin.noLicences')} body={t('admin.noLicencesBody')} />
          ) : null}
          {!rows.loading && !rows.error && rows.data?.licenses?.length ? (
            <>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full border-collapse text-start text-[0.8rem]">
                  <thead className="bg-surface-2 text-ink-2">
                    <tr>
                      <th className="px-3 py-2 text-start font-medium">{t('admin.colContent')}</th>
                      <th className="px-3 py-2 text-start font-medium">{t('admin.colSource')}</th>
                      <th className="px-3 py-2 text-start font-medium">{t('admin.colLicence')}</th>
                      <th className="px-3 py-2 text-start font-medium">{t('admin.colStatus')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.data.licenses.map((licence) => (
                      <tr key={licence.id} className="border-t border-line bg-surface">
                        <td className="px-3 py-2 text-ink">{contentLabel(licence.contentType, lang)}</td>
                        <td className="px-3 py-2 text-ink-2">{licence.sourceName}</td>
                        <td className="px-3 py-2 text-ink-2">{licenceNameLabel(licence.licenseName, lang)}</td>
                        <td className="px-3 py-2">
                          <span className={`rounded-full border px-2 py-0.5 text-[0.68rem] ${STATUS_TONE[licence.status] ?? 'border-line text-ink-2'}`}>
                            {t(`admin.status.${licence.status}`)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager page={rows.data.page} pages={rows.data.pages} total={rows.data.total} unit="licences" onPage={setRowPage} />
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
