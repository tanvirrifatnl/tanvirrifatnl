'use client'

import { useState, useEffect, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  BedIcon, BathIcon, AreaIcon, HomeIcon, CalendarIcon, DollarIcon, CheckIcon, MapPinIcon, HeartIcon,
} from '@/icons'
import Button from '@/components/frontend/ui/Button'
import PropertyCard from '@/components/frontend/ui/PropertyCard/PropertyCard'
import type { PropertyCardData } from '@/components/frontend/ui/PropertyCard/PropertyCard'
import ListingGallery from '@/components/frontend/ui/ListingGallery'
import RichTextRenderer from '@/components/frontend/ui/RichTextRenderer'
import Container from '@/components/frontend/layout/Container'
import { getLoginPathWithRedirect } from '@/utils/authRedirect'
import styles from './index.module.css'

type MediaDoc = {
  id: number
  alt: string
  url?: string | null
  width?: number | null
  height?: number | null
  filename?: string | null
  mimeType?: string | null
  filesize?: number | null
}

type Address = {
  streetAddress?: string | null
  unitNumber?: string | null
  city?: string | null
  province?: string | null
  postalCode?: string | null
  latitude?: number | null
  longitude?: number | null
  neighborhood?: { id: number; name: string; slug: string } | number | null
}

type Amenity = { id: number; name: string }

export type ListingDetailProperty = {
  id: number
  title: string
  slug: string
  price: number
  listingStatus: 'active' | 'pending' | 'sold'
  listingType: 'for_sale' | 'for_rent'
  isFeatured: boolean
  propertyType: string
  customPropertyType?: string | null
  propertyStyle?: string | null
  bedrooms: number | null
  bathrooms: number | null
  squareFeet: number | null
  lotSizeAcres: number | null
  yearBuilt: number | null
  condoFees: number | null
  poolYn: boolean | null
  waterfrontYn: boolean | null
  description: Record<string, unknown> | null
  details: Record<string, unknown> | null
  address: Address | null
  mediaGallery: MediaDoc[]
  amenities: Amenity[]
  pid: string | null
  subdivisionName: string | null
}

type Props = {
  property: ListingDetailProperty
  relatedProperties?: PropertyCardData[]
}

const priceFormatter = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat('en-CA')

const propertyTypeLabels: Record<string, string> = {
  single_family: 'Single Family',
  duplex: 'Duplex',
  triplex: 'Triplex',
  multi_unit: 'Multi-Unit',
  condo: 'Condo',
  townhouse: 'Townhouse',
  recreational: 'Recreational',
  land: 'Land',
  commercial: 'Commercial',
  '2_apartment_detached': '2 Apartment Detached',
  '2_apartment': '2 Apartment',
  custom: 'Custom',
}

const statusLabels: Record<ListingDetailProperty['listingStatus'], string> = {
  active: 'Active',
  pending: 'Coming Soon',
  sold: 'Sold',
}

/* ---------------------------------------------------------------- */
/* Main component                                                    */
/* ---------------------------------------------------------------- */

export default function ListingDetail({ property, relatedProperties }: Props) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isSaved, setIsSaved] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)

  useEffect(() => {
    if (!session?.user?.clientId) return
    fetch('/api/saved-listings')
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (data?.savedIds?.includes(property.id)) setIsSaved(true)
      })
      .catch(() => {})
  }, [session?.user?.clientId, property.id])

  async function handleToggleSave() {
    if (status === 'loading') return
    if (status === 'unauthenticated') {
      router.push(getLoginPathWithRedirect(window.location.pathname))
      return
    }

    setSaveLoading(true)
    try {
      if (isSaved) {
        const res = await fetch('/api/saved-listings', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ propertyId: property.id }),
        })
        if (res.ok) setIsSaved(false)
      } else {
        const res = await fetch('/api/saved-listings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ propertyId: property.id }),
        })
        if (res.ok) setIsSaved(true)
      }
    } catch {
      // silently fail
    } finally {
      setSaveLoading(false)
    }
  }

  const addressParts = [
    property.address?.streetAddress,
    property.address?.unitNumber ? `Unit ${property.address.unitNumber}` : null,
  ]
    .filter(Boolean)
    .join(', ')

  const cityLine = [
    property.address?.city,
    property.address?.province,
    property.address?.postalCode,
  ]
    .filter(Boolean)
    .join(', ')

  const neighborhood =
    property.address?.neighborhood && typeof property.address.neighborhood === 'object'
      ? property.address.neighborhood
      : null

  const hasCoords = Boolean(property.address?.latitude && property.address?.longitude)
  const hasLocationInfo = Boolean(cityLine || neighborhood || hasCoords)

  const mapSrc = hasCoords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${property.address!.longitude! - 0.01}%2C${property.address!.latitude! - 0.01}%2C${property.address!.longitude! + 0.01}%2C${property.address!.latitude! + 0.01}&layer=mapnik&marker=${property.address!.latitude}%2C${property.address!.longitude}`
    : null

  const nd = <span className={styles.noData}>No data available</span>

  const stats: { label: string; value: ReactNode; icon?: ReactNode }[] = []
  if (property.bedrooms != null)
    stats.push({
      label: 'Beds',
      value: property.bedrooms,
      icon: <BedIcon className={styles.statIcon} />,
    })
  if (property.bathrooms != null)
    stats.push({
      label: 'Baths',
      value: property.bathrooms,
      icon: <BathIcon className={styles.statIcon} />,
    })
  if (property.squareFeet != null)
    stats.push({
      label: 'Sq Ft',
      value: numberFormatter.format(property.squareFeet),
      icon: <AreaIcon className={styles.statIcon} />,
    })
  if (property.lotSizeAcres != null)
    stats.push({
      label: 'Acres',
      value: numberFormatter.format(property.lotSizeAcres),
      icon: <HomeIcon className={styles.statIcon} />,
    })
  if (property.yearBuilt != null)
    stats.push({ label: 'Year Built', value: property.yearBuilt, icon: <CalendarIcon className={styles.statIcon} /> })
  if (property.condoFees != null)
    stats.push({ label: 'Condo Fees', value: priceFormatter.format(property.condoFees), icon: <DollarIcon className={styles.statIcon} /> })

  return (
    <div className={styles.page}>
      <Container>
        <ListingGallery media={property.mediaGallery} title={property.title} />

        {/* ---------------- Header ---------------- */}
        <section className={styles.header}>
          <div className={styles.eyebrowRow}>
            {property.listingStatus === 'active' && property.listingType === 'for_sale' && (
              <span className={`${styles.pill} ${styles.pillForSale}`}>For Sale</span>
            )}
            {property.listingStatus === 'active' && property.listingType === 'for_rent' && (
              <span className={`${styles.pill} ${styles.pillForRent}`}>For Rent</span>
            )}
            {property.listingStatus === 'pending' && (
              <span className={`${styles.pill} ${styles.pillPending}`}>{statusLabels.pending}</span>
            )}
            {property.listingStatus === 'sold' && (
              <span className={`${styles.pill} ${styles.pillSold}`}>{statusLabels.sold}</span>
            )}
            <span className={`${styles.pill} ${styles.pillType}`}>
              {property.propertyType === 'custom' && property.customPropertyType
                ? property.customPropertyType
                : propertyTypeLabels[property.propertyType] ?? property.propertyType}
            </span>
            {property.propertyStyle && (
              <span className={`${styles.pill} ${styles.pillStyle}`}>{property.propertyStyle}</span>
            )}
            {property.isFeatured && (
              <span className={`${styles.pill} ${styles.pillFeatured}`}>Featured</span>
            )}
          </div>

          <div className={styles.headerMain}>
            <div className={styles.headerText}>
              <h1 className={styles.title}>{property.title}</h1>
              {addressParts && <p className={styles.streetLine}>{addressParts}</p>}
              <div className={styles.cityRow}>
                {cityLine && <span className={styles.cityLine}>{cityLine}</span>}
                {neighborhood && (
                  <span className={styles.neighborhoodTag}>
                    <MapPinIcon className={styles.neighborhoodIcon} />
                    {neighborhood.name}
                  </span>
                )}
              </div>
            </div>

            <div className={styles.priceBlock}>
              <span className={styles.price}>{priceFormatter.format(property.price)}</span>
              {property.listingType === 'for_rent' && (
                <span className={styles.pricePeriod}>per month</span>
              )}
            </div>
          </div>
        </section>

        {/* ---------------- Stats / "spec sheet" strip ---------------- */}
        {stats.length > 0 && (
          <section className={styles.statsStrip}>
            <span className={styles.statsEyebrow}>Property Vitals</span>
            <div className={styles.statsList}>
              {stats.map((s) => (
                <div className={styles.statItem} key={s.label}>
                  {s.icon}
                  <span className={styles.statValue}>{s.value}</span>
                  <span className={styles.statLabel}>{s.label}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ---------------- Content ---------------- */}
        <div className={styles.contentGrid}>
          <div className={styles.mainContent}>
            <section className={styles.section}>
              <div className={styles.sectionTitleRow}>
                <h2 className={styles.sectionTitle}>Description</h2>
                <span className={styles.sectionRule} />
              </div>
              <RichTextRenderer data={property.description} className={styles.richtext} />
              {!property.description && nd}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionTitleRow}>
                <h2 className={styles.sectionTitle}>Additional Details</h2>
                <span className={styles.sectionRule} />
              </div>
              <RichTextRenderer data={property.details} className={styles.richtext} />
              {!property.details && nd}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionTitleRow}>
                <h2 className={styles.sectionTitle}>Features</h2>
                <span className={styles.sectionRule} />
              </div>
              <div className={styles.featureTags}>
                {property.poolYn ? (
                  <span className={styles.featureTag}>
                    <CheckIcon className={styles.featureTagIcon} /> Pool
                  </span>
                ) : null}
                {property.waterfrontYn ? (
                  <span className={styles.featureTag}>
                    <CheckIcon className={styles.featureTagIcon} /> Waterfront
                  </span>
                ) : null}
                {!property.poolYn && !property.waterfrontYn && nd}
              </div>
            </section>
          </div>

          <aside className={styles.sidebar}>
            <div className={styles.ctaCard}>
              <h2 className={styles.ctaTitle}>Interested in this property?</h2>
              <p className={styles.ctaText}>
                Reach out for a private showing or to ask a question about this listing.
              </p>
              <Button
                href={`/contact?type=request_information&propertyId=${property.id}&title=${encodeURIComponent(property.title)}`}
                className={styles.ctaButton}
                variant="primary"
                shadow="none"
              >
                Request information
              </Button>
              <button
                type="button"
                className={`${styles.saveButton} ${isSaved ? styles.saveButtonActive : ''}`}
                onClick={handleToggleSave}
                disabled={saveLoading}
              >
                <HeartIcon filled={isSaved} />
                {isSaved ? 'Saved' : 'Save listing'}
              </button>
            </div>

            {property.amenities.length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionTitleRow}>
                  <h2 className={styles.sectionTitle}>Amenities</h2>
                  <span className={styles.sectionRule} />
                </div>
                <ul className={styles.amenitiesList}>
                  {property.amenities.map((amenity) => (
                    <li key={amenity.id} className={styles.amenityItem}>
                      <CheckIcon className={styles.amenityIcon} />
                      {amenity.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={styles.section}>
              <div className={styles.sectionTitleRow}>
                <h2 className={styles.sectionTitle}>Property Info</h2>
                <span className={styles.sectionRule} />
              </div>
              <dl className={styles.infoTable}>
                <div className={styles.infoRow}>
                  <dt className={styles.infoLabel}>PID</dt>
                  <dd className={styles.infoValue}>{property.pid ?? nd}</dd>
                </div>
                <div className={styles.infoRow}>
                  <dt className={styles.infoLabel}>Subdivision</dt>
                  <dd className={styles.infoValue}>{property.subdivisionName ?? nd}</dd>
                </div>
              </dl>
            </div>

            {hasLocationInfo && (
              <div className={styles.section}>
                <div className={styles.sectionTitleRow}>
                  <h2 className={styles.sectionTitle}>Location</h2>
                  <span className={styles.sectionRule} />
                </div>
                {mapSrc ? (
                  <div className={styles.mapFrame}>
                    <iframe
                      title="Property location"
                      src={mapSrc}
                      width="100%"
                      height="240"
                      style={{ border: 0 }}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  </div>
                ) : (
                  <div className={styles.mapFallback}>
                    <MapPinIcon className={styles.mapFallbackIcon} />
                    <span>
                      {[cityLine, neighborhood?.name].filter(Boolean).join(' · ') ||
                        'Exact coordinates not available'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </Container>

      {/* ---------------- Related properties ---------------- */}
      {relatedProperties && relatedProperties.length > 0 && (
        <section className={styles.relatedSection}>
          <Container>
            <h2 className={styles.relatedTitle}>Related Properties</h2>
            <div className={styles.relatedGrid}>
              {relatedProperties.map((p) => (
                <PropertyCard key={p.id} property={p} variant="compact" />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* ---------------- Mobile sticky action bar ---------------- */}
      <div className={styles.mobileStickyBar}>
        <span className={styles.mobileStickyPrice}>
          {priceFormatter.format(property.price)}
          {property.listingType === 'for_rent' && <span>/mo</span>}
        </span>
        <Button href="#contact" variant="primary" size="sm" shadow="none">
          Request info
        </Button>
      </div>

    </div>
  )
}
