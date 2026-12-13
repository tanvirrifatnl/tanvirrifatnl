import { describe, expect, it, vi } from 'vitest'

import { ContactSubmissions } from './ContactSubmissions'
import { sendContactConfirmationEmail } from '@/emails'

vi.mock('@/emails', () => ({
  sendContactConfirmationEmail: vi.fn(() => Promise.resolve()),
}))

function afterChangeHook() {
  const hook = ContactSubmissions.hooks?.afterChange?.[0]
  if (!hook) throw new Error('ContactSubmissions afterChange hook is missing')
  return hook
}

describe('ContactSubmissions hooks', () => {
  it('threads req through the client status update and skips confirmation when requested', async () => {
    const req = {
      context: { skipContactConfirmation: true },
      payload: {
        find: vi.fn(),
        findByID: vi.fn(() =>
          Promise.resolve({
            id: 8,
            leadStatus: 'bif_submitted',
          }),
        ),
        update: vi.fn(() => Promise.resolve({ id: 8 })),
      },
    }

    const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      const hook = afterChangeHook()

      await hook({
        doc: {
          id: 4,
          client: 8,
          email: 'client@example.com',
          fullName: 'Client Name',
        },
        req,
        operation: 'create',
      } as unknown as Parameters<typeof hook>[0])
    } finally {
      consoleLogSpy.mockRestore()
      consoleErrorSpy.mockRestore()
    }

    expect(req.payload.findByID).toHaveBeenCalledWith({
      collection: 'clients',
      id: 8,
      depth: 0,
      overrideAccess: true,
      req,
    })
    expect(req.payload.update).toHaveBeenCalledWith({
      collection: 'clients',
      id: 8,
      data: { leadStatus: 'contacted', todoStatus: 'pending' },
      overrideAccess: true,
      req,
    })
    expect(sendContactConfirmationEmail).not.toHaveBeenCalled()
  })
})
