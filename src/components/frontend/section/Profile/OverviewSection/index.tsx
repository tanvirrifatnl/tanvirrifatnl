'use client'

import type { ReactNode } from 'react'

import styles from './index.module.css'

type StatCard = {
  label: string
  value: ReactNode
  icon: ReactNode
  tabId?: string
  accent?: boolean
}

type Props = {
  stats: StatCard[]
  onTabClick?: (tabId: string) => void
}

export default function OverviewSection({ stats, onTabClick }: Props) {
  if (stats.length === 0) return null

  return (
    <div className={styles.grid}>
      {stats.map((stat) => {
        const content = (
          <div className={`${styles.card} ${stat.accent ? styles.accent : ''}`}>
            <div className={styles.iconWrap}>{stat.icon}</div>
            <div className={styles.info}>
              <span className={styles.value}>{stat.value}</span>
              <span className={styles.label}>{stat.label}</span>
            </div>
          </div>
        )

        if (stat.tabId) {
          return (
            <button
              key={stat.label}
              type="button"
              className={styles.link}
              onClick={() => onTabClick?.(stat.tabId!)}
            >
              {content}
            </button>
          )
        }

        return <div key={stat.label}>{content}</div>
      })}
    </div>
  )
}
