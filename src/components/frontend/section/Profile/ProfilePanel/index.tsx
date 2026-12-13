'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'

import ClientAvatar from '@/components/frontend/ui/ClientAvatar'
import OverviewSection from '@/components/frontend/section/Profile/OverviewSection'
import SavedListingsSection from '@/components/frontend/section/Profile/SavedListingsSection'
import AppointmentsSection from '@/components/frontend/section/Profile/AppointmentsSection'
import InquiriesSection from '@/components/frontend/section/Profile/InquiriesSection'
import ReferralSection from '@/components/frontend/section/Profile/ReferralSection'
import AccountSettingsSection from '@/components/frontend/section/Profile/AccountSettingsSection'
import ConnectedAccountsSection from '@/components/frontend/section/Profile/ConnectedAccountsSection'
import RewardCouponsSection from '@/components/frontend/section/Profile/RewardCouponsSection'
import ActivityTimeline from '@/components/frontend/section/Profile/ActivityTimeline'
import type { TimelineEvent } from '@/components/frontend/section/Profile/ActivityTimeline'
import Button from '@/components/frontend/ui/Button'
import {
  HeartIcon,
  CalendarIcon,
  MessageIcon,
  FileTextIcon,
  GiftIcon,
  SettingsIcon,
  LayoutDashboardIcon,
  DollarIcon,
} from '@/icons'
import { getLoginPathWithRedirect } from '@/utils/authRedirect'
import type { DDFCard } from '@/lib/ddf'

import styles from './index.module.css'

type AuthProvider = {
  provider: string
  providerAccountId: string
  emailVerified?: boolean | null
  linkedAt?: string | null
  id?: string | null
}

type ReferralDoc = {
  id: number
  referredClient?:
    | {
        id: number
        name?: string | null
        email?: string | null
      }
    | number
    | null
  referralCode: string
  status?: string | null
  createdAt: string
}

type CouponDoc = {
  id: number
  amount: number
  currency: string
  status: string | null
  createdAt: string
}

type ProfileData = {
  profile: {
    id: number
    name: string
    email: string
    phone: string | null
    referralCode: string | null
    referralLink: string | null
    referralStats: { totalReferrals: number; rewardsEarned: number }
    authProviders?: AuthProvider[] | null
  } | null
  savedListings: unknown[]
  savedDDFListings: {
    id: number
    listingKey: string
    createdAt: string
    property: DDFCard | null
  }[]
  appointments: unknown[]
  contactSubmissions: unknown[]
  buyerIntakeForm: {
    id: number
    submissionStatus: string | null
    createdAt: string
  } | null
  referrals: ReferralDoc[]
  rewardCoupons: CouponDoc[]
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboardIcon },
  { id: 'saved', label: 'Saved', icon: HeartIcon },
  { id: 'appointments', label: 'Appointments', icon: CalendarIcon },
  { id: 'inquiries', label: 'Inquiries', icon: MessageIcon },
  { id: 'referrals', label: 'Referrals', icon: GiftIcon },
  { id: 'rewards', label: 'Rewards', icon: DollarIcon },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
] as const

type TabId = (typeof TABS)[number]['id']

export default function ProfilePanel() {
  const { data: session, status } = useSession()
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [data, setData] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [savedPropertiesError, setSavedPropertiesError] = useState<
    string | null
  >(null)

  const fetchProfile = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const res = await fetch('/api/profile')
      if (!res.ok) throw new Error('Failed to fetch')
      const json = await res.json()
      setData(json)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status !== 'authenticated') return
    const promise = fetch('/api/profile')
    promise
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch')
        return res.json()
      })
      .then((json) => setData(json))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [status])

  async function handleRemoveSaved(propertyId: number) {
    try {
      const res = await fetch('/api/saved-listings', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId }),
      })
      if (!res.ok) throw new Error('Unable to remove this saved property.')
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          savedListings: prev.savedListings.filter(
            (s: any) =>
              (typeof s.property === 'object' ? s.property.id : s.property) !==
              propertyId,
          ),
        }
      })
      setSavedPropertiesError(null)
    } catch (removeError) {
      setSavedPropertiesError(
        removeError instanceof Error
          ? removeError.message
          : 'Unable to remove this saved property.',
      )
    }
  }

  async function handleRemoveDDFSaved(listingKey: string) {
    try {
      const res = await fetch('/api/ddf/saved-properties', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingKey }),
      })
      if (!res.ok)
        throw new Error('Unable to remove this saved REALTOR.ca property.')
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          savedDDFListings: prev.savedDDFListings.filter(
            (saved) => saved.listingKey !== listingKey,
          ),
        }
      })
      setSavedPropertiesError(null)
    } catch (removeError) {
      setSavedPropertiesError(
        removeError instanceof Error
          ? removeError.message
          : 'Unable to remove this saved REALTOR.ca property.',
      )
    }
  }

  function handleProfileUpdated(name: string, phone: string | null) {
    setData((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        profile: prev.profile ? { ...prev.profile, name, phone } : null,
      }
    })
  }

  // Loading state
  if (status === 'loading' || (status === 'authenticated' && loading)) {
    return (
      <section className={styles.section}>
        <div className={styles.skeleton}>
          <div className={styles.skeletonAvatar} />
          <div className={styles.skeletonLine} style={{ width: '200px' }} />
          <div className={styles.skeletonLine} style={{ width: '140px' }} />
        </div>
      </section>
    )
  }

  // Unauthenticated
  if (status !== 'authenticated') {
    return (
      <section className={styles.section}>
        <div className={styles.panel}>
          <div className={styles.identity}>
            <ClientAvatar name={null} email={null} size="xl" />
            <div>
              <p className={styles.eyebrow}>Client profile</p>
              <h1 className={styles.title}>Sign in to view your account.</h1>
            </div>
          </div>
          <Button href={getLoginPathWithRedirect('/profile')} shadow="none">
            Sign in
          </Button>
          <Link className={styles.backLink} href="/">
            Back home
          </Link>
        </div>
      </section>
    )
  }

  // Error state
  if (error || !data || !data.profile) {
    if (error || !data) {
      return (
        <section className={styles.section}>
          <div className={styles.panel}>
            <p className={styles.eyebrow}>Client profile</p>
            <h1 className={styles.title}>Something went wrong.</h1>
            <Button onClick={fetchProfile} shadow="none">
              Try again
            </Button>
            <Link className={styles.backLink} href="/">
              Back home
            </Link>
          </div>
        </section>
      )
    }
    return (
      <section className={styles.section}>
        <div className={styles.panel}>
          <p className={styles.eyebrow}>Client profile</p>
          <h1 className={styles.title}>Profile not found.</h1>
          <Link className={styles.backLink} href="/">
            Back home
          </Link>
        </div>
      </section>
    )
  }

  const profile = data.profile

  const savedCount = data.savedListings.length + data.savedDDFListings.length
  const appointmentCount = data.appointments.length
  const inquiryCount = data.contactSubmissions.length
  const hasBIF = Boolean(data.buyerIntakeForm)

  const overviewStats = [
    {
      label: 'Saved Listings',
      value: savedCount,
      icon: <HeartIcon />,
      tabId: 'saved',
    },
    {
      label: 'Appointments',
      value: appointmentCount,
      icon: <CalendarIcon />,
      tabId: 'appointments',
    },
    {
      label: 'Inquiries',
      value: inquiryCount,
      icon: <MessageIcon />,
      tabId: 'inquiries',
    },
    {
      label: 'Buyer Intake',
      value: hasBIF ? 'Submitted' : 'Pending',
      icon: <FileTextIcon />,
      accent: hasBIF,
    },
  ]

  function buildTimeline(): TimelineEvent[] {
    const events: TimelineEvent[] = []

    for (const s of data!.savedListings as any[]) {
      const prop = typeof s.property === 'object' ? s.property : null
      events.push({
        id: `saved-${s.id}`,
        type: 'saved',
        title: prop?.title || 'Saved a listing',
        description: prop?.address
          ? [prop.address.streetAddress, prop.address.city]
              .filter(Boolean)
              .join(', ')
          : '',
        timestamp: s.createdAt || s.updatedAt,
        href: prop?.slug ? `/listing/${prop.slug}` : undefined,
      })
    }

    for (const saved of data!.savedDDFListings) {
      events.push({
        id: `saved-ddf-${saved.id}`,
        type: 'saved',
        title: saved.property?.title || 'Saved REALTOR.ca listing',
        description:
          saved.property?.address || `Listing ID: ${saved.listingKey}`,
        timestamp: saved.createdAt,
        href: `/properties/${encodeURIComponent(saved.listingKey)}`,
      })
    }

    for (const a of data!.appointments as any[]) {
      const prop = typeof a.property === 'object' ? a.property : null
      events.push({
        id: `apt-${a.id}`,
        type: 'appointment',
        title: prop?.title || 'Showing appointment',
        description: a.requestedDateTime
          ? new Date(a.requestedDateTime).toLocaleDateString('en-CA', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })
          : '',
        timestamp: a.requestedDateTime || a.createdAt,
        href: prop?.slug ? `/listing/${prop.slug}` : undefined,
      })
    }

    for (const c of data!.contactSubmissions as any[]) {
      events.push({
        id: `inq-${c.id}`,
        type: 'inquiry',
        title: c.subject || c.contactType || 'Inquiry',
        description: c.message?.slice(0, 80) ?? '',
        timestamp: c.createdAt,
      })
    }

    if (data!.buyerIntakeForm) {
      events.push({
        id: 'bif-current',
        type: 'bif',
        title: 'Buyer Intake Form',
        description:
          data!.buyerIntakeForm.submissionStatus === 'approved'
            ? 'Approved'
            : data!.buyerIntakeForm.submissionStatus === 'rejected'
              ? 'Not Approved'
              : 'Submitted',
        timestamp: data!.buyerIntakeForm.createdAt,
        href: '/buyer-intake-form',
      })
    }

    return events
  }

  const timelineEvents = buildTimeline()

  function renderTabContent() {
    switch (activeTab) {
      case 'overview':
        return (
          <div className={styles.tabContent}>
            <h2 className={styles.sectionTitle}>
              <LayoutDashboardIcon className={styles.sectionTitleIcon} />
              Overview
            </h2>
            <OverviewSection
              stats={overviewStats}
              onTabClick={(id) => setActiveTab(id as TabId)}
            />
            <div className={styles.timelineSection}>
              <h3 className={styles.subsectionTitle}>Recent Activity</h3>
              <ActivityTimeline events={timelineEvents} />
            </div>
          </div>
        )

      case 'saved':
        return (
          <div className={styles.tabContent}>
            <h2 className={styles.sectionTitle}>
              <HeartIcon className={styles.sectionTitleIcon} />
              Saved Listings
            </h2>
            <SavedListingsSection
              listings={data!.savedListings as any[]}
              ddfListings={data!.savedDDFListings}
              onRemove={handleRemoveSaved}
              onRemoveDDF={handleRemoveDDFSaved}
            />
            {savedPropertiesError && <p role="alert">{savedPropertiesError}</p>}
          </div>
        )

      case 'appointments':
        return (
          <div className={styles.tabContent}>
            <h2 className={styles.sectionTitle}>
              <CalendarIcon className={styles.sectionTitleIcon} />
              Showing Appointments
            </h2>
            <AppointmentsSection appointments={data!.appointments as any[]} />
          </div>
        )

      case 'inquiries':
        return (
          <div className={styles.tabContent}>
            <h2 className={styles.sectionTitle}>
              <MessageIcon className={styles.sectionTitleIcon} />
              Inquiries
            </h2>
            <InquiriesSection submissions={data!.contactSubmissions as any[]} />
          </div>
        )

      case 'referrals':
        return (
          <div className={styles.tabContent}>
            <h2 className={styles.sectionTitle}>
              <GiftIcon className={styles.sectionTitleIcon} />
              Referral Program
            </h2>
            <ReferralSection
              referralCode={profile!.referralCode}
              referralLink={profile!.referralLink}
              stats={profile!.referralStats}
              referrals={data!.referrals}
              coupons={data!.rewardCoupons}
            />
          </div>
        )

      case 'rewards':
        return (
          <div className={styles.tabContent}>
            <h2 className={styles.sectionTitle}>
              <DollarIcon className={styles.sectionTitleIcon} />
              Reward Coupons
            </h2>
            <RewardCouponsSection coupons={data!.rewardCoupons} />
          </div>
        )

      case 'settings':
        return (
          <div className={styles.tabContent}>
            <h2 className={styles.sectionTitle}>
              <SettingsIcon className={styles.sectionTitleIcon} />
              Account Settings
            </h2>
            <AccountSettingsSection
              name={profile!.name}
              phone={profile!.phone}
              onProfileUpdated={handleProfileUpdated}
            />
            <div className={styles.connectedSection}>
              <h3 className={styles.subsectionTitle}>Connected Accounts</h3>
              <ConnectedAccountsSection
                providers={profile!.authProviders}
                email={profile!.email}
              />
            </div>
          </div>
        )
    }
  }

  return (
    <section className={styles.section}>
      <div className={styles.layout}>
        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <ClientAvatar
              alt="Profile photo"
              email={session.user?.email}
              imageURL={session.user?.image}
              name={session.user?.name}
              size="lg"
            />
            <div className={styles.sidebarInfo}>
              <p className={styles.sidebarName}>{profile.name}</p>
              <p className={styles.sidebarEmail}>{profile.email}</p>
            </div>
          </div>

          <nav className={styles.nav} aria-label="Profile sections">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`${styles.navItem} ${activeTab === tab.id ? styles.navItemActive : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <tab.icon className={styles.navIcon} />
                {tab.label}
              </button>
            ))}
          </nav>

          <Link className={styles.backLink} href="/">
            Back to home
          </Link>
        </aside>

        {/* Main content */}
        <main className={styles.main}>
          {/* Mobile tab bar */}
          <div className={styles.mobileTabs}>
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`${styles.mobileTab} ${activeTab === tab.id ? styles.mobileTabActive : ''}`}
                onClick={() => setActiveTab(tab.id)}
                aria-label={tab.label}
              >
                <tab.icon className={styles.mobileTabIcon} />
              </button>
            ))}
          </div>

          {renderTabContent()}
        </main>
      </div>
    </section>
  )
}
