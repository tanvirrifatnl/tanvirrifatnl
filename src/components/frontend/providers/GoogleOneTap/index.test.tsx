import { act, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockCancel, mockInitialize, mockPrompt, mockSignIn, mockUseSession } = vi.hoisted(() => ({
  mockCancel: vi.fn(),
  mockInitialize: vi.fn(),
  mockPrompt: vi.fn(),
  mockSignIn: vi.fn(),
  mockUseSession: vi.fn(),
}))

vi.mock('next-auth/react', () => ({
  signIn: mockSignIn,
  useSession: mockUseSession,
}))

vi.mock('next/script', async () => {
  const { useEffect, useRef } = await import('react')

  function MockScript({ onReady }: { onReady?: () => void }) {
    const readyRef = useRef(false)

    useEffect(() => {
      if (readyRef.current) return
      readyRef.current = true
      onReady?.()
    }, [onReady])

    return null
  }

  return {
    default: MockScript,
  }
})

import GoogleOneTap from '.'

type GoogleIdentityConfig = {
  callback: (response: { credential?: string }) => Promise<void>
  client_id: string
}

describe('GoogleOneTap', () => {
  beforeEach(() => {
    mockCancel.mockReset()
    mockInitialize.mockReset()
    mockPrompt.mockReset()
    mockSignIn.mockReset()
    mockUseSession.mockReset()
    mockUseSession.mockReturnValue({ status: 'unauthenticated' })
    mockSignIn.mockResolvedValue({ error: 'CredentialsSignin' })

    window.google = {
      accounts: {
        id: {
          cancel: mockCancel,
          initialize: mockInitialize,
          prompt: mockPrompt,
        },
      },
    }
  })

  it('uses the passed client ID and shows an accessible fallback when sign-in fails', async () => {
    render(<GoogleOneTap clientId="google-client-id" />)

    await waitFor(() => expect(mockInitialize).toHaveBeenCalledOnce())
    const config = mockInitialize.mock.calls[0][0] as GoogleIdentityConfig

    expect(config.client_id).toBe('google-client-id')
    await act(async () => {
      await config.callback({ credential: 'google-id-token' })
    })

    expect(mockSignIn).toHaveBeenCalledWith('google-one-tap', {
      credential: 'google-id-token',
      redirect: false,
    })
    expect(screen.getByRole('alert').textContent).toContain(
      'Google sign-in could not be completed.',
    )
    expect(screen.getByRole('link', { name: 'Continue on the sign-in page.' }).getAttribute('href'))
      .toBe('/login')
  })
})
