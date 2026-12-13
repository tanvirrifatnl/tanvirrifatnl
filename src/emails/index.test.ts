import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { readFileMock, resendSendMock } = vi.hoisted(() => ({
  readFileMock: vi.fn(),
  resendSendMock: vi.fn(),
}))

let consoleLogSpy: ReturnType<typeof vi.spyOn>

vi.mock('node:fs/promises', () => ({
  default: {
    readFile: readFileMock,
  },
  readFile: readFileMock,
}))

vi.mock('resend', () => ({
  Resend: vi.fn(function Resend() {
    return {
      emails: {
        send: resendSendMock,
      },
    }
  }),
}))

describe('email CTA rendering', () => {
  beforeEach(() => {
    vi.resetModules()
    readFileMock.mockReset()
    resendSendMock.mockReset()
    readFileMock.mockResolvedValue(Buffer.from('logo'))
    resendSendMock.mockResolvedValue({ data: { id: 'email-id' } })
    process.env.AUTH_SECRET = 'test-secret'
    process.env.RESEND_API_KEY = 're_test'
    process.env.NEXT_PUBLIC_SITE_URL = 'https://tanvirrifatnl.ca'
    delete process.env.AUTH_URL
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleLogSpy.mockRestore()
  })

  it('renders a brand-green CTA button and visible fallback URL', async () => {
    const { buildHtml } = await import('./index')

    const html = buildHtml('Click here:\nhttps://example.com/path\n\nThanks', {
      href: 'https://example.com/path',
      label: 'Open Link',
    })

    expect(html).toContain('background-color: #285a17')
    expect(html).toContain('Open Link')
    expect(html).toContain('https://example.com/path')
  })

  it('keeps the raw URL in text email while rendering a button in HTML', async () => {
    const { sendContactConfirmationEmail } = await import('./index')

    await sendContactConfirmationEmail('client@example.com', 'Client')

    expect(resendSendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('https://tanvirrifatnl.ca'),
        html: expect.stringContaining('Browse Listings'),
      }),
    )
    expect(resendSendMock.mock.calls[0][0].html).toContain('background-color: #285a17')
  })

  it('uses the signed BIF click-through URL as the Stage 1 button href', async () => {
    const { sendFollowUpEmail } = await import('./index')

    await sendFollowUpEmail('client@example.com', 'Client', 1, 0, {
      bifId: 12,
      clientId: 34,
    })

    const payload = resendSendMock.mock.calls[0][0] as { html: string; text: string }

    expect(payload.text).toContain('https://tanvirrifatnl.ca/api/bif-follow-up-click?token=')
    expect(payload.html).toContain('Book a Meeting')
    expect(payload.html).toContain('href="https://tanvirrifatnl.ca/api/bif-follow-up-click?token=')
  })

  it('renders a staff notification CTA button', async () => {
    const { sendStaffNotification } = await import('./index')

    process.env.STAFF_EMAIL = 'staff@example.com'
    await sendStaffNotification('Client', 'client@example.com')

    expect(resendSendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        text: expect.stringContaining('https://tanvirrifatnl.ca/admin'),
        html: expect.stringContaining('Review Submission in Admin'),
      }),
    )
  })
})
