import Image from 'next/image'
import Link from 'next/link'
import Container from '@/components/frontend/layout/Container'
import RichTextRenderer from '@/components/frontend/ui/RichTextRenderer'
import BlogCard, { type BlogCardData } from '@/components/frontend/ui/BlogCard'
import ShareButtons from '@/components/frontend/ui/ShareButtons'
import styles from './index.module.css'

type MediaDoc = {
  id: number
  alt: string
  url?: string | null
  width?: number | null
  height?: number | null
}

export type BlogDetailPost = {
  id: number
  title: string
  slug: string
  excerpt: string | null
  category: string
  content: Record<string, unknown> | null
  featuredImage: MediaDoc | null
  authorName: string
  location: string | null
  publishedAt: string | null
  readTimeMinutes: number | null
  totalViews: number | null
  isFeatured: boolean
}

type Props = {
  post: BlogDetailPost
  relatedPosts?: BlogCardData[]
}

const categoryLabels: Record<string, string> = {
  'buying-guide': 'Buying Guide',
  'selling-guide': 'Selling Guide',
  market: 'Market',
  'first-time-buyer': 'First-Time Buyer',
  'local-tip': 'Local Tip',
  investment: 'Investment',
  neighborhoods: 'Neighborhoods',
}

function formatDate(value: string | null | undefined) {
  if (!value) return null
  return new Intl.DateTimeFormat('en-CA', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

export default function BlogDetail({ post, relatedPosts = [] }: Props) {
  const categoryLabel = categoryLabels[post.category] ?? post.category
  const publishedDate = formatDate(post.publishedAt)
  const readTime = Math.max(1, Math.round(post.readTimeMinutes ?? 1))
  const initial = post.authorName?.trim().charAt(0).toUpperCase() || 'A'

  return (
    <div className={styles.bdPage}>
      <Container>
        {/* Grid Layout starts here */}
        <div className={styles.bdLayout}>

          {/* LEFT COLUMN: Header, Hero Image, Content */}
          <div className={styles.bdMain}>
            {/* Header */}
            <header className={styles.bdHeader}>
              <span className={styles.bdBadge}>{categoryLabel}</span>
              <h1 className={styles.bdTitle}>{post.title}</h1>
              {post.excerpt && <p className={styles.bdLead}>{post.excerpt}</p>}

              <div className={styles.bdByline}>
                <span className={styles.bdAvatar} aria-hidden="true">
                  {initial}
                </span>
                <div className={styles.bdBylineText}>
                  <strong>{post.authorName}</strong>
                  <span>
                    {[publishedDate, post.location, `${readTime} min read`]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
              </div>
            </header>

            {/* Hero Image - Now renders in original aspect ratio */}
            {post.featuredImage?.url && (
              <figure className={styles.bdHero}>
                <Image
                  src={post.featuredImage.url}
                  alt={post.featuredImage.alt || post.title}
                  width={post.featuredImage.width || 1200}
                  height={post.featuredImage.height || 675}
                  className={styles.bdHeroImage}
                  sizes="(max-width: 1200px) 100vw, 900px"
                  priority
                  unoptimized
                />
              </figure>
            )}

            {/* Content */}
            <article className={styles.bdArticle}>
              {post.content ? (
                <RichTextRenderer data={post.content} className={styles.bdContent} />
              ) : (
                <p className={styles.bdEmpty}>This article has no content yet.</p>
              )}
            </article>
          </div>

          {/* RIGHT COLUMN: Sticky Sidebar */}
          <aside className={styles.bdAside} aria-label="Article sidebar">
            <div className={styles.bdAsideInner}>
              <div className={styles.bdCard}>
                <ShareButtons title={post.title} />
              </div>

              {relatedPosts.length > 0 && (
                <section className={styles.bdCard} aria-labelledby="bd-related-title">
                  <div className={styles.bdRelatedHead}>
                    <h2 id="bd-related-title" className={styles.bdCardTitle}>
                      Related articles
                    </h2>
                    <Link href="/blogs" className={styles.bdRelatedLink}>
                      View all
                    </Link>
                  </div>

                  <div className={styles.bdRelatedList}>
                    {relatedPosts.map((related) => (
                      <BlogCard key={related.id} post={related} variant="compact" />
                    ))}
                  </div>
                </section>
              )}

              <div className={`${styles.bdCard} ${styles.bdCta}`}>
                <h2 className={styles.bdCtaTitle}>Thinking of buying or selling?</h2>
                <p className={styles.bdCtaText}>
                  Talk to a local agent and get advice that fits your situation.
                </p>
                <Link href="/contact" className={styles.bdCtaButton}>
                  Get in touch
                </Link>
              </div>
            </div>
          </aside>

        </div>
      </Container>
    </div>
  )
}
