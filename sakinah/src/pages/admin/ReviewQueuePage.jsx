import { useCallback, useMemo, useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { counted } from '@/lib/counts';
import { formatNumber } from '@/lib/format';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { Button } from '@/components/ui/Button';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { Pager } from '@/components/ui/Pager';
import { contentId, contentLabel, licenceNameLabel, publishType, STATUS_TONE } from '@/pages/admin/licenceMeta';
import { errorMessage } from '@/lib/errorMessage';

/** The evidence box takes either kind, so the reviewer is not asked to pick a field first. */
const looksLikeUrl = (value) => /^https?:\/\//i.test(value.trim());

function LicenceRow({ licence, selectable, selected, onToggle }) {
  const { t, lang } = useLocale();
  const { can } = useAuth();
  const [permissionRef, setPermissionRef] = useState('');
  const [licenseUrl, setLicenseUrl] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [cleared, setCleared] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [published, setPublished] = useState(false);

  const id = contentId(licence);
  const type = publishType(licence.contentType);
  // The row keeps the licence it was rendered with, so the badge follows what
  // this reviewer just did rather than the snapshot they opened.
  const shownStatus = rejected ? 'rejected' : cleared || published ? 'cleared' : licence.status;

  const clear = async () => {
    if (!permissionRef.trim() && !licenseUrl.trim() && !licence.licenseUrl) {
      setError(t('admin.needsTerms'));
      return;
    }
    setBusy('clear');
    setError('');
    try {
      await api.updateLicence(licence.id, {
        status: 'cleared',
        ...(permissionRef.trim() ? { permissionRef: permissionRef.trim() } : {}),
        ...(licenseUrl.trim() ? { licenseUrl: licenseUrl.trim() } : {}),
      });
      setCleared(true);
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy('');
    }
  };

  const reject = async () => {
    if (!reason.trim()) {
      setError(t('admin.needsReason'));
      return;
    }
    setBusy('reject');
    setError('');
    try {
      await api.updateLicence(licence.id, { status: 'rejected', termsSummary: reason.trim() });
      setRejected(true);
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy('');
    }
  };

  const publish = async () => {
    setBusy('publish');
    setError('');
    try {
      await api.publishContent(type, id);
      setPublished(true);
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy('');
    }
  };

  return (
    <li className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {selectable ? (
            <input
              type="checkbox"
              checked={selected}
              onChange={onToggle}
              aria-label={t('admin.selectRow')}
              className="mt-1 size-4 shrink-0 accent-gold"
            />
          ) : null}
          <div className="min-w-0">
            <p className="text-[0.78rem] font-medium text-ink">
              {contentLabel(licence.contentType, lang)}
              {id ? <span className="ms-2 text-ink-3">#{String(id).slice(0, 12)}</span> : null}
            </p>
            <p className="mt-1 text-[0.8rem] text-ink-2">{licence.sourceName}</p>
            {licence.sourceUrl ? (
              <a href={licence.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 block truncate text-[0.72rem] text-gold hover:underline" dir="ltr">
                {licence.sourceUrl}
              </a>
            ) : null}
          </div>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-[0.68rem] font-medium ${STATUS_TONE[shownStatus] ?? 'text-ink-2 border-line'}`}>
          {t(`admin.status.${shownStatus}`)}
        </span>
      </div>

      {licence.licenseName ? <p dir="auto" className="mt-3 text-[0.78rem] text-ink-2">{licenceNameLabel(licence.licenseName, lang)}</p> : null}
      {licence.termsSummary ? (
        <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-[0.75rem] leading-relaxed text-ink-2">{licence.termsSummary}</p>
      ) : null}

      {published ? (
        <FormNotice>{t('admin.publishedNow')}</FormNotice>
      ) : rejected ? (
        <FormNotice>{t('admin.rejectedNow')}</FormNotice>
      ) : cleared ? (
        <div className="mt-4 space-y-3">
          <FormNotice>{t('admin.clearedNow')}</FormNotice>
          {type && can('content:publish') ? (
            <Button variant="primary" size="sm" onClick={publish} disabled={busy === 'publish'}>
              {busy === 'publish' ? t('auth.working') : t('admin.publish')}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field
            id={`ref-${licence.id}`}
            label={t('admin.permissionRef')}
            value={permissionRef}
            onChange={setPermissionRef}
            hint={t('admin.permissionRefHint')}
            required={false}
            dir="ltr"
          />
          <Field
            id={`url-${licence.id}`}
            label={t('admin.licenseUrl')}
            value={licenseUrl}
            onChange={setLicenseUrl}
            hint={t('admin.licenseUrlHint')}
            required={false}
            dir="ltr"
          />
          <div className="sm:col-span-2 flex flex-wrap items-end gap-2">
            {can('licence:verify') ? (
              <Button variant="primary" size="sm" onClick={clear} disabled={busy === 'clear'}>
                {busy === 'clear' ? t('auth.working') : t('admin.clear')}
              </Button>
            ) : null}
          </div>
          <div className="sm:col-span-2">
            <Field
              id={`reason-${licence.id}`}
              label={t('admin.reason')}
              value={reason}
              onChange={setReason}
              hint={t('admin.reasonHint')}
              required={false}
            />
            <div className="mt-2">
              {can('licence:verify') ? (
                <Button variant="secondary" size="sm" onClick={reject} disabled={busy === 'reject'}>
                  {busy === 'reject' ? t('auth.working') : t('admin.reject')}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <FormError>{error}</FormError>
    </li>
  );
}

/**
 * One evidence field for the whole selection, then a confirm step.
 *
 * The confirm step exists because clearing a licence is the decision that lets
 * content go public: it names the count and repeats the evidence before it runs.
 */
function BulkBar({ ids, onFinished, onCancel }) {
  const { t, lang } = useLocale();
  const [evidence, setEvidence] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const trimmed = evidence.trim();
    if (!trimmed) {
      setError(t('admin.bulkNeedsEvidence'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await api.updateLicencesBulk({
        ids,
        status: 'cleared',
        ...(looksLikeUrl(trimmed) ? { licenseUrl: trimmed } : { permissionRef: trimmed }),
      });
      setEvidence('');
      setConfirming(false);
      onFinished(result);
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-gold/50 bg-gold-soft p-4 shadow-lg">
      <p className="text-[0.82rem] font-medium text-ink">{t('admin.bulkSelected', { count: counted(ids.length, 'licences', lang) })}</p>

      {confirming ? (
        <div className="mt-3 space-y-3">
          <p className="text-[0.82rem] font-medium text-ink">{t('admin.bulkConfirmTitle', { count: counted(ids.length, 'licences', lang) })}</p>
          <p className="rounded-lg bg-surface px-3 py-2 text-[0.78rem] leading-relaxed text-ink-2">{t('admin.bulkConfirmBody')}</p>
          <p className="text-[0.78rem] text-ink" dir="ltr">{evidence.trim()}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={submit} disabled={busy}>
              {busy ? t('auth.working') : t('admin.bulkConfirm')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={busy}>
              {t('admin.bulkBack')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <Field
            id="bulk-evidence"
            label={t('admin.bulkEvidence')}
            value={evidence}
            onChange={setEvidence}
            hint={t('admin.bulkEvidenceHint')}
            required={false}
            dir="ltr"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => { setError(''); setConfirming(true); }}>
              {t('admin.bulkClear')}
            </Button>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              {t('admin.bulkCancel')}
            </Button>
          </div>
        </div>
      )}

      <FormError>{error}</FormError>
    </div>
  );
}

/** What the batch did and, item by item, what it refused to do. */
function BulkReport({ report, onDismiss }) {
  const { t } = useLocale();
  return (
    <div className="mt-4 rounded-xl border border-line bg-surface p-4 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.82rem] font-medium text-ink">{t('admin.bulkDone', { changed: report.changed })}</p>
        <button type="button" onClick={onDismiss} className="shrink-0 text-[0.75rem] text-ink-2 underline">
          {t('admin.bulkDismiss')}
        </button>
      </div>
      {report.skipped?.length ? (
        <>
          <p className="mt-3 text-[0.8rem] text-ink-2">{t('admin.bulkSkipped', { count: report.skipped.length })}</p>
          <ul className="mt-2 space-y-1">
            {report.skipped.map((item) => (
              <li key={item.id} className="text-[0.76rem] text-ink-2">
                <span className="text-ink-3" dir="ltr">#{String(item.id).slice(0, 12)}</span>
                {' — '}
                {t(`admin.skip.${item.reason}`, {
                  from: item.from ? t(`admin.status.${item.from}`) : '',
                  to: item.to ? t(`admin.status.${item.to}`) : '',
                })}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

export default function ReviewQueuePage() {
  const { t, lang } = useLocale();
  const { can } = useAuth();
  const [version, setVersion] = useState(0);
  const [page, setPage] = useState(1);
  const { data, loading, error } = useAsync(() => api.reviewQueue(page), [version, page]);
  const [selected, setSelected] = useState([]);
  const [report, setReport] = useState(null);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  // Only unverified rows can be cleared, so only those are offered.
  const selectableIds = useMemo(
    () => (data?.queue ?? []).filter((licence) => licence.status === 'unverified').map((licence) => licence.id),
    [data],
  );
  // A row that left the queue between renders drops out of the selection.
  const active = selected.filter((id) => selectableIds.includes(id));
  const allSelected = selectableIds.length > 0 && active.length === selectableIds.length;

  const toggle = (id) => setSelected((current) => (
    current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
  ));

  const finished = (result) => {
    setReport(result);
    setSelected([]);
    refresh();
  };

  if (loading) return <LoadingState rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={refresh} />;
  if (!data?.queue?.length) return <EmptyState title={t('admin.queueEmpty')} body={t('admin.queueEmptyBody')} />;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Pager page={data.page} pages={data.pages} total={data.total} unit="licences" onPage={setPage} />
        <div className="flex items-center gap-3">
          {can('licence:verify') && selectableIds.length > 0 ? (
            <label className="flex items-center gap-2 text-[0.78rem] text-ink-2">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => setSelected(allSelected ? [] : selectableIds)}
                aria-label={t('admin.selectAll')}
                className="size-4 accent-gold"
              />
              {t('admin.selectAll')}
            </label>
          ) : null}
          <Button variant="ghost" size="sm" onClick={refresh}>
            {t('admin.refresh')}
          </Button>
        </div>
      </div>

      {can('licence:verify') && selectableIds.length === 0 ? (
        <p className="mb-4 rounded-lg bg-surface-2 px-3 py-2 text-[0.76rem] text-ink-2">{t('admin.bulkOnlyUnverified')}</p>
      ) : null}

      {/* Sticky, because a reviewer selects rows far down a hundred-row queue and
          still needs the evidence field and the count in front of them. */}
      {report || active.length > 0 ? (
        <div className="fixed inset-x-0 bottom-4 z-30 px-4">
          <div className="mx-auto max-w-3xl">
            {report ? (
              <BulkReport report={report} onDismiss={() => setReport(null)} />
            ) : (
              <BulkBar ids={active} onFinished={finished} onCancel={() => setSelected([])} />
            )}
          </div>
        </div>
      ) : null}

      <ul className={`mt-4 grid gap-4 ${report || active.length > 0 ? 'pb-80' : ''}`}>
        {data.queue.map((licence) => (
          <LicenceRow
            key={licence.id}
            licence={licence}
            selectable={can('licence:verify') && licence.status === 'unverified'}
            selected={active.includes(licence.id)}
            onToggle={() => toggle(licence.id)}
          />
        ))}
      </ul>
    </div>
  );
}
