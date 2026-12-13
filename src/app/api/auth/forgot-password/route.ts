import config from '@payload-config'
import { getPayload } from 'payload'

type PayloadWithEmail = Awaited<ReturnType<typeof getPayload>> & {
  email?: {
    name?: string
  }
}

function isValidEmail(value: unknown) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

async function parseJSON(request: Request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  const body = await parseJSON(request)
  const email = body && typeof body === 'object' && 'email' in body ? body.email : undefined

  if (!isValidEmail(email)) {
    return Response.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }

  try {
    const payload = await getPayload({ config }) as PayloadWithEmail
    const emailAdapterName = payload.email?.name ?? 'unknown'

    console.info('[CLIENT_FORGOT_PASSWORD_EMAIL_ADAPTER]', emailAdapterName)

    if (emailAdapterName === 'console') {
      console.error(
        '[CLIENT_FORGOT_PASSWORD_EMAIL_ADAPTER_UNCONFIGURED]',
        'Payload is using the console email adapter. Check payload.config.ts email configuration and restart the server.',
      )
    }

    const resetToken = await payload.forgotPassword({
      collection: 'clients',
      data: { email: email.trim().toLowerCase() },
      req: {
        headers: request.headers,
      },
    })

    if (!resetToken) {
      console.info(
        '[CLIENT_FORGOT_PASSWORD_NO_RESET_TOKEN]',
        'Payload did not return a reset token. The email may not match an existing client account.',
      )
    }
  } catch (error) {
    console.error(
      '[CLIENT_FORGOT_PASSWORD_ERROR]',
      error instanceof Error ? error.message : error,
    )
  }

  return Response.json({ success: true })
}
