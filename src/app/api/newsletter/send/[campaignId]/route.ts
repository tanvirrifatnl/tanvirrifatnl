import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { sendNewsletterCampaign } from '@/emails/newsletter'
import { isStaffUser } from '@/lib/admin-staff-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> },
) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isStaffUser(user)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { campaignId } = await params

  if (!campaignId) {
    return NextResponse.json({ error: 'Missing campaign ID' }, { status: 400 })
  }

  try {
    const result = await sendNewsletterCampaign(campaignId)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
