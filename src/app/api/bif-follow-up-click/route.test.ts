import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createBifFollowUpClickToken } from '@/utils/bifFollowUpClickToken'

const mockGetPayload = vi.fn()
let consoleErrorSpy: ReturnType<typeof vi.spyOn>

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

function requestForToken(token: string) {
  return new NextRequest(`http://localhost:3000/api/bif-follow-up-click?token=${token}`)
}

function validToken() {
  return createBifFollowUpClickToken({
    bifId: 12,
    clientId: 34,
    email: 'client@example.com',
    emailIndex: 1,
    expiresAt: Date.now() + 60_000,
  })
}

function createPayloadMock({
  existingContacts = 0,
  createRejects = false,
}: {
  existingContacts?: number
  createRejects?: boolean
} = {}) {
  return {
    findByID: vi.fn(({ collection }) => {
      if (collection === 'buyer-intake-form-submissions') {
        return Promise.resolve({
          id: 12,
          client: 34,
          email: 'client@example.com',
          fullName: 'Client Name',
          phone: '709-555-0199',
        })
      }

      return Promise.resolve({
        id: 34,
        email: 'client@example.com',
        name: 'Client Name',
        phone: '709-555-0100',
      })
    }),
    find: vi.fn(() =>
      Promise.resolve({
        totalDocs: existingContacts,
        docs: existingContacts > 0 ? [{ id: 99 }] : [],
      }),
    ),
    create: vi.fn(() =>
      createRejects ? Promise.reject(new Error('create failed')) : Promise.resolve({ id: 88 }),
    ),
  }
}

describe('GET /api/bif-follow-up-click', () => {
  beforeEach(() => {
    process.env.AUTH_SECRET = 'test-secret'
    mockGetPayload.mockReset()
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('creates one auto contact and redirects to Calendly for a valid click', async () => {
    const payload = createPayloadMock()
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(requestForToken(validToken()))

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://calendly.com/tanvirrifatnl-meeting')
    expect(payload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'contact-submissions',
        data: expect.objectContaining({
          client: 34,
          buyerIntakeFormSubmission: 12,
          contactType: 'bif_submitted',
          source: 'bif_follow_up_click',
          followUpEmailIndex: 1,
        }),
        context: { skipContactConfirmation: true },
      }),
    )
  })

  it('does not create duplicate contacts for repeat clicks', async () => {
    const payload = createPayloadMock({ existingContacts: 1 })
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(requestForToken(validToken()))

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://calendly.com/tanvirrifatnl-meeting')
    expect(payload.create).not.toHaveBeenCalled()
  })

  it('still redirects to Calendly if contact creation fails', async () => {
    const payload = createPayloadMock({ createRejects: true })
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(requestForToken(validToken()))

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://calendly.com/tanvirrifatnl-meeting')
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'GET /api/bif-follow-up-click error:',
      expect.any(Error),
    )
  })

  it('redirects invalid tokens to Calendly', async () => {
    const { GET } = await import('./route')

    const response = await GET(requestForToken('invalid-token'))

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://calendly.com/tanvirrifatnl-meeting')
    expect(mockGetPayload).not.toHaveBeenCalled()
  })
})
