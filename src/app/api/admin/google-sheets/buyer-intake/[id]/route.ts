import config from '@payload-config'
import { getPayload } from 'payload'

import { isStaffUser } from '@/lib/admin-staff-auth'
import { syncBuyerIntakeById } from '@/lib/google-sheets-buyer-intake'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isStaffUser(user)) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const id = Number((await params).id)
  if (!Number.isInteger(id)) return Response.json({ error: 'Invalid submission ID' }, { status: 400 })

  try {
    const result = await syncBuyerIntakeById(payload, id)
    return Response.json({ success: true, ...result })
  } catch (error) {
    console.error('Buyer intake Sheets resync failed:', error)
    return Response.json({ error: 'Google Sheets sync failed' }, { status: 502 })
  }
}
