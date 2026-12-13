import { getPayload } from 'payload'
import config from '@payload-config'
import { auth } from '@/auth'

const validKey = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 128 && /^[A-Za-z0-9._-]+$/.test(value)

export async function GET() {
  const session = await auth()
  if (!session?.user?.clientId) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'ddf-saved-properties', depth: 0, limit: 100, overrideAccess: true,
    where: { client: { equals: session.user.clientId } },
  })
  return Response.json({ listingKeys: docs.map((doc) => doc.listingKey) })
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.clientId) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { listingKey } = await request.json() as { listingKey?: unknown }
  if (!validKey(listingKey)) return Response.json({ error: 'A valid DDF ListingKey is required.' }, { status: 400 })
  const payload = await getPayload({ config })
  const existing = await payload.find({
    collection: 'ddf-saved-properties', depth: 0, limit: 1, overrideAccess: true,
    where: { and: [{ client: { equals: session.user.clientId } }, { listingKey: { equals: listingKey } }] },
  })
  if (existing.docs[0]) return Response.json({ saved: true, id: existing.docs[0].id })
  try {
    const saved = await payload.create({
      collection: 'ddf-saved-properties', overrideAccess: true,
      data: { client: session.user.clientId, listingKey },
    })
    return Response.json({ saved: true, id: saved.id })
  } catch (error) {
    // The composite unique index is the race-condition guard.
    return Response.json({ error: 'Unable to save this property.' }, { status: 409 })
  }
}

export async function DELETE(request: Request) {
  const session = await auth()
  if (!session?.user?.clientId) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const { listingKey } = await request.json() as { listingKey?: unknown }
  if (!validKey(listingKey)) return Response.json({ error: 'A valid DDF ListingKey is required.' }, { status: 400 })
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'ddf-saved-properties', depth: 0, limit: 1, overrideAccess: true,
    where: { and: [{ client: { equals: session.user.clientId } }, { listingKey: { equals: listingKey } }] },
  })
  if (docs[0]) await payload.delete({ collection: 'ddf-saved-properties', id: docs[0].id, overrideAccess: true })
  return Response.json({ saved: false })
}
