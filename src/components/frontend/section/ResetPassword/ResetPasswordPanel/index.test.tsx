import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ResetPasswordPanel from './index'

vi.mock('@/components/frontend/ui/BlobShape', () => ({
  default: () => <div data-testid="blob" />,
}))

describe('ResetPasswordPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('validates matching passwords before submitting', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')

    render(<ResetPasswordPanel token="token123" />)

    fireEvent.change(screen.getByLabelText(/new password/i), {
      target: { value: 'password123' },
    })
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'different123' },
    })
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }))

    expect(screen.getByText('Passwords do not match.')).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('posts token and password then shows success', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }))

    render(<ResetPasswordPanel token="token123" />)

    fireEvent.change(screen.getByLabelText(/new password/i), {
      target: { value: 'password123' },
    })
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'password123' },
    })
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/reset-password', {
        body: JSON.stringify({ password: 'password123', token: 'token123' }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
    })
    expect(await screen.findByText('Your password has been reset.')).toBeTruthy()
  })

  it('shows missing-token state', () => {
    render(<ResetPasswordPanel token="" />)

    expect(screen.getByText('Password reset link is missing or invalid.')).toBeTruthy()
    expect(screen.getByRole('button', { name: /reset password/i }).hasAttribute('disabled')).toBe(
      true,
    )
  })

  it('toggles password field visibility', () => {
    render(<ResetPasswordPanel token="token123" />)

    const passwordInput = screen.getByLabelText(/new password/i)
    const confirmPasswordInput = screen.getByLabelText(/confirm password/i)
    const showButtons = screen.getAllByRole('button', { name: /show password/i })

    expect(passwordInput.getAttribute('type')).toBe('password')
    expect(confirmPasswordInput.getAttribute('type')).toBe('password')

    fireEvent.click(showButtons[0])
    fireEvent.click(showButtons[1])

    expect(passwordInput.getAttribute('type')).toBe('text')
    expect(confirmPasswordInput.getAttribute('type')).toBe('text')
    expect(screen.getAllByRole('button', { name: /hide password/i })).toHaveLength(2)
  })
})
