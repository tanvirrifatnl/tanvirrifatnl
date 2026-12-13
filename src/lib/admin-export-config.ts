import type { CollectionConfig } from 'payload'

export const EXPORT_COLLECTION_SLUGS = [
  'users',
  'media',
  'properties',
  'clients',
  'client-avatars',
  'amenities',
  'neighborhoods',
  'contact-submissions',
  'showing-appointments',
  'open-houses',
  'testimonials',
  'blog-posts',
  'buyer-intake-form-submissions',
  'saved-listings',
  'referrals',
  'reward-coupons',
  'newsletter-subscribers',
  'newsletter-campaigns',
] as const

export type ExportCollectionSlug = (typeof EXPORT_COLLECTION_SLUGS)[number]

const exportCollectionSet = new Set<string>(EXPORT_COLLECTION_SLUGS)
const collectionExportButton = '/components/payload/CollectionExportButton'

export function isExportCollectionSlug(slug: string): slug is ExportCollectionSlug {
  return exportCollectionSet.has(slug)
}

export function withCollectionExportAction<T extends CollectionConfig>(collection: T): T {
  const beforeList = collection.admin?.components?.beforeList ?? []

  return {
    ...collection,
    admin: {
      ...collection.admin,
      components: {
        ...collection.admin?.components,
        beforeList: beforeList.includes(collectionExportButton)
          ? beforeList
          : [...beforeList, collectionExportButton],
      },
    },
  }
}
