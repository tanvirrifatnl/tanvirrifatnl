import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { syncBuyerIntakeById } from './google-sheets-buyer-intake'

const sampleDoc = {
  id: 10,
  Email: 'foo@example.com',
  fullName: 'Foo Bar',
}

describe('syncBuyerIntakeById', () => {
  let payload: any
  beforeEach(() => {
    payload = {
      findByID: vi.fn().mockResolvedValue(sampleDoc),
      update: vi.fn().mockResolvedValue({}),
    }
    delete process.env.GOOGLE_SHEETS_WEB_APP_URL
    delete process.env.GOOGLE_SHEETS_WEB_APP_SECRET
  })

  afterEach(() => {
    vi.restoreAllMocks()
    delete process.env.GOOGLE_SHEETS_WEB_APP_URL
    delete process.env.GOOGLE_SHEETS_WEB_APP_SECRET
  })

  it('updates doc to synced on success', async () => {
    process.env.GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/example'
    process.env.GOOGLE_SHEETS_WEB_APP_SECRET = 'secret'
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            result: 'success',
            version: 'bif-upsert-v1',
            action: 'updated',
            row: 5,
          }),
        ),
      )
    vi.stubGlobal('fetch', fetchMock)

    const { syncBuyerIntakeById: sync } =
      await vi.importActual<typeof import('./google-sheets-buyer-intake')>(
        './google-sheets-buyer-intake',
      )
    const res = await sync(payload, 10)

    expect(res).toEqual({ action: 'updated', row: 5 })
    expect(payload.update).toHaveBeenCalled()
    const updateArgs = payload.update.mock.calls[0][0]
    expect(updateArgs.collection).toBe('buyer-intake-form-submissions')
    expect(updateArgs.data.googleSheetsSyncStatus).toBe('synced')
    expect(updateArgs.data.googleSheetsSyncAttempts).toBe(1)
  })

  it('marks doc as failed on error', async () => {
    process.env.GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/example'
    process.env.GOOGLE_SHEETS_WEB_APP_SECRET = 'secret'
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')))

    const { syncBuyerIntakeById: sync } =
      await vi.importActual<typeof import('./google-sheets-buyer-intake')>(
        './google-sheets-buyer-intake',
      )

    await expect(sync(payload, 10)).rejects.toThrow('network down')
    expect(payload.update).toHaveBeenCalled()
    const updateArgs = payload.update.mock.calls[0][0]
    expect(updateArgs.data.googleSheetsSyncStatus).toBe('failed')
    expect(updateArgs.data.googleSheetsSyncAttempts).toBe(1)
    expect(updateArgs.data.googleSheetsSyncError).toContain('network down')
  })
})
