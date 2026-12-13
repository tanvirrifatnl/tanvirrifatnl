import { getPayload } from 'payload'
import config from '@payload-config'
import { auth } from '@/auth'
import type { DDFCard } from '@/lib/ddf'
import { getPropertyById } from '@/lib/properties/getPropertyById'

export async function GET() {
  const session = await auth()
  const clientId = session?.user?.clientId
  if (!clientId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayload({ config })

  const [
    client,
    savedListings,
    savedDDFListings,
    appointments,
    contacts,
    bifs,
    referrals,
    coupons,
  ] = await Promise.all([
    payload.findByID({
      collection: 'clients',
      id: clientId,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'saved-listings',
      depth: 1,
      limit: 100,
      overrideAccess: true,
      where: { client: { equals: clientId } },
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'ddf-saved-properties',
      depth: 0,
      limit: 100,
      overrideAccess: true,
      where: { client: { equals: clientId } },
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'showing-appointments',
      depth: 1,
      limit: 50,
      overrideAccess: true,
      where: { client: { equals: clientId } },
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'contact-submissions',
      depth: 2,
      limit: 50,
      overrideAccess: true,
      where: { client: { equals: clientId } },
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'buyer-intake-form-submissions',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { client: { equals: clientId } },
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'referrals',
      depth: 2,
      limit: 100,
      overrideAccess: true,
      where: { referrer: { equals: clientId } },
      sort: '-createdAt',
    }),
    payload.find({
      collection: 'reward-coupons',
      depth: 0,
      limit: 100,
      overrideAccess: true,
      where: { client: { equals: clientId } },
      sort: '-createdAt',
    }),
  ])

  const ddfCards: (DDFCard | null)[] = Array(savedDDFListings.docs.length).fill(
    null,
  )
  let nextDDFListing = 0
  await Promise.all(
    Array.from(
      { length: Math.min(5, savedDDFListings.docs.length) },
      async () => {
        while (nextDDFListing < savedDDFListings.docs.length) {
          const index = nextDDFListing++
          const saved = savedDDFListings.docs[index]
          try {
            const listing = await getPropertyById(saved.listingKey)
            ddfCards[index] = listing?.card ?? null
          } catch (error) {
            console.error(
              `Unable to load saved DDF listing ${saved.listingKey}.`,
              error,
            )
          }
        }
      },
    ),
  )

  const savedDDFPropertyCards = savedDDFListings.docs.map((saved, index) => ({
    id: saved.id,
    listingKey: saved.listingKey,
    createdAt: saved.createdAt,
    property: ddfCards[index],
  }))

  const baseUrl = process.env.AUTH_URL || process.env.NEXT_PUBLIC_URL || ''
  const safeReferrals = referrals.docs.map((referral) => {
    const safeReferral = { ...referral }
    delete safeReferral.notes
    return safeReferral
  })
  const safeCoupons = coupons.docs.map((coupon) => {
    const safeCoupon = { ...coupon }
    delete safeCoupon.reviewNotes
    return safeCoupon
  })

  const profile = {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone ?? null,
    avatar: client.avatar ?? null,
    authProviders: client.authProviders ?? [],
    referralCode: client.referralCode ?? null,
    referralLink: client.referralCode
      ? `${baseUrl}/login?ref=${client.referralCode}`
      : null,
    referralStats: {
      totalReferrals: referrals.totalDocs,
      rewardsEarned: coupons.totalDocs,
    },
    leadStatus: client.leadStatus ?? null,
  }

  const bif = bifs.docs[0] ?? null

  return Response.json({
    profile,
    savedListings: savedListings.docs,
    savedDDFListings: savedDDFPropertyCards,
    appointments: appointments.docs,
    contactSubmissions: contacts.docs,
    buyerIntakeForm: bif
      ? {
          id: bif.id,
          submissionStatus: bif.submissionStatus,
          createdAt: bif.createdAt,
        }
      : null,
    referrals: safeReferrals,
    rewardCoupons: safeCoupons,
  })
}

export async function PATCH(request: Request) {
  const session = await auth()
  const clientId = session?.user?.clientId
  if (!clientId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { name, phone } = body as { name?: string; phone?: string }

  if (!name?.trim()) {
    return Response.json({ error: 'Name is required.' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  await payload.update({
    collection: 'clients',
    id: clientId,
    data: {
      name: name.trim(),
      ...(phone !== undefined ? { phone: phone.trim() || null } : {}),
    },
    overrideAccess: true,
  })

  return Response.json({ success: true })
}
