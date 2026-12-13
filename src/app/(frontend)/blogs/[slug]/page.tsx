import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { Metadata } from 'next' // <-- ADD THIS IMPORT
import BlogDetail, {
  type BlogDetailPost,
} from '@/components/frontend/section/Blogs/BlogDetail'
import type { BlogCardData } from '@/components/frontend/ui/BlogCard'

export const revalidate = 3600

type Props = {
  params: Promise<{ slug: string }>
}

// <-- ADD THE RETURN TYPE HERE
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'blog-posts',
    depth: 0,
    limit: 1,
    where: {
      slug: { equals: slug },
      status: { equals: 'published' },
    },
  })

  if (!docs[0]) {
    return { title: 'Post Not Found' }
  }

  return {
    title: docs[0].title,
    description: docs[0].excerpt ?? docs[0].title,
  }
}

export default async function BlogSlugPage({ params }: Props) {
  const { slug } = await params
  const payload = await getPayload({ config })

  const { docs } = await payload.find({
    collection: 'blog-posts',
    depth: 1,
    limit: 1,
    where: {
      slug: { equals: slug },
      status: { equals: 'published' },
    },
  })

  if (!docs[0]) notFound()

  const post = docs[0]

  const featuredImage =
    post.featuredImage && typeof post.featuredImage !== 'number' && post.featuredImage.url
      ? {
          id: post.featuredImage.id,
          alt: post.featuredImage.alt,
          url: post.featuredImage.url,
          width: post.featuredImage.width ?? 1200,
          height: post.featuredImage.height ?? 675,
        }
      : null

  const detailPost: BlogDetailPost = {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? null,
    category: post.category,
    content: post.content as Record<string, unknown> | null,
    featuredImage,
    authorName: post.authorName,
    location: post.location ?? null,
    publishedAt: post.publishedAt ?? null,
    readTimeMinutes: post.readTimeMinutes ?? null,
    totalViews: post.totalViews ?? null,
    isFeatured: post.isFeatured ?? false,
  }

  const { docs: related } = await payload.find({
    collection: 'blog-posts',
    depth: 1,
    limit: 3,
    sort: '-publishedAt',
    where: {
      slug: { not_equals: slug },
      category: { equals: post.category },
      status: { equals: 'published' },
    },
  })

  let relatedDocs = related
  if (relatedDocs.length === 0) {
    const { docs: fallback } = await payload.find({
      collection: 'blog-posts',
      depth: 1,
      limit: 3,
      sort: '-publishedAt',
      where: {
        slug: { not_equals: slug },
        status: { equals: 'published' },
      },
    })
    relatedDocs = fallback
  }

  const relatedPosts: BlogCardData[] = relatedDocs.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt ?? null,
    category: p.category,
    authorName: p.authorName,
    publishedAt: p.publishedAt ?? null,
    readTimeMinutes: p.readTimeMinutes ?? null,
    featuredImageAlt: (p.featuredImage && typeof p.featuredImage !== 'number') ? p.featuredImage.alt : null,
    featuredImageUrl: (p.featuredImage && typeof p.featuredImage !== 'number' && p.featuredImage.url) ? p.featuredImage.url : null,
    isFeatured: p.isFeatured ?? false,
    location: p.location ?? null,
    totalViews: p.totalViews ?? null,
  }))

  return <BlogDetail post={detailPost} relatedPosts={relatedPosts} />
}
