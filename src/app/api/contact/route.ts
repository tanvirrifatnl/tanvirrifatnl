import { getPayload } from 'payload'
import config from '@payload-config'

import { auth } from '@/auth'

type ContactRequestBody = {
  fullName?: unknown
  email?: unknown
  phone?: unknown
  message?: unknown
  botcheck?: unknown
  contactType?: unknown
  propertyId?: unknown
  listingKey?: unknown
  propertyTitle?: unknown
}

const CONTACT_TYPES = ['general', 'request_information', 'bif_submitted'] as const
type ContactType = (typeof CONTACT_TYPES)[number]

function cleanString(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ContactRequestBody

    // ★ diagnostic — remove after honeypot verified clean
    console.log('[CONTACT_POST]', {
      botcheck: body.botcheck,
      contactType: body.contactType,
      listingKey: body.listingKey,
      propertyTitle: body.propertyTitle,
      hasMessage: Boolean(body.message),
    })

    const fullName = cleanString(body.fullName)
    const email = cleanString(body.email).toLowerCase()
    const phone = cleanString(body.phone)
    const rawMessage = cleanString(body.message)
    const rawType = cleanString(body.contactType) || 'general'

    // validate contactType before using it
    if (!CONTACT_TYPES.includes(rawType as ContactType)) {
      return Response.json(
        { success: false, message: 'Invalid contact type.' },
        { status: 400 },
      )
    }
    const contactType = rawType as ContactType

    if (!fullName || !email || !rawMessage) {
      return Response.json(
        { success: false, message: 'Name, email, and message are required.' },
        { status: 400 },
      )
    }

    const propertyId =
      typeof body.propertyId === 'number' ? body.propertyId : undefined

    // DDF identity only applies to request_information
    const listingKey =
      contactType === 'request_information' ? cleanString(body.listingKey) : ''
    const propertyTitle =
      contactType === 'request_information' ? cleanString(body.propertyTitle) : ''

    // deterministic single append — client no longer pre-appends
    const markerLines: string[] = []
    if (propertyTitle) markerLines.push(`DDF property: ${propertyTitle}`)
    if (listingKey) markerLines.push(`Listing key: ${listingKey}`)

    const storedMessage =
      markerLines.length > 0
        ? `${rawMessage}\n\n${markerLines.join('\n')}`
        : rawMessage

    // ★ flag instead of dropping — nothing is silently lost
    const isSpam = Boolean(cleanString(body.botcheck))
    if (isSpam) {
      console.warn('[CONTACT_POST] honeypot filled — saving with isSpam=true')
    }

    const payload = await getPayload({ config })
    const session = await auth()
    const clientId =
      typeof session?.user?.clientId === 'number'
        ? session.user.clientId
        : undefined

    const isDdfRequest =
      contactType === 'request_information' && Boolean(listingKey)

    await payload.create({
      collection: 'contact-submissions',
      data: {
        fullName,
        email,
        phone: phone || undefined,
        message: storedMessage,
        contactType,
        property: propertyId,
        client: clientId,
        listingKey: listingKey || undefined,
        propertyTitle: propertyTitle || undefined,
        source: isDdfRequest ? 'ddf_request_information' : undefined,
        isSpam,
      },
      overrideAccess: true,
    })

    return Response.json({ success: true })
  } catch (error) {
    console.error('POST /api/contact error:', error)
    return Response.json(
      { success: false, message: 'We could not send your message right now.' },
      { status: 500 },
    )
  }
}
