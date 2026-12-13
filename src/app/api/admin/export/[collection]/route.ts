import config from '@payload-config'
import { getPayload } from 'payload'
import type { Where } from 'payload'

import type { ExportCollectionSlug } from '@/lib/admin-export-config'
import { createExportWorkbookBuffer, getExportFilename } from '@/lib/admin-export'
import { isExportCollectionSlug } from '@/lib/admin-export-config'
import { prepareExportRecords } from '@/lib/admin-export-records'

type RouteProps = {
  params: Promise<{ collection: string }>
}

const isStaffUser = (user: unknown) =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'role' in user &&
      ['superuser', 'admin', 'editor'].includes(String(user.role)),
  )

const VALID_DATE_FIELDS = new Set(['updatedAt', 'createdAt'])

function toExportRecord(doc: unknown): Record<string, unknown> {
  if (doc && typeof doc === 'object') return doc as Record<string, unknown>
  return { value: doc }
}

function buildWhereFromParams(params: URLSearchParams): Where | undefined | null {
  const conditions: Where[] = []

  const ids = params.get('ids')
  if (ids) {
    const idArray = ids.split(',').map((id) => id.trim()).filter(Boolean)
    if (idArray.length > 0) {
      conditions.push({ id: { in: idArray } } as Where)
    }
  }

  const whereParam = params.get('where')
  if (whereParam) {
    try {
      conditions.push(JSON.parse(whereParam) as Where)
    } catch {
      return null
    }
  }

  const dateField = params.get('dateField') || 'updatedAt'
  const dateFrom = params.get('dateFrom')
  const dateTo = params.get('dateTo')

  if (dateFrom || dateTo) {
    if (!VALID_DATE_FIELDS.has(dateField)) return null
    const dateCondition: Record<string, string> = {}
    if (dateFrom) {
      if (!Number.isFinite(Date.parse(dateFrom))) return null
      dateCondition.greater_than_equal = new Date(dateFrom).toISOString()
    }
    if (dateTo) {
      if (!Number.isFinite(Date.parse(dateTo))) return null
      dateCondition.less_than_equal = new Date(dateTo).toISOString()
    }
    conditions.push({ [dateField]: dateCondition } as Where)
  }

  if (conditions.length === 0) return undefined
  if (conditions.length === 1) return conditions[0]
  return { AND: conditions } as Where
}

function getSortParam(params: URLSearchParams): string | undefined {
  const sort = params.get('sort')
  return sort || undefined
}

function getColumnsParam(params: URLSearchParams): string[] | undefined {
  const columns = params.get('columns')
  if (!columns) return undefined
  const parsed = columns.split(',').map((c) => c.trim()).filter(Boolean)
  return parsed.length > 0 ? parsed : undefined
}

async function findAllCollectionDocs({
  collection,
  payload,
  user,
  where,
  sort,
}: {
  collection: ExportCollectionSlug
  payload: Awaited<ReturnType<typeof getPayload>>
  user: unknown
  where?: Where
  sort?: string
}) {
  const docs: Record<string, unknown>[] = []
  const limit = 500
  let page = 1
  let hasNextPage = true

  while (hasNextPage) {
    const result = await payload.find({
      collection,
      depth: collection === 'buyer-intake-form-submissions' ? 1 : 0,
      limit,
      overrideAccess: false,
      page,
      sort: sort || '-updatedAt',
      user,
      where,
    })

    docs.push(...result.docs.map(toExportRecord))
    hasNextPage = Boolean(result.hasNextPage)
    page += 1
  }

  return docs
}

export async function GET(request: Request, { params }: RouteProps) {
  const { collection } = await params

  if (!isExportCollectionSlug(collection)) {
    return Response.json({ error: 'Invalid collection' }, { status: 404 })
  }

  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })

    if (!isStaffUser(user)) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const searchParams = url.searchParams

    const where = buildWhereFromParams(searchParams)
    if (where === null) {
      return Response.json({ error: 'Invalid export parameters' }, { status: 400 })
    }

    const sort = getSortParam(searchParams)
    const columns = getColumnsParam(searchParams)

    const rawRecords = await findAllCollectionDocs({ collection, payload, user, where, sort })
    const prepared = prepareExportRecords(collection, rawRecords)
    const buffer = await createExportWorkbookBuffer({
      collection,
      records: prepared.records,
      columns,
      columnDefinitions: prepared.columns,
    })
    const filename = getExportFilename(collection)

    return new Response(buffer as BodyInit, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    })
  } catch (error) {
    console.error('Admin export error:', error)
    return Response.json({ error: 'Failed to export collection' }, { status: 500 })
  }
}
