import { getPayload } from 'payload'
import config from '@payload-config'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error('[api/warm] CRON_SECRET is not configured')
    return NextResponse.json({ error: 'Warm endpoint is not configured' }, { status: 503 })
  }

  if (request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const start = Date.now()

  await getPayload({ config })

  return NextResponse.json({
    ok: true,
    payloadInitMs: Date.now() - start,
  })
}
