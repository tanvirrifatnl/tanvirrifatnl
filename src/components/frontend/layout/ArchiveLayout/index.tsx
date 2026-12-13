'use client'

import type { ReactNode } from 'react'
import Container from '@/components/frontend/layout/Container'
import Button from '@/components/frontend/ui/Button'
import Title from '@/components/frontend/ui/Title'
import Pagination from '@/components/frontend/ui/Pagination'
import styles from './index.module.css'

type EmptyState = {
  title: string
  description: string
  resetLabel?: string
}

type Props = {
  eyebrow: string
  title: string
  subtitle: string
  /** Rendered filter bar, e.g. <ArchiveFilters ... /> */
  filters: ReactNode
  /** True when there are zero results after filtering */
  isEmpty: boolean
  emptyState: EmptyState
  onResetFilters: () => void
  /** Grid of result items, e.g. mapped PropertyCard / BlogCard */
  children: ReactNode
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export default function ArchiveLayout({
  eyebrow,
  title,
  subtitle,
  filters,
  isEmpty,
  emptyState,
  onResetFilters,
  children,
  page,
  totalPages,
  onPageChange,
}: Props) {
  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.wrapper}>
          <Title eyebrow={eyebrow} title={title} subtitle={subtitle} className={styles.title} />

          {filters}

          {!isEmpty ? (
            <>
              <div className={styles.grid}>{children}</div>
              <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
            </>
          ) : (
            <div className={styles.emptyState}>
              <h3>{emptyState.title}</h3>
              <p>{emptyState.description}</p>
              <Button type="button" variant="secondary" size="md" onClick={onResetFilters}>
                {emptyState.resetLabel ?? 'Reset search'}
              </Button>
            </div>
          )}
        </div>
      </Container>
    </section>
  )
}
