import type { Account, NextAuthConfig, User } from 'next-auth'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { capturedOptions, mockGetPayload } = vi.hoisted(() => ({
  capturedOptions: { value: undefined as unknown },
  mockGetPayload: vi.fn(),
}))

vi.mock('next-auth', () => ({
  default: (options: unknown) => {
    capturedOptions.value = options
    return {
      auth: vi.fn(),
      handlers: {},
      signIn: vi.fn(),
      signOut: vi.fn(),
    }
  },
}))

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

async function getAuthCallbacks() {
  vi.stubEnv('AUTH_GOOGLE_ID', '')
  vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', '')
  await import('@/auth')
  const config = capturedOptions.value as NextAuthConfig

  if (!config.callbacks) throw new Error('Auth callbacks were not configured')

  return config.callbacks
}

afterEach(() => {
  vi.unstubAllEnvs()
})

const account: Account = {
  provider: 'google-one-tap',
  providerAccountId: 'google-subject',
  type: 'credentials',
}

const user: User = {
  id: 'google-subject',
  email: 'person@example.com',
  clientId: 42,
}

describe('Google One Tap auth callbacks', () => {
  it('accepts the credentials account after authorize has resolved it', async () => {
    const callbacks = await getAuthCallbacks()

    await expect(callbacks.signIn?.({ account, user })).resolves.toBe(true)
    expect(mockGetPayload).not.toHaveBeenCalled()
  })

  it('copies the resolved client id into the JWT for the custom credentials provider', async () => {
    const callbacks = await getAuthCallbacks()
    const token = await callbacks.jwt?.({
      account,
      token: {},
      trigger: 'signIn',
      user,
    })

    expect(token?.clientId).toBe(42)
    expect(mockGetPayload).not.toHaveBeenCalled()
  })
})
