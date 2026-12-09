import { useMemo, useState } from 'react';

import { useLocale } from '@/i18n/LocaleProvider';
import { galleryRepository } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { counted } from '@/lib/counts';
import { Chip } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateMessage';
import { DownloadIcon, ExternalIcon } from '@/components/icons';

/**
 * The image library. Every image carries the credit and licence the licence
 * requires, shown in the lightbox, and the source link is always available.
 */
export default function GalleryPage() {
  const { t, lang } = useLocale();
  const { data, loading, error } = useAsync(() => galleryRepository.getIndex(), []);
  const [category, setCategory] = useState('all');
  const [openImage, setOpenImage] = useState(null);

  const images = useMemo(() => {
    const list = data?.images ?? [];
    return category === 'all' ? list : list.filter((image) => image.category === category);
  }, [data, category]);

  if (loading) return <LoadingState rows={4} />;
  if (error) return <ErrorState onRetry={() => window.location.reload()} />;

  return (
    <div className="container-page py-12">
      <SectionHeading
        eyebrow={t('home.features.eyebrow')}
        title={t('gallery.title')}
        lead={t('gallery.lead')}
        action={
          <span className="text-[0.85rem] text-ink-3">
            {counted(images.length, 'images', lang)}
          </span>
        }
      />

      <div className="mt-6 flex flex-wrap gap-2">
        <Chip active={category === 'all'} onClick={() => setCategory('all')}>
          {t('gallery.all')}
        </Chip>
        {(data?.categories ?? []).map((item) => (
          <Chip
            key={item.id}
            active={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {lang === 'ar' ? item.nameAr : item.nameEn}
          </Chip>
        ))}
      </div>

      {images.length === 0 ? (
        <div className="mt-8">
          <EmptyState title={t('gallery.empty')} />
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setOpenImage(image)}
                className="group relative block w-full overflow-hidden rounded-xl border border-line bg-surface-2"
                style={{ aspectRatio: String(image.ratio) }}
              >
                <img
                  src={image.thumb}
                  alt={image.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-2.5 text-[0.68rem] text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  <span className="truncate">{image.credit}</span>
                  <span className="shrink-0 opacity-80">{image.license}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(openImage)}
        onClose={() => setOpenImage(null)}
        title={openImage?.title}
        size="lg"
      >
        {openImage ? (
          <div>
            <img
              src={openImage.src}
              alt={openImage.title}
              className="max-h-[60vh] w-full rounded-xl object-contain"
            />
            <dl className="mt-4 grid grid-cols-2 gap-3 text-[0.8rem]">
              <div>
                <dt className="text-ink-3">{t('gallery.credit')}</dt>
                <dd className="text-ink">{openImage.credit}</dd>
              </div>
              <div>
                <dt className="text-ink-3">{t('gallery.license')}</dt>
                <dd>
                  <a
                    href={openImage.licenseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={cn('text-gold underline-offset-4 hover:underline')}
                  >
                    {openImage.license}
                  </a>
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={openImage.src}
                download
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[0.85rem] text-ink transition-colors hover:border-gold"
              >
                <DownloadIcon size={15} />
                {t('gallery.download')}
              </a>
              <a
                href={openImage.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[0.85rem] text-ink-2 transition-colors hover:border-gold"
              >
                <ExternalIcon size={15} />
                {t('gallery.viewOriginal')}
              </a>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
