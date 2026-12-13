'use client'

import {
  HeartIcon,
  CalendarIcon,
  MessageIcon,
  FileTextIcon,
} from '@/icons'
import type { ReactNode } from 'react'

import styles from './index.module.css'

export type TimelineEvent = {
  id: string
  type: 'saved' | 'appointment' | 'inquiry' | 'bif'
  title: string
  description: string
  timestamp: string
  href?: string
}

type Props = {
  events: TimelineEvent[]
}

const typeConfig: Record<
  TimelineEvent['type'],
  { icon: ReactNode; className: string }
> = {
  saved: {
    icon: <HeartIcon />,
    className: 'saved',
  },
  appointment: {
    icon: <CalendarIcon />,
    className: 'appointment',
  },
  inquiry: {
    icon: <MessageIcon />,
    className: 'inquiry',
  },
  bif: {
    icon: <FileTextIcon />,
    className: 'bif',
  },
}

function formatRelativeTime(iso: string) {
  const now = Date.now()
  const date = new Date(iso).getTime()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`

  return new Date(iso).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
  })
}

export default function ActivityTimeline({ events }: Props) {
  if (events.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyText}>No recent activity.</p>
      </div>
    )
  }

  const sorted = [...events].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  )

  return (
    <div className={styles.timeline}>
      {sorted.map((event) => {
        const config = typeConfig[event.type]
        const content = (
          <div className={`${styles.item} ${styles[config.className]}`}>
            <div className={styles.dot}>{config.icon}</div>
            <div className={styles.body}>
              <p className={styles.title}>{event.title}</p>
              {event.description && (
                <p className={styles.description}>{event.description}</p>
              )}
            </div>
            <time className={styles.time}>{formatRelativeTime(event.timestamp)}</time>
          </div>
        )

        if (event.href) {
          return (
            <a key={event.id} href={event.href} className={styles.link}>
              {content}
            </a>
          )
        }

        return <div key={event.id}>{content}</div>
      })}
    </div>
  )
}
