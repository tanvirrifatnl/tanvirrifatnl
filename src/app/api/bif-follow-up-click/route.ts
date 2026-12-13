import { getPayload } from 'payload'
import config from '@payload-config'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { verifyBifFollowUpClickToken } from '@/utils/bifFollowUpClickToken'

const CALENDLY_URL = 'https://calendly.com/tanvirrifatnl-meeting'
const AUTO_CONTACT_MESSAGE =
  'Client clicked the BIF follow-up link and requested a buyer strategy call.'

function calendlyRedirect() {
  return NextResponse.redirect(CALENDLY_URL, 303)
}

function relationshipID(value: unknown) {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number') {
    return value.id
  }
  return null
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')
  const payload = token ? verifyBifFollowUpClickToken(token) : null

  if (!payload) {
    return calendlyRedirect()
  }

  try {
    const payloadClient = await getPayload({ config })

    const bif = await payloadClient.findByID({
      collection: 'buyer-intake-form-submissions',
      id: payload.bifId,
      depth: 0,
      overrideAccess: true,
    })

    const clientID = relationshipID(bif.client)
    const bifEmail = typeof bif.email === 'string' ? bif.email.toLowerCase() : ''

    if (clientID !== payload.clientId || bifEmail !== payload.email) {
      return calendlyRedirect()
    }

    const client = await payloadClient.findByID({
      collection: 'clients',
      id: payload.clientId,
      depth: 0,
      overrideAccess: true,
    })

    const clientEmail = typeof client.email === 'string' ? client.email.toLowerCase() : ''

    if (clientEmail !== payload.email) {
      return calendlyRedirect()
    }

    const existing = await payloadClient.find({
      collection: 'contact-submissions',
      where: {
        and: [
          { source: { equals: 'bif_follow_up_click' } },
          { buyerIntakeFormSubmission: { equals: payload.bifId } },
        ],
      },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })

    if (existing.totalDocs === 0) {
      await payloadClient.create({
        collection: 'contact-submissions',
        data: {
          fullName: bif.fullName || client.name || payload.email,
          email: payload.email,
          phone: bif.phone || client.phone || undefined,
          client: payload.clientId,
          contactType: 'bif_submitted',
          source: 'bif_follow_up_click',
          buyerIntakeFormSubmission: payload.bifId,
          followUpEmailIndex: payload.emailIndex,
          message: AUTO_CONTACT_MESSAGE,
          todoStatus: 'pending',
        },
        context: {
          skipContactConfirmation: true,
        },
        overrideAccess: true,
      })
    }
  } catch (error) {
    console.error('GET /api/bif-follow-up-click error:', error)
  }

  return calendlyRedirect()
}
