import type { BlogCardData } from '@/components/frontend/ui/BlogCard'

type FeaturedImageValue =
  | number
  | {
      alt?: null | string
      url?: null | string
    }

type BlogCardSource = {
  authorName: string
  category: string
  excerpt?: null | string
  featuredImage?: FeaturedImageValue | null
  id: number
  isFeatured?: null | boolean
  location?: null | string
  publishedAt?: null | string
  readTimeMinutes?: null | number
  slug: string
  title: string
  totalViews?: null | number
}

export const blogCardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  category: true,
  authorName: true,
  location: true,
  publishedAt: true,
  readTimeMinutes: true,
  totalViews: true,
  isFeatured: true,
  featuredImage: true,
} as const

export function toBlogCardData(post: BlogCardSource): BlogCardData {
  const image = post.featuredImage && typeof post.featuredImage !== 'number' ? post.featuredImage : null

  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    category: post.category,
    authorName: post.authorName,
    location: post.location,
    publishedAt: post.publishedAt,
    readTimeMinutes: post.readTimeMinutes,
    totalViews: post.totalViews,
    isFeatured: post.isFeatured ?? false,
    featuredImageUrl: image?.url ?? null,
    featuredImageAlt: image?.alt ?? null,
  }
}
