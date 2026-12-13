import { createHmac, timingSafeEqual } from 'node:crypto'

export const BIF_FOLLOW_UP_CLICK_TTL_MS = 30 * 24 * 60 * 60 * 1000

export type BifFollowUpClickTokenPayload = {
  bifId: number
  clientId: number
  email: string
  emailIndex: number
  expiresAt: number
}

function getSecret() {
  const secret = process.env.AUTH_SECRET || process.env.PAYLOAD_SECRET
  if (!secret) {
    throw new Error('AUTH_SECRET or PAYLOAD_SECRET is required for BIF follow-up links')
  }
  return secret
}

function base64URLFromString(value: string) {
  return Buffer.from(value, 'utf8').toString('base64url')
}

function stringFromBase64URL(value: string) {
  return Buffer.from(value, 'base64url').toString('utf8')
}

function signPayload(payload: string) {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url')
}

function isValidPayload(value: unknown): value is BifFollowUpClickTokenPayload {
  if (!value || typeof value !== 'object') return false

  const payload = value as Partial<BifFollowUpClickTokenPayload>

  return (
    typeof payload.bifId === 'number' &&
    Number.isInteger(payload.bifId) &&
    payload.bifId > 0 &&
    typeof payload.clientId === 'number' &&
    Number.isInteger(payload.clientId) &&
    payload.clientId > 0 &&
    typeof payload.email === 'string' &&
    payload.email.length > 0 &&
    typeof payload.emailIndex === 'number' &&
    Number.isInteger(payload.emailIndex) &&
    payload.emailIndex >= -1 &&
    typeof payload.expiresAt === 'number' &&
    Number.isInteger(payload.expiresAt)
  )
}

export function createBifFollowUpClickToken({
  bifId,
  clientId,
  email,
  emailIndex,
  expiresAt = Date.now() + BIF_FOLLOW_UP_CLICK_TTL_MS,
}: Omit<BifFollowUpClickTokenPayload, 'expiresAt'> & { expiresAt?: number }) {
  const payload = base64URLFromString(
    JSON.stringify({
      bifId,
      clientId,
      email: email.trim().toLowerCase(),
      emailIndex,
      expiresAt,
    } satisfies BifFollowUpClickTokenPayload),
  )
  const signature = signPayload(payload)

  return `${payload}.${signature}`
}

export function verifyBifFollowUpClickToken(token: string, now = Date.now()) {
  const [payload, signature, extra] = token.split('.')

  if (!payload || !signature || extra) {
    return null
  }

  const expectedSignature = signPayload(payload)
  const received = Buffer.from(signature)
  const expected = Buffer.from(expectedSignature)

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return null
  }

  try {
    const parsed = JSON.parse(stringFromBase64URL(payload)) as unknown

    if (!isValidPayload(parsed) || parsed.expiresAt < now) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export function createBifFollowUpClickURL({
  siteURL,
  ...payload
}: Omit<BifFollowUpClickTokenPayload, 'expiresAt'> & { siteURL: string }) {
  const url = new URL('/api/bif-follow-up-click', siteURL)
  url.searchParams.set('token', createBifFollowUpClickToken(payload))

  return url.toString()
}
