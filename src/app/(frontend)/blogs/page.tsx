import { getPayload } from 'payload'
import config from '@payload-config'

export const revalidate = 3600
import BlogArchive, { type BlogArchivePost } from '@/components/frontend/section/Blogs/BlogArchive'
import { blogCardSelect, toBlogCardData } from '@/lib/blog-card-data'

export const metadata = {
  title: 'Blogs',
  description: 'Read Tanvir Rifat Realtor guides, market updates, and local property insights.',
}

export default async function BlogsPage() {
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'blog-posts',
    depth: 1,
    limit: 100,
    select: blogCardSelect,
    sort: ['-isFeatured', '-publishedAt'],
    where: {
      status: { equals: 'published' },
    },
  })

  const posts: BlogArchivePost[] = docs.map(toBlogCardData)

  return <BlogArchive posts={posts} />
}
