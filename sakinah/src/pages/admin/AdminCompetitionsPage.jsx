import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { formatNumber } from '@/lib/format';
import { competitionDate, StatusChip } from '@/pages/CompetitionsPage';

const TYPES = ['recitation', 'memorisation', 'reading', 'tafsir'];
const UNITS = ['pages', 'juz', 'score'];
const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

const NEXT_STEPS = {
  draft: [{ status: 'published', key: 'admin.compPublish', variant: 'primary' }],
  published: [
    { status: 'running', key: 'admin.compStart', variant: 'primary' },
    { status: 'closed', key: 'admin.compClose', variant: 'secondary' },
    { status: 'draft', key: 'admin.compBackToDraft', variant: 'ghost' },
  ],
  running: [{ status: 'closed', key: 'admin.compClose', variant: 'secondary' }],
  closed: [],
  results: [],
};

export default function AdminCompetitionsPage() {
  const { t, lang } = useLocale();
  const [version, setVersion] = useState(0);
  const { data, loading, error } = useAsync(() => api.adminCompetitions(), [version]);
  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  const [form, setForm] = useState({
    titleAr: '', titleEn: '', slug: '', type: 'reading', unit: 'pages',
    descriptionAr: '', descriptionEn: '', rulesAr: '', rulesEn: '', startsAt: '', endsAt: '',
  });
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');

  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

  const create = async (event) => {
    event.preventDefault();
    const slug = form.slug.trim() || slugify(form.titleEn);
    if (!form.titleAr.trim() || !form.titleEn.trim()) { setProblem(t('admin.compNeedsTitles')); return; }
    if (!slug) { setProblem(t('admin.compNeedsSlug')); return; }
    if (!form.startsAt || !form.endsAt) { setProblem(t('admin.compNeedsDates')); return; }
    setBusy('create');
    setProblem('');
    setNotice('');
    try {
      await api.createCompetition({
        slug,
        titleAr: form.titleAr.trim(),
        titleEn: form.titleEn.trim(),
        type: form.type,
        unit: form.unit,
        ...(form.descriptionAr.trim() ? { descriptionAr: form.descriptionAr.trim() } : {}),
        ...(form.descriptionEn.trim() ? { descriptionEn: form.descriptionEn.trim() } : {}),
        ...(form.rulesAr.trim() ? { rulesAr: form.rulesAr.trim() } : {}),
        ...(form.rulesEn.trim() ? { rulesEn: form.rulesEn.trim() } : {}),
        startsAt: `${form.startsAt}T00:00:00.000Z`,
        endsAt: `${form.endsAt}T23:59:59.000Z`,
      });
      setForm({ titleAr: '', titleEn: '', slug: '', type: 'reading', unit: 'pages', descriptionAr: '', descriptionEn: '', rulesAr: '', rulesEn: '', startsAt: '', endsAt: '' });
      setNotice(t('admin.compCreated'));
      refresh();
    } catch (failure) {
      setProblem(failure.status === 0 ? t('auth.offline') : failure.message);
    } finally {
      setBusy('');
    }
  };

  const move = async (competition, status) => {
    setBusy(`${competition.id}:${status}`);
    setProblem('');
    setNotice('');
    try {
      await api.updateCompetition(competition.id, { status });
      refresh();
    } catch (failure) {
      setProblem(failure.status === 0 ? t('auth.offline') : failure.message);
    } finally {
      setBusy('');
    }
  };

  const finalise = async (competition) => {
    setBusy(`${competition.id}:finalise`);
    setProblem('');
    setNotice('');
    try {
      const result = await api.finaliseCompetition(competition.id);
      setNotice(t('admin.compFinalised', { count: formatNumber(result.ranked, lang) }));
      refresh();
    } catch (failure) {
      setProblem(failure.status === 0 ? t('auth.offline') : failure.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-8">
      <section>
        <h2 className="font-display text-xl text-ink">{t('admin.compNewTitle')}</h2>
        <p className="mt-2 text-[0.85rem] text-ink-2">{t('admin.compNewLead')}</p>
        <form onSubmit={create} className="mt-4 grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2" noValidate>
          <Field id="comp-title-ar" label={t('admin.compTitleAr')} value={form.titleAr} onChange={set('titleAr')} />
          <Field id="comp-title-en" label={t('admin.compTitleEn')} value={form.titleEn} onChange={set('titleEn')} dir="ltr" />
          <Field id="comp-slug" label={t('admin.compSlug')} value={form.slug} onChange={set('slug')} hint={t('admin.compSlugHint')} required={false} dir="ltr" />
          <div>
            <label htmlFor="comp-type" className="mb-1.5 block text-[0.8rem] font-medium text-ink-2">{t('admin.compType')}</label>
            <select
              id="comp-type"
              value={form.type}
              onChange={(event) => set('type')(event.target.value)}
              className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-[0.95rem] text-ink outline-none focus:border-gold"
            >
              {TYPES.map((value) => <option key={value} value={value}>{t(`admin.compType.${value}`)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="comp-unit" className="mb-1.5 block text-[0.8rem] font-medium text-ink-2">{t('admin.compUnit')}</label>
            <select
              id="comp-unit"
              value={form.unit}
              onChange={(event) => set('unit')(event.target.value)}
              className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-[0.95rem] text-ink outline-none focus:border-gold"
            >
              {UNITS.map((value) => <option key={value} value={value}>{t(`competitions.unit.${value}`)}</option>)}
            </select>
            <p className="mt-1.5 text-[0.75rem] text-ink-3">{t('admin.compUnitHint')}</p>
          </div>
          <Field id="comp-starts" label={t('admin.compStarts')} type="date" value={form.startsAt} onChange={set('startsAt')} dir="ltr" required={false} />
          <Field id="comp-ends" label={t('admin.compEnds')} type="date" value={form.endsAt} onChange={set('endsAt')} dir="ltr" required={false} />
          <Field id="comp-rules-ar" label={t('admin.compRulesAr')} value={form.rulesAr} onChange={set('rulesAr')} required={false} />
          <Field id="comp-rules-en" label={t('admin.compRulesEn')} value={form.rulesEn} onChange={set('rulesEn')} required={false} dir="ltr" />
          <div className="sm:col-span-2">
            <FormError>{problem}</FormError>
            <FormNotice>{notice}</FormNotice>
            <Button type="submit" variant="primary" size="sm" className="mt-2" disabled={busy === 'create'}>
              {busy === 'create' ? t('auth.working') : t('admin.compCreate')}
            </Button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="font-display text-xl text-ink">{t('admin.compListTitle')}</h2>
        <div className="mt-4">
          {loading ? <LoadingState rows={3} /> : null}
          {error ? <ErrorState message={error.message} onRetry={refresh} /> : null}
          {!loading && !error && data?.competitions?.length === 0 ? (
            <EmptyState title={t('admin.compEmpty')} body={t('admin.compEmptyBody')} />
          ) : null}
          {data?.competitions?.length ? (
            <ul className="grid gap-4">
              {data.competitions.map((competition) => (
                <li key={competition.id}>
                  <Card className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-lg text-ink">
                          {lang === 'ar' ? competition.titleAr : competition.titleEn}
                        </p>
                        <p className="mt-1 text-[0.76rem] text-ink-3" dir="ltr">{competition.slug}</p>
                        <p className="mt-1 text-[0.78rem] text-ink-2">
                          {competitionDate(competition.startsAt, lang)} — {competitionDate(competition.endsAt, lang)}
                          {' · '}
                          {t('admin.compEntryCount', {
                            registered: formatNumber(competition._count?.registrations ?? 0, lang),
                            ranked: formatNumber(competition._count?.results ?? 0, lang),
                          })}
                        </p>
                      </div>
                      <StatusChip status={competition.status} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {(NEXT_STEPS[competition.status] ?? []).map((step) => (
                        <Button
                          key={step.status}
                          variant={step.variant}
                          size="sm"
                          onClick={() => move(competition, step.status)}
                          disabled={busy === `${competition.id}:${step.status}`}
                        >
                          {busy === `${competition.id}:${step.status}` ? t('auth.working') : t(step.key)}
                        </Button>
                      ))}
                      {competition.status === 'closed' ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => finalise(competition)}
                          disabled={busy === `${competition.id}:finalise`}
                        >
                          {busy === `${competition.id}:finalise` ? t('auth.working') : t('admin.compFinalise')}
                        </Button>
                      ) : null}
                      <Link
                        to={`/admin/competitions/${competition.id}`}
                        className="ms-auto text-[0.82rem] font-medium text-gold hover:underline"
                      >
                        {t('admin.compReviewEntries')}
                      </Link>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </div>
  );
}
