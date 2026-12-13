'use client'

import { useMemo, useState } from 'react'
import ArchiveFilters, {
  type FilterField,
  type FilterValues,
} from '@/components/frontend/ui/ArchiveFilters'
import ArchiveLayout from '@/components/frontend/layout/ArchiveLayout'
import BlogCard, { type BlogCardData } from '@/components/frontend/ui/BlogCard'

export type BlogArchivePost = BlogCardData

type Props = {
  posts: BlogArchivePost[]
}

const PAGE_SIZE = 9

const initialFilters: FilterValues = {
  search: '',
  category: 'all',
  authorName: 'all',
  location: 'all',
  dateRange: 'all',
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

const dateRangeOptions = [
  { value: '30', label: 'Past 30 days' },
  { value: '90', label: 'Past 90 days' },
  { value: 'year', label: 'This year' },
]

function getUniqueValues(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort(
    (a, b) => a.localeCompare(b),
  )
}

function isWithinDateRange(value: string | null | undefined, range: string) {
  if (range === 'all') return true
  if (!value) return false

  const publishedAt = new Date(value)
  if (Number.isNaN(publishedAt.getTime())) return false

  const now = new Date()

  if (range === '30') {
    const cutoff = new Date(now)
    cutoff.setDate(cutoff.getDate() - 30)
    return publishedAt >= cutoff
  }

  if (range === '90') {
    const cutoff = new Date(now)
    cutoff.setDate(cutoff.getDate() - 90)
    return publishedAt >= cutoff
  }

  if (range === 'year') {
    return publishedAt.getFullYear() === now.getFullYear()
  }

  return true
}

export default function BlogArchive({ posts }: Props) {
  const [filters, setFilters] = useState<FilterValues>(initialFilters)
  const [page, setPage] = useState(1)

  const options = useMemo(
    () => ({
      categories: getUniqueValues(posts.map((post) => post.category)),
      authors: getUniqueValues(posts.map((post) => post.authorName)),
      locations: getUniqueValues(posts.map((post) => post.location)),
    }),
    [posts],
  )

  const fields: FilterField[] = useMemo(
    () => [
      {
        type: 'search',
        key: 'search',
        label: 'Search',
        placeholder: 'Search articles, authors, or topics',
        primary: true,
      },
      {
        type: 'select',
        key: 'category',
        label: 'Category',
        placeholder: 'All categories',
        primary: true,
        options: options.categories.map((category) => ({
          value: category,
          label: categoryLabels[category] ?? category,
        })),
      },
      {
        type: 'select',
        key: 'dateRange',
        label: 'Date',
        placeholder: 'Any time',
        primary: true,
        options: dateRangeOptions,
      },
      {
        type: 'select',
        key: 'authorName',
        label: 'Author',
        placeholder: 'All authors',
        options: options.authors.map((author) => ({ value: author, label: author })),
      },
      {
        type: 'select',
        key: 'location',
        label: 'Location',
        placeholder: 'All locations',
        options: options.locations.map((location) => ({ value: location, label: location })),
      },
    ],
    [options],
  )

  const filteredPosts = useMemo(() => {
    const search = filters.search.trim().toLowerCase()

    return posts.filter((post) => {
      const searchable = [
        post.title,
        post.excerpt,
        post.authorName,
        post.location,
        categoryLabels[post.category],
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return (
        (!search || searchable.includes(search)) &&
        (filters.category === 'all' || post.category === filters.category) &&
        (filters.authorName === 'all' || post.authorName === filters.authorName) &&
        (filters.location === 'all' || post.location === filters.location) &&
        isWithinDateRange(post.publishedAt, filters.dateRange)
      )
    })
  }, [filters, posts])

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedPosts = filteredPosts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const hasActiveFilters = JSON.stringify(filters) !== JSON.stringify(initialFilters)

  function updateFilter(key: string, value: string) {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  function resetFilters() {
    setFilters(initialFilters)
    setPage(1)
  }

  return (
    <ArchiveLayout
      eyebrow="Articles"
      title="Real Estate Guides and Market Notes"
      subtitle="Browse buying advice, selling strategy, neighborhood notes, and local market updates from Tanvir Rifat Realtor."
      filters={
        <ArchiveFilters
          fields={fields}
          values={filters}
          onChange={updateFilter}
          onClear={resetFilters}
          hasActiveFilters={hasActiveFilters}
          resultLabel={`${filteredPosts.length} articles`}
          ariaLabel="Blog filters"
        />
      }
      isEmpty={filteredPosts.length === 0}
      emptyState={{
        title: 'No articles match those filters',
        description: 'Try a broader search term, a different category, or clear the date filter.',
      }}
      onResetFilters={resetFilters}
      page={currentPage}
      totalPages={totalPages}
      onPageChange={setPage}
    >
      {paginatedPosts.map((post) => (
        <BlogCard key={post.id} post={post} />
      ))}
    </ArchiveLayout>
  )
}
