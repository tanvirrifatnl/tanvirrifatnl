import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetPayload = vi.hoisted(() => vi.fn())

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

function request(body: unknown) {
  return new Request('http://localhost:3000/api/auth/reset-password', {
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  })
}

describe('POST /api/auth/reset-password', () => {
  beforeEach(() => {
    mockGetPayload.mockReset()
  })

  it('rejects missing token', async () => {
    const { POST } = await import('./route')

    const response = await POST(request({ password: 'password123' }))

    expect(response.status).toBe(400)
    expect(mockGetPayload).not.toHaveBeenCalled()
  })

  it('rejects short passwords', async () => {
    const { POST } = await import('./route')

    const response = await POST(request({ password: 'short', token: 'token123' }))

    expect(response.status).toBe(400)
    expect(mockGetPayload).not.toHaveBeenCalled()
  })

  it('calls Payload resetPassword for clients', async () => {
    const payload = { resetPassword: vi.fn(() => Promise.resolve({})) }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ password: 'password123', token: ' token123 ' }))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(payload.resetPassword).toHaveBeenCalledWith({
      collection: 'clients',
      data: {
        password: 'password123',
        token: 'token123',
      },
      overrideAccess: true,
    })
  })

  it('maps invalid or expired token errors to a safe response', async () => {
    const payload = { resetPassword: vi.fn(() => Promise.reject(new Error('invalid token'))) }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ password: 'password123', token: 'token123' }))

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: 'This password reset link is invalid or has expired.',
    })
  })
})
