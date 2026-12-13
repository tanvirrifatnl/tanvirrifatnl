import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import config from '@payload-config'
import type { NextRequest } from 'next/server'
import { randomUUID } from 'node:crypto'
import { auth } from '@/auth'
import { isGoogleSheetsConfigured, syncBuyerIntakeById } from '@/lib/google-sheets-buyer-intake'

const YES_NO: Record<string, string> = { Yes: 'yes', No: 'no' }

const PROP_TYPE: Record<string, string> = {
  'Single family only': 'sf',
  '2-unit only (separate entry & separate kitchen)': 'du',
  'Either single family or 2-unit': 'both',
}

const AREA: Record<string, string> = {
  "St. John's only": 'sj',
  'Mount Pearl only': 'mp',
  'Paradise only': 'par',
  'CBS only': 'cbs',
  "Both St. John's and Mount Pearl": 'sjmp',
  'All of the above': 'all',
}

const DAY_MAP = [
  { label: 'Monday', key: 'availabilityMon' },
  { label: 'Tuesday', key: 'availabilityTue' },
  { label: 'Wednesday', key: 'availabilityWed' },
  { label: 'Thursday', key: 'availabilityThu' },
  { label: 'Friday', key: 'availabilityFri' },
  { label: 'Saturday', key: 'availabilitySat' },
  { label: 'Sunday', key: 'availabilitySun' },
]

type BuyerIntakeSubmissionData = RequiredDataFromCollectionSlug<'buyer-intake-form-submissions'>
type DraftSubmissionData = Record<string, unknown>

const KEY_MAP: Record<string, { field: string; transform?: (v: string) => unknown }> = {
  'Full Name': { field: 'fullName' },
  Email: { field: 'email' },
  Phone: { field: 'phone' },
  'Spouse Name': { field: 'spouseName' },
  'Spouse Email': { field: 'spouseEmail' },
  'Marital Status': {
    field: 'married',
    transform: (v) => YES_NO[v] ?? v,
  },
  'Pre-Approved': {
    field: 'preApproved',
    transform: (v) => YES_NO[v] ?? v,
  },
  'Pre-Approval Single Family ($)': {
    field: 'sfAmt',
    transform: (v) => optionalNumber(v),
  },
  'Pre-Approval 2-Unit ($)': {
    field: 'duAmt',
    transform: (v) => optionalNumber(v),
  },
  'Property Type': {
    field: 'propType',
    transform: (v) => PROP_TYPE[v] ?? v,
  },
  'Area Preference': {
    field: 'area',
    transform: (v) => AREA[v] ?? v,
  },
  Bedrooms: {
    field: 'bedrooms',
    transform: (v) => Number(v),
  },
  Washrooms: {
    field: 'washrooms',
    transform: (v) => Number(v),
  },
  'Oil Heating OK': {
    field: 'oil',
    transform: (v) => YES_NO[v] ?? v,
  },
  'Less Than 20pct Down': {
    field: 'down',
    transform: (v) => YES_NO[v] ?? v,
  },
  Description: { field: 'description' },
  'Special Requests': { field: 'special' },
}

function optionalNumber(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const number = Number(trimmed)
  return Number.isFinite(number) ? number : undefined
}

async function getOrCreateClient(
  payload: Awaited<ReturnType<typeof getPayload>>,
  data: DraftSubmissionData,
) {
  const email = typeof data.email === 'string' ? data.email : ''
  if (!email) return null

  const existing = await payload.find({
    collection: 'clients',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (existing.docs[0]?.id) {
    return existing.docs[0].id
  }

  const client = await payload.create({
    collection: 'clients',
    data: {
      name: typeof data.fullName === 'string' ? data.fullName : email,
      email,
      phone: typeof data.phone === 'string' ? data.phone : undefined,
      password: randomUUID(),
    },
    overrideAccess: true,
  })

  return client.id
}

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const clientId = typeof session.user.clientId === 'number' ? session.user.clientId : null
    if (!clientId) {
      return Response.json({ exists: false })
    }

    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'buyer-intake-form-submissions',
      where: { client: { equals: clientId } },
      sort: '-createdAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (docs.length === 0) {
      return Response.json({ exists: false })
    }

    return Response.json({ exists: true, data: docs[0] })
  } catch (err) {
    console.error('GET /api/submit error:', err)
    return Response.json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('[BIFS_SUBMIT] received request')
    const payload = await getPayload({ config })
    const session = await auth()
    console.log('[BIFS_SUBMIT] auth resolved', { hasUser: Boolean(session?.user) })

    if (!session?.user) {
      return Response.json(
        { success: false, message: 'Please sign in to submit the buyer intake form.' },
        { status: 401 },
      )
    }

    const formData = await request.formData()

    const botcheck = formData.get('botcheck')
    if (botcheck && typeof botcheck === 'string' && botcheck.length > 0) {
      return Response.json({ success: true })
    }

    const data: DraftSubmissionData = {}

    for (const [formKey, mapping] of Object.entries(KEY_MAP)) {
      const value = formData.get(formKey)
      if (value && typeof value === 'string' && value.length > 0) {
        const transformed = mapping.transform ? mapping.transform(value) : value
        if (transformed !== undefined) {
          data[mapping.field] = transformed
        }
      }
    }

    for (const { label, key } of DAY_MAP) {
      const value = formData.get(`Availability - ${label}`)
      if (value && typeof value === 'string') {
        if (!data.availability) data.availability = {} as Record<string, unknown>
        ;(data.availability as Record<string, unknown>)[key] = value === 'Not set' ? '' : value
      }
    }

    data.consent = formData.has('consent') && formData.get('consent') === 'on'
    const clientId =
      typeof session.user.clientId === 'number'
        ? session.user.clientId
        : await getOrCreateClient(payload, data)

    if (!clientId) {
      return Response.json(
        { success: false, message: 'We could not connect this form to your client account.' },
        { status: 400 },
      )
    }

    data.client = clientId

    const bifsId = formData.get('bifsId')

    console.log('[BIFS_SUBMIT] about to create/update bifs', { clientId, bifsId })
    let createdId: number | null = null
    if (bifsId && typeof bifsId === 'string' && bifsId.length > 0) {
      const id = Number(bifsId)
      if (!Number.isSafeInteger(id) || id <= 0) {
        return Response.json({ success: false, message: 'Invalid submission ID.' }, { status: 400 })
      }

      const existing = await payload.find({
        collection: 'buyer-intake-form-submissions',
        where: { id: { equals: id } },
        depth: 0,
        limit: 1,
        overrideAccess: true,
      })
      const ownerId = existing.docs[0]?.client
      const existingClientId =
        typeof ownerId === 'object' && ownerId !== null ? ownerId.id : ownerId

      if (!existing.docs[0] || String(existingClientId) !== String(clientId)) {
        return Response.json({ success: false, message: 'Submission not found.' }, { status: 404 })
      }

      data.submissionStatus = 'submitted'
      await payload.update({
        collection: 'buyer-intake-form-submissions',
        id,
        data: data as unknown as BuyerIntakeSubmissionData,
        overrideAccess: true,
      })
      createdId = id
    } else {
      const created = await payload.create({
        collection: 'buyer-intake-form-submissions',
        data: data as unknown as BuyerIntakeSubmissionData,
        overrideAccess: true,
      })
      createdId = created.id
    }

    console.log('[BIFS_SUBMIT] create/update complete', { createdId })

    // Trigger background Google Sheets sync immediately from the submit endpoint.
    // This ensures the sheet is updated even if hooks don't run (e.g. different process context).
    if (createdId && isGoogleSheetsConfigured()) {
      ;(async () => {
        console.log('[BIFS_AUTO_SYNC_START]', { id: createdId })
        try {
          const result = await syncBuyerIntakeById(payload, createdId)
          console.log('[BIFS_AUTO_SYNC_SUCCESS]', { id: createdId, result })
        } catch (err) {
          console.error('[BIFS_AUTO_SYNC_ERROR]', { id: createdId, error: err })
        }
      })()
    }

    return Response.json({ success: true })
  } catch (err) {
    console.error('Buyer intake form submission error:', err)
    return Response.json(
      { success: false, message: 'Something went wrong. Please try again.' },
      { status: 500 },
    )
  }
}
