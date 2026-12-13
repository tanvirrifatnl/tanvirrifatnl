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
  justRegistered?: boolean
}

export default function LoginPanel({ redirectTo, justRegistered }: Props) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  function handleGoogleSignIn() {
    setIsGoogleLoading(true)
    signIn('google', { redirectTo })
  }

  async function handleEmailSignIn(e: FormEvent) {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid email or password.')
        return
      }

      router.push(redirectTo)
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
              eyebrow="LOGIN"
              title="Sign in to save listings and manage requests."
              subtitle="Access your saved properties, schedule showings, and track your referrals — all in one place."
            />
          </div>

          <div className={styles.formWrapper}>
            <BlobShape className={styles.blob} />

            <div data-liquid-glass className={styles.panel}>
              <form className={styles.form} onSubmit={handleEmailSignIn}>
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
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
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
                <div className={styles.forgotPasswordRow}>
                  <Link href="/forgot-password">Forgot password?</Link>
                </div>

                {justRegistered && (
                  <p className={styles.success}>Account created. Sign in below.</p>
                )}
                {error && <p className={styles.error}>{error}</p>}

                <Button fullWidth variant="primary" type="submit" isLoading={isLoading}>
                  Sign in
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
                No account?{' '}
                <Link href={`/register?redirectTo=${encodeURIComponent(redirectTo)}`}>
                  Create one
                </Link>
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
