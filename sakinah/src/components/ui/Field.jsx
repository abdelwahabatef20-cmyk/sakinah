import { cn } from '@/lib/cn';

/**
 * One labelled input.
 *
 * The label is a real `<label>` bound by id, the hint and the error are wired
 * through `aria-describedby`, and the field reports invalid state, so a screen
 * reader hears the same thing the page shows.
 */
export function Field({
  id,
  label,
  type = 'text',
  value,
  onChange,
  hint,
  error,
  autoComplete,
  required = true,
  dir,
  inputMode,
  placeholder,
  autoFocus,
  disabled,
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.8rem] font-medium text-ink-2">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        required={required}
        dir={dir}
        inputMode={inputMode}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'h-11 w-full rounded-lg border bg-surface px-3 text-[0.95rem] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold',
          error ? 'border-danger' : 'border-line',
        )}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.72rem] leading-relaxed text-ink-3">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[0.72rem] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The multi-line twin of `Field`.
 *
 * Long text (a hadith, a tafsir passage) is typed here, so the box grows with
 * the text and the direction follows the language the text is in.
 */
export function TextArea({
  id,
  label,
  value,
  onChange,
  hint,
  error,
  dir,
  rows = 5,
  required = true,
  disabled,
  placeholder,
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.8rem] font-medium text-ink-2">
        {label}
      </label>
      <textarea
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        required={required}
        dir={dir}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full resize-y rounded-lg border bg-surface px-3 py-2.5 text-[0.95rem] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-gold',
          error ? 'border-danger' : 'border-line',
        )}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.72rem] leading-relaxed text-ink-3">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[0.72rem] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** A labelled dropdown, used where a row has to be attached to a book or a section. */
export function Select({ id, label, value, onChange, hint, error, required = true, disabled, children }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.8rem] font-medium text-ink-2">
        {label}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'h-11 w-full rounded-lg border bg-surface px-2 text-[0.9rem] text-ink outline-none transition-colors focus:border-gold',
          error ? 'border-danger' : 'border-line',
        )}
      >
        {children}
      </select>
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.72rem] leading-relaxed text-ink-3">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[0.72rem] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The server's own words, shown above the submit button. */
export function FormError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg border border-danger/40 bg-danger/5 px-3 py-2.5 text-[0.82rem] leading-relaxed text-danger">
      {children}
    </p>
  );
}

/** A short confirmation, in the same slot as the error. */
export function FormNotice({ children }) {
  if (!children) return null;
  return (
    <p className="rounded-lg border border-gold/40 bg-gold-soft px-3 py-2.5 text-[0.82rem] leading-relaxed text-ink-2">
      {children}
    </p>
  );
}
