import config from '@payload-config'
import { getPayload } from 'payload'

import { syncBuyerIntakeById } from '@/lib/google-sheets-buyer-intake'

export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) {
    return Response.json({ error: 'Cron is not configured' }, { status: 503 })
  }
  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  console.log('[CRON_GS_BIF] starting cron run')

  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'buyer-intake-form-submissions',
    where: {
      googleSheetsSyncStatus: { in: ['pending', 'failed'] },
      googleSheetsSyncAttempts: { less_than: 10 },
    },
    depth: 0,
    limit: 25,
    sort: 'updatedAt',
    overrideAccess: true,
  })
  let synced = 0
  for (const doc of docs) {
    console.log('[CRON_GS_BIF] retrying', { id: doc.id })
    try {
      await syncBuyerIntakeById(payload, doc.id)
      synced += 1
    } catch (error) {
      console.error(`Retry failed for buyer intake ${doc.id}:`, error)
    }
  }
  return Response.json({
    success: true,
    processed: docs.length,
    synced,
    failed: docs.length - synced,
  })
}
