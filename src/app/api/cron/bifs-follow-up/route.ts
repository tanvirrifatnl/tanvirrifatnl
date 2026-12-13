import { getPayload } from 'payload'
import config from '@payload-config'
import type { NextRequest } from 'next/server'
import { sendFollowUpEmail } from '@/emails'

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error('BIFS follow-up cron is missing CRON_SECRET')
    return Response.json({ error: 'Cron is not configured' }, { status: 503 })
  }

  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await getPayload({ config })

    const now = Date.now()
    const results: { email: string; stage: number; sent: boolean }[] = []

    const queries = [
      // Stage 0 — new -> send BIFS reminder
      {
        stage: 0,
        targetStatus: 'new' as const,
        count: 0,
        cutoff: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
        emails: [
          { delayMs: 24 * 60 * 60 * 1000 },
          { delayMs: 72 * 60 * 60 * 1000 },
          { delayMs: 7 * 24 * 60 * 60 * 1000 },
        ],
      },
      // Stage 1 — bif_submitted -> send connect reminder
      {
        stage: 1,
        targetStatus: 'bif_submitted' as const,
        count: 0,
        cutoff: new Date(now - 24 * 60 * 60 * 1000).toISOString(),
        emails: [
          { delayMs: 24 * 60 * 60 * 1000 },
          { delayMs: 48 * 60 * 60 * 1000 },
          { delayMs: 4 * 24 * 60 * 60 * 1000 },
        ],
      },
      // Stage 2 — contacted -> send showing reminder
      {
        stage: 2,
        targetStatus: 'contacted' as const,
        count: 0,
        cutoff: new Date(now - 48 * 60 * 60 * 1000).toISOString(),
        emails: [{ delayMs: 48 * 60 * 60 * 1000 }, { delayMs: 5 * 24 * 60 * 60 * 1000 }],
      },
    ]

    for (const { stage, targetStatus, count: startCount, cutoff, emails } of queries) {
      for (let emailIndex = 0; emailIndex < emails.length; emailIndex++) {
        const currentCutoff = new Date(now - emails[emailIndex].delayMs).toISOString()

        const { docs } = await payload.find({
          collection: 'buyer-intake-form-submissions',
          where: {
            submissionStatus: { equals: 'submitted' },
            followUpCount: { equals: emailIndex },
            ...(emailIndex === 0
              ? { createdAt: { less_than: currentCutoff } }
              : { followUpSentAt: { less_than: currentCutoff } }),
          },
          depth: 1,
          limit: 100,
        })

        for (const doc of docs) {
          const client = doc.client as
            | { id?: number; email?: string; name?: string; leadStatus?: string }
            | null
          if (!client?.email || client.leadStatus !== targetStatus) continue

          const sent = await sendFollowUpEmail(
            client.email,
            client.name || doc.fullName,
            stage,
            emailIndex,
            stage === 1 && typeof client.id === 'number'
              ? {
                  bifId: doc.id,
                  clientId: client.id,
                }
              : undefined,
          )

          if (sent) {
            await payload.update({
              collection: 'buyer-intake-form-submissions',
              id: doc.id,
              data: {
                followUpSentAt: new Date().toISOString(),
                followUpCount: emailIndex + 1,
              },
            })
          }

          results.push({
            email: client.email,
            stage,
            sent,
          })
        }
      }
    }

    return Response.json({
      success: true,
      processed: results.length,
      results,
    })
  } catch (err) {
    console.error('Cron job failed:', err)
    return Response.json({ success: false, message: 'Internal error' }, { status: 500 })
  }
}
