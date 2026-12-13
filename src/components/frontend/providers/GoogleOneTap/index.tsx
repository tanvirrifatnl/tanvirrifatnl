'use client'

import Script from 'next/script'
import Link from 'next/link'
import { signIn, useSession } from 'next-auth/react'
import { useEffect, useRef, useState } from 'react'

import styles from './index.module.css'
import { getAuthSuccessRedirect } from '@/utils/authRedirect'

type Props = {
  clientId?: string
  redirectTo?: string
}

type GoogleCredentialResponse = {
  credential?: string
}

type GoogleAccounts = {
  id: {
    cancel: () => void
    initialize: (config: {
      callback: (response: GoogleCredentialResponse) => void
      cancel_on_tap_outside?: boolean
      client_id: string
      context?: 'signin' | 'signup' | 'use'
      itp_support?: boolean
      use_fedcm_for_prompt?: boolean
    }) => void
    prompt: (listener?: (notification: GooglePromptNotification) => void) => void
  }
}

type GooglePromptNotification = {
  getDismissedReason?: () => string
  getMomentType?: () => string
  getNotDisplayedReason?: () => string
  getSkippedReason?: () => string
  isDismissedMoment?: () => boolean
  isNotDisplayed?: () => boolean
  isSkippedMoment?: () => boolean
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleAccounts
    }
  }
}

export default function GoogleOneTap({ clientId, redirectTo }: Props) {
  const { status } = useSession()
  const [scriptReady, setScriptReady] = useState(false)
  const [signInError, setSignInError] = useState(false)
  const initializedRef = useRef(false)

  useEffect(() => {
    if (!clientId || !scriptReady || status !== 'unauthenticated' || initializedRef.current) {
      return
    }

    const googleIdentity = window.google?.accounts?.id
    if (!googleIdentity) return

    initializedRef.current = true
    try {
      googleIdentity.initialize({
        callback: async (response) => {
          if (!response.credential) {
            console.error('[GOOGLE_ONE_TAP_EMPTY_CREDENTIAL]')
            setSignInError(true)
            return
          }

          try {
            const result = await signIn('google-one-tap', {
              credential: response.credential,
              redirect: false,
            })

            if (result?.error) {
              console.error('[GOOGLE_ONE_TAP_SIGN_IN_FAILED]', { error: result.error })
              setSignInError(true)
              return
            }

            const successRedirect = getAuthSuccessRedirect(
              window.location.pathname,
              window.location.search,
              redirectTo,
            )
            window.location.assign(successRedirect)
          } catch (error) {
            console.error('[GOOGLE_ONE_TAP_SIGN_IN_FAILED]', {
              errorName: error instanceof Error ? error.name : 'UnknownError',
            })
            setSignInError(true)
          }
        },
        cancel_on_tap_outside: true,
        client_id: clientId,
        context: 'signin',
        itp_support: true,
        use_fedcm_for_prompt: true,
      })
      googleIdentity.prompt((notification) => {
        if (
          process.env.NODE_ENV !== 'production' ||
          (!notification.isNotDisplayed?.() && !notification.isSkippedMoment?.())
        ) {
          return
        }

        console.warn('[GOOGLE_ONE_TAP_PROMPT_SKIPPED]', {
          dismissedReason: notification.getDismissedReason?.(),
          momentType: notification.getMomentType?.(),
          notDisplayedReason: notification.getNotDisplayedReason?.(),
          origin: window.location.origin,
          skippedReason: notification.getSkippedReason?.(),
        })
      })
    } catch (error) {
      initializedRef.current = false
      googleIdentity.cancel()
      console.error('[GOOGLE_ONE_TAP_INITIALIZATION_FAILED]', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
      })
      queueMicrotask(() => setSignInError(true))
    }

    return () => {
      googleIdentity.cancel()
      initializedRef.current = false
    }
  }, [clientId, redirectTo, scriptReady, status])

  if (!clientId || status !== 'unauthenticated') return null

  return (
    <>
      <Script
        id="google-one-tap"
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => {
          console.error('[GOOGLE_ONE_TAP_SCRIPT_ERROR]')
          setSignInError(true)
        }}
      />
      {signInError && (
        <p className={styles.signInError} role="alert">
          Google sign-in could not be completed.{' '}
          <Link href="/login">Continue on the sign-in page.</Link>
        </p>
      )}
    </>
  )
}
