import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { DashboardCard } from '@/lib/admin-dashboard-data'
import AdminDashboard from './index'

vi.mock('@payloadcms/ui', () => ({
  Link: ({
    children,
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const baseCards: DashboardCard[] = [
  {
    emptyLabel: 'No submitted BIFS waiting.',
    href: '/admin/collections/buyer-intake-form-submissions',
    items: [
      {
        badge: 'Review',
        href: '/admin/collections/buyer-intake-form-submissions/12/summary',
        meta: 'client@example.com',
        title: 'Client Name',
        todo: { collection: 'buyer-intake-form-submissions', id: 12 },
      },
    ],
    key: 'bifs-review',
    title: 'Buyer Intake Form To Review',
    tone: 'danger',
    totalDocs: 1,
  },
  {
    emptyLabel: 'No showing requests pending.',
    href: '/admin/collections/showing-appointments',
    items: [],
    key: 'showing-requests',
    title: 'Showing Requests',
    tone: 'danger',
    totalDocs: 0,
  },
  {
    emptyLabel: 'No BIFS leads waiting for contact.',
    href: '/admin/collections/buyer-intake-form-submissions?leads=true',
    items: [
      {
        badge: 'Call',
        href: '/admin/collections/buyer-intake-form-submissions/21/summary',
        meta: 'Shared Client - first@example.com',
        title: 'First Shared Client BIF',
        todo: { collection: 'clients', id: 4 },
      },
      {
        badge: 'Call',
        href: '/admin/collections/buyer-intake-form-submissions/22/summary',
        meta: 'Shared Client - second@example.com',
        title: 'Second Shared Client BIF',
        todo: { collection: 'clients', id: 4 },
      },
    ],
    key: 'leads-to-contact',
    title: 'Leads To Contact',
    tone: 'warning',
    totalDocs: 2,
  },
  {
    emptyLabel: 'No contacted leads waiting on showings.',
    href: '/admin/collections/clients',
    items: [],
    key: 'contacted-needs-showing',
    title: 'Needs Showing',
    tone: 'warning',
    totalDocs: 0,
  },
  {
    emptyLabel: 'No new contact messages.',
    href: '/admin/collections/contact-submissions',
    items: [],
    key: 'new-contact-messages',
    title: 'New Messages',
    tone: 'info',
    totalDocs: 0,
  },
  {
    emptyLabel: 'No confirmed showings today.',
    href: '/admin/collections/showing-appointments?today=true',
    items: [],
    key: 'todays-showings',
    title: "Today's Showings",
    tone: 'info',
    totalDocs: 0,
  },
  {
    emptyLabel: 'No open houses in the next week.',
    href: '/admin/collections/open-houses',
    items: [],
    key: 'upcoming-open-houses',
    title: 'Open Houses',
    tone: 'success',
    totalDocs: 0,
  },
  {
    emptyLabel: 'No draft or pending listings.',
    href: '/admin/collections/properties',
    items: [],
    key: 'draft-pending-listings',
    title: 'Listing Work',
    tone: 'neutral',
    totalDocs: 0,
  },
]

function mockDashboardFetch({
  postOK = true,
}: {
  postOK?: boolean
} = {}) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)

    if (url === '/api/admin/dashboard') {
      return Promise.resolve(
        new Response(JSON.stringify({ cards: baseCards }), {
          headers: { 'Content-Type': 'application/json' },
          status: 200,
        }),
      )
    }

    if (url === '/api/admin/dashboard/todo' && init?.method === 'POST') {
      return Promise.resolve(
        new Response(JSON.stringify(postOK ? { ok: true } : { error: 'Failed' }), {
          headers: { 'Content-Type': 'application/json' },
          status: postOK ? 200 : 500,
        }),
      )
    }

    return Promise.resolve(new Response(null, { status: 404 }))
  })

  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('AdminDashboard', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders cards and card-level empty states', async () => {
    mockDashboardFetch()
    render(<AdminDashboard />)

    await screen.findByText('Client Name')

    expect(screen.getByText('Showing Requests')).toBeTruthy()
    expect(screen.getByText('No showing requests pending.')).toBeTruthy()
  })

  it('renders duplicate todo targets without duplicate React keys', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      mockDashboardFetch()
      render(<AdminDashboard />)

      await screen.findByText('First Shared Client BIF')
      expect(screen.getByText('Second Shared Client BIF')).toBeTruthy()

      expect(consoleErrorSpy).not.toHaveBeenCalledWith(
        expect.stringContaining('Encountered two children with the same key'),
        expect.anything(),
      )
    } finally {
      consoleErrorSpy.mockRestore()
    }
  })

  it('keeps row navigation separate from marking a todo done', async () => {
    const fetchMock = mockDashboardFetch()
    render(<AdminDashboard />)

    const rowLink = await screen.findByRole('link', { name: /Client Name/i })
    rowLink.addEventListener('click', (event) => event.preventDefault())
    fireEvent.click(rowLink)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(rowLink.getAttribute('href')).toBe(
      '/admin/collections/buyer-intake-form-submissions/12/summary',
    )
  })

  it('marks an item done with the explicit action button', async () => {
    const fetchMock = mockDashboardFetch()
    render(<AdminDashboard />)

    const doneButton = await screen.findByRole('button', { name: /Mark Client Name done/i })
    fireEvent.click(doneButton)

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/admin/dashboard/todo',
        expect.objectContaining({
          body: JSON.stringify({ collection: 'buyer-intake-form-submissions', id: 12 }),
          method: 'POST',
        }),
      )
    })
  })

  it('shows an error and keeps the item visible when mark done fails', async () => {
    mockDashboardFetch({ postOK: false })
    render(<AdminDashboard />)

    fireEvent.click(await screen.findByRole('button', { name: /Mark Client Name done/i }))

    await screen.findByText('Could not mark that item done. Please try again.')
    expect(screen.getByText('Client Name')).toBeTruthy()
  })
})
