import { Link } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { buttonClass } from '@/components/ui/Button';
import { Ornament } from '@/components/ui/Ornament';

export default function NotFoundPage() {
  const { t } = useLocale();
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <Ornament className="mb-6 text-gold" />
      <p className="font-display text-[3rem] leading-none text-gold">٤٠٤</p>
      <h1 className="mt-4 font-display text-display text-ink">{t('notfound.title')}</h1>
      <p className="mt-2 max-w-sm text-[0.95rem] text-ink-2">{t('notfound.body')}</p>
      <Link to="/" className={buttonClass('primary') + ' mt-8'}>
        {t('notfound.cta')}
      </Link>
    </div>
  );
}
