'use client'

import { useRef, useState } from 'react'
import { ArrowRightIcon } from '@/icons'
import styles from './index.module.css'

export default function NewsletterSubscribe() {
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState('loading')
    setMessage('')

    const form = e.currentTarget
    const formData = new FormData(form)
    const email = formData.get('email') as string

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await res.json()

      if (!res.ok) {
        setState('error')
        setMessage(data.message || 'Something went wrong.')
        return
      }

      setState('success')
      setMessage(data.message || 'Thank you for subscribing!')
      form.reset()
    } catch {
      setState('error')
      setMessage('Network error. Please try again.')
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} ref={formRef} noValidate>
      <label className={styles.visuallyHidden} htmlFor="footer-email">
        Email address
      </label>
      <input
        ref={inputRef}
        className={styles.input}
        id="footer-email"
        name="email"
        type="email"
        placeholder="Your email"
        autoComplete="email"
        required
        disabled={state === 'loading'}
      />
      <button
        className={styles.submit}
        type="submit"
        disabled={state === 'loading'}
        aria-label="Subscribe to newsletter"
      >
        <span>{state === 'loading' ? 'Sending...' : 'Send'}</span>
        <ArrowRightIcon size={18} />
      </button>
      {state === 'success' && <p className={styles.success}>{message}</p>}
      {state === 'error' && <p className={styles.error}>{message}</p>}
    </form>
  )
}
