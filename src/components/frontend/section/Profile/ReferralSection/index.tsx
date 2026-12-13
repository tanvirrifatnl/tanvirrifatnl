'use client'

import { useState } from 'react'
import { CopyIcon, MailIcon, GiftIcon, UserProfileIcon } from '@/icons'
import styles from './index.module.css'

type ReferredClient =
  | {
      id: number
      name?: string | null
      email?: string | null
    }
  | number
  | null
  | undefined

type ReferralDoc = {
  id: number
  referredClient?: ReferredClient
  referralCode: string
  status?: string | null
  createdAt: string
}

type CouponDoc = {
  id: number
  amount: number
  currency: string
  status?: string | null
}

type Props = {
  referralCode: string | null
  referralLink: string | null
  stats: {
    totalReferrals: number
    rewardsEarned: number
  }
  referrals?: ReferralDoc[]
  coupons?: CouponDoc[]
}

const referralStatusLabels: Record<string, { label: string; className: string }> = {
  invited: { label: 'Invited', className: 'invited' },
  registered: { label: 'Registered', className: 'registered' },
  qualified: { label: 'Qualified', className: 'qualified' },
  active_client: { label: 'Active', className: 'active' },
  closed: { label: 'Closed', className: 'closed' },
  reward_pending: { label: 'Reward Pending', className: 'reward' },
  reward_issued: { label: 'Reward Issued', className: 'reward' },
  disqualified: { label: 'Disqualified', className: 'disqualified' },
  rejected: { label: 'Rejected', className: 'rejected' },
  expired: { label: 'Expired', className: 'expired' },
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function resolveName(client: ReferredClient): string {
  if (!client) return 'Unknown'
  if (typeof client === 'number') return `Client #${client}`
  return client.name || client.email || `Client #${client.id}`
}

export default function ReferralSection({
  referralCode,
  referralLink,
  stats,
  referrals,
  coupons,
}: Props) {
  const [copied, setCopied] = useState(false)
  const [showReferrals, setShowReferrals] = useState(false)

  async function handleCopy() {
    if (!referralLink) return
    try {
      await navigator.clipboard.writeText(referralLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback
    }
  }

  function handleShareEmail() {
    if (!referralLink) return
    const subject = encodeURIComponent('Check out Tanvir Rifat Realtor')
    const body = encodeURIComponent(
      `I've been working with Tanvir Rifat Realtor and thought you might be interested too! Use my referral link: ${referralLink}`,
    )
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank')
  }

  const hasReferrals = referrals && referrals.length > 0
  const hasCoupons = coupons && coupons.length > 0

  return (
    <div className={styles.section}>
      {/* Main card */}
      <div className={styles.card}>
        <p className={styles.heading}>Referral Program</p>
        <p className={styles.description}>
          Share your code with friends. When they buy a home through us, you may qualify for a
          $500 coupon card after closing and compliance approval.
        </p>

        {referralCode ? (
          <div className={styles.codeBox}>
            <span className={styles.codeLabel}>Your code</span>
            <span className={styles.codeValue}>{referralCode}</span>
            <button
              className={styles.copyButton}
              onClick={handleCopy}
              aria-label={copied ? 'Copied' : 'Copy referral link'}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        ) : (
          <p className={styles.noCode}>No referral code yet.</p>
        )}

        {referralLink && (
          <div className={styles.shareRow}>
            <button
              type="button"
              className={styles.shareButton}
              onClick={handleCopy}
              aria-label="Copy referral link"
            >
              <CopyIcon />
              {copied ? 'Copied!' : 'Copy link'}
            </button>
            <button
              type="button"
              className={styles.shareButton}
              onClick={handleShareEmail}
              aria-label="Share via email"
            >
              <MailIcon />
              Share via email
            </button>
          </div>
        )}

        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{stats.totalReferrals}</span>
            <span className={styles.statLabel}>Referrals</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{stats.rewardsEarned}</span>
            <span className={styles.statLabel}>Rewards</span>
          </div>
        </div>
      </div>

      {/* Coupon list */}
      {hasCoupons && (
        <div className={styles.card}>
          <p className={styles.heading}>
            <GiftIcon className={styles.headingIcon} />
            Reward Coupons
          </p>
          <div className={styles.couponList}>
            {coupons!.map((coupon) => (
              <div key={coupon.id} className={styles.couponRow}>
                <span className={styles.couponAmount}>
                  ${coupon.amount} {coupon.currency}
                </span>
                <span className={`${styles.couponBadge} ${styles[`coupon_${coupon.status ?? ''}`] || ''}`}>
                  {coupon.status ?? 'Unknown'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Referral list toggle */}
      {hasReferrals && (
        <div className={styles.card}>
          <button
            type="button"
            className={styles.toggleButton}
            onClick={() => setShowReferrals((v) => !v)}
          >
            <span className={styles.heading}>
              <UserProfileIcon className={styles.headingIcon} />
              Referred Clients ({stats.totalReferrals})
            </span>
            <span className={styles.toggleArrow}>{showReferrals ? '▾' : '▸'}</span>
          </button>

          {showReferrals && (
            <div className={styles.referralList}>
              {referrals!.map((ref) => {
                const statusInfo = referralStatusLabels[ref.status ?? ''] ?? {
                  label: ref.status ?? 'Unknown',
                  className: 'unknown',
                }

                return (
                  <div key={ref.id} className={styles.referralRow}>
                    <div className={styles.referralInfo}>
                      <span className={styles.referralName}>
                        {resolveName(ref.referredClient)}
                      </span>
                      <span className={styles.referralDate}>
                        {formatDate(ref.createdAt)}
                      </span>
                    </div>
                    <span className={`${styles.referralBadge} ${styles[statusInfo.className]}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
