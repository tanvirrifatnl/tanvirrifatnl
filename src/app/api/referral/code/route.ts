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

  const [client, referralsResult, couponsResult] = await Promise.all([
    payload.findByID({
      collection: 'clients',
      id: clientId,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'referrals',
      where: { referrer: { equals: clientId } },
      depth: 0,
      limit: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'reward-coupons',
      where: { client: { equals: clientId } },
      depth: 0,
      limit: 0,
      overrideAccess: true,
    }),
  ])

  const baseUrl = process.env.AUTH_URL || process.env.NEXT_PUBLIC_URL || ''

  return Response.json({
    referralCode: client.referralCode || null,
    referralLink: client.referralCode
      ? `${baseUrl}/login?ref=${client.referralCode}`
      : null,
    stats: {
      totalReferrals: referralsResult.totalDocs,
      rewardsEarned: couponsResult.totalDocs,
    },
  })
}
