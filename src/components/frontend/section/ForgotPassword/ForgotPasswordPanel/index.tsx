'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'

import Container from '@/components/frontend/layout/Container'
import BlobShape from '@/components/frontend/ui/BlobShape'
import Button from '@/components/frontend/ui/Button'
import Input from '@/components/frontend/ui/Input'
import Title from '@/components/frontend/ui/Title'

import styles from './index.module.css'

export default function ForgotPasswordPanel() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const [sent, setSent] = useState(false)

  async function sendResetEmail() {
    setError('')
    setResendMessage('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/forgot-password', {
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(typeof result.error === 'string' ? result.error : 'Please try again.')
        return
      }

      setSent(true)
      setResendMessage('Reset email sent.')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    await sendResetEmail()
  }

  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.inner}>
          <div className={styles.content}>
            <Title
              align="left"
              eyebrow="PASSWORD RESET"
              title="Get back into your Tanvir Rifat Realtor account."
              subtitle="Enter the email connected to your account and we will send you a secure reset link."
            />
          </div>

          <div className={styles.formWrapper}>
            <BlobShape className={styles.blob} />

            <div data-liquid-glass className={styles.panel}>
              {sent ? (
                <div className={styles.doneState}>
                  <p className={styles.success}>
                    We have sent the password reset mail to <strong>{email.trim().toLowerCase()}</strong>.
                  </p>
                  {resendMessage && <p className={styles.resendMessage}>{resendMessage}</p>}
                  {error && <p className={styles.error}>{error}</p>}
                  <button
                    className={styles.inlineAction}
                    onClick={() => {
                      setSent(false)
                      setError('')
                      setResendMessage('')
                    }}
                    type="button"
                  >
                    Change mail
                  </button>
                  <p className={styles.resendPrompt}>
                    Haven&apos;t got a mail yet?{' '}
                    <button disabled={isLoading} onClick={sendResetEmail} type="button">
                      Resend mail
                    </button>
                  </p>
                  <Button fullWidth href="/login" variant="primary">
                    Back to sign in
                  </Button>
                </div>
              ) : (
                <form className={styles.form} onSubmit={handleSubmit}>
                  <Input
                    autoComplete="email"
                    label="Email"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                    type="email"
                    value={email}
                  />

                  {error && <p className={styles.error}>{error}</p>}

                  <Button fullWidth isLoading={isLoading} type="submit" variant="primary">
                    Send reset link
                  </Button>
                </form>
              )}

              <p className={styles.switchLink}>
                Remember your password? <Link href="/login">Sign in</Link>
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
