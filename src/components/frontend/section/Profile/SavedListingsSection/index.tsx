'use client'

import Image from 'next/image'
import { HomeIcon, HeartIcon as HeartIconFilled } from '@/icons'
import type { DDFCard } from '@/lib/ddf'

import styles from './index.module.css'

type SavedListingDoc = {
  id: number
  property:
    | number
    | {
        id: number
        title: string
        slug: string
        price: number
        bedrooms?: number | null
        bathrooms?: number | null
        squareFeet?: number | null
        address?: {
          streetAddress?: string | null
          city?: string | null
        } | null
        mediaGallery?:
          | (
              | number
              | {
                  url?: string | null
                  alt?: string | null
                }
            )[]
          | null
      }
}

type Props = {
  listings: SavedListingDoc[]
  ddfListings: {
    id: number
    listingKey: string
    property: DDFCard | null
  }[]
  onRemove: (propertyId: number) => void
  onRemoveDDF: (listingKey: string) => void
}

const priceFormatter = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  maximumFractionDigits: 0,
})

export default function SavedListingsSection({
  listings,
  ddfListings,
  onRemove,
  onRemoveDDF,
}: Props) {
  if (listings.length === 0 && ddfListings.length === 0) {
    return (
      <div className={styles.empty}>
        <HeartIconFilled className={styles.emptyIcon} />
        <p className={styles.emptyTitle}>No saved listings yet</p>
        <p className={styles.emptyText}>
          Browse properties and tap the heart icon to save your favourites.
        </p>
      </div>
    )
  }

  return (
    <>
      {listings.length > 0 && (
        <>
          {ddfListings.length > 0 && <h3>Saved properties</h3>}
          <div className={styles.grid}>
            {listings.map((saved) => {
              const property =
                typeof saved.property === 'object' ? saved.property : null
              if (!property) return null

              const firstMedia = property.mediaGallery?.[0]
              const image =
                firstMedia && typeof firstMedia === 'object' ? firstMedia : null

              const address = [
                property.address?.streetAddress,
                property.address?.city,
              ]
                .filter(Boolean)
                .join(', ')

              return (
                <a
                  key={saved.id}
                  href={`/listing/${property.slug}`}
                  className={styles.card}
                >
                  <div className={styles.media}>
                    {image?.url ? (
                      <Image
                        src={image.url}
                        alt={image.alt || property.title}
                        fill
                        className={styles.image}
                        sizes="200px"
                        unoptimized
                      />
                    ) : (
                      <div className={styles.fallback}>
                        <HomeIcon size={22} />
                      </div>
                    )}
                  </div>

                  <div className={styles.body}>
                    <h3 className={styles.title}>{property.title}</h3>
                    {address && <p className={styles.address}>{address}</p>}
                    <p className={styles.price}>
                      {priceFormatter.format(property.price)}
                    </p>

                    <div className={styles.meta}>
                      {property.bedrooms != null && (
                        <span>{property.bedrooms} beds</span>
                      )}
                      {property.bathrooms != null && (
                        <span>{property.bathrooms} baths</span>
                      )}
                      {property.squareFeet != null && (
                        <span>{property.squareFeet.toLocaleString()} ft²</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      onRemove(property.id)
                    }}
                    aria-label="Remove from saved"
                  >
                    <HeartIconFilled filled />
                  </button>
                </a>
              )
            })}
          </div>
        </>
      )}
      {ddfListings.length > 0 && (
        <>
          <h3>Saved REALTOR.ca listings</h3>
          <div className={styles.grid}>
            {ddfListings.map((saved) => {
              const property = saved.property
              return (
                <a
                  key={saved.id}
                  href={`/properties/${encodeURIComponent(saved.listingKey)}`}
                  className={styles.card}
                >
                  <div
                    className={styles.media}
                    role={property?.imageUrl ? 'img' : undefined}
                    aria-label={property?.imageUrl ? property.title : undefined}
                    style={
                      property?.imageUrl
                        ? { backgroundImage: `url("${property.imageUrl}")` }
                        : undefined
                    }
                  >
                    {!property?.imageUrl && (
                      <div className={styles.fallback}>
                        <HomeIcon size={22} />
                      </div>
                    )}
                  </div>
                  <div className={styles.body}>
                    <h3 className={styles.title}>
                      {property?.title || 'REALTOR.ca listing'}
                    </h3>
                    {property?.address && (
                      <p className={styles.address}>{property.address}</p>
                    )}
                    {property ? (
                      <>
                        <p className={styles.price}>
                          {property.price === null
                            ? 'Price on request'
                            : priceFormatter.format(property.price)}
                        </p>
                        <div className={styles.meta}>
                          {property.bedrooms != null && (
                            <span>{property.bedrooms} beds</span>
                          )}
                          {property.bathrooms != null && (
                            <span>{property.bathrooms} baths</span>
                          )}
                          {property.squareFeet != null && (
                            <span>
                              {property.squareFeet.toLocaleString()} ft²
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className={styles.address}>
                        Listing details are unavailable right now. Listing ID:{' '}
                        {saved.listingKey}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      onRemoveDDF(saved.listingKey)
                    }}
                    aria-label="Remove saved REALTOR.ca listing"
                  >
                    <HeartIconFilled filled />
                  </button>
                </a>
              )
            })}
          </div>
        </>
      )}
    </>
  )
}
