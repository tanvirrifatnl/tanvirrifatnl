import type { User } from '@/payload-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetPayload = vi.hoisted(() => vi.fn())

vi.mock('payload', () => ({
  getPayload: mockGetPayload,
}))

vi.mock('@payload-config', () => ({
  default: {},
}))

function emptyFindResult() {
  return Promise.resolve({ docs: [], totalDocs: 0 })
}

describe('getDashboardCards', () => {
  beforeEach(() => {
    mockGetPayload.mockReset()
  })

  it('uses the draft/pending todo filter in the listing work card href', async () => {
    const find = vi.fn(() => emptyFindResult())
    mockGetPayload.mockResolvedValue({ find })

    const { getDashboardCards } = await import('./admin-dashboard-data')
    const cards = await getDashboardCards({
      id: 1,
      email: 'admin@example.com',
      role: 'admin',
    } as User)

    const listingWork = cards.find((card) => card.key === 'draft-pending-listings')

    expect(listingWork?.href).toContain('sort=-updatedAt')
    expect(decodeURIComponent(listingWork?.href ?? '')).toContain(
      'where[and][0][or][0][listingStatus][equals]=draft',
    )
    expect(decodeURIComponent(listingWork?.href ?? '')).toContain(
      'where[and][0][or][1][listingStatus][equals]=pending',
    )
    expect(decodeURIComponent(listingWork?.href ?? '')).toContain(
      'where[and][1][todoStatus][not_equals]=done',
    )
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ limit: 20 }))
  })
})
