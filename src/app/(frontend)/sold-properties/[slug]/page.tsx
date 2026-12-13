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
    where: { slug: { equals: slug }, listingStatus: { equals: 'sold' } },
    metadataPrefix: 'Sold',
  })
  return { title: meta.title, description: meta.description }
}

export default async function SoldPropertySlugPage({ params }: Props) {
  const { slug } = await params
  const { property } = await fetchPropertyDetail({
    slug,
    where: { slug: { equals: slug }, listingStatus: { equals: 'sold' } },
  })
  return <ListingDetail property={property} />
}
