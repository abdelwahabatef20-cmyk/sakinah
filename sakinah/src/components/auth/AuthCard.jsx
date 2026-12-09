import { Eyebrow } from '@/components/ui/Card';

/**
 * The frame every account screen sits in: one narrow card, centred, with the
 * same eyebrow / title / subtitle rhythm as the rest of the site.
 */
export function AuthCard({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-[26rem]">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-3 font-display text-[1.7rem] leading-tight text-ink">{title}</h1>
          {subtitle ? <p className="mt-2 text-[0.86rem] leading-relaxed text-ink-2">{subtitle}</p> : null}
          <div className="mt-6 space-y-4">{children}</div>
        </div>
        {footer ? <div className="mt-5 text-center text-[0.8rem] leading-relaxed text-ink-2">{footer}</div> : null}
      </div>
    </div>
  );
}
