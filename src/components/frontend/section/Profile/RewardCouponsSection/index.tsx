'use client'

import { DollarIcon, GiftIcon } from '@/icons'
import styles from './index.module.css'

type RewardCouponDoc = {
  id: number
  amount: number
  currency: string
  status?: string | null
  issuedAt?: string | null
  expiresAt?: string | null
  referral?:
    | number
    | {
        id: number
        referralCode: string
        status?: string | null
      }
    | null
  createdAt: string
}

type Props = {
  coupons: RewardCouponDoc[]
}

const statusLabels: Record<string, { label: string; className: string }> = {
  pending_review: { label: 'Pending Review', className: 'pending' },
  approved: { label: 'Approved', className: 'approved' },
  issued: { label: 'Issued', className: 'issued' },
  rejected: { label: 'Rejected', className: 'rejected' },
  voided: { label: 'Voided', className: 'voided' },
}

const currencyFormatter = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  maximumFractionDigits: 0,
})

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function RewardCouponsSection({ coupons }: Props) {
  if (coupons.length === 0) {
    return (
      <div className={styles.empty}>
        <GiftIcon className={styles.emptyIcon} />
        <p className={styles.emptyTitle}>No reward coupons yet</p>
        <p className={styles.emptyText}>
          Refer friends and earn rewards. When they buy a home through us, you may qualify for a
          coupon after closing.
        </p>
      </div>
    )
  }

  return (
    <div className={styles.list}>
      {coupons.map((coupon) => {
        const statusInfo = statusLabels[coupon.status ?? ''] ?? {
          label: coupon.status ?? 'Unknown',
          className: 'unknown',
        }

        const isActive = coupon.status === 'approved' || coupon.status === 'issued'

        return (
          <div key={coupon.id} className={`${styles.card} ${isActive ? styles.active : ''}`}>
            <div className={styles.cardTop}>
              <div className={styles.amountRow}>
                <DollarIcon className={styles.amountIcon} />
                <span className={styles.amount}>
                  {currencyFormatter.format(coupon.amount)}
                </span>
                <span className={styles.currency}>{coupon.currency}</span>
              </div>
              <span className={`${styles.badge} ${styles[statusInfo.className]}`}>
                {statusInfo.label}
              </span>
            </div>

            <div className={styles.meta}>
              {coupon.expiresAt && (
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Expires</span>
                  <span className={styles.metaValue}>{formatDate(coupon.expiresAt)}</span>
                </div>
              )}
              {coupon.issuedAt && (
                <div className={styles.metaRow}>
                  <span className={styles.metaLabel}>Issued</span>
                  <span className={styles.metaValue}>{formatDate(coupon.issuedAt)}</span>
                </div>
              )}
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Created</span>
                <span className={styles.metaValue}>{formatDate(coupon.createdAt)}</span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
