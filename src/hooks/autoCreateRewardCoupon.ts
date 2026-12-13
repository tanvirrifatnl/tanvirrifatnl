import type { CollectionBeforeChangeHook } from 'payload'

export const autoCreateRewardCoupon: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (operation !== 'update') return data
  if (data.leadStatus !== 'closed') return data
  if (originalDoc.leadStatus === 'closed') return data

  const referredById =
    typeof originalDoc.referredBy === 'object' && originalDoc.referredBy !== null
      ? (originalDoc.referredBy as { id: number }).id
      : typeof originalDoc.referredBy === 'number'
        ? originalDoc.referredBy
        : null

  if (!referredById) return data

  const referralResult = await req.payload.find({
    collection: 'referrals',
    where: {
      and: [
        { referredClient: { equals: originalDoc.id } },
        { status: { not_in: ['disqualified', 'rejected', 'expired'] } },
      ],
    },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  })

  const referral = referralResult.docs[0]

  await req.payload.create({
    collection: 'reward-coupons',
    data: {
      client: referredById,
      referral: referral?.id ?? null,
      amount: 500,
      currency: 'CAD',
      status: 'pending_review',
    },
    overrideAccess: true,
    req,
  })

  if (referral) {
    await req.payload.update({
      collection: 'referrals',
      id: referral.id,
      data: {
        status: 'closed',
      },
      overrideAccess: true,
      req,
    })
  }

  return data
}
