import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetPayload = vi.hoisted(() => vi.fn())

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

function request(url = 'http://localhost:3000/api/admin/export/clients') {
  return new Request(url)
}

function props(collection: string) {
  return { params: Promise.resolve({ collection }) }
}

describe('GET /api/admin/export/[collection]', () => {
  beforeEach(() => {
    mockGetPayload.mockReset()
  })

  it('rejects invalid collection slugs', async () => {
    const { GET } = await import('./route')

    const response = await GET(request(), props('payload-preferences'))

    expect(response.status).toBe(404)
    expect(mockGetPayload).not.toHaveBeenCalled()
  })

  it('rejects unauthorized users', async () => {
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user: null })),
      find: vi.fn(),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(request(), props('clients'))

    expect(response.status).toBe(401)
    expect(payload.find).not.toHaveBeenCalled()
  })

  it('paginates readable records and returns an Excel file', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi
        .fn()
        .mockResolvedValueOnce({
          docs: [{ email: 'one@example.com', id: 1 }],
          hasNextPage: true,
        })
        .mockResolvedValueOnce({
          docs: [{ email: 'two@example.com', id: 2 }],
          hasNextPage: false,
        }),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(request(), props('clients'))
    const body = await response.arrayBuffer()

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
    expect(response.headers.get('Content-Disposition')).toMatch(
      /^attachment; filename="clients-export-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}\.xlsx"$/,
    )
    expect(body.byteLength).toBeGreaterThan(0)
    expect(payload.find).toHaveBeenCalledTimes(2)
    expect(payload.find).toHaveBeenNthCalledWith(1, {
      collection: 'clients',
      depth: 0,
      limit: 500,
      overrideAccess: false,
      page: 1,
      sort: '-updatedAt',
      user,
    })
    expect(payload.find).toHaveBeenNthCalledWith(2, {
      collection: 'clients',
      depth: 0,
      limit: 500,
      overrideAccess: false,
      page: 2,
      sort: '-updatedAt',
      user,
    })
  })

  it('accepts ids param to filter specific records', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi.fn().mockResolvedValue({
        docs: [{ email: 'filtered@example.com', id: '1' }],
        hasNextPage: false,
      }),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(
      request('http://localhost:3000/api/admin/export/clients?ids=1,2,3'),
      props('clients'),
    )

    expect(response.status).toBe(200)
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'clients',
        where: { id: { in: ['1', '2', '3'] } },
      }),
    )
  })

  it('applies encoded where param', async () => {
    const user = { id: 1, role: 'admin' }
    const where = { leadStatus: { equals: 'contacted' } }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi.fn().mockResolvedValue({
        docs: [],
        hasNextPage: false,
      }),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    await GET(
      request(`http://localhost:3000/api/admin/export/clients?where=${encodeURIComponent(JSON.stringify(where))}`),
      props('clients'),
    )

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { leadStatus: { equals: 'contacted' } },
      }),
    )
  })

  it('applies date range merged with other filters', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi.fn().mockResolvedValue({
        docs: [],
        hasNextPage: false,
      }),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    await GET(
      request('http://localhost:3000/api/admin/export/clients?dateFrom=2026-01-01&dateTo=2026-06-01&dateField=createdAt'),
      props('clients'),
    )

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          createdAt: {
            greater_than_equal: expect.stringMatching(/^2026-01-01/),
            less_than_equal: expect.stringMatching(/^2026-06-01/),
          },
        },
      }),
    )
  })

  it('passes custom sort to payload.find', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi.fn().mockResolvedValue({
        docs: [],
        hasNextPage: false,
      }),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    await GET(
      request('http://localhost:3000/api/admin/export/clients?sort=email'),
      props('clients'),
    )

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'email' }),
    )
  })

  it('returns 400 for invalid JSON where param', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi.fn(),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(
      request('http://localhost:3000/api/admin/export/clients?where=not-json'),
      props('clients'),
    )

    expect(response.status).toBe(400)
    expect(payload.find).not.toHaveBeenCalled()
  })

  it('returns 400 for invalid date values', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi.fn(),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(
      request('http://localhost:3000/api/admin/export/clients?dateFrom=not-a-date'),
      props('clients'),
    )

    expect(response.status).toBe(400)
    expect(payload.find).not.toHaveBeenCalled()
  })

  it('returns 400 for invalid dateField value', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      find: vi.fn(),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { GET } = await import('./route')

    const response = await GET(
      request('http://localhost:3000/api/admin/export/clients?dateFrom=2026-01-01&dateField=invalidField'),
      props('clients'),
    )

    expect(response.status).toBe(400)
    expect(payload.find).not.toHaveBeenCalled()
  })
})
