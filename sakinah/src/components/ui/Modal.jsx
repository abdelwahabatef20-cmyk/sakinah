import { useEffect } from 'react';
import { cn } from '@/lib/cn';
import { CloseIcon } from '@/components/icons';
import { IconButton } from './Button';
/** Accessible dialog used for "coming soon", the mobile surah list and the lightbox. */
export function Modal({ open, onClose, title, children, className, size = 'md', }) {
    useEffect(() => {
        if (!open)
            return;
        const onKey = (event) => {
            if (event.key === 'Escape')
                onClose();
        };
        document.addEventListener('keydown', onKey);
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = previous;
        };
    }, [open, onClose]);
    if (!open)
        return null;
    const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' };
    return (<div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-brand/45 backdrop-blur-sm dark:bg-black/70" onClick={onClose} aria-hidden="true"/>
      <div role="dialog" aria-modal="true" aria-label={title} className={cn('relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-6 shadow-float sm:rounded-2xl', widths[size], className)}>
        <div className="mb-4 flex items-start justify-between gap-4">
          {title ? (<h3 className="font-display text-title text-ink">{title}</h3>) : (<span className="h-6"/>)}
          <IconButton label="close" onClick={onClose} size="sm">
            <CloseIcon size={16}/>
          </IconButton>
        </div>
        {children}
      </div>
    </div>);
}
