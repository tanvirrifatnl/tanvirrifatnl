import config from '@payload-config'
import { getPayload } from 'payload'

async function parseJSON(request: Request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  const body = await parseJSON(request)
  const token = body && typeof body === 'object' && 'token' in body ? body.token : undefined
  const password =
    body && typeof body === 'object' && 'password' in body ? body.password : undefined

  if (typeof token !== 'string' || !token.trim()) {
    return Response.json({ error: 'Password reset link is missing or invalid.' }, { status: 400 })
  }

  if (typeof password !== 'string' || password.length < 8) {
    return Response.json({ error: 'Password must be at least 8 characters.' }, { status: 400 })
  }

  try {
    const payload = await getPayload({ config })
    await payload.resetPassword({
      collection: 'clients',
      data: {
        password,
        token: token.trim(),
      },
      overrideAccess: true,
    })

    return Response.json({ success: true })
  } catch (error) {
    console.error('[CLIENT_RESET_PASSWORD_ERROR]', error instanceof Error ? error.message : error)
    return Response.json(
      { error: 'This password reset link is invalid or has expired.' },
      { status: 400 },
    )
  }
}
