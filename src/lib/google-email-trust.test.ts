import { describe, expect, it } from 'vitest'
import { isGoogleEmailTrusted } from './google-email-trust'

describe('isGoogleEmailTrusted', () => {
  it('trusts a verified Gmail address', () => {
    expect(isGoogleEmailTrusted({ email: 'person@gmail.com', email_verified: true })).toBe(true)
  })

  it('trusts a verified Workspace account with a hosted-domain claim', () => {
    expect(
      isGoogleEmailTrusted({
        email: 'person@example.com',
        email_verified: true,
        hd: 'example.com',
      }),
    ).toBe(true)
  })

  it('does not trust an external verified email without a hosted-domain claim', () => {
    expect(isGoogleEmailTrusted({ email: 'person@example.com', email_verified: true })).toBe(false)
  })

  it('does not trust an unverified email, even when it is a Gmail address', () => {
    expect(isGoogleEmailTrusted({ email: 'person@gmail.com', email_verified: false })).toBe(false)
  })

  it('does not trust a malformed email, even when a hosted-domain claim exists', () => {
    expect(
      isGoogleEmailTrusted({
        email: 'not-an-email',
        email_verified: true,
        hd: 'example.com',
      }),
    ).toBe(false)
  })
})
