import config from '@payload-config'
import { getPayload } from 'payload'

import { isStaffUser } from '@/lib/admin-staff-auth'
import { syncBuyerIntakeById } from '@/lib/google-sheets-buyer-intake'

export async function POST(request: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!isStaffUser(user)) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await payload.find({
    collection: 'buyer-intake-form-submissions',
    depth: 0,
    limit: 1000,
    pagination: false,
    overrideAccess: false,
    sort: 'createdAt',
    user,
  })
  const failures: { id: number; error: string }[] = []
  let synced = 0
  for (const doc of result.docs) {
    try {
      await syncBuyerIntakeById(payload, doc.id)
      synced += 1
    } catch (error) {
      failures.push({ id: doc.id, error: error instanceof Error ? error.message : 'Sync failed' })
    }
  }

  return Response.json({ success: failures.length === 0, total: result.docs.length, synced, failures })
}
