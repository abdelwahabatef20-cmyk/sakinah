import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { StatusChip } from '@/pages/CompetitionsPage';

const ENTRY_TONE = {
  pending: 'border-gold/50 bg-gold-soft text-gold',
  approved: 'border-brand/40 bg-brand/5 text-brand',
  rejected: 'border-danger/40 bg-danger/5 text-danger',
};

function Submission({ submission, onJudged }) {
  const { t, lang } = useLocale();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');

  const judge = async (decision) => {
    if (decision === 'rejected' && !reason.trim()) {
      setProblem(t('admin.compNeedsReason'));
      return;
    }
    setBusy(decision);
    setProblem('');
    try {
      await api.reviewSubmission(submission.id, {
        decision,
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      onJudged();
    } catch (failure) {
      setProblem(failure.status === 0 ? t('auth.offline') : failure.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <li className="rounded-lg border border-line bg-surface-2 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[0.88rem] font-medium text-ink">
          {counted(submission.amount, submission.unit, lang)}
        </span>
        <span className={`rounded-full border px-2 py-0.5 text-[0.7rem] ${ENTRY_TONE[submission.status] ?? 'border-line text-ink-2'}`}>
          {t(`competitions.entryStatus.${submission.status}`)}
        </span>
      </div>
      {submission.note ? <p className="mt-1.5 text-[0.8rem] text-ink-2">{submission.note}</p> : null}
      {submission.evidenceUrl ? (
        <a href={submission.evidenceUrl} target="_blank" rel="noreferrer" className="mt-1.5 block truncate text-[0.75rem] text-gold hover:underline" dir="ltr">
          {submission.evidenceUrl}
        </a>
      ) : null}
      {submission.reviewReason ? (
        <p className="mt-1.5 text-[0.76rem] text-ink-3">{t('competitions.entryReason', { reason: submission.reviewReason })}</p>
      ) : null}

      {submission.status === 'pending' ? (
        <div className="mt-3 space-y-2">
          <Field
            id={`reason-${submission.id}`}
            label={t('admin.compReason')}
            value={reason}
            onChange={setReason}
            hint={t('admin.compReasonHint')}
            required={false}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={() => judge('approved')} disabled={busy === 'approved'}>
              {busy === 'approved' ? t('auth.working') : t('admin.compApprove')}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => judge('rejected')} disabled={busy === 'rejected'}>
              {busy === 'rejected' ? t('auth.working') : t('admin.compReject')}
            </Button>
          </div>
          <FormError>{problem}</FormError>
        </div>
      ) : null}
    </li>
  );
}

export default function CompetitionEntriesPage() {
  const { id } = useParams();
  const { t, lang } = useLocale();
  const [version, setVersion] = useState(0);
  const { data, loading, error } = useAsync(() => api.competitionEntries(id), [id, version]);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  const finalise = async () => {
    setBusy('finalise');
    setProblem('');
    setNotice('');
    try {
      const result = await api.finaliseCompetition(id);
      setNotice(t('admin.compFinalised', { count: formatNumber(result.ranked, lang) }));
      refresh();
    } catch (failure) {
      setProblem(failure.status === 0 ? t('auth.offline') : failure.message);
    } finally {
      setBusy('');
    }
  };

  if (loading) return <LoadingState rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={refresh} />;

  const competition = data.competition;

  return (
    <div>
      <Link to="/admin/competitions" className="text-[0.82rem] text-ink-3 hover:text-ink">
        {t('admin.compBack')}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h2 className="font-display text-xl text-ink">{lang === 'ar' ? competition.titleAr : competition.titleEn}</h2>
        <StatusChip status={competition.status} />
      </div>
      <p className="mt-2 text-[0.82rem] text-ink-2">
        {t('admin.compEntriesSummary', {
          entries: formatNumber(data.count, lang),
          pending: formatNumber(data.pending, lang),
        })}
      </p>

      {competition.status === 'closed' ? (
        <div className="mt-4">
          <Button variant="primary" size="sm" onClick={finalise} disabled={busy === 'finalise'}>
            {busy === 'finalise' ? t('auth.working') : t('admin.compFinalise')}
          </Button>
          <FormNotice>{notice}</FormNotice>
          <FormError>{problem}</FormError>
        </div>
      ) : null}

      <div className="mt-6">
        {data.entries.length === 0 ? (
          <EmptyState title={t('admin.compNoEntries')} body={t('admin.compNoEntriesBody')} />
        ) : (
          <ul className="grid gap-4">
            {data.entries.map((entry) => (
              <li key={entry.id}>
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <p className="text-[0.9rem] font-medium text-ink">{entry.user.fullName}</p>
                    <p className="text-[0.75rem] text-ink-3" dir="ltr">{entry.user.email}</p>
                  </div>
                  <ul className="mt-3 grid gap-2">
                    {entry.submissions.map((submission) => (
                      <Submission key={submission.id} submission={submission} onJudged={refresh} />
                    ))}
                  </ul>
                  {entry.submissions.length === 0 ? (
                    <p className="mt-2 text-[0.8rem] text-ink-3">{t('admin.compNoSubmissions')}</p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
