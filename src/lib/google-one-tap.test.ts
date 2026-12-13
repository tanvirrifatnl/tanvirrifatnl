import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockVerifyIdToken = vi.hoisted(() => vi.fn())

vi.mock('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = mockVerifyIdToken
  },
}))

import { verifyGoogleOneTapCredential } from './google-one-tap'

const validCredential = `${'a'.repeat(16)}.${'b'.repeat(16)}.${'c'.repeat(16)}`
const googlePayload = {
  email: 'person@gmail.com',
  email_verified: true,
  hd: undefined,
  name: 'Person',
  picture: 'https://example.com/avatar.jpg',
  sub: 'google-user-id',
}

describe('verifyGoogleOneTapCredential', () => {
  beforeEach(() => {
    mockVerifyIdToken.mockReset()
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => googlePayload,
    })
  })

  it('uses Google’s verifier with the configured audience and returns identity claims', async () => {
    await expect(
      verifyGoogleOneTapCredential(validCredential, 'google-client-id'),
    ).resolves.toEqual(googlePayload)

    expect(mockVerifyIdToken).toHaveBeenCalledWith({
      idToken: validCredential,
      audience: 'google-client-id',
    })
  })

  it('rejects credentials that are too large before calling the verifier', async () => {
    await expect(
      verifyGoogleOneTapCredential('x'.repeat(16_385), 'google-client-id'),
    ).rejects.toThrow('Invalid Google One Tap credential')

    expect(mockVerifyIdToken).not.toHaveBeenCalled()
  })

  it('rejects credentials when no audience is configured', async () => {
    await expect(verifyGoogleOneTapCredential(validCredential, undefined)).rejects.toThrow(
      'Google One Tap client ID is not configured',
    )

    expect(mockVerifyIdToken).not.toHaveBeenCalled()
  })

  it('propagates Google verification failures', async () => {
    mockVerifyIdToken.mockRejectedValue(new Error('Invalid audience'))

    await expect(
      verifyGoogleOneTapCredential(validCredential, 'google-client-id'),
    ).rejects.toThrow('Invalid audience')
  })

  it('rejects verified tokens missing a stable subject or email', async () => {
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => ({ email: 'person@gmail.com' }) })

    await expect(
      verifyGoogleOneTapCredential(validCredential, 'google-client-id'),
    ).rejects.toThrow('Google One Tap token is missing account details')
  })

  it('rejects an authorized party that differs from the configured client', async () => {
    mockVerifyIdToken.mockResolvedValue({
      getPayload: () => ({ ...googlePayload, azp: 'another-client-id' }),
    })

    await expect(
      verifyGoogleOneTapCredential(validCredential, 'google-client-id'),
    ).rejects.toThrow('Invalid Google One Tap authorized party')
  })
})
