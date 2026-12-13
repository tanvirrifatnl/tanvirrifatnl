import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetPayload = vi.hoisted(() => vi.fn())

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

function request(body: unknown) {
  return new Request('http://localhost:3000/api/auth/forgot-password', {
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  })
}

describe('POST /api/auth/forgot-password', () => {
  beforeEach(() => {
    mockGetPayload.mockReset()
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('rejects invalid email input', async () => {
    const { POST } = await import('./route')

    const response = await POST(request({ email: 'not-an-email' }))

    expect(response.status).toBe(400)
    expect(mockGetPayload).not.toHaveBeenCalled()
  })

  it('calls Payload forgotPassword for clients', async () => {
    const payload = {
      email: { name: 'resend' },
      forgotPassword: vi.fn(() => Promise.resolve('reset-token')),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ email: 'Client@Example.com ' }))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(payload.forgotPassword).toHaveBeenCalledWith({
      collection: 'clients',
      data: { email: 'client@example.com' },
      req: {
        headers: expect.any(Headers),
      },
    })
    expect(console.info).toHaveBeenCalledWith('[CLIENT_FORGOT_PASSWORD_EMAIL_ADAPTER]', 'resend')
  })

  it('logs when Payload is using the fallback console email adapter', async () => {
    const payload = {
      email: { name: 'console' },
      forgotPassword: vi.fn(() => Promise.resolve('reset-token')),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ email: 'client@example.com' }))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(console.error).toHaveBeenCalledWith(
      '[CLIENT_FORGOT_PASSWORD_EMAIL_ADAPTER_UNCONFIGURED]',
      'Payload is using the console email adapter. Check payload.config.ts email configuration and restart the server.',
    )
  })

  it('logs when Payload does not return a reset token', async () => {
    const payload = {
      email: { name: 'resend' },
      forgotPassword: vi.fn(() => Promise.resolve(null)),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ email: 'missing@example.com' }))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(console.info).toHaveBeenCalledWith(
      '[CLIENT_FORGOT_PASSWORD_NO_RESET_TOKEN]',
      'Payload did not return a reset token. The email may not match an existing client account.',
    )
  })

  it('returns generic success even if Payload does not send a reset email', async () => {
    const payload = {
      email: { name: 'resend' },
      forgotPassword: vi.fn(() => Promise.reject(new Error('not found'))),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ email: 'missing@example.com' }))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(console.error).toHaveBeenCalledWith(
      '[CLIENT_FORGOT_PASSWORD_ERROR]',
      'not found',
    )
  })
})
