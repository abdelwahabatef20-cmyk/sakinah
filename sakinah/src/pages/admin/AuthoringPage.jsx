import { useCallback, useEffect, useMemo, useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errorMessage';
import { formatDate, formatNumber } from '@/lib/format';
import { useAsync } from '@/hooks/useAsync';
import { Button } from '@/components/ui/Button';
import { Field, FormError, FormNotice, Select, TextArea } from '@/components/ui/Field';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { Pager } from '@/components/ui/Pager';

const TYPES = ['hadith', 'tafsir', 'zikr'];

/**
 * The fields an author types for each type.
 *
 * `createOnly` marks the fields that place the row (a book and a number, or a
 * book and an ayah). Those cannot be moved after the row exists, so the edit
 * form shows them as facts rather than as inputs that would silently do
 * nothing.
 */
const FORMS = {
  hadith: {
    parent: {
      key: 'bookId',
      optionSet: 'hadithBooks',
      labelKey: 'admin.authoring.f.hadithBook',
      optionLabel: (book, lang) =>
        `${lang === 'ar' ? book.collection.nameAr : book.collection.nameEn} — ${lang === 'ar' ? book.nameAr : book.nameEn}`,
    },
    fields: [
      { key: 'numberInBook', kind: 'number', createOnly: true, labelKey: 'admin.authoring.f.numberInBook' },
      { key: 'textAr', kind: 'textarea', dir: 'rtl', rows: 5, labelKey: 'admin.authoring.f.textAr', hintKey: 'admin.authoring.h.textAr' },
      { key: 'textEn', kind: 'textarea', dir: 'ltr', rows: 3, optional: true, labelKey: 'admin.authoring.f.textEn' },
      { key: 'narrator', kind: 'text', optional: true, labelKey: 'admin.authoring.f.narrator' },
      { key: 'grade', kind: 'text', optional: true, labelKey: 'admin.authoring.f.grade' },
      { key: 'gradeBy', kind: 'text', optional: true, labelKey: 'admin.authoring.f.gradeBy' },
      { key: 'reference', kind: 'text', optional: true, labelKey: 'admin.authoring.f.reference' },
    ],
    positionKey: 'admin.authoring.position.hadith',
  },
  tafsir: {
    parent: {
      key: 'bookId',
      optionSet: 'tafsirBooks',
      labelKey: 'admin.authoring.f.tafsirBook',
      optionLabel: (book, lang) => (lang === 'ar' ? book.nameAr : book.nameEn),
    },
    fields: [
      { key: 'ayahId', kind: 'number', createOnly: true, labelKey: 'admin.authoring.f.ayahId', hintKey: 'admin.authoring.h.ayahId' },
      { key: 'text', kind: 'textarea', dir: 'rtl', rows: 6, labelKey: 'admin.authoring.f.tafsirText' },
      { key: 'sourceRef', kind: 'text', optional: true, labelKey: 'admin.authoring.f.sourceRef' },
    ],
    positionKey: 'admin.authoring.position.ayah',
  },
  zikr: {
    parent: {
      key: 'categoryId',
      optionSet: 'zikrCategories',
      labelKey: 'admin.authoring.f.azkarCategory',
      optionLabel: (category, lang) => (lang === 'ar' ? category.nameAr : category.nameEn),
    },
    fields: [
      { key: 'textAr', kind: 'textarea', dir: 'rtl', rows: 5, labelKey: 'admin.authoring.f.zikrText' },
      { key: 'translationEn', kind: 'textarea', dir: 'ltr', rows: 4, optional: true, labelKey: 'admin.authoring.f.translationEn' },
      { key: 'repeatCount', kind: 'number', optional: true, labelKey: 'admin.authoring.f.repeatCount', hintKey: 'admin.authoring.h.repeatCount' },
      { key: 'source', kind: 'text', optional: true, labelKey: 'admin.authoring.f.sourceRef' },
      { key: 'virtue', kind: 'textarea', dir: 'rtl', rows: 3, optional: true, labelKey: 'admin.authoring.f.virtue' },
    ],
    positionKey: null,
  },
};

const REVIEW_TONE = {
  draft: 'border-line-strong text-ink-2',
  pending_review: 'border-gold/50 bg-gold-soft text-gold',
  published: 'border-brand/40 bg-brand/5 text-brand',
};

const LICENCE_TONE = {
  cleared: 'border-brand/40 bg-brand/5 text-brand',
  unverified: 'border-gold/40 bg-gold-soft text-gold',
  rejected: 'border-danger/40 bg-danger/5 text-danger',
};

const Badge = ({ tone, children }) => (
  <span className={`rounded-full border px-2.5 py-1 text-[0.68rem] font-medium ${tone}`}>{children}</span>
);

/**
 * Create and edit one row.
 *
 * On create the author also names where the text came from, because that is
 * what the licence row is built from: a row typed here faces the same gate as
 * an imported one, and cannot be published until a reviewer has cleared it.
 */
function AuthoringForm({ type, config, options, row, onSaved, onCancel }) {
  const { t, lang } = useLocale();
  const editing = Boolean(row);

  const initialParent = useMemo(() => options[config.parent.optionSet]?.[0]?.id ?? '', [options, config]);

  const emptyValues = useCallback(() => {
    const start = {};
    for (const field of config.fields) {
      if (editing && field.createOnly) continue;
      const existing = row?.fields?.[field.key];
      start[field.key] = existing === null || existing === undefined ? '' : String(existing);
    }
    if (!editing) start[config.parent.key] = initialParent;
    return start;
  }, [config, editing, initialParent, row]);

  const [values, setValues] = useState(emptyValues);
  const [source, setSource] = useState({ sourceName: '', sourceUrl: '', termsNote: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const set = (key) => (value) => setValues((current) => ({ ...current, [key]: value }));
  const setSourceField = (key) => (value) => setSource((current) => ({ ...current, [key]: value }));

  const parentOptions = options[config.parent.optionSet] ?? [];

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    const body = {};
    for (const field of config.fields) {
      if (editing && field.createOnly) continue;
      const raw = (values[field.key] ?? '').trim();
      if (!raw) {
        if (!field.optional) {
          setError(t('admin.authoring.required'));
          return;
        }
        if (editing) body[field.key] = null;
        continue;
      }
      if (field.kind === 'number') {
        const number = Number(raw);
        if (!Number.isInteger(number) || number < 1) {
          setError(t('admin.authoring.badNumber'));
          return;
        }
        body[field.key] = number;
      } else {
        body[field.key] = raw;
      }
    }

    if (!editing) {
      body[config.parent.key] = values[config.parent.key];
      if (!body[config.parent.key]) {
        setError(t('admin.authoring.required'));
        return;
      }
      if (source.sourceName.trim().length < 3) {
        setError(t('admin.authoring.requiredSource'));
        return;
      }
      body.sourceName = source.sourceName.trim();
      if (source.sourceUrl.trim()) body.sourceUrl = source.sourceUrl.trim();
      if (source.termsNote.trim()) body.termsNote = source.termsNote.trim();
    }

    setBusy(true);
    try {
      if (editing) {
        await api.updateAuthored(type, row.id, body);
        setNotice(t('admin.authoring.savedEdit'));
      } else {
        await api.createAuthored(type, body);
        setNotice(t('admin.authoring.savedDraft'));
        setValues(emptyValues());
        setSource({ sourceName: '', sourceUrl: '', termsNote: '' });
      }
      onSaved();
    } catch (problem) {
      // The two answers an author meets most: the row is already there, and the
      // source name is refused. Both are worth saying in the reader's language.
      const message =
        problem?.code === 'conflict' ? t('admin.authoring.duplicate') : errorMessage(problem, t);
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-display text-lg text-ink">
          {editing ? t('admin.authoring.editTitle') : t('admin.authoring.newTitle', { type: t(`admin.authoring.type.${type}`) })}
        </h2>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {t('admin.authoring.cancel')}
        </Button>
      </div>

      {editing ? (
        <p className="mt-2 text-[0.8rem] text-ink-2">
          {row.parent?.[lang] ?? '—'}
          {row.position && config.positionKey
            ? ` · ${t(config.positionKey, { n: formatNumber(row.position, lang) })}`
            : null}
        </p>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {!editing ? (
          <div className={type === 'zikr' ? 'sm:col-span-2' : ''}>
            <Select
              id={`${type}-parent`}
              label={t(config.parent.labelKey)}
              value={values[config.parent.key] ?? ''}
              onChange={set(config.parent.key)}
            >
              {parentOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {config.parent.optionLabel(option, lang)}
                </option>
              ))}
            </Select>
          </div>
        ) : null}

        {config.fields.map((field) => {
          if (editing && field.createOnly) return null;
          const id = `${type}-${field.key}`;
          const label = t(field.labelKey);
          const hint = field.hintKey ? t(field.hintKey) : undefined;
          if (field.kind === 'textarea') {
            return (
              <div key={field.key} className="sm:col-span-2">
                <TextArea
                  id={id}
                  label={label}
                  hint={hint}
                  dir={field.dir}
                  rows={field.rows}
                  required={!field.optional}
                  value={values[field.key] ?? ''}
                  onChange={set(field.key)}
                />
              </div>
            );
          }
          return (
            <div key={field.key}>
              <Field
                id={id}
                type={field.kind === 'number' ? 'number' : 'text'}
                label={label}
                hint={hint}
                dir={field.dir}
                inputMode={field.kind === 'number' ? 'numeric' : undefined}
                required={!field.optional}
                value={values[field.key] ?? ''}
                onChange={set(field.key)}
              />
            </div>
          );
        })}

        {!editing ? (
          <fieldset className="mt-2 rounded-xl border border-line bg-surface-2 p-4 sm:col-span-2">
            <legend className="px-1 text-[0.8rem] font-medium text-ink-2">{t('admin.authoring.sourceLegend')}</legend>
            <p className="mt-1 text-[0.75rem] leading-relaxed text-ink-3">{t('admin.authoring.sourceBody')}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field
                id={`${type}-sourceName`}
                label={t('admin.authoring.f.sourceName')}
                hint={t('admin.authoring.h.sourceName')}
                value={source.sourceName}
                onChange={setSourceField('sourceName')}
              />
              <Field
                id={`${type}-sourceUrl`}
                label={t('admin.authoring.f.sourceUrl')}
                hint={t('admin.authoring.h.sourceUrl')}
                dir="ltr"
                required={false}
                value={source.sourceUrl}
                onChange={setSourceField('sourceUrl')}
              />
              <div className="sm:col-span-2">
                <TextArea
                  id={`${type}-termsNote`}
                  label={t('admin.authoring.f.termsNote')}
                  hint={t('admin.authoring.h.termsNote')}
                  rows={3}
                  required={false}
                  value={source.termsNote}
                  onChange={setSourceField('termsNote')}
                />
              </div>
            </div>
          </fieldset>
        ) : null}
      </div>

      <div className="mt-4 space-y-3">
        <FormError>{error}</FormError>
        <FormNotice>{notice}</FormNotice>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" size="md" disabled={busy}>
            {busy ? t('auth.working') : editing ? t('admin.authoring.save') : t('admin.authoring.create')}
          </Button>
          {!editing ? <p className="text-[0.75rem] text-ink-3">{t('admin.authoring.draftHint')}</p> : null}
        </div>
      </div>
    </form>
  );
}

/** One row: what it says, who typed it, and whether the gate has let it through. */
function RowCard({ row, config, lang, t, canPublish, onEdit, onPublish, busy, error, published }) {
  const status = row.publishedAt || published ? 'published' : row.reviewStatus;
  const licence = row.licenceStatus;
  return (
    <li className="rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p dir="auto" className="line-clamp-3 text-[0.88rem] leading-relaxed text-ink">
            {row.label || '—'}
          </p>
          <p className="mt-2 text-[0.75rem] text-ink-3">
            {row.parent?.[lang] ?? '—'}
            {row.position && config.positionKey
            ? ` · ${t(config.positionKey, { n: formatNumber(row.position, lang) })}`
            : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={REVIEW_TONE[status] ?? 'border-line text-ink-2'}>{t(`admin.authoring.status.${status}`)}</Badge>
          {licence ? (
            <Badge tone={LICENCE_TONE[licence] ?? 'border-line text-ink-2'}>
              {t(`admin.authoring.licence.${licence}`)}
            </Badge>
          ) : (
            <Badge tone="border-danger/40 text-danger">{t('admin.authoring.noLicence')}</Badge>
          )}
        </div>
      </div>

      <p className="mt-3 text-[0.75rem] text-ink-3">
        {row.createdBy ? t('admin.authoring.by', { name: row.createdBy.fullName }) : t('admin.authoring.byUnknown')}
        {' · '}
        {t('admin.authoring.createdAt', { date: formatDate(row.createdAt, lang) })}
        {row.updatedBy && row.updatedBy.id !== row.createdBy?.id
          ? ` · ${t('admin.authoring.updatedBy', { name: row.updatedBy.fullName })}`
          : null}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={onEdit}>
          {t('admin.authoring.edit')}
        </Button>
        {canPublish && !row.publishedAt && !published ? (
          <Button type="button" variant="gold" size="sm" onClick={onPublish} disabled={busy}>
            {busy ? t('admin.authoring.publishing') : t('admin.authoring.publish')}
          </Button>
        ) : null}
        {row.publishedAt || published ? (
          <span className="text-[0.72rem] text-ink-3">{t('admin.authoring.isPublished')}</span>
        ) : null}
      </div>

      {error ? <div className="mt-3"><FormError>{error}</FormError></div> : null}
    </li>
  );
}

/**
 * The authoring screen.
 *
 * It is a real editing surface for someone who is not a developer: pick the
 * book or section, type the text, name the source. Every row it creates starts
 * as a draft, and the publish button only ever reports what the server decided.
 */
export default function AuthoringPage() {
  const { t, lang } = useLocale();
  const { can } = useAuth();
  const [type, setType] = useState('hadith');
  const [page, setPage] = useState(1);
  const [nonce, setNonce] = useState(0);
  const [optionsNonce, setOptionsNonce] = useState(0);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState('');
  const [rowState, setRowState] = useState({ id: '', busy: false, error: '' });

  const options = useAsync(() => api.authoringOptions(), [optionsNonce]);
  const rows = useAsync(() => api.authoredRows(type, page), [type, page, nonce]);

  useEffect(() => {
    setPage(1);
    setForm(null);
    setNotice('');
  }, [type]);

  const refresh = () => setNonce((value) => value + 1);
  const config = FORMS[type];
  const canPublish = can('content:publish');

  const publish = async (row) => {
    setRowState({ id: row.id, busy: true, error: '' });
    setNotice('');
    try {
      await api.publishContent(type, row.id);
      setNotice(t('admin.authoring.publishedNow'));
      refresh();
    } catch (problem) {
      const message = problem?.code === 'licence_not_cleared' ? t('admin.authoring.blockedPublish') : errorMessage(problem, t);
      setRowState({ id: row.id, busy: false, error: message });
      return;
    }
    setRowState({ id: '', busy: false, error: '' });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {TYPES.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setType(name)}
            aria-pressed={type === name}
            className={
              type === name
                ? 'rounded-full border border-gold/60 bg-gold-soft px-4 py-2 text-[0.82rem] font-medium text-gold'
                : 'rounded-full border border-line px-4 py-2 text-[0.82rem] text-ink-2 transition-colors hover:border-line-strong hover:text-ink'
            }
          >
            {t(`admin.authoring.type.${name}`)}
          </button>
        ))}
      </div>

      <p className="mt-4 max-w-2xl text-[0.8rem] leading-relaxed text-ink-3">{t('admin.authoring.gateNote')}</p>

      {options.loading ? (
        <div className="mt-6"><LoadingState rows={3} /></div>
      ) : options.error ? (
        <div className="mt-6">
          <ErrorState message={errorMessage(options.error, t)} onRetry={() => setOptionsNonce((value) => value + 1)} />
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.8rem] text-ink-3">
              {t('admin.authoring.listHint')}
            </p>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setForm(form?.mode === 'new' ? null : { mode: 'new' })}
            >
              {t('admin.authoring.newButton', { type: t(`admin.authoring.type.${type}`) })}
            </Button>
          </div>

          {notice ? <div className="mt-4"><FormNotice>{notice}</FormNotice></div> : null}

          {form ? (
            <div className="mt-4">
              <AuthoringForm
                key={form.mode === 'edit' ? form.row.id : `new-${type}`}
                type={type}
                config={config}
                options={options.data}
                row={form.mode === 'edit' ? form.row : null}
                onSaved={refresh}
                onCancel={() => setForm(null)}
              />
            </div>
          ) : null}

          {rows.loading ? (
            <div className="mt-6"><LoadingState rows={4} /></div>
          ) : rows.error ? (
            <div className="mt-6">
              <ErrorState message={errorMessage(rows.error, t)} onRetry={refresh} />
            </div>
          ) : rows.data.rows.length === 0 ? (
            <div className="mt-6">
              <EmptyState title={t('admin.authoring.emptyTitle')} body={t('admin.authoring.emptyBody')} />
            </div>
          ) : (
            <>
              <ul className="mt-4 space-y-3">
                {rows.data.rows.map((row) => (
                  <RowCard
                    key={row.id}
                    row={row}
                    config={config}
                    lang={lang}
                    t={t}
                    canPublish={canPublish}
                    onEdit={() => {
                      setNotice('');
                      setForm({ mode: 'edit', row });
                    }}
                    onPublish={() => publish(row)}
                    busy={rowState.id === row.id && rowState.busy}
                    error={rowState.id === row.id ? rowState.error : ''}
                  />
                ))}
              </ul>
              <Pager
                page={rows.data.page}
                pages={Math.max(1, Math.ceil(rows.data.total / rows.data.pageSize))}
                total={rows.data.total}
                unit="records"
                onPage={setPage}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
