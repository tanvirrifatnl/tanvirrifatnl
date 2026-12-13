'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useRef } from 'react'

const PENDING_REFERRAL_KEY = 'pendingReferralCode'

export default function ReferralClaimer() {
  const { data: session, status } = useSession()
  const claimed = useRef(false)

  useEffect(() => {
    if (status !== 'authenticated' || claimed.current) return

    const code = sessionStorage.getItem(PENDING_REFERRAL_KEY)
    if (!code) return

    claimed.current = true
    sessionStorage.removeItem(PENDING_REFERRAL_KEY)

    fetch('/api/referral/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referralCode: code }),
    }).catch(() => {
      // Silently fail — user can retry by re-entering the code
    })
  }, [status, session])

  return null
}
