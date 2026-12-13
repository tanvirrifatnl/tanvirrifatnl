'use client'

import { useEffect, useState } from 'react'
import { signOut, useSession } from 'next-auth/react'

import Container from '@/components/frontend/layout/Container'
import Button from '@/components/frontend/ui/Button'
import { GiftIcon, UserProfileIcon, DollarIcon } from '@/icons'
import { getLoginPathWithRedirect } from '@/utils/authRedirect'

import styles from './index.module.css'

type ReferralInfo = {
  referralCode: string | null
  referralLink: string | null
  stats: {
    totalReferrals: number
    rewardsEarned: number
  }
}

const steps = [
  {
    title: 'Extend the Invitation',
    text: 'Share your personalized invite link with friends or family you trust.',
  },
  {
    title: 'They Find Their Home',
    text: 'Your connection signs up and successfully secures a property through our platform.',
  },
  {
    title: 'You Enjoy the Reward',
    text: 'Once their closing is finalized, you may receive a $500 reward card as our thank you.',
  },
]

export default function ClientReferralSection() {
  const { status } = useSession()
  const [referralInfo, setReferralInfo] = useState<ReferralInfo | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (status !== 'authenticated') return
    fetch('/api/referral/code')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch')
        return res.json()
      })
      .then((data) => setReferralInfo(data))
      .catch(() => {})
  }, [status])

  if (status === 'loading') {
    return (
      <section className={styles.section}>
        <Container>
          <p className={styles.loading}>Loading your rewards...</p>
        </Container>
      </section>
    )
  }

  if (status !== 'authenticated') {
    return (
      <section className={styles.section}>
        <Container>
          <div className={styles.inner}>
            <div className={styles.center}>
              <p className={styles.eyebrow}>Exclusive Client Benefits</p>
              <h1 className={styles.title}>Share the experience. Earn a reward.</h1>
              <p className={styles.description}>
                Sign in to access your personalized referral link and begin earning exclusive rewards.
              </p>
              <Button href={getLoginPathWithRedirect('/client-referral')} shadow="none">
                Sign in to get started
              </Button>
            </div>
          </div>
        </Container>
      </section>
    )
  }

  function handleCopy() {
    if (!referralInfo?.referralLink) return
    navigator.clipboard.writeText(referralInfo.referralLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.inner}>

          {/* Hero */}
          <header className={styles.hero}>
            <p className={styles.eyebrow}>Exclusive Client Benefits</p>
            <h1 className={styles.title}>Turn trusted connections into rewards.</h1>
            <p className={styles.description}>
              Because your trust means everything to us, we want to reward you for sharing it. When your friends or family make a purchase through our platform, you may qualify for a $500 reward card upon successful closing.
            </p>
          </header>

          {/* Stats Row */}
          {referralInfo?.stats ? (
            <div className={styles.statsRow}>
              <div className={styles.statCard}>
                <span className={styles.statIcon}>
                  <UserProfileIcon size={24} />
                </span>
                <div className={styles.statInfo}>
                  <span className={styles.statValue}>{referralInfo.stats.totalReferrals}</span>
                  <span className={styles.statLabel}>Successful Referrals</span>
                </div>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statIcon}>
                  <GiftIcon size={24} />
                </span>
                <div className={styles.statInfo}>
                  <span className={styles.statValue}>{referralInfo.stats.rewardsEarned}</span>
                  <span className={styles.statLabel}>Rewards Secured</span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Share Card - Dark themed for emphasis */}
          {referralInfo?.referralCode ? (
            <div className={styles.shareCard}>
              <div className={styles.shareContent}>
                <p className={styles.shareLabel}>Your Personal Referral Code</p>
                <p className={styles.shareCode}>{referralInfo.referralCode}</p>
              </div>
              <Button
                onClick={handleCopy}
                shadow="none"
                variant="primary"
                rightIcon={copied ? undefined : <DollarIcon size={16} />}
                className={styles.shareBtn}
              >
                {copied ? 'Copied!' : 'Copy Invite Link'}
              </Button>
            </div>
          ) : null}

          {/* How it works */}
          <div className={styles.stepsSection}>
            <h2 className={styles.sectionTitle}>How it works</h2>
            <div className={styles.stepsGrid}>
              {steps.map((step, i) => (
                <div className={styles.stepCard} key={i}>
                  <span className={styles.stepNumber}>{i + 1}</span>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepText}>{step.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Terms */}
          <div className={styles.termsCard}>
            <h2 className={styles.termsTitle}>Program Guidelines &amp; Disclosures</h2>
            <ul className={styles.termsList}>
              <li>Eligible referrers must be registered clients with an active, good-standing account.</li>
              <li>The referred individual must be a new client who has not previously engaged with our services.</li>
              <li>Rewards are disbursed only after successful property closing, commission verification, and final compliance approval.</li>
              <li>The reward is fulfilled as a $500 coupon card. Actual terms and availability may vary by province.</li>
              <li>Clients may secure a maximum of five (5) successful rewards per calendar year.</li>
              <li>Self-referrals, duplicate accounts, or any fraudulent behavior will immediately void all pending and future rewards.</li>
              <li>The program and its terms are subject to modification, suspension, or termination at our sole discretion.</li>
              <li>Rewards may have tax implications; the recipient is solely responsible for all applicable tax obligations.</li>
            </ul>
          </div>

          {/* Sign out */}
          <div className={styles.footer}>
            <Button onClick={() => signOut({ callbackUrl: '/' })} shadow="none" variant="outline">
              Sign out
            </Button>
          </div>

        </div>
      </Container>
    </section>
  )
}
