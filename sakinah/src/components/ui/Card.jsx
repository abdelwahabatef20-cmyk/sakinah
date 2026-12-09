import { cn } from '@/lib/cn';
/** Surface card used across the app. */
export function Card({ children, className, as: Tag = 'div', }) {
    return (<Tag className={cn('rounded-xl border border-line bg-surface shadow-soft transition-colors duration-200', className)}>
      {children}
    </Tag>);
}
/** Small uppercase label above a heading. */
export function Eyebrow({ children, className }) {
    return (<span className={cn('inline-flex items-center gap-2 text-eyebrow font-semibold uppercase tracking-[0.18em] text-gold', className)}>
      <span className="h-1 w-1 rounded-full bg-gold"/>
      {children}
    </span>);
}
/** Filter chip / static tag. */
export function Chip({ children, active, onClick, className, }) {
    const classes = cn('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.78rem] font-medium transition-colors duration-200', active
        ? 'border-gold/70 bg-gold-soft text-gold'
        : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink', className);
    if (!onClick)
        return <span className={classes}>{children}</span>;
    return (<button type="button" onClick={onClick} aria-pressed={active} className={classes}>
      {children}
    </button>);
}
/** Muted meta line: small icon + text. */
export function Meta({ icon, children }) {
    return (<span className="inline-flex items-center gap-1.5 text-[0.78rem] text-ink-3">
      {icon}
      {children}
    </span>);
}
