import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { api, isApiConfigured } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import { Card, Chip, Eyebrow } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';

const STATUS_TONE = {
  published: 'border-gold/50 bg-gold-soft text-gold',
  running: 'border-brand/40 bg-brand/5 text-brand',
  closed: 'border-line text-ink-2',
  results: 'border-gold/60 bg-gold-soft text-gold',
};

export const competitionDate = (value, lang) => new Date(value).toLocaleDateString(
  lang === 'ar' ? 'ar-EG' : 'en-GB',
  { day: 'numeric', month: 'short', year: 'numeric' },
);

export function StatusChip({ status }) {
  const { t } = useLocale();
  return (
    <Chip className={STATUS_TONE[status] ?? 'border-line text-ink-2'}>
      {t(`competitions.status.${status}`)}
    </Chip>
  );
}

export default function CompetitionsPage() {
  const { t, lang } = useLocale();
  const configured = isApiConfigured();
  const { data, loading, error } = useAsync(() => api.competitions(), []);

  if (!configured) {
    return (
      <div className="container-page py-16">
        <p className="mx-auto max-w-xl rounded-lg border border-line bg-surface px-4 py-6 text-center text-[0.9rem] text-ink-2">
          {t('auth.notConnected')}
        </p>
      </div>
    );
  }

  return (
    <div className="container-page py-12 md:py-16">
      <header className="max-w-2xl">
        <Eyebrow>{t('competitions.eyebrow')}</Eyebrow>
        <h1 className="mt-3 font-display text-3xl text-ink md:text-4xl">{t('competitions.title')}</h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">{t('competitions.lead')}</p>
      </header>

      <div className="mt-10">
        {loading ? <LoadingState rows={3} /> : null}
        {error ? <ErrorState message={error.message} /> : null}
        {!loading && !error && data?.competitions?.length === 0 ? (
          <EmptyState title={t('competitions.empty')} body={t('competitions.emptyBody')} />
        ) : null}
        {data?.competitions?.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {data.competitions.map((competition) => (
              <li key={competition.id}>
                <Card className="flex h-full flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-xl text-ink">
                      {lang === 'ar' ? competition.titleAr : competition.titleEn}
                    </h2>
                    <StatusChip status={competition.status} />
                  </div>
                  <p className="mt-2 text-[0.85rem] leading-relaxed text-ink-2">
                    {lang === 'ar' ? competition.descriptionAr : competition.descriptionEn}
                  </p>
                  <dl className="mt-4 grid grid-cols-2 gap-2 text-[0.78rem] text-ink-3">
                    <div>
                      <dt className="text-ink-3">{t('competitions.startsAt')}</dt>
                      <dd className="mt-0.5 text-ink-2">{competitionDate(competition.startsAt, lang)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-3">{t('competitions.endsAt')}</dt>
                      <dd className="mt-0.5 text-ink-2">{competitionDate(competition.endsAt, lang)}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-[0.78rem] text-ink-3">
                    {(competition._count?.registrations ?? 0) > 0
                      ? t('competitions.participants', { count: counted(competition._count.registrations, 'participants', lang) })
                      : t('competitions.noParticipants')}
                  </p>
                  <Link
                    to={`/competitions/${competition.slug}`}
                    className="mt-4 inline-flex text-[0.85rem] font-medium text-gold hover:underline"
                  >
                    {t('competitions.open')}
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
