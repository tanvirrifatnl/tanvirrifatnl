import { describe, expect, it } from 'vitest'

import {
  DEFAULT_AUTH_REDIRECT,
  getAuthSuccessRedirect,
  getLoginPathWithRedirect,
  normalizeAuthRedirect,
} from './authRedirect'

describe('auth redirect helpers', () => {
  it('keeps safe same-site paths and query strings', () => {
    expect(normalizeAuthRedirect('/listing')).toBe('/listing')
    expect(normalizeAuthRedirect('/listing?city=toronto&type=condo')).toBe(
      '/listing?city=toronto&type=condo',
    )
  })

  it('falls back for external or malformed values', () => {
    expect(normalizeAuthRedirect('https://example.com/listings')).toBe(DEFAULT_AUTH_REDIRECT)
    expect(normalizeAuthRedirect('//example.com/listings')).toBe(DEFAULT_AUTH_REDIRECT)
    expect(normalizeAuthRedirect('/\\example.com')).toBe(DEFAULT_AUTH_REDIRECT)
    expect(normalizeAuthRedirect(null)).toBe(DEFAULT_AUTH_REDIRECT)
  })

  it('blocks internal auth, admin, api, and framework paths', () => {
    expect(normalizeAuthRedirect('/login')).toBe(DEFAULT_AUTH_REDIRECT)
    expect(normalizeAuthRedirect('/admin')).toBe(DEFAULT_AUTH_REDIRECT)
    expect(normalizeAuthRedirect('/api/auth/session')).toBe(DEFAULT_AUTH_REDIRECT)
    expect(normalizeAuthRedirect('/_next/static/file.js')).toBe(DEFAULT_AUTH_REDIRECT)
  })

  it('builds a login path with an encoded redirect target', () => {
    expect(getLoginPathWithRedirect('/listing?city=toronto')).toBe(
      '/login?redirectTo=%2Flisting%3Fcity%3Dtoronto',
    )
  })

  it('uses the requested safe destination after One Tap on an auth page', () => {
    expect(getAuthSuccessRedirect('/login', '?redirectTo=%2Flisting%3Fcity%3Dstjohns')).toBe(
      '/listing?city=stjohns',
    )
    expect(getAuthSuccessRedirect('/register', '?callbackUrl=https%3A%2F%2Fevil.example')).toBe(
      DEFAULT_AUTH_REDIRECT,
    )
  })

  it('keeps the current route when One Tap signs in from a regular page', () => {
    expect(getAuthSuccessRedirect('/listing', '?city=stjohns')).toBe('/listing?city=stjohns')
  })
})
