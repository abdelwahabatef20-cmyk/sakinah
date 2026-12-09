import { cn } from '@/lib/cn';
import { Eyebrow } from './Card';
/** Section heading with optional eyebrow, lead text and a trailing action. */
export function SectionHeading({ eyebrow, title, lead, action, align = 'start', className, }) {
    return (<div className={cn('flex flex-col gap-4 md:flex-row md:items-end md:justify-between', align === 'center' && 'md:flex-col md:items-center md:text-center', className)}>
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
        {eyebrow ? <Eyebrow className="mb-3">{eyebrow}</Eyebrow> : null}
        <h2 className="font-display text-display font-normal text-ink">{title}</h2>
        {lead ? <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">{lead}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>);
}
