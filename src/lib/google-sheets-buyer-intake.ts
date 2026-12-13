import type { Payload } from 'payload'

import { BUYER_INTAKE_EXPORT_COLUMNS, mapBuyerIntakeRecord } from './buyer-intake-export'

const SYNC_CONTEXT_KEY = 'skipGoogleSheetsSync'

type WebhookResult = {
  action?: 'appended' | 'updated'
  message?: string
  result?: 'error' | 'success'
  row?: number
  version?: string
}

export function isGoogleSheetsConfigured() {
  return Boolean(
    process.env.GOOGLE_SHEETS_WEB_APP_URL && process.env.GOOGLE_SHEETS_WEB_APP_SECRET,
  )
}

function configuration() {
  const url = process.env.GOOGLE_SHEETS_WEB_APP_URL
  const secret = process.env.GOOGLE_SHEETS_WEB_APP_SECRET
  if (!url || !secret) throw new Error('Google Sheets Apps Script webhook is not configured')
  return { secret, url }
}

export function buildBuyerIntakeWebhookPayload(doc: Record<string, unknown>, secret: string) {
  const mapped = mapBuyerIntakeRecord(doc as never)
  const payload: Record<string, unknown> = { secret }

  for (const { header, key } of BUYER_INTAKE_EXPORT_COLUMNS) {
    const value = mapped[key]
    payload[header] = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : (value ?? '')
  }

  return payload
}

export async function upsertBuyerIntakeSheetRow(doc: Record<string, unknown>) {
  const { secret, url } = configuration()
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(buildBuyerIntakeWebhookPayload(doc, secret)),
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  })

  if (!response.ok) {
    throw new Error(`Apps Script returned HTTP ${response.status}`)
  }

  let result: WebhookResult
  try {
    result = (await response.json()) as WebhookResult
  } catch {
    throw new Error('Apps Script returned an invalid response')
  }

  if (result.result !== 'success') {
    throw new Error(result.message || 'Apps Script rejected the sync')
  }
  if (result.version !== 'bif-upsert-v1') {
    throw new Error('Apps Script deployment is outdated')
  }

  return { action: result.action ?? 'updated', row: result.row }
}

async function updateSyncState(payload: Payload, id: number, data: Record<string, unknown>) {
  await payload.update({
    collection: 'buyer-intake-form-submissions',
    id,
    data,
    context: { [SYNC_CONTEXT_KEY]: true },
    overrideAccess: true,
  })
}

export async function syncBuyerIntakeById(payload: Payload, id: number) {
  const doc = await payload.findByID({
    collection: 'buyer-intake-form-submissions',
    id,
    depth: 1,
    overrideAccess: true,
  })
  const attempts = (doc.googleSheetsSyncAttempts ?? 0) + 1

  try {
    const result = await upsertBuyerIntakeSheetRow(doc as unknown as Record<string, unknown>)
    await updateSyncState(payload, id, {
      googleSheetsSyncStatus: 'synced',
      googleSheetsSyncedAt: new Date().toISOString(),
      googleSheetsSyncAttempts: attempts,
      googleSheetsSyncError: null,
    })
    return result
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 1000) : 'Unknown sync error'
    await updateSyncState(payload, id, {
      googleSheetsSyncStatus: 'failed',
      googleSheetsSyncAttempts: attempts,
      googleSheetsSyncError: message,
    })
    throw error
  }
}

export function shouldSkipGoogleSheetsSync(context: Record<string, unknown> | undefined) {
  return context?.[SYNC_CONTEXT_KEY] === true
}
