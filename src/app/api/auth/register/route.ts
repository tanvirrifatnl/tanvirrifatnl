import { getPayload } from 'payload'
import config from '@payload-config'

export async function POST(request: Request) {
  const body = await request.json()
  const { name, email, password, referralCode } = body as {
    name?: string
    email?: string
    password?: string
    referralCode?: string
  }

  const trimmedEmail = email?.trim().toLowerCase()
  const trimmedName = name?.trim()

  if (!trimmedName || !trimmedEmail || !password) {
    return Response.json({ error: 'Name, email, and password are required.' }, { status: 400 })
  }

  if (password.length < 8) {
    return Response.json({ error: 'Password must be at least 8 characters.' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'clients',
    where: { email: { equals: trimmedEmail } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs.length > 0) {
    return Response.json({ error: 'An account with this email already exists.' }, { status: 409 })
  }

  const client = await payload.create({
    collection: 'clients',
    data: {
      name: trimmedName,
      email: trimmedEmail,
      password,
    },
    overrideAccess: true,
  })

  const code = typeof referralCode === 'string' ? referralCode.trim().toUpperCase() : ''

  if (code) {
    try {
      const referrers = await payload.find({
        collection: 'clients',
        where: { referralCode: { equals: code } },
        depth: 0,
        limit: 1,
        overrideAccess: true,
      })

      const referrer = referrers.docs[0]
      if (referrer && referrer.id !== client.id) {
        await payload.update({
          collection: 'clients',
          id: client.id,
          data: { referredBy: referrer.id },
          overrideAccess: true,
        })

        await payload.create({
          collection: 'referrals',
          data: {
            referrer: referrer.id,
            referredClient: client.id,
            referralCode: code,
            status: 'registered',
            consentAcceptedAt: new Date().toISOString(),
          },
          overrideAccess: true,
        })
      }
    } catch (err) {
      console.error('[REGISTER_REFERRAL_ERROR]', err)
    }
  }

  return Response.json({ success: true })
}
