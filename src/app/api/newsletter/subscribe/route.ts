import { getPayload } from 'payload'
import config from '@payload-config'

function cleanString(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { email?: unknown; name?: unknown }
    const email = cleanString(body.email)
    const name = typeof body.name === 'string' ? body.name.trim() : undefined

    if (!email) {
      return Response.json(
        { success: false, message: 'Email is required.' },
        { status: 400 },
      )
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return Response.json(
        { success: false, message: 'Please enter a valid email address.' },
        { status: 400 },
      )
    }

    const payload = await getPayload({ config })

    const { docs: existing } = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: email } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })

    if (existing.length > 0) {
      const subscriber = existing[0]
      if (subscriber.isActive) {
        return Response.json(
          { success: false, message: 'This email is already subscribed.' },
          { status: 409 },
        )
      }

      await payload.update({
        collection: 'newsletter-subscribers',
        id: subscriber.id,
        data: {
          isActive: true,
          unsubscribedAt: null,
          subscribedAt: new Date().toISOString(),
        },
        overrideAccess: true,
      })

      return Response.json({ success: true, message: 'You have been re-subscribed.' })
    }

    await payload.create({
      collection: 'newsletter-subscribers',
      data: {
        email,
        name: name || undefined,
        source: 'signup',
        isActive: true,
        subscribedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })

    return Response.json({ success: true, message: 'Thank you for subscribing!' })
  } catch (error) {
    console.error('POST /api/newsletter/subscribe error:', error)
    return Response.json(
      { success: false, message: 'Something went wrong. Please try again.' },
      { status: 500 },
    )
  }
}
