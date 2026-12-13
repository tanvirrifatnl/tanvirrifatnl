import { getPayload } from 'payload'
import config from '@payload-config'
import { auth } from '@/auth'

export async function GET() {
  const session = await auth()
  const clientId = session?.user?.clientId
  if (!clientId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayload({ config })

  const { totalDocs } = await payload.count({
    collection: 'buyer-intake-form-submissions',
    where: { client: { equals: clientId } },
  })

  return Response.json({ submitted: totalDocs > 0 })
}
