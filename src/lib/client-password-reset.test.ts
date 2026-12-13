import { afterEach, describe, expect, it } from 'vitest'

import {
  buildClientResetPasswordHTML,
  buildClientResetPasswordText,
  buildClientResetPasswordURL,
  getClientResetPasswordSubject,
} from './client-password-reset'

describe('client password reset email helpers', () => {
  const originalSiteURL = process.env.NEXT_PUBLIC_SITE_URL
  const originalAuthURL = process.env.AUTH_URL

  afterEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = originalSiteURL
    process.env.AUTH_URL = originalAuthURL
  })

  it('builds public reset-password URLs', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://tanvirrifatnl.ca'
    delete process.env.AUTH_URL

    expect(buildClientResetPasswordURL('abc123')).toBe(
      'https://tanvirrifatnl.ca/reset-password?token=abc123',
    )
  })

  it('builds branded reset email content', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://tanvirrifatnl.ca'

    expect(getClientResetPasswordSubject()).toBe('Reset your Tanvir Rifat Realtor password')
    expect(buildClientResetPasswordText('abc123')).toContain(
      'https://tanvirrifatnl.ca/reset-password?token=abc123',
    )
    expect(buildClientResetPasswordHTML('abc123')).toContain('/reset-password?token=abc123')
    expect(buildClientResetPasswordHTML('abc123')).toContain('Reset Password')
  })
})
