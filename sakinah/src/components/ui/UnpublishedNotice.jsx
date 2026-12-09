import { useLocale } from '@/i18n/LocaleProvider';
import { SectionHeading } from './SectionHeading';

/**
 * What a reader sees when the licence gate has withheld a collection.
 *
 * The section exists and is reachable, its content is not published yet, and
 * the page says so instead of showing an error or an empty grid.
 */
export function UnpublishedNotice({ eyebrow, titleKey = 'hadith.unpublishedTitle', bodyKey = 'hadith.unpublishedBody' }) {
  const { t } = useLocale();

  return (
    <div className="container-page py-12">
      <SectionHeading eyebrow={eyebrow} title={t(titleKey)} lead={t(bodyKey)} />
    </div>
  );
}
