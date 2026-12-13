import { getPayload } from 'payload'
import config from '@payload-config'
import { validateUnsubscribeToken } from '@/utils/newsletterUnsubscribeToken'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')
  const token = searchParams.get('token')

  if (!email || !token) {
    return new Response('Missing email or token', { status: 400 })
  }

  if (!validateUnsubscribeToken(email, token)) {
    return new Response('Invalid unsubscribe link', { status: 400 })
  }

  try {
    const payload = await getPayload({ config })

    const { docs } = await payload.find({
      collection: 'newsletter-subscribers',
      where: { email: { equals: email } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })

    if (docs.length > 0) {
      await payload.update({
        collection: 'newsletter-subscribers',
        id: docs[0].id,
        data: {
          isActive: false,
          unsubscribedAt: new Date().toISOString(),
        },
        overrideAccess: true,
      })
    }

    return new Response(
      `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Unsubscribed — Tanvir Rifat Realtor</title>
  <style>
    body { font-family: Arial, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f5f5f5; }
    .card { background: white; padding: 40px; border-radius: 8px; text-align: center; max-width: 400px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    h1 { color: #285a17; font-size: 24px; margin: 0 0 12px; }
    p { color: #555; line-height: 1.6; margin: 0; }
  </style>
</head>
<body>
  <div class="card">
    <h1>You're Unsubscribed</h1>
    <p>You have been removed from the Tanvir Rifat Realtor mailing list. You will no longer receive our newsletters.</p>
  </div>
</body>
</html>`,
      {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      },
    )
  } catch {
    return new Response('Something went wrong. Please try again.', { status: 500 })
  }
}
