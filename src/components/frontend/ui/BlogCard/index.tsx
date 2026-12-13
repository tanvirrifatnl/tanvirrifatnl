import Image from 'next/image'
import Link from 'next/link'

import styles from './index.module.css'

export type BlogCardData = {
  authorName: string
  category: string
  excerpt: string | null | undefined
  featuredImageAlt: string | null | undefined
  featuredImageUrl: string | null | undefined
  id: number
  isFeatured: boolean
  location: string | null | undefined
  publishedAt: string | null | undefined
  readTimeMinutes: number | null | undefined
  slug: string
  title: string
  totalViews: number | null | undefined
}

type BlogCardProps = {
  post: BlogCardData
  variant?: 'featured' | 'standard' | 'compact'
}

function formatDate(value: string | null | undefined) {
  if (!value) return null
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

function formatCategory(value: string) {
  return value.replace(/-/g, ' ')
}

function ArrowRight({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export default function BlogCard({ post, variant = 'standard' }: BlogCardProps) {
  const href = `/blogs/${post.slug}`
  const publishedDate = formatDate(post.publishedAt) || 'Recently published'
  const hasImage = Boolean(post.featuredImageUrl)
  const isFeatured = variant === 'featured'

  if (variant === 'compact') {
    return (
      <Link href={href} className={styles.compact} aria-label={`Read ${post.title}`}>
        <div className={styles.compactMedia}>
          {hasImage ? (
            <Image
              src={post.featuredImageUrl!}
              alt={post.featuredImageAlt || post.title}
              fill
              className={styles.compactImage}
              sizes="120px"
              unoptimized
            />
          ) : (
            <div className={styles.compactFallback} aria-hidden="true" />
          )}
        </div>

        <div className={styles.compactBody}>
          <time className={styles.compactDate} dateTime={post.publishedAt ?? undefined}>
            {publishedDate}
          </time>
          <h3 className={styles.compactTitle}>{post.title}</h3>
          <div className={styles.compactMeta}>
            <span className={styles.compactAuthor}>{post.authorName}</span>
            <span className={styles.compactReadMore}>
              Read more
              <ArrowRight className={styles.compactArrow} />
            </span>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <article className={styles.card} data-variant={variant}>
      <Link href={href} className={styles.cardLink} aria-label={`Read ${post.title}`} />

      <div className={styles.media}>
        {hasImage ? (
          <Image
            src={post.featuredImageUrl!}
            alt={post.featuredImageAlt || post.title}
            fill
            className={styles.image}
            sizes={
              isFeatured
                ? '(max-width: 900px) 100vw, 50vw'
                : '(max-width: 700px) 100vw, (max-width: 1024px) 50vw, 33vw'
            }
            unoptimized
          />
        ) : (
          <div className={styles.placeholder} aria-hidden="true" />
        )}
      </div>

      <div className={styles.content}>
        {isFeatured && post.category && (
          <span className={styles.badge}>{formatCategory(post.category)}</span>
        )}

        <time className={styles.date} dateTime={post.publishedAt ?? undefined}>
          {publishedDate}
        </time>

        <h3 className={styles.title}>{post.title}</h3>

        {isFeatured && post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}

        <div className={styles.divider} />

        <div className={styles.footer}>
          <span className={styles.author}>{post.authorName}</span>
          <span className={styles.readMore}>
            Read more
            <ArrowRight className={styles.arrow} />
          </span>
        </div>
      </div>
    </article>
  )
}
