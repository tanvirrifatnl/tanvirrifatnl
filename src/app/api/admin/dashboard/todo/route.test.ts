import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetPayload = vi.hoisted(() => vi.fn())

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

function request(body: unknown) {
  return new Request('http://localhost:3000/api/admin/dashboard/todo', {
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  })
}

describe('POST /api/admin/dashboard/todo', () => {
  beforeEach(() => {
    mockGetPayload.mockReset()
  })

  it('rejects unauthorized users', async () => {
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user: null })),
      update: vi.fn(),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ collection: 'clients', id: 1 }))

    expect(response.status).toBe(401)
    expect(payload.update).not.toHaveBeenCalled()
  })

  it('rejects invalid todo payloads', async () => {
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user: { id: 1, role: 'admin' } })),
      update: vi.fn(),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ collection: 'users', id: 1 }))

    expect(response.status).toBe(400)
    expect(payload.update).not.toHaveBeenCalled()
  })

  it('marks allowed todo records done using staff access control', async () => {
    const user = { id: 1, role: 'admin' }
    const payload = {
      auth: vi.fn(() => Promise.resolve({ user })),
      update: vi.fn(() => Promise.resolve({ id: 34 })),
    }
    mockGetPayload.mockResolvedValue(payload)
    const { POST } = await import('./route')

    const response = await POST(request({ collection: 'clients', id: 34 }))

    expect(response.status).toBe(200)
    expect(payload.update).toHaveBeenCalledWith({
      collection: 'clients',
      id: 34,
      data: { todoStatus: 'done' },
      user,
      overrideAccess: false,
      context: {
        skipAutoMarkTodoDone: true,
      },
    })
  })
})
