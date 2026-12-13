import { getPayload } from 'payload'
import config from '@payload-config'
import { auth } from '@/auth'
import ListingArchive, {
  type ListingArchiveProperty,
} from '@/components/frontend/section/Listing/ListingArchive'
import { propertyCardSelect, toPropertyCardData } from '@/lib/property-card-data'

export const metadata = {
  title: 'Listings',
  description: 'Browse active and pending properties available through Tanvir Rifat Realtor.',
}

export default async function ListingPage() {
  const payload = await getPayload({ config })

  const [session, { docs }] = await Promise.all([
    auth(),
    payload.find({
      collection: 'properties',
      depth: 1,
      limit: 100,
      select: {
        ...propertyCardSelect,
        propertyType: true,
        customPropertyType: true,
        propertyStyle: true,
      },
      sort: ['-isFeatured', '-updatedAt'],
      where: {
        listingStatus: { in: ['active', 'pending'] },
      },
    }),
  ])

  let savedIds: number[] = []
  if (session?.user?.clientId) {
    const { docs: savedDocs } = await payload.find({
      collection: 'saved-listings',
      depth: 0,
      limit: 100,
      overrideAccess: true,
      where: { client: { equals: session.user.clientId } },
    })
    savedIds = savedDocs.map((doc) =>
      typeof doc.property === 'object' ? doc.property.id : doc.property,
    )
  }

  const properties: ListingArchiveProperty[] = docs.map((property) => {
    const city = property.address?.city?.trim() || null
    const listingStatus = property.listingStatus === 'pending' ? 'pending' : 'active'

    return {
      ...toPropertyCardData(property),
      status: listingStatus,
      listingStatus,
      propertyType: property.propertyType,
      customPropertyType: property.customPropertyType ?? null,
      propertyStyle: property.propertyStyle ?? null,
      city,
    }
  })

  return <ListingArchive properties={properties} savedIds={savedIds} />
}
