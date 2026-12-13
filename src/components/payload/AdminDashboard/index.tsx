'use client'

import { Link } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'
import type { DashboardCard, DashboardItem } from '@/lib/admin-dashboard-data'
import {
  AlertIcon,
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  EyeIcon,
  HomeIcon,
  MessageIcon,
  PhoneIcon,
  RefreshIcon,
  UserProfileIcon,
} from '@/icons'
import styles from './index.module.css'

type Tone = DashboardCard['tone']

type SummaryItem = {
  icon: React.ComponentType
  label: string
  tone: Tone
  value: number
}

type SectionGroup = {
  cardKeys: string[]
  key: string
  title: string
}

const sectionGroups: SectionGroup[] = [
  {
    key: 'needs-attention',
    title: 'Needs Attention',
    cardKeys: ['bifs-review', 'showing-requests'],
  },
  {
    key: 'follow-up',
    title: 'Follow Up',
    cardKeys: ['leads-to-contact', 'contacted-needs-showing', 'new-contact-messages'],
  },
  {
    key: 'upcoming',
    title: 'Upcoming & Work',
    cardKeys: ['todays-showings', 'upcoming-open-houses', 'draft-pending-listings'],
  },
]

const cardIcons: Record<string, React.ComponentType> = {
  'bifs-review': EyeIcon,
  'leads-to-contact': PhoneIcon,
  'showing-requests': ClockIcon,
  'todays-showings': CheckIcon,
  'contacted-needs-showing': PhoneIcon,
  'new-contact-messages': MessageIcon,
  'upcoming-open-houses': BuildingIcon,
  'draft-pending-listings': HomeIcon,
}

// ─── TONE HELPERS ─────────────────────────────────────────────────────

const toneModifier: Record<Tone, string> = {
  danger: styles.toneDanger,
  info: styles.toneInfo,
  neutral: styles.toneNeutral,
  success: styles.toneSuccess,
  warning: styles.toneWarning,
}

const summaryToneModifier: Record<Tone, string> = {
  danger: styles.summaryToneDanger,
  info: styles.summaryToneInfo,
  neutral: styles.summaryToneNeutral,
  success: styles.summaryToneInfo,
  warning: styles.summaryToneWarning,
}

// ─── COMPONENT ────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [cards, setCards] = useState<DashboardCard[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(false)
  const [actionError, setActionError] = useState('')
  const [completingTodoKey, setCompletingTodoKey] = useState<string | null>(null)
  const fetchCards = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    setError(false)
    setActionError('')

    try {
      const res = await fetch('/api/admin/dashboard', { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setCards(data.cards)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  const completeTodo = useCallback(async (item: DashboardItem) => {
    if (!item.todo) return

    const todoKey = `${item.todo.collection}:${item.todo.id}`
    setActionError('')
    setCompletingTodoKey(todoKey)

    try {
      const res = await fetch('/api/admin/dashboard/todo', {
        body: JSON.stringify(item.todo),
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })

      if (!res.ok) throw new Error('Failed to mark todo done')

      setCards((currentCards) =>
        currentCards.map((card) => {
          const nextItems = card.items.filter(
            (cardItem) =>
              !cardItem.todo ||
              `${cardItem.todo.collection}:${cardItem.todo.id}` !== todoKey,
          )
          const removedCount = card.items.length - nextItems.length

          if (removedCount === 0) return card

          return {
            ...card,
            items: nextItems,
            totalDocs: Math.max(0, card.totalDocs - removedCount),
          }
        }),
      )
      void fetchCards(true)
    } catch {
      setActionError('Could not mark that item done. Please try again.')
    } finally {
      setCompletingTodoKey(null)
    }
  }, [fetchCards])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void fetchCards()
    }, 0)
    const handleFocus = () => fetchCards(true)
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void fetchCards(true)
    }

    window.addEventListener('focus', handleFocus)
    window.addEventListener('pageshow', handlePageShow)

    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [fetchCards])

  // ─── Error state ───
  if (error && cards.length === 0) {
    return (
      <section className={styles.wrapperError}>
        <div className={styles.errorIcon}>
          <AlertIcon />
        </div>
        <p className={styles.errorText}>Dashboard could not be loaded.</p>
      </section>
    )
  }

  // ─── Loading state ───
  if (loading && cards.length === 0) {
    return (
      <section className={styles.wrapper}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>Admin Dashboard</span>
          <h2 className={styles.title}>Daily Command Center</h2>
        </div>
        <div className={styles.summary}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${styles.summaryItem} ${styles.skeleton}`} />
          ))}
        </div>
        <div className={styles.sectionGrid}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${styles.card} ${styles.skeleton}`}>
              <div className={styles.cardHeader} />
              <div className={styles.cardBody}>
                <div className={styles.cardItem} />
                <div className={styles.cardItem} />
              </div>
            </div>
          ))}
        </div>
      </section>
    )
  }

  const cardsByKey = new Map(cards.map((c) => [c.key, c]))
  const cardTotal = (key: string) => cardsByKey.get(key)?.totalDocs ?? 0

  const summaryItems: SummaryItem[] = [
    {
      label: 'Urgent',
      value: cardTotal('bifs-review') + cardTotal('showing-requests'),
      icon: AlertIcon,
      tone: 'danger',
    },
    {
      label: 'Lead Follow Up',
      value: cardTotal('leads-to-contact') + cardTotal('contacted-needs-showing'),
      icon: UserProfileIcon,
      tone: 'warning',
    },
    {
      label: "Today's Showings",
      value: cardTotal('todays-showings'),
      icon: CalendarIcon,
      tone: 'info',
    },
    {
      label: 'Listing Work',
      value: cardTotal('draft-pending-listings'),
      icon: HomeIcon,
      tone: 'neutral',
    },
  ]

  return (
    <section className={styles.wrapper}>
      {/* ─── Header ─── */}
      <div className={styles.header}>
        <div className={styles.headerRow}>
          <div>
            <span className={styles.eyebrow}>Admin Dashboard</span>
            <h2 className={styles.title}>Daily Command Center</h2>
            <p className={styles.subtitle}>
              Priority work across leads, showings, messages, and listings.
            </p>
          </div>
          <div className={styles.headerActions}>
            <button
              className={`${styles.refreshBtn} ${refreshing ? styles.refreshBtnActive : ''}`}
              onClick={() => fetchCards(true)}
              disabled={refreshing}
              type="button"
              aria-label="Refresh dashboard"
              title="Refresh dashboard"
            >
              <RefreshIcon />
            </button>
          </div>
        </div>
        {actionError ? (
          <p className={styles.actionError} role="alert">
            {actionError}
          </p>
        ) : null}
      </div>

      {/* ─── Summary Bar ─── */}
      <div className={styles.summary}>
        {summaryItems.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              className={`${styles.summaryItem} ${summaryToneModifier[item.tone]}`}
            >
              <div className={styles.summaryIcon}>
                <Icon />
              </div>
              <div className={styles.summaryInfo}>
                <span className={styles.summaryLabel}>{item.label}</span>
                <strong className={styles.summaryValue}>{item.value}</strong>
              </div>
            </div>
          )
        })}
      </div>

      {/* ─── Sections ─── */}
      {sectionGroups.map((group) => {
        const groupCards = group.cardKeys
          .map((key) => cardsByKey.get(key))
          .filter((c): c is DashboardCard => !!c)

        if (groupCards.length === 0) return null

        return (
          <div key={group.key} className={styles.section}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionTitle}>{group.title}</span>
              <span className={styles.sectionDivider} />
            </div>
            <div className={styles.sectionGrid}>
              {groupCards.map((card) => {
                const CardIcon = cardIcons[card.key]

                return (
                  <article key={card.key} className={`${styles.card} ${toneModifier[card.tone]}`}>
                    <Link className={styles.cardHeader} href={card.href}>
                      <div className={styles.cardHeaderLeft}>
                        {CardIcon ? (
                          <div className={styles.cardIcon}>
                            <CardIcon />
                          </div>
                        ) : null}
                        <span className={styles.cardTitle}>{card.title}</span>
                      </div>
                      <strong className={styles.cardCount}>{card.totalDocs}</strong>
                    </Link>

                    <div className={styles.cardBody}>
                      {card.items.length > 0 ? (
                        card.items.map((item, index) => {
                          const todoKey = item.todo
                            ? `${item.todo.collection}:${item.todo.id}`
                            : undefined
                          const rowKey = `${card.key}:${todoKey ?? 'link'}:${item.href}:${index}`
                          const isCompleting = todoKey === completingTodoKey

                          return (
                            <div key={rowKey} className={styles.cardItem}>
                              <Link className={styles.cardItemLink} href={item.href}>
                                <span className={styles.cardItemTitle}>{item.title}</span>
                                {item.meta ? (
                                  <span className={styles.cardItemMeta}>{item.meta}</span>
                                ) : null}
                              </Link>
                              {item.badge ? (
                                <span className={styles.cardBadge}>{item.badge}</span>
                              ) : null}
                              {item.todo ? (
                                <button
                                  className={styles.todoButton}
                                  type="button"
                                  disabled={isCompleting}
                                  aria-label={`Mark ${item.title} done`}
                                  title="Mark done"
                                  onClick={() => completeTodo(item)}
                                >
                                  <CheckIcon />
                                </button>
                              ) : null}
                            </div>
                          )
                        })
                      ) : (
                        <p className={styles.cardEmpty}>{card.emptyLabel}</p>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )
      })}
    </section>
  )
}
