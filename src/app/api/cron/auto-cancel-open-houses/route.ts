import { getPayload } from 'payload'
import config from '@payload-config'
import type { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await getPayload({ config })
    const now = new Date().toISOString()
    const results: { id: number | string; cancelled: boolean }[] = []

    const { docs } = await payload.find({
      collection: 'open-houses',
      where: {
        end: { less_than_equal: now },
        isCancelled: { not_equals: true },
      },
      limit: 100,
    })

    for (const doc of docs) {
      await payload.update({
        collection: 'open-houses',
        id: doc.id,
        data: { isCancelled: true },
      })
      results.push({ id: doc.id, cancelled: true })
    }

    return Response.json({
      success: true,
      processed: results.length,
      results,
    })
  } catch (err) {
    console.error('Auto-cancel cron job failed:', err)
    return Response.json({ success: false, message: 'Internal error' }, { status: 500 })
  }
}
