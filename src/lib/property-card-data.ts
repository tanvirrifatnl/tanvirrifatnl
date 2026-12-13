import type { PropertyCardData } from '@/components/frontend/ui/PropertyCard/PropertyCard'

type MediaValue =
  | number
  | {
      alt?: null | string
      url?: null | string
    }

type PropertyCardSource = {
  address?: {
    city?: null | string
    streetAddress?: null | string
  }
  bathrooms?: null | number
  bedrooms?: null | number
  id: number
  isFeatured?: null | boolean
  listingStatus?: null | string
  listingType?: null | PropertyCardData['listingType']
  mediaGallery?: null | MediaValue[]
  price: number
  slug: string
  squareFeet?: null | number
  title: string
}

export const propertyCardSelect = {
  id: true,
  title: true,
  slug: true,
  price: true,
  listingType: true,
  listingStatus: true,
  isFeatured: true,
  bedrooms: true,
  bathrooms: true,
  squareFeet: true,
  address: true,
  mediaGallery: true,
} as const

export function toPropertyCardData(property: PropertyCardSource): PropertyCardData {
  const firstMedia = property.mediaGallery?.[0]
  const image = firstMedia && typeof firstMedia !== 'number' ? firstMedia : undefined
  const address = [property.address?.streetAddress, property.address?.city].filter(Boolean).join(', ')
  const status =
    property.listingStatus === 'active' ||
    property.listingStatus === 'pending' ||
    property.listingStatus === 'sold'
      ? property.listingStatus
      : undefined

  return {
    id: property.id,
    title: property.title,
    address,
    price: property.price,
    listingType: property.listingType ?? 'for_sale',
    isFeatured: property.isFeatured ?? false,
    status,
    bedrooms: property.bedrooms ?? null,
    bathrooms: property.bathrooms ?? null,
    squareFeet: property.squareFeet ?? null,
    imageUrl: image?.url ?? null,
    imageAlt: image?.alt ?? null,
    slug: property.slug,
  }
}
