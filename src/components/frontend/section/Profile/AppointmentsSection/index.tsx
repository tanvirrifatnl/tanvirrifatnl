'use client'

import { CalendarIcon, MapPinIcon } from '@/icons'
import styles from './index.module.css'

type AppointmentDoc = {
  id: number
  visitorName: string
  visitorEmail: string
  requestedDateTime: string
  status?: string | null
  property:
    | number
    | {
        id: number
        title: string
        slug: string
        address?: {
          streetAddress?: string | null
          city?: string | null
        } | null
      }
}

type Props = {
  appointments: AppointmentDoc[]
}

const statusLabels: Record<string, { label: string; className: string }> = {
  requested: { label: 'Requested', className: 'requested' },
  confirmed: { label: 'Confirmed', className: 'confirmed' },
  cancelled: { label: 'Cancelled', className: 'cancelled' },
  completed: { label: 'Completed', className: 'completed' },
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('en-CA', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function AppointmentsSection({ appointments }: Props) {
  if (appointments.length === 0) {
    return (
      <div className={styles.empty}>
        <CalendarIcon className={styles.emptyIcon} />
        <p className={styles.emptyTitle}>No appointments yet</p>
        <p className={styles.emptyText}>
          Schedule a showing from any property page.
        </p>
      </div>
    )
  }

  return (
    <div className={styles.list}>
      {appointments.map((apt) => {
        const property =
          typeof apt.property === 'object' ? apt.property : null
        const statusInfo = statusLabels[apt.status ?? ''] ?? {
          label: apt.status ?? 'Unknown',
          className: 'unknown',
        }
        const address = property
          ? [property.address?.streetAddress, property.address?.city]
              .filter(Boolean)
              .join(', ')
          : null

        return (
          <div key={apt.id} className={styles.item}>
            <div className={styles.itemHeader}>
              <CalendarIcon className={styles.calIcon} />
              <div className={styles.dateTime}>
                <span className={styles.date}>{formatDate(apt.requestedDateTime)}</span>
                <span className={styles.time}>{formatTime(apt.requestedDateTime)}</span>
              </div>
              <span className={`${styles.badge} ${styles[statusInfo.className]}`}>
                {statusInfo.label}
              </span>
            </div>

            {property && (
              <a href={`/listing/${property.slug}`} className={styles.propertyLink}>
                <MapPinIcon className={styles.pinIcon} />
                <span>{property.title}</span>
                {address && <span className={styles.propAddress}>{address}</span>}
              </a>
            )}
          </div>
        )
      })}
    </div>
  )
}
