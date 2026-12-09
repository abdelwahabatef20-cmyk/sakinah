import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { Button } from '@/components/ui/Button';
import { Card, Eyebrow } from '@/components/ui/Card';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { competitionDate, StatusChip } from '@/pages/CompetitionsPage';
import { errorMessage } from '@/lib/errorMessage';

const ENTRY_TONE = {
  pending: 'border-gold/50 bg-gold-soft text-gold',
  approved: 'border-brand/40 bg-brand/5 text-brand',
  rejected: 'border-danger/40 bg-danger/5 text-danger',
};

function EntryList({ submissions }) {
  const { t, lang } = useLocale();
  if (!submissions?.length) return <p className="text-[0.85rem] text-ink-3">{t('competitions.noEntries')}</p>;
  return (
    <ul className="grid gap-2">
      {submissions.map((entry) => (
        <li key={entry.id} className="rounded-lg border border-line bg-surface-2 px-3 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.85rem] text-ink">
              {counted(entry.amount, entry.unit, lang)}
            </span>
            <span className={`rounded-full border px-2 py-0.5 text-[0.7rem] ${ENTRY_TONE[entry.status] ?? 'border-line text-ink-2'}`}>
              {t(`competitions.entryStatus.${entry.status}`)}
            </span>
          </div>
          {entry.note ? <p className="mt-1.5 text-[0.78rem] text-ink-2">{entry.note}</p> : null}
          {entry.reviewReason ? (
            <p className="mt-1.5 text-[0.76rem] text-ink-3">{t('competitions.entryReason', { reason: entry.reviewReason })}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export default function CompetitionPage() {
  const { slug } = useParams();
  const { t, lang } = useLocale();
  const { user } = useAuth();
  const [version, setVersion] = useState(0);
  const competition = useAsync(() => api.competition(slug), [slug, version]);
  const board = useAsync(() => api.leaderboard(slug), [slug, version]);
  const mine = useAsync(() => (user ? api.competitionMe(slug) : Promise.resolve(null)), [slug, version, user?.id]);

  const [amount, setAmount] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  if (competition.loading) return <div className="container-page py-16"><LoadingState rows={4} /></div>;
  if (competition.error) {
    return (
      <div className="container-page py-16">
        <ErrorState message={competition.error.message} onRetry={refresh} />
      </div>
    );
  }

  const row = competition.data;
  const registration = mine.data?.registration ?? null;
  const submissions = registration?.submissions ?? [];
  const hasPending = submissions.some((entry) => entry.status === 'pending');
  const open = ['published', 'running'].includes(row.status);
  const results = board.data?.results ?? [];
  const rules = lang === 'ar' ? row.rulesAr : row.rulesEn;

  const register = async () => {
    setBusy('register');
    setError('');
    setNotice('');
    try {
      await api.registerForCompetition(slug);
      setNotice(t('competitions.registeredNow'));
      refresh();
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy('');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isInteger(value) || value <= 0) {
      setError(t('competitions.amountRule'));
      return;
    }
    setBusy('submit');
    setError('');
    setNotice('');
    try {
      await api.submitEntry(slug, {
        amount: value,
        unit: row.unit,
        ...(evidenceUrl.trim() ? { evidenceUrl: evidenceUrl.trim() } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setAmount('');
      setEvidenceUrl('');
      setNote('');
      setNotice(t('competitions.submittedNow'));
      refresh();
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="container-page py-12 md:py-16">
      <Link to="/competitions" className="text-[0.82rem] text-ink-3 hover:text-ink">
        {t('competitions.backToList')}
      </Link>

      <header className="mt-4 max-w-3xl">
        <Eyebrow>{t('competitions.eyebrow')}</Eyebrow>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl text-ink md:text-4xl">
            {lang === 'ar' ? row.titleAr : row.titleEn}
          </h1>
          <StatusChip status={row.status} />
        </div>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">
          {lang === 'ar' ? row.descriptionAr : row.descriptionEn}
        </p>
        <p className="mt-3 text-[0.8rem] text-ink-3">
          {t('competitions.window', {
            from: competitionDate(row.startsAt, lang),
            to: competitionDate(row.endsAt, lang),
          })}
          {' · '}
          {(row._count?.registrations ?? 0) > 0
            ? t('competitions.participants', { count: counted(row._count.registrations, 'participants', lang) })
            : t('competitions.noParticipants')}
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="space-y-6">
          {rules ? (
            <Card className="p-5">
              <h2 className="font-display text-lg text-ink">{t('competitions.rules')}</h2>
              <p className="mt-2 whitespace-pre-line text-[0.88rem] leading-relaxed text-ink-2">{rules}</p>
            </Card>
          ) : null}

          {!user ? (
            <Card className="p-5">
              <p className="text-[0.9rem] text-ink-2">{t('competitions.needSignIn')}</p>
              <Link to={`/signin?next=/competitions/${slug}`} className="mt-3 inline-block">
                <Button variant="primary" size="sm">{t('auth.signIn')}</Button>
              </Link>
            </Card>
          ) : null}

          {user && open && !registration ? (
            <Card className="p-5">
              <p className="text-[0.9rem] text-ink-2">{t('competitions.joinLead')}</p>
              <Button variant="primary" size="sm" className="mt-3" onClick={register} disabled={busy === 'register'}>
                {busy === 'register' ? t('auth.working') : t('competitions.register')}
              </Button>
            </Card>
          ) : null}

          {user && registration && row.status === 'running' ? (
            <Card className="p-5">
              <h2 className="font-display text-lg text-ink">{t('competitions.submitTitle')}</h2>
              <p className="mt-2 text-[0.85rem] leading-relaxed text-ink-2">{t('competitions.submitLead')}</p>
              {hasPending ? (
                <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-[0.82rem] text-ink-2">{t('competitions.pendingReview')}</p>
              ) : (
                <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2" noValidate>
                  <Field
                    id="amount"
                    label={t('competitions.amount')}
                    value={amount}
                    onChange={setAmount}
                    inputMode="numeric"
                    dir="ltr"
                    required={false}
                  />
                  <div>
                    <span className="mb-1.5 block text-[0.8rem] font-medium text-ink-2">{t('competitions.unitLabel')}</span>
                    <p className="flex h-11 items-center rounded-lg border border-line bg-surface-2 px-3 text-[0.95rem] text-ink">
                      {t(`competitions.unit.${row.unit}`)}
                    </p>
                  </div>
                  <Field
                    id="evidence"
                    label={t('competitions.evidence')}
                    value={evidenceUrl}
                    onChange={setEvidenceUrl}
                    hint={t('competitions.evidenceHint')}
                    required={false}
                    dir="ltr"
                  />
                  <Field
                    id="note"
                    label={t('competitions.note')}
                    value={note}
                    onChange={setNote}
                    required={false}
                  />
                  <div className="sm:col-span-2">
                    <Button type="submit" variant="primary" size="sm" className="mt-2" disabled={busy === 'submit'}>
                      {busy === 'submit' ? t('auth.working') : t('competitions.submit')}
                    </Button>
                  </div>
                </form>
              )}
              <div className="mt-3">
                <FormError>{error}</FormError>
                <FormNotice>{notice}</FormNotice>
              </div>
            </Card>
          ) : null}

          {user && registration ? (
            <Card className="p-5">
              <h2 className="font-display text-lg text-ink">{t('competitions.myEntries')}</h2>
              <div className="mt-3">
                <EntryList submissions={submissions} />
              </div>
            </Card>
          ) : null}

          {user && registration && row.status === 'closed' ? (
            <Card className="p-5">
              <p className="text-[0.88rem] text-ink-2">{t('competitions.closedNotice')}</p>
            </Card>
          ) : null}
        </div>

        <aside>
          <Card className="p-5">
            <h2 className="font-display text-lg text-ink">{t('competitions.leaderboard')}</h2>
            {results.length === 0 ? (
              <div className="mt-3">
                <EmptyState title={t('competitions.resultsPending')} body={t('competitions.resultsPendingBody')} />
              </div>
            ) : (
              <table className="mt-3 w-full border-collapse text-[0.85rem]">
                <thead>
                  <tr className="text-ink-3">
                    <th className="py-1.5 text-start font-medium">{t('competitions.rank')}</th>
                    <th className="py-1.5 text-start font-medium">{t('competitions.name')}</th>
                    <th className="py-1.5 text-end font-medium">{t('competitions.units')}</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result) => (
                    <tr key={result.id} className="border-t border-line">
                      <td className="py-2 text-ink-2">{formatNumber(result.rank, lang)}</td>
                      <td className="py-2 text-ink">{result.user?.fullName ?? '—'}</td>
                      <td className="py-2 text-end text-ink-2">
                        {counted(result.approvedUnits, row.unit, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
