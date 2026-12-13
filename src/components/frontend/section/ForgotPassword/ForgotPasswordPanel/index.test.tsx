import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ForgotPasswordPanel from './index'

vi.mock('@/components/frontend/ui/BlobShape', () => ({
  default: () => <div data-testid="blob" />,
}))

describe('ForgotPasswordPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('posts the email and shows the generic success state', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }))

    render(<ForgotPasswordPanel />)

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'Client@Example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/forgot-password', {
        body: JSON.stringify({ email: 'client@example.com' }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
    })
    expect(await screen.findByText(/we have sent the password reset mail to/i)).toBeTruthy()
    expect(await screen.findByText('client@example.com')).toBeTruthy()
  })

  it('resends the reset email from the success state', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }))

    render(<ForgotPasswordPanel />)

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'Client@Example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }))

    await screen.findByText(/we have sent the password reset mail to/i)
    fireEvent.click(screen.getByRole('button', { name: /resend mail/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })
    expect(fetchMock).toHaveBeenLastCalledWith('/api/auth/forgot-password', {
      body: JSON.stringify({ email: 'client@example.com' }),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    })
    expect(await screen.findByText('Reset email sent.')).toBeTruthy()
  })

  it('lets users change the email after the success state', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 }),
    )

    render(<ForgotPasswordPanel />)

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'client@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }))

    await screen.findByText(/we have sent the password reset mail to/i)
    fireEvent.click(screen.getByRole('button', { name: /change mail/i }))

    expect(screen.getByLabelText(/email/i)).toBeTruthy()
  })

  it('shows API validation errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Enter a valid email address.' }), { status: 400 }),
    )

    render(<ForgotPasswordPanel />)

    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'client@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send reset link/i }))

    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy()
  })
})
