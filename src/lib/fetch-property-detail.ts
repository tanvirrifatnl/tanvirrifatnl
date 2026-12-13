import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import config from '@payload-config'
import type { Media, Amenity } from '@/payload-types'
import type { ListingDetailProperty } from '@/components/frontend/section/Listing/ListingDetail'
import type { PropertyCardData } from '@/components/frontend/ui/PropertyCard/PropertyCard'
import { propertyCardSelect, toPropertyCardData } from '@/lib/property-card-data'

export type FetchDetailConfig = {
  slug: string
  where: Where
  includeRelated?: boolean
  metadataPrefix?: string
}

export type FetchDetailResult = {
  property: ListingDetailProperty
  relatedProperties: PropertyCardData[]
  meta: { title: string; description: string }
}

export async function fetchPropertyDetail(config_: FetchDetailConfig): Promise<FetchDetailResult> {
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'properties',
    depth: 2,
    limit: 1,
    where: config_.where,
  })

  if (!docs[0]) notFound()

  const property = docs[0]

  const address = property.address && typeof property.address !== 'number'
    ? {
        streetAddress: property.address.streetAddress ?? null,
        unitNumber: property.address.unitNumber ?? null,
        city: property.address.city ?? null,
        province: property.address.province ?? null,
        postalCode: property.address.postalCode ?? null,
        latitude: property.address.latitude ?? null,
        longitude: property.address.longitude ?? null,
        neighborhood: property.address.neighborhood ?? null,
      }
    : null

  const mediaGallery: Media[] =
    property.mediaGallery?.filter((m): m is Media => typeof m !== 'number') ?? []

  const amenities: Amenity[] =
    property.amenities?.filter((a): a is Amenity => typeof a !== 'number') ?? []

  const detailProperty: ListingDetailProperty = {
    id: property.id,
    title: property.title,
    slug: property.slug,
    price: property.price,
    listingStatus: property.listingStatus === 'sold' ? 'sold' : property.listingStatus === 'pending' ? 'pending' : 'active',
    listingType: property.listingType ?? 'for_sale',
    isFeatured: property.isFeatured ?? false,
    propertyType: property.propertyType,
    customPropertyType: property.customPropertyType ?? null,
    propertyStyle: property.propertyStyle ?? null,
    bedrooms: property.bedrooms ?? null,
    bathrooms: property.bathrooms ?? null,
    squareFeet: property.squareFeet ?? null,
    lotSizeAcres: property.lotSizeAcres ?? null,
    yearBuilt: property.yearBuilt ?? null,
    condoFees: property.condoFees ?? null,
    poolYn: property.poolYn ?? null,
    waterfrontYn: property.waterfrontYn ?? null,
    description: property.description as Record<string, unknown> | null,
    details: property.details as Record<string, unknown> | null,
    address,
    mediaGallery,
    amenities,
    pid: property.pid ?? null,
    subdivisionName: property.subdivisionName ?? null,
  }

  // ---- Related properties: same city → same type ----
  const relatedProperties: PropertyCardData[] = []

  if (config_.includeRelated) {
    const relatedMap = new Map<number, PropertyCardData>()
    const { slug: _slug, ...extraWhere } = config_.where

    if (property.address?.city) {
      const { docs: cityDocs } = await payload.find({
        collection: 'properties',
        depth: 1,
        limit: 6,
        select: propertyCardSelect,
        where: {
          id: { not_equals: property.id },
          listingStatus: { in: ['active', 'pending'] },
          'address.city': { equals: property.address.city },
          ...extraWhere,
        },
      })
      cityDocs.forEach((p) => {
        if (!relatedMap.has(p.id)) relatedMap.set(p.id, toPropertyCardData(p))
      })
    }

    if (relatedMap.size < 6) {
      const existingIds = Array.from(relatedMap.keys())
      const { docs: typeDocs } = await payload.find({
        collection: 'properties',
        depth: 1,
        limit: 6 - relatedMap.size,
        select: propertyCardSelect,
        where: {
          id: { not_in: [property.id, ...existingIds] },
          listingStatus: { in: ['active', 'pending'] },
          propertyType: { equals: property.propertyType },
          ...extraWhere,
        },
      })
      typeDocs.forEach((p) => {
        if (!relatedMap.has(p.id)) relatedMap.set(p.id, toPropertyCardData(p))
      })
    }

    relatedProperties.push(...Array.from(relatedMap.values()))
  }

  const prefix = config_.metadataPrefix ? `${config_.metadataPrefix}: ` : ''
  const title = `${prefix}${property.title}`
  const description = property.title

  return { property: detailProperty, relatedProperties, meta: { title, description } }
}
