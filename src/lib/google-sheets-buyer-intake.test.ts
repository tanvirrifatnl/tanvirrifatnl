import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  buildBuyerIntakeWebhookPayload,
  isGoogleSheetsConfigured,
  upsertBuyerIntakeSheetRow,
} from './google-sheets-buyer-intake'

const doc = {
  id: 42,
  client: { id: 9, leadStatus: 'new' },
  fullName: 'Buyer Name',
  email: 'buyer@example.com',
  phone: '07099866998',
  married: 'no',
  preApproved: 'yes',
  propType: 'du',
  area: 'sj',
  bedrooms: 5,
  washrooms: 2,
  oil: 'no',
  down: 'yes',
  description: 'Two-unit home',
  availability: {},
  createdAt: '2026-07-04T00:00:00.000Z',
  updatedAt: '2026-07-04T00:00:00.000Z',
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.GOOGLE_SHEETS_WEB_APP_URL
  delete process.env.GOOGLE_SHEETS_WEB_APP_SECRET
})

describe('buyer intake Apps Script sync', () => {
  it('builds a canonical header-keyed webhook payload', () => {
    expect(buildBuyerIntakeWebhookPayload(doc, 'secret')).toMatchObject({
      secret: 'secret',
      'Client Status': 'New Client',
      'Full Name': 'Buyer Name',
      Phone: '07099866998',
      Consent: 'Yes',
      'Availability - Sunday': 'Not set',
      'Submission ID': 42,
    })
  })

  it('requires both webhook environment values', () => {
    process.env.GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/example'
    expect(isGoogleSheetsConfigured()).toBe(false)
    process.env.GOOGLE_SHEETS_WEB_APP_SECRET = 'secret'
    expect(isGoogleSheetsConfigured()).toBe(true)
  })

  it('posts JSON to Apps Script and accepts an upsert response', async () => {
    process.env.GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/example'
    process.env.GOOGLE_SHEETS_WEB_APP_SECRET = 'secret'
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ result: 'success', version: 'bif-upsert-v1', action: 'updated', row: 3 }),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(upsertBuyerIntakeSheetRow(doc)).resolves.toEqual({ action: 'updated', row: 3 })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://script.google.com/example',
      expect.objectContaining({ method: 'POST', redirect: 'follow' }),
    )
    const body = JSON.parse(fetchMock.mock.calls[0][1].body)
    expect(body).toMatchObject({ secret: 'secret', Email: 'buyer@example.com' })
  })

  it('rejects an Apps Script error response', async () => {
    process.env.GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/example'
    process.env.GOOGLE_SHEETS_WEB_APP_SECRET = 'secret'
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ result: 'error', message: 'Unauthorized' })),
      ),
    )

    await expect(upsertBuyerIntakeSheetRow(doc)).rejects.toThrow('Unauthorized')
  })

  it('rejects the legacy append-only deployment', async () => {
    process.env.GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/example'
    process.env.GOOGLE_SHEETS_WEB_APP_SECRET = 'secret'
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ result: 'success' }))),
    )

    await expect(upsertBuyerIntakeSheetRow(doc)).rejects.toThrow('deployment is outdated')
  })
})
