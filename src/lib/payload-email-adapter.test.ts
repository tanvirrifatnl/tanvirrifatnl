import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockSend = vi.hoisted(() => vi.fn())
const mockAssertResendAccepted = vi.hoisted(() => vi.fn())

vi.mock('@/emails/shared', () => ({
  assertResendAccepted: mockAssertResendAccepted,
  FROM: 'Tanvir Rifat Realtor <noreply@tanvirrifatnl.ca>',
  getResend: () => ({
    emails: {
      send: mockSend,
    },
  }),
}))

describe('payloadResendEmailAdapter', () => {
  beforeEach(() => {
    mockSend.mockReset()
    mockAssertResendAccepted.mockReset()
  })

  it('sends Payload emails through Resend', async () => {
    mockSend.mockResolvedValue({ data: { id: 'email_123' }, error: null })
    const { payloadResendEmailAdapter } = await import('./payload-email-adapter')
    const adapter = payloadResendEmailAdapter()({ payload: {} as never })

    await adapter.sendEmail({
      html: '<p>Hello</p>',
      subject: 'Reset password',
      text: 'Hello',
      to: 'client@example.com',
    })

    expect(adapter.defaultFromAddress).toBe('noreply@tanvirrifatnl.ca')
    expect(adapter.defaultFromName).toBe('Tanvir Rifat Realtor')
    expect(mockSend).toHaveBeenCalledWith({
      from: 'Tanvir Rifat Realtor <noreply@tanvirrifatnl.ca>',
      html: '<p>Hello</p>',
      subject: 'Reset password',
      text: 'Hello',
      to: 'client@example.com',
    })
    expect(mockAssertResendAccepted).toHaveBeenCalledWith(
      { data: { id: 'email_123' }, error: null },
      'Payload email to client@example.com',
    )
  })
})
