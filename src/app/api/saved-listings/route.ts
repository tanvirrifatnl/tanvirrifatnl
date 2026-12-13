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

  const { docs } = await payload.find({
    collection: 'saved-listings',
    depth: 0,
    limit: 100,
    overrideAccess: true,
    where: { client: { equals: clientId } },
  })

  const savedIds = docs.map((doc) =>
    typeof doc.property === 'object' ? doc.property.id : doc.property,
  )

  return Response.json({ savedIds })
}

export async function POST(request: Request) {
  const session = await auth()
  const clientId = session?.user?.clientId
  if (!clientId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { propertyId } = body as { propertyId: number }

  if (!propertyId) {
    return Response.json({ error: 'Property ID is required.' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'saved-listings',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: {
      and: [{ client: { equals: clientId } }, { property: { equals: propertyId } }],
    },
  })

  if (existing.docs.length > 0) {
    return Response.json({ saved: true, id: existing.docs[0].id })
  }

  const created = await payload.create({
    collection: 'saved-listings',
    data: {
      client: clientId,
      property: propertyId,
    },
    overrideAccess: true,
  })

  return Response.json({ saved: true, id: created.id })
}

export async function DELETE(request: Request) {
  const session = await auth()
  const clientId = session?.user?.clientId
  if (!clientId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { propertyId } = body as { propertyId: number }

  if (!propertyId) {
    return Response.json({ error: 'Property ID is required.' }, { status: 400 })
  }

  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'saved-listings',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: {
      and: [{ client: { equals: clientId } }, { property: { equals: propertyId } }],
    },
  })

  if (existing.docs.length > 0) {
    await payload.delete({
      collection: 'saved-listings',
      id: existing.docs[0].id,
      overrideAccess: true,
    })
  }

  return Response.json({ saved: false })
}
