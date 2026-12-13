"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";

import styles from "./DDFGallery.module.css";

type MediaItem = { id: number; url: string | null; alt: string };

type Props = {
  media: MediaItem[];
  title: string;
};

function GalleryIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="14"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      width="14"
    >
      <rect height="7" rx="1.6" width="7" x="3" y="3" />
      <rect height="7" rx="1.6" width="7" x="14" y="3" />
      <rect height="7" rx="1.6" width="7" x="3" y="14" />
      <rect height="7" rx="1.6" width="7" x="14" y="14" />
    </svg>
  );
}

export default function DDFGallery({ media, title }: Props) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [failedPhotos, setFailedPhotos] = useState<Set<number>>(
    () => new Set(),
  );
  const photos = useMemo(
    () =>
      media.filter((item): item is MediaItem & { url: string } =>
        Boolean(item.url),
      ),
    [media],
  );
  const availablePhotos = useMemo(
    () => photos.filter((photo) => !failedPhotos.has(photo.id)),
    [failedPhotos, photos],
  );
  const visiblePhotos = availablePhotos.slice(0, 5);

  const movePhoto = useCallback(
    (direction: -1 | 1, excludedId?: number) => {
      setActiveIndex((index) => {
        if (index === null) return null;
        for (let step = 1; step <= photos.length; step += 1) {
          const candidate =
            (index + step * direction + photos.length) % photos.length;
          if (
            photos[candidate].id !== excludedId &&
            !failedPhotos.has(photos[candidate].id)
          ) {
            return candidate;
          }
        }
        return null;
      });
    },
    [failedPhotos, photos],
  );

  const markPhotoFailed = useCallback(
    (id: number) => {
      setFailedPhotos((current) => new Set(current).add(id));
      if (activeIndex !== null && photos[activeIndex]?.id === id) {
        movePhoto(1, id);
      }
    },
    [activeIndex, movePhoto, photos],
  );

  useEffect(() => {
    if (activeIndex === null) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") movePhoto(1);
      if (event.key === "ArrowLeft") movePhoto(-1);
    }

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeIndex, movePhoto]);

  if (!photos.length) {
    return (
      <div className={styles.empty}>
        <span>Photography coming soon</span>
      </div>
    );
  }

  return (
    <>
      <section aria-label="Property photos" className={styles.gallery}>
        <div className={styles.grid} data-count={visiblePhotos.length}>
          {visiblePhotos.map((photo, index) => {
            const isLast = index === visiblePhotos.length - 1;

            return (
              <button
                aria-label={`View photo ${index + 1} of ${availablePhotos.length}`}
                className={styles.tile}
                key={`${photo.url}-${photo.id}`}
                onClick={() => setActiveIndex(photos.indexOf(photo))}
                type="button"
              >
                <Image
                  alt={photo.alt || title}
                  className={styles.image}
                  fill
                  loading="lazy"
                  onError={() => markPhotoFailed(photo.id)}
                  sizes={
                    index === 0
                      ? "(max-width: 760px) 100vw, 55vw"
                      : "(max-width: 760px) 50vw, 22vw"
                  }
                  src={photo.url}
                  unoptimized
                />
                {isLast && availablePhotos.length > 5 && (
                  <span className={styles.more}>
                    <GalleryIcon />
                    View all {availablePhotos.length} photos
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {activeIndex !== null && (
        <div
          aria-label={`${title} photos`}
          aria-modal="true"
          className={styles.lightbox}
          role="dialog"
        >
          <div className={styles.lightboxHeader}>
            <span className={styles.lightboxTitle}>{title}</span>
            <span aria-live="polite" className={styles.lightboxCount}>
              {availablePhotos.findIndex(
                (photo) => photo.id === photos[activeIndex].id,
              ) + 1}{" "}
              / {availablePhotos.length}
            </span>
            <button
              aria-label="Close photos"
              className={styles.close}
              onClick={() => setActiveIndex(null)}
              type="button"
            >
              Close
            </button>
          </div>
          <div className={styles.stage}>
            {failedPhotos.has(photos[activeIndex].id) ? (
              <span className={styles.lightboxFallback}>
                This photo is unavailable.
              </span>
            ) : (
              <Image
                alt={photos[activeIndex].alt || title}
                className={styles.lightboxImage}
                fill
                loading="lazy"
                onError={() => markPhotoFailed(photos[activeIndex].id)}
                sizes="100vw"
                src={photos[activeIndex].url}
                unoptimized
              />
            )}
          </div>
          <button
            aria-label="Previous photo"
            className={`${styles.nav} ${styles.previous}`}
            onClick={() => movePhoto(-1)}
            type="button"
          >
            ‹
          </button>
          <button
            aria-label="Next photo"
            className={`${styles.nav} ${styles.next}`}
            onClick={() => movePhoto(1)}
            type="button"
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}
