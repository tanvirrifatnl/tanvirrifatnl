'use client'

import { useState, type FormEvent } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

import Button from '@/components/frontend/ui/Button'
import Input from '@/components/frontend/ui/Input'
import BlobShape from '@/components/frontend/ui/BlobShape'
import Title from '@/components/frontend/ui/Title'
import Container from '@/components/frontend/layout/Container'
import { EyeIcon, EyeOffIcon, GoogleIcon } from '@/icons'

import styles from './index.module.css'

type Props = {
  redirectTo: string
  initialReferralCode?: string
}

export default function RegisterPanel({ redirectTo, initialReferralCode }: Props) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [referralCode, setReferralCode] = useState(initialReferralCode || '')
  const hasPreFilled = Boolean(initialReferralCode)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  function handleGoogleSignIn() {
    setIsGoogleLoading(true)
    if (referralCode.trim()) {
      sessionStorage.setItem('pendingReferralCode', referralCode.trim().toUpperCase())
    }
    signIn('google', { redirectTo })
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setIsLoading(true)

    try {
      const body: Record<string, string> = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      }
      if (referralCode.trim()) {
        body.referralCode = referralCode.trim().toUpperCase()
      }

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Registration failed.')
        return
      }

      const loginParams = new URLSearchParams({ redirectTo })
      loginParams.set('registered', '1')
      router.push(`/login?${loginParams.toString()}`)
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
              eyebrow="SIGN UP"
              title="Create your account to save listings and more."
              subtitle="Get started with email and password, or use your Google account for a faster sign-up."
            />
          </div>

          <div className={styles.formWrapper}>
            <BlobShape className={styles.blob} />

            <div data-liquid-glass className={styles.panel}>
              <form className={styles.form} onSubmit={handleRegister}>
                <Input
                  label="Name"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                />
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  rightElement={
                    <button
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      className={styles.passwordToggle}
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                    >
                      {showPassword ? <EyeOffIcon size={18} aria-hidden="true" /> : <EyeIcon size={18} aria-hidden="true" />}
                    </button>
                  }
                />
                <Input
                  label="Confirm password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  rightElement={
                    <button
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      title={showConfirmPassword ? 'Hide password' : 'Show password'}
                      className={styles.passwordToggle}
                      type="button"
                      onClick={() => setShowConfirmPassword((value) => !value)}
                    >
                      {showConfirmPassword ? <EyeOffIcon size={18} aria-hidden="true" /> : <EyeIcon size={18} aria-hidden="true" />}
                    </button>
                  }
                />

                <div className={styles.referralSection}>
                  {hasPreFilled ? (
                    <div className={styles.invitedBanner}>
                      <span className={styles.invitedIcon} aria-hidden="true">🎉</span>
                      <span>You were invited by a friend!</span>
                      <span className={styles.invitedCode}>{initialReferralCode}</span>
                    </div>
                  ) : (
                    <>
                      <p className={styles.referralLabel}>Have a referral code?</p>
                      <input
                        className={styles.referralInput}
                        type="text"
                        placeholder="Enter code (e.g. SARA-ABC12)"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value)}
                        autoComplete="off"
                      />
                    </>
                  )}
                </div>

                {error && <p className={styles.error}>{error}</p>}

                <Button fullWidth variant="primary" type="submit" isLoading={isLoading}>
                  Create account
                </Button>
              </form>

              <div className={styles.divider}>
                <span className={styles.dividerLabel}>or</span>
              </div>

              <Button
                fullWidth
                onClick={handleGoogleSignIn}
                isLoading={isGoogleLoading}
                leftIcon={!isGoogleLoading ? <GoogleIcon /> : undefined}
                shadow="none"
                variant="secondary"
              >
                Continue with Google
              </Button>

              <p className={styles.switchLink}>
                Already have an account?{' '}
                <Link href={`/login?redirectTo=${encodeURIComponent(redirectTo)}`}>
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
