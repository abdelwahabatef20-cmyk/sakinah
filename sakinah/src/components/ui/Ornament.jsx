import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { useLocale } from '@/i18n/LocaleProvider';
/**
 * The eight-point star (khatim) used for surah and ayah numbers. Drawn in SVG
 * so it stays crisp at any size and takes its colour from the theme.
 */
export function StarNumber({ value, size = 40, active, className, }) {
    const { lang } = useLocale();
    const label = formatNumber(value, lang);
    return (<span className={cn('relative inline-grid shrink-0 place-items-center', active ? 'text-gold' : 'text-ink-3', className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth={active ? 1.5 : 1.1} opacity={0.9}>
          <rect x="8.5" y="8.5" width="27" height="27" rx="2"/>
          <rect x="8.5" y="8.5" width="27" height="27" rx="2" transform="rotate(45 22 22)"/>
        </g>
      </svg>
      <span className="relative font-ui font-medium tabular-nums" style={{ fontSize: Math.max(9, Math.round(size * 0.3)) }}>
        {label}
      </span>
    </span>);
}
/** Thin gold rule with a small diamond at its centre. */
export function Ornament({ className }) {
    return (<div className={cn('flex items-center gap-3', className)} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/40 to-gold/50"/>
      <span className="h-1.5 w-1.5 rotate-45 border border-gold/60"/>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/40 to-gold/50"/>
    </div>);
}
/** Soft eight-point star field for hero and closing bands. */
export function PatternBackdrop({ className }) {
    return (<div className={cn('pattern-geo pointer-events-none absolute inset-0 opacity-[0.06]', className)} aria-hidden="true"/>);
}
