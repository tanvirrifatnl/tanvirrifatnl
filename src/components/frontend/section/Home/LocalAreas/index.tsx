import Link from 'next/link'
import type { CSSProperties } from 'react'

import Title from '@/components/frontend/ui/Title'
import { ArrowTopRightIcon } from '@/icons'

import Container from '@/components/frontend/layout/Container'
import styles from './index.module.css'

const areas = [
  { name: "St. John's", detail: 'Historic core', city: "St. John's", image: '/images/stj.webp' },
  { name: 'Mount Pearl', detail: 'Established neighborhoods', city: 'Mount Pearl', image: '/images/mp.jpeg' },
  { name: 'Paradise', detail: 'Growing communities', city: 'Paradise', image: '/images/pa.webp' },
  { name: 'Conception Bay South', detail: 'Coastal living', city: 'Conception Bay South', image: '/images/cbs.avif' },
  { name: 'Torbay', detail: 'Quiet outskirts', city: 'Torbay', image: '/images/tor.jpeg' },
]

const propertiesHref = (city: string) => `/properties?city=${encodeURIComponent(city)}`

export default function LocalAreas() {
  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.wrapper}>
          <Title
            title="Explore Local Areas"
            subtitle="Browse homes across St. John's and nearby Newfoundland communities."
            eyebrow="Communities"
            className={styles.title}
          />

          <div className={styles.scroller} aria-label="Local areas">
            {areas.map((area, i) => (
              <Link
                key={area.name}
                href={propertiesHref(area.city)}
                className={`${styles.card} ${i === 0 ? styles.hero : ''}`}
                style={{ '--area-image': `url(${area.image})` } as CSSProperties}
              >
                <span className={styles.media} aria-hidden="true" />
                <span className={styles.caption}>
                  <span className={styles.captionMeta}>
                    <strong className={styles.name}>{area.name}</strong>
                    <small className={styles.detail}>{area.detail}</small>
                  </span>
                  <span className={styles.arrow} aria-hidden="true">
                    <ArrowTopRightIcon width={15} height={15} />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </section>
  )
}
