import { getPayload } from 'payload'
import config from '@payload-config'

export const revalidate = 3600
import SoldPropertiesArchive, {
  type SoldArchiveProperty,
} from '@/components/frontend/section/SoldProperties/SoldPropertiesArchive'
import { propertyCardSelect, toPropertyCardData } from '@/lib/property-card-data'

export const metadata = {
  title: 'Sold Properties',
  description: 'Explore properties successfully sold by Tanvir Rifat Realtor.',
}

export default async function SoldPropertiesPage() {
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'properties',
    depth: 1,
    limit: 100,
    select: {
      ...propertyCardSelect,
      propertyType: true,
      customPropertyType: true,
      propertyStyle: true,
    },
    sort: '-updatedAt',
    where: {
      listingStatus: { equals: 'sold' },
    },
  })

  const properties: SoldArchiveProperty[] = docs.map((property) => {
    const city = property.address?.city?.trim() || null

    return {
      ...toPropertyCardData(property),
      status: 'sold',
      listingStatus: 'sold',
      propertyType: property.propertyType,
      customPropertyType: property.customPropertyType ?? null,
      propertyStyle: property.propertyStyle ?? null,
      city,
    }
  })

  return <SoldPropertiesArchive properties={properties} />
}
