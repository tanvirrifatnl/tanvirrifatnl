'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'

import Container from '@/components/frontend/layout/Container'
import BlobShape from '@/components/frontend/ui/BlobShape'
import Button from '@/components/frontend/ui/Button'
import Input from '@/components/frontend/ui/Input'
import Title from '@/components/frontend/ui/Title'
import { EyeIcon, EyeOffIcon } from '@/icons'

import styles from './index.module.css'

type Props = {
  token: string
}

export default function ResetPasswordPanel({ token }: Props) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('Password reset link is missing or invalid.')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/reset-password', {
        body: JSON.stringify({ password, token }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(
          typeof result.error === 'string'
            ? result.error
            : 'This password reset link is invalid or has expired.',
        )
        return
      }

      setSuccess(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className={styles.section}>
      <Container>
        <div className={styles.inner}>
          <div className={styles.content}>
            <Title
              align="left"
              eyebrow="NEW PASSWORD"
              title="Choose a new password."
              subtitle="Create a fresh password for your Tanvir Rifat Realtor account."
            />
          </div>

          <div className={styles.formWrapper}>
            <BlobShape className={styles.blob} />

            <div data-liquid-glass className={styles.panel}>
              {success ? (
                <div className={styles.doneState}>
                  <p className={styles.success}>Your password has been reset.</p>
                  <Button fullWidth href="/login" variant="primary">
                    Sign in
                  </Button>
                </div>
              ) : (
                <form className={styles.form} onSubmit={handleSubmit}>
                  {!token && (
                    <p className={styles.error}>Password reset link is missing or invalid.</p>
                  )}
                  <Input
                    autoComplete="new-password"
                    label="New password"
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter a new password"
                    required
                    rightElement={
                      <button
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className={styles.passwordToggle}
                        onClick={() => setShowPassword((value) => !value)}
                        title={showPassword ? 'Hide password' : 'Show password'}
                        type="button"
                      >
                        {showPassword ? (
                          <EyeOffIcon aria-hidden="true" size={18} />
                        ) : (
                          <EyeIcon aria-hidden="true" size={18} />
                        )}
                      </button>
                    }
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                  />
                  <Input
                    autoComplete="new-password"
                    label="Confirm password"
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your new password"
                    required
                    rightElement={
                      <button
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        className={styles.passwordToggle}
                        onClick={() => setShowConfirmPassword((value) => !value)}
                        title={showConfirmPassword ? 'Hide password' : 'Show password'}
                        type="button"
                      >
                        {showConfirmPassword ? (
                          <EyeOffIcon aria-hidden="true" size={18} />
                        ) : (
                          <EyeIcon aria-hidden="true" size={18} />
                        )}
                      </button>
                    }
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                  />

                  {error && <p className={styles.error}>{error}</p>}

                  <Button disabled={!token} fullWidth isLoading={isLoading} type="submit">
                    Reset password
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
