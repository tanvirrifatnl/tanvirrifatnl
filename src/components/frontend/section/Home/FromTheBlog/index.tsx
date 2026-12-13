import BlogCard, { type BlogCardData } from '@/components/frontend/ui/BlogCard'
import Button from '@/components/frontend/ui/Button'
import Title from '@/components/frontend/ui/Title'
import { ArrowTopRightIcon } from '@/icons'
import Container from '@/components/frontend/layout/Container'
import styles from './index.module.css'

type FromTheBlogProps = {
  posts: BlogCardData[]
}

export default function FromTheBlog({ posts }: FromTheBlogProps) {
  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.wrapper}>
          <Title
            title="From the Blog"
            subtitle="Local real estate notes, buying guides, and market updates for Newfoundland."
            eyebrow="Articles"
            className={styles.title}
          />

          {posts.length === 0 ? (
            <p className={styles.emptyMessage}>No blog posts yet!</p>
          ) : (
            <>
              <div className={styles.grid}>
                {posts.map((post) => (
                  <BlogCard key={post.id} post={post} variant={"standard"} />
                ))}
              </div>

              <div className={styles.footer}>
                <Button
                  href="/blogs"
                  size="md"
                  variant="secondary"
                  rightIcon={<ArrowTopRightIcon size={20} />}
                >
                  More Blogs
                </Button>
              </div>
            </>
          )}
        </div>
      </Container>
    </section>
  )
}
