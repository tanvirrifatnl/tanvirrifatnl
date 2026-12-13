import config from '@payload-config'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import type { User } from '@/payload-types'

type RelationshipValue =
  | null
  | number
  | string
  | {
      email?: null | string
      fullName?: null | string
      id?: number | string
      name?: null | string
      title?: null | string
      visitorName?: null | string
    }
  | undefined

export type DashboardItem = {
  badge?: string
  href: string
  meta?: string
  title: string
  todo?: {
    collection:
      | 'buyer-intake-form-submissions'
      | 'clients'
      | 'contact-submissions'
      | 'open-houses'
      | 'properties'
      | 'showing-appointments'
    id: number | string
  }
}

export type DashboardCard = {
  emptyLabel: string
  href: string
  items: DashboardItem[]
  key: string
  title: string
  tone: 'danger' | 'info' | 'neutral' | 'success' | 'warning'
  totalDocs: number
}

type DashboardDoc = {
  client?: RelationshipValue
  createdAt?: null | string
  date?: null | string
  email?: null | string
  fullName?: null | string
  id: number | string
  listingStatus?: null | string
  message?: null | string
  name?: null | string
  price?: null | number
  property?: RelationshipValue
  requestedDateTime?: null | string
  start?: null | string
  status?: null | string
  title?: null | string
  updatedAt?: null | string
  visitorEmail?: null | string
  visitorName?: null | string
}

const statusLabels: Record<string, string> = {
  active: 'Active',
  bif_submitted: 'BIFS Submitted',
  contacted: 'Contacted',
  draft: 'Draft',
  pending: 'Pending',
  requested: 'Requested',
}

const currencyFormatter = new Intl.NumberFormat('en-CA', {
  currency: 'CAD',
  maximumFractionDigits: 0,
  style: 'currency',
})

const adminCollectionURL = (collection: string, query?: { sort?: string; where?: Where }) => {
  const params = new URLSearchParams()
  if (query?.where) appendQueryValue(params, 'where', query.where)
  if (query?.sort) params.set('sort', query.sort)
  const queryString = params.toString()
  return `/admin/collections/${collection}${queryString ? `?${queryString}` : ''}`
}

const adminDocumentURL = (collection: string, id: number | string, path = '') =>
  `/admin/collections/${collection}/${id}${path}`

const appendQueryValue = (params: URLSearchParams, key: string, value: unknown) => {
  if (value === null || typeof value === 'undefined') return
  if (value instanceof Date) {
    params.append(key, value.toISOString())
    return
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => appendQueryValue(params, `${key}[${index}]`, item))
    return
  }
  if (typeof value === 'object') {
    Object.entries(value).forEach(([childKey, childValue]) => {
      appendQueryValue(params, `${key}[${childKey}]`, childValue)
    })
    return
  }
  params.append(key, String(value))
}

const toDashboardDocs = (docs: unknown[]): DashboardDoc[] => docs as DashboardDoc[]

const relationshipLabel = (value: RelationshipValue, fallback = 'Linked record') => {
  if (typeof value === 'number' || typeof value === 'string') return fallback
  if (!value) return fallback
  return value.title || value.name || value.fullName || value.visitorName || value.email || fallback
}

const relationshipID = (value: RelationshipValue) => {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (!value) return undefined
  return value.id
}

const formatDate = (value?: null | string, options?: Intl.DateTimeFormatOptions) => {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  })
}

const formatDateTime = (value?: null | string) =>
  formatDate(value, { hour: 'numeric', minute: '2-digit' })

const compactMeta = (...parts: Array<false | null | string | undefined>) =>
  parts.filter(Boolean).join(' - ')

const formatListingStatus = (status?: null | string) =>
  status ? (statusLabels[status] ?? status) : 'Listing'

const formatPrice = (price?: null | number) =>
  typeof price === 'number' ? currencyFormatter.format(price) : undefined

const DASHBOARD_ITEM_LIMIT = 20

export async function getDashboardCards(user: User): Promise<DashboardCard[]> {
  const payload = await getPayload({ config })

  const now = new Date()
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)

  const startOfTomorrow = new Date(startOfToday)
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1)

  const nextWeek = new Date(startOfToday)
  nextWeek.setDate(nextWeek.getDate() + 7)

  const last48Hours = new Date(now)
  last48Hours.setHours(last48Hours.getHours() - 48)

  const notDone: Where = { todoStatus: { not_equals: 'done' } }

  const bifsReviewWhere: Where = { and: [{ submissionStatus: { equals: 'submitted' } }, notDone] }
  const leadsToContactWhere: Where = {
    and: [
      { 'client.leadStatus': { equals: 'bif_submitted' } },
      { 'client.todoStatus': { not_equals: 'done' } },
    ],
  }
  const showingRequestsWhere: Where = { and: [{ status: { equals: 'requested' } }, notDone] }
  const todaysShowingsWhere: Where = {
    and: [
      { status: { equals: 'confirmed' } },
      {
        requestedDateTime: {
          greater_than_equal: startOfToday.toISOString(),
          less_than: startOfTomorrow.toISOString(),
        },
      },
    ],
  }
  const contactedNeedsShowingWhere: Where = {
    and: [{ leadStatus: { equals: 'contacted' } }, notDone],
  }
  const newContactMessagesWhere: Where = {
    and: [{ createdAt: { greater_than_equal: last48Hours.toISOString() } }, notDone],
  }
  const upcomingOpenHousesWhere: Where = {
    and: [
      {
        start: { greater_than_equal: startOfToday.toISOString(), less_than: nextWeek.toISOString() },
      },
      { isCancelled: { not_equals: true } },
    ],
  }
  const draftOrPendingListingsWhere: Where = {
    and: [
      {
        or: [{ listingStatus: { equals: 'draft' } }, { listingStatus: { equals: 'pending' } }],
      },
      notDone,
    ],
  }

  const [
    bifsToReview,
    leadsToContact,
    showingRequests,
    todaysShowings,
    contactedNeedsShowing,
    newContactMessages,
    upcomingOpenHouses,
    draftOrPendingListings,
  ] = await Promise.all([
    payload.find({
      collection: 'buyer-intake-form-submissions',
      depth: 1,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: '-createdAt',
      user,
      where: bifsReviewWhere,
    }),
    payload.find({
      collection: 'buyer-intake-form-submissions',
      depth: 1,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: '-createdAt',
      user,
      where: leadsToContactWhere,
    }),
    payload.find({
      collection: 'showing-appointments',
      depth: 1,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: 'requestedDateTime',
      user,
      where: showingRequestsWhere,
    }),
    payload.find({
      collection: 'showing-appointments',
      depth: 1,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: 'requestedDateTime',
      user,
      where: todaysShowingsWhere,
    }),
    payload.find({
      collection: 'clients',
      depth: 0,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: '-updatedAt',
      user,
      where: contactedNeedsShowingWhere,
    }),
    payload.find({
      collection: 'contact-submissions',
      depth: 1,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: '-createdAt',
      user,
      where: newContactMessagesWhere,
    }),
    payload.find({
      collection: 'open-houses',
      depth: 1,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: 'start',
      user,
      where: upcomingOpenHousesWhere,
    }),
    payload.find({
      collection: 'properties',
      depth: 0,
      limit: DASHBOARD_ITEM_LIMIT,
      overrideAccess: false,
      sort: '-updatedAt',
      user,
      where: draftOrPendingListingsWhere,
    }),
  ])

  return [
    {
      emptyLabel: 'No submitted BIFS waiting.',
      href: adminCollectionURL('buyer-intake-form-submissions', {
        sort: '-createdAt',
        where: bifsReviewWhere,
      }),
      items: toDashboardDocs(bifsToReview.docs).map((doc) => ({
        badge: 'Review',
        href: adminDocumentURL('buyer-intake-form-submissions', doc.id, '/summary'),
        meta: compactMeta(doc.email, formatDate(doc.createdAt)),
        title: doc.fullName || 'Buyer intake submission',
        todo: { collection: 'buyer-intake-form-submissions', id: doc.id },
      })),
      key: 'bifs-review',
      title: 'Buyer Intake Form To Review',
      tone: 'danger',
      totalDocs: bifsToReview.totalDocs,
    },
    {
      emptyLabel: 'No BIFS leads waiting for contact.',
      href: adminCollectionURL('buyer-intake-form-submissions', {
        sort: '-createdAt',
        where: leadsToContactWhere,
      }),
      items: toDashboardDocs(leadsToContact.docs).map((doc) => {
        const clientID = relationshipID(doc.client)

        return {
          badge: 'Call',
          href: adminDocumentURL('buyer-intake-form-submissions', doc.id, '/summary'),
          meta: compactMeta(relationshipLabel(doc.client, 'Client'), doc.email),
          title: doc.fullName || 'Lead ready for contact',
          todo: clientID ? { collection: 'clients' as const, id: clientID } : undefined,
        }
      }),
      key: 'leads-to-contact',
      title: 'Leads To Contact',
      tone: 'warning',
      totalDocs: leadsToContact.totalDocs,
    },
    {
      emptyLabel: 'No showing requests pending.',
      href: adminCollectionURL('showing-appointments', {
        sort: 'requestedDateTime',
        where: showingRequestsWhere,
      }),
      items: toDashboardDocs(showingRequests.docs).map((doc) => ({
        badge: 'Confirm',
        href: adminDocumentURL('showing-appointments', doc.id),
        meta: compactMeta(
          relationshipLabel(doc.property, 'Property'),
          formatDateTime(doc.requestedDateTime),
        ),
        title: doc.visitorName || doc.visitorEmail || 'Showing request',
        todo: { collection: 'showing-appointments', id: doc.id },
      })),
      key: 'showing-requests',
      title: 'Showing Requests',
      tone: 'danger',
      totalDocs: showingRequests.totalDocs,
    },
    {
      emptyLabel: 'No confirmed showings today.',
      href: adminCollectionURL('showing-appointments', {
        sort: 'requestedDateTime',
        where: todaysShowingsWhere,
      }),
      items: toDashboardDocs(todaysShowings.docs).map((doc) => ({
        badge: 'Today',
        href: adminDocumentURL('showing-appointments', doc.id),
        meta: compactMeta(
          relationshipLabel(doc.property, 'Property'),
          formatDateTime(doc.requestedDateTime),
        ),
        title: doc.visitorName || doc.visitorEmail || 'Confirmed showing',
        todo: { collection: 'showing-appointments', id: doc.id },
      })),
      key: 'todays-showings',
      title: "Today's Showings",
      tone: 'info',
      totalDocs: todaysShowings.totalDocs,
    },
    {
      emptyLabel: 'No contacted leads waiting on showings.',
      href: adminCollectionURL('clients', {
        sort: '-updatedAt',
        where: contactedNeedsShowingWhere,
      }),
      items: toDashboardDocs(contactedNeedsShowing.docs).map((doc) => ({
        badge: 'Showing',
        href: adminDocumentURL('clients', doc.id),
        meta: compactMeta(doc.email, formatDate(doc.updatedAt)),
        title: doc.name || doc.email || 'Contacted lead',
        todo: { collection: 'clients', id: doc.id },
      })),
      key: 'contacted-needs-showing',
      title: 'Needs Showing',
      tone: 'warning',
      totalDocs: contactedNeedsShowing.totalDocs,
    },
    {
      emptyLabel: 'No new contact messages.',
      href: adminCollectionURL('contact-submissions', {
        sort: '-createdAt',
        where: newContactMessagesWhere,
      }),
      items: toDashboardDocs(newContactMessages.docs).map((doc) => ({
        badge: 'Message',
        href: adminDocumentURL('contact-submissions', doc.id),
        meta: compactMeta(doc.email, formatDate(doc.createdAt)),
        title: doc.fullName || doc.email || 'Contact submission',
        todo: { collection: 'contact-submissions', id: doc.id },
      })),
      key: 'new-contact-messages',
      title: 'New Messages',
      tone: 'info',
      totalDocs: newContactMessages.totalDocs,
    },
    {
      emptyLabel: 'No open houses in the next week.',
      href: adminCollectionURL('open-houses', { sort: 'start', where: upcomingOpenHousesWhere }),
      items: toDashboardDocs(upcomingOpenHouses.docs).map((doc) => ({
        badge: 'Open House',
        href: adminDocumentURL('open-houses', doc.id),
        meta: compactMeta(formatDate(doc.start), doc.start),
        title: relationshipLabel(doc.property, 'Open house'),
        todo: { collection: 'open-houses', id: doc.id },
      })),
      key: 'upcoming-open-houses',
      title: 'Open Houses',
      tone: 'success',
      totalDocs: upcomingOpenHouses.totalDocs,
    },
    {
      emptyLabel: 'No draft or pending listings.',
      href: adminCollectionURL('properties', {
        sort: '-updatedAt',
        where: draftOrPendingListingsWhere,
      }),
      items: toDashboardDocs(draftOrPendingListings.docs).map((doc) => ({
        badge: formatListingStatus(doc.listingStatus),
        href: adminDocumentURL('properties', doc.id),
        meta: compactMeta(formatPrice(doc.price), formatDate(doc.updatedAt)),
        title: doc.title || 'Property listing',
        todo: { collection: 'properties', id: doc.id },
      })),
      key: 'draft-pending-listings',
      title: 'Listing Work',
      tone: 'neutral',
      totalDocs: draftOrPendingListings.totalDocs,
    },
  ]
}
