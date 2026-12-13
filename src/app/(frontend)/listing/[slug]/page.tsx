import { fetchPropertyDetail } from '@/lib/fetch-property-detail'
import ListingDetail from '@/components/frontend/section/Listing/ListingDetail'

export const revalidate = 3600

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const { meta } = await fetchPropertyDetail({
    slug,
    where: { slug: { equals: slug }, listingStatus: { in: ['active', 'pending'] } },
    includeRelated: true,
  })
  return { title: meta.title, description: meta.description }
}

export default async function ListingSlugPage({ params }: Props) {
  const { slug } = await params
  const { property, relatedProperties } = await fetchPropertyDetail({
    slug,
    where: { slug: { equals: slug }, listingStatus: { in: ['active', 'pending'] } },
    includeRelated: true,
  })
  return <ListingDetail property={property} relatedProperties={relatedProperties} />
}
