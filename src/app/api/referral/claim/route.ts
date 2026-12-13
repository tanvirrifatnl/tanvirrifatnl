import { getPayload } from 'payload'
import config from '@payload-config'
import { auth } from '@/auth'

export async function POST(request: Request) {
  const session = await auth()
  const clientId = session?.user?.clientId
  if (!clientId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { referralCode?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { referralCode } = body
  if (!referralCode || typeof referralCode !== 'string') {
    return Response.json({ error: 'referralCode is required' }, { status: 400 })
  }

  const code = referralCode.trim().toUpperCase()
  if (!code) {
    return Response.json({ error: 'referralCode is required' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  const [currentClient, referrers] = await Promise.all([
    payload.findByID({
      collection: 'clients',
      id: clientId,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'clients',
      where: { referralCode: { equals: code } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    }),
  ])

  const referrer = referrers.docs[0]
  if (!referrer) {
    return Response.json({ error: 'Invalid referral code' }, { status: 404 })
  }

  if (referrer.id === clientId) {
    return Response.json({ error: 'Cannot refer yourself' }, { status: 422 })
  }

  const referredById =
    typeof currentClient.referredBy === 'object' && currentClient.referredBy !== null
      ? (currentClient.referredBy as { id: number }).id
      : typeof currentClient.referredBy === 'number'
        ? currentClient.referredBy
        : null

  if (referredById) {
    return Response.json({ error: 'Already referred by another client' }, { status: 409 })
  }

  await payload.update({
    collection: 'clients',
    id: clientId,
    data: { referredBy: referrer.id },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'referrals',
    data: {
      referrer: referrer.id,
      referredClient: clientId,
      referralCode: code,
      status: 'registered',
      consentAcceptedAt: new Date().toISOString(),
    },
    overrideAccess: true,
  })

  return Response.json({ success: true })
}
