import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetPayload = vi.hoisted(() => vi.fn())

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

describe('GET /api/warm', () => {
  beforeEach(() => {
    vi.stubEnv('CRON_SECRET', 'test-cron-secret')
    mockGetPayload.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('rejects unauthenticated requests without initializing Payload', async () => {
    const { GET } = await import('./route')
    const request = new NextRequest('http://localhost:3000/api/warm')

    const response = await GET(request)

    expect(response.status).toBe(401)
    expect(mockGetPayload).not.toHaveBeenCalled()
  })

  it('allows authorized one-off diagnostics', async () => {
    mockGetPayload.mockResolvedValue({})
    const { GET } = await import('./route')
    const request = new NextRequest('http://localhost:3000/api/warm', {
      headers: { authorization: 'Bearer test-cron-secret' },
    })

    const response = await GET(request)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ ok: true })
    expect(mockGetPayload).toHaveBeenCalledOnce()
  })
})
