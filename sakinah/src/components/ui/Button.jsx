import { cn } from '@/lib/cn';
const base = 'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap';
const variants = {
    primary: 'bg-brand text-brand-ink shadow-soft hover:bg-brand-2 hover:shadow-card ring-1 ring-inset ring-gold/25',
    secondary: 'bg-surface text-ink border border-line-strong hover:border-gold hover:text-gold shadow-soft',
    ghost: 'text-ink-2 hover:text-ink hover:bg-surface-2',
    gold: 'bg-gold text-brand-ink hover:bg-gold-2 shadow-soft',
};
const sizes = {
    sm: 'h-9 px-4 text-[0.8rem]',
    md: 'h-11 px-5 text-[0.9rem]',
    lg: 'h-13 px-7 text-[0.95rem]',
};
export function buttonClass(variant = 'primary', size = 'md', extra) {
    return cn(base, variants[variant], sizes[size], extra);
}
export function Button({ variant = 'primary', size = 'md', className, children, ...rest }) {
    return (<button className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>);
}
/** Square-ish icon-only button; `label` becomes the accessible name. */
export function IconButton({ label, active, size = 'md', className, children, ...rest }) {
    return (<button aria-label={label} title={label} aria-pressed={active === undefined ? undefined : Boolean(active)} className={cn('inline-flex items-center justify-center rounded-full border transition-colors duration-200', size === 'sm' ? 'h-8 w-8' : 'h-10 w-10', active
            ? 'border-gold/60 bg-gold-soft text-gold'
            : 'border-line text-ink-2 hover:border-line-strong hover:bg-surface-2 hover:text-ink', className)} {...rest}>
      {children}
    </button>);
}
