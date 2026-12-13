'use client'

import { GoogleIcon, ShieldCheckIcon, LinkIcon, ClockIcon } from '@/icons'
import styles from './index.module.css'

type AuthProvider = {
  provider: string
  providerAccountId: string
  emailVerified?: boolean | null
  linkedAt?: string | null
  id?: string | null
}

type Props = {
  providers: AuthProvider[] | null | undefined
  email: string
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function ProviderCard({ provider }: { provider: AuthProvider }) {
  const providerName = provider.provider === 'google' ? 'Google' : provider.provider

  return (
    <div className={styles.card}>
      <div className={styles.cardLeft}>
        <span className={styles.providerIcon}>
          {provider.provider === 'google' ? (
            <GoogleIcon size={20} />
          ) : (
            <LinkIcon className={styles.fallbackIcon} />
          )}
        </span>
        <div className={styles.providerInfo}>
          <span className={styles.providerName}>{providerName}</span>
          {provider.linkedAt && (
            <span className={styles.linkedDate}>
              <ClockIcon className={styles.inlineIcon} />
              Linked {formatDate(provider.linkedAt)}
            </span>
          )}
        </div>
      </div>
      <div className={styles.cardRight}>
        {provider.emailVerified ? (
          <span className={styles.verified}>
            <ShieldCheckIcon className={styles.verifiedIcon} />
            Verified
          </span>
        ) : (
          <span className={styles.unverified}>Not verified</span>
        )}
      </div>
    </div>
  )
}

export default function ConnectedAccountsSection({ providers, email }: Props) {
  const hasProviders = providers && providers.length > 0

  return (
    <div className={styles.section}>
      <p className={styles.description}>
        Connected accounts let you sign in quickly. Your accounts are linked to{' '}
        <strong>{email}</strong>.
      </p>

      {hasProviders ? (
        <div className={styles.list}>
          {providers.map((provider) => (
            <ProviderCard key={provider.id ?? provider.providerAccountId} provider={provider} />
          ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <LinkIcon className={styles.emptyIcon} />
          <p className={styles.emptyText}>No connected accounts.</p>
        </div>
      )}
    </div>
  )
}
