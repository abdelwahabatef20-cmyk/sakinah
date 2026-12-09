import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { api, isApiConfigured } from '@/lib/api';
import { errorMessage } from '@/lib/errorMessage';
import { formatNumber } from '@/lib/format';
import { useAsync } from '@/hooks/useAsync';
import { Button } from '@/components/ui/Button';
import { Eyebrow } from '@/components/ui/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { SearchIcon } from '@/components/icons';

/**
 * One search box over everything a reader can actually read (FR-12).
 *
 * The server decides what is searchable: a result only comes back for a row
 * that is published and whose licence is cleared, so this screen can never show
 * text the readers themselves withhold. Each group also says whether its
 * collection is published at all, because "your words are not in it" and "this
 * section is not published yet" are different answers and a reader must be able
 * to tell them apart.
 *
 * The query lives in the address bar (`/search?q=...`), so a result page can be
 * linked, reloaded and reached with the back button.
 */
export default function SearchPage() {
  const { t, lang } = useLocale();
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const [draft, setDraft] = useState(query);

  useEffect(() => {
    setDraft(query);
  }, [query]);

  const configured = isApiConfigured();
  const state = useAsync(
    () => (query.length >= 2 && configured ? api.search(query) : Promise.resolve(null)),
    [query, configured],
  );

  const submit = (event) => {
    event.preventDefault();
    const next = draft.trim();
    setParams(next ? { q: next } : {}, { replace: false });
  };

  const groups = state.data?.groups ?? [];
  const total = state.data?.total ?? 0;

  return (
    <div className="container-page py-10 md:py-14">
      <header className="mx-auto max-w-3xl">
        <Eyebrow>{t('search.eyebrow')}</Eyebrow>
        <h1 className="mt-3 font-display text-3xl text-ink md:text-4xl">{t('search.title')}</h1>
        <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-2">{t('search.intro')}</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-2 sm:flex-row" role="search">
          <label htmlFor="search-q" className="sr-only">{t('search.placeholder')}</label>
          <div className="relative flex-1">
            <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-ink-3">
              <SearchIcon size={17} />
            </span>
            <input
              id="search-q"
              name="q"
              type="search"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t('search.placeholder')}
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-line bg-surface ps-10 pe-3 text-[0.95rem] text-ink placeholder:text-ink-3 focus:border-gold focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md">{t('search.submit')}</Button>
        </form>

        {/* Said before a reader types, not in a tooltip: the search matches all
            of the words, so a two-word query that finds nothing is not broken. */}
        <p className="mt-3 text-[0.8rem] leading-relaxed text-ink-3">{t('search.allWords')}</p>
      </header>

      <div className="mx-auto mt-8 max-w-3xl">
        {!configured ? (
          <p className="rounded-lg border border-line bg-surface px-4 py-6 text-center text-[0.9rem] text-ink-2">
            {t('auth.notConnected')}
          </p>
        ) : query.length > 0 && query.length < 2 ? (
          <p className="rounded-lg border border-line bg-surface px-4 py-6 text-center text-[0.9rem] text-ink-2">
            {t('search.tooShort')}
          </p>
        ) : state.loading ? (
          <LoadingState rows={3} />
        ) : state.error ? (
          <ErrorState message={errorMessage(state.error, t)} onRetry={() => setParams({ q: query })} />
        ) : !state.data ? (
          <EmptyState title={t('search.startTitle')} body={t('search.startBody')} />
        ) : (
          <>
            <p className="text-[0.85rem] text-ink-2">
              {total > 0
                ? t('search.resultCount', { count: formatNumber(total, lang) })
                : t('search.noneTitle', { query })}
            </p>
            {total === 0 ? (
              <p className="mt-2 text-[0.82rem] leading-relaxed text-ink-3">{t('search.noneBody')}</p>
            ) : null}

            <div className="mt-6 space-y-8">
              {groups.map((group) => {
                const label = t(`search.group.${group.key}`);
                return (
                  <section key={group.key} aria-label={label}>
                    <div className="flex flex-wrap items-center gap-2 border-b border-line pb-2">
                      <h2 className="font-display text-lg text-ink">{label}</h2>
                      {group.available ? (
                        <span className="text-[0.72rem] text-ink-3">
                          {t('search.groupCount', { count: formatNumber(group.results.length, lang) })}
                        </span>
                      ) : (
                        <span className="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[0.68rem] text-ink-3">
                          {t('search.chipNotPublished')}
                        </span>
                      )}
                    </div>

                    {!group.available ? (
                      <p className="mt-3 text-[0.82rem] leading-relaxed text-ink-3">
                        {t('search.notPublished', { group: label })}
                      </p>
                    ) : group.results.length === 0 ? (
                      <p className="mt-3 text-[0.82rem] text-ink-3">{t('search.noMatch', { group: label })}</p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {group.results.map((row) => (
                          <li key={`${group.key}-${row.id}`} className="rounded-xl border border-line bg-surface p-4">
                            <p className="text-[0.78rem] font-medium text-gold">
                              {lang === 'ar' ? row.title : row.titleEn}
                            </p>
                            <p className="mt-1.5 quran text-[1.05rem] leading-loose text-ink">{row.text}</p>
                            <Link to={row.link} className="mt-2 inline-block text-[0.78rem] text-ink-2 hover:text-gold">
                              {t('search.open')}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
