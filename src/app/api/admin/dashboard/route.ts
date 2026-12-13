import config from '@payload-config'
import { getDashboardCards } from '@/lib/admin-dashboard-data'
import { getPayload } from 'payload'
import { NextResponse } from 'next/server'
import type { User } from '@/payload-types'

const isStaffUser = (user: unknown): user is User =>
  Boolean(
    user &&
      typeof user === 'object' &&
      'role' in user &&
      ['superuser', 'admin', 'editor'].includes(String(user.role)),
  )

export async function GET(request: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })

    if (!isStaffUser(user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const cards = await getDashboardCards(user)
    return NextResponse.json({ cards })
  } catch (error) {
    console.error('Dashboard API error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard data' }, { status: 500 })
  }
}
