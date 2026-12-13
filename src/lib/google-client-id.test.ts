import { afterEach, describe, expect, it, vi } from 'vitest'
import { getGoogleClientId } from './google-client-id'

describe('getGoogleClientId', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('prefers the server client ID when configured', () => {
    vi.stubEnv('AUTH_GOOGLE_ID', 'server-client-id')
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', '')

    expect(getGoogleClientId()).toBe('server-client-id')
  })

  it('accepts a matching public client ID', () => {
    vi.stubEnv('AUTH_GOOGLE_ID', 'same-client-id')
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'same-client-id')

    expect(getGoogleClientId()).toBe('same-client-id')
  })

  it('fails fast when the browser and server client IDs differ', () => {
    vi.stubEnv('AUTH_GOOGLE_ID', 'server-client-id')
    vi.stubEnv('NEXT_PUBLIC_GOOGLE_CLIENT_ID', 'browser-client-id')

    expect(() => getGoogleClientId()).toThrow(
      'AUTH_GOOGLE_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID must match',
    )
  })
})
