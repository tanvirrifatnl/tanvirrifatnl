import config from '@payload-config'
import { getPayload } from 'payload'

const TODO_SLUGS = [
  'buyer-intake-form-submissions',
  'clients',
  'contact-submissions',
  'open-houses',
  'properties',
  'showing-appointments',
] as const

const todoCollections = new Set<string>(TODO_SLUGS)
type TodoCollection = (typeof TODO_SLUGS)[number]
type TodoUpdateData = { todoStatus: 'done' }

const isStaffUser = (user: unknown) =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'role' in user &&
      ['superuser', 'admin', 'editor'].includes(String(user.role)),
  )

export async function POST(request: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })

  if (!isStaffUser(user)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as
    | { collection?: unknown; id?: unknown }
    | null

  if (
    !body ||
    typeof body.collection !== 'string' ||
    !todoCollections.has(body.collection) ||
    (typeof body.id !== 'string' && typeof body.id !== 'number')
  ) {
    return Response.json({ error: 'Invalid todo item' }, { status: 400 })
  }

  await payload.update({
    collection: body.collection as TodoCollection,
    id: body.id,
    data: { todoStatus: 'done' } satisfies TodoUpdateData,
    user,
    overrideAccess: false,
    context: {
      skipAutoMarkTodoDone: true,
    },
  })

  return Response.json({ ok: true })
}
