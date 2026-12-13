'use client'

import { useState } from 'react'
import { RowsPhotoAlbum } from 'react-photo-album'
import 'react-photo-album/rows.css'
import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'
import styles from './index.module.css'

type MediaItem = {
  id: number
  url?: string | null
  alt?: string | null
  width?: number | null
  height?: number | null
}

type ListingGalleryProps = {
  media: MediaItem[]
  title?: string
}

export default function ListingGallery({ media, title = '' }: ListingGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const photoMap = new Map<number, { src: string; alt: string; width: number; height: number }>()
  media.forEach((m) => {
    if (m.url && !photoMap.has(m.id)) {
      photoMap.set(m.id, {
        src: m.url,
        alt: m.alt || title,
        width: m.width ?? 800,
        height: m.height ?? 600,
      })
    }
  })
  const allPhotos = Array.from(photoMap.values())
  const gridPhotos = allPhotos.slice(0, 5)
  const overflowPhotos = allPhotos.slice(5)

  if (allPhotos.length === 0) return null

  return (
    <section className={styles.gallery}>
      <div className={styles.mosaicGrid} data-count={Math.min(gridPhotos.length, 5)}>
        {gridPhotos.map((photo, i) => (
          <button
            key={`${photo.src}-${i}`}
            type="button"
            className={`${styles.tile} ${styles[`tile${i}`]}`}
            onClick={() => setLightboxIndex(i)}
            aria-label={`Open photo ${i + 1} of ${allPhotos.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.alt} className={styles.tileImg} />
            {i === gridPhotos.length - 1 && overflowPhotos.length > 0 && (
              <span className={styles.tileOverlay}>+{overflowPhotos.length}</span>
            )}
          </button>
        ))}
      </div>

      {overflowPhotos.length > 0 && (
        <RowsPhotoAlbum
          photos={overflowPhotos}
          targetRowHeight={180}
          onClick={({ index }) => setLightboxIndex(index + gridPhotos.length)}
        />
      )}

      {lightboxIndex !== null && (
        <Lightbox
          open
          close={() => setLightboxIndex(null)}
          index={lightboxIndex}
          slides={allPhotos}
        />
      )}
    </section>
  )
}
