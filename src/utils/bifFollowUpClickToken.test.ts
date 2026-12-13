import { describe, expect, it, beforeEach } from 'vitest'

import {
  createBifFollowUpClickToken,
  verifyBifFollowUpClickToken,
} from './bifFollowUpClickToken'

describe('BIF follow-up click token helpers', () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = 'test-secret'
  })

  it('verifies a valid token', () => {
    const token = createBifFollowUpClickToken({
      bifId: 12,
      clientId: 34,
      email: 'Client@Example.com',
      emailIndex: 1,
      expiresAt: 2_000,
    })

    expect(verifyBifFollowUpClickToken(token, 1_000)).toEqual({
      bifId: 12,
      clientId: 34,
      email: 'client@example.com',
      emailIndex: 1,
      expiresAt: 2_000,
    })
  })

  it('rejects a tampered token', () => {
    const token = createBifFollowUpClickToken({
      bifId: 12,
      clientId: 34,
      email: 'client@example.com',
      emailIndex: 1,
      expiresAt: 2_000,
    })

    expect(verifyBifFollowUpClickToken(`${token.slice(0, -1)}x`, 1_000)).toBeNull()
  })

  it('rejects an expired token', () => {
    const token = createBifFollowUpClickToken({
      bifId: 12,
      clientId: 34,
      email: 'client@example.com',
      emailIndex: 1,
      expiresAt: 2_000,
    })

    expect(verifyBifFollowUpClickToken(token, 2_001)).toBeNull()
  })
})
