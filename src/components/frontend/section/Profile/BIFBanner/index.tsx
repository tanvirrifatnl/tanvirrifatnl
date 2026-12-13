'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'

import { CloseIcon, FileTextIcon } from '@/icons'
import Button from '@/components/frontend/ui/Button'

import styles from './index.module.css'

export default function BIFBanner() {
  const { status } = useSession()
  const [submitted, setSubmitted] = useState<boolean | null>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (status !== 'authenticated') return

    fetch('/api/bif-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setSubmitted(data?.submitted ?? true))
      .catch(() => setSubmitted(true))
  }, [status])

  if (status !== 'authenticated') return null
  if (submitted !== false) return null
  if (dismissed) return null

  return (
    <div className={styles.banner}>
      <div className={styles.inner}>
        <FileTextIcon className={styles.icon} />
        <p className={styles.text}>
          Tell us what you&apos;re looking for — complete your buyer intake form so we can help find
          your perfect home.
        </p>
        <Button
          className={styles.ctaButton}
          href="/buyer-intake-form"
          variant="secondary"
          size="sm"
          shadow="none"
        >
          Fill out form
        </Button>
        <button
          type="button"
          className={styles.closeButton}
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  )
}
