import { createHmac, timingSafeEqual } from 'node:crypto'

const SECRET = process.env.PAYLOAD_SECRET || ''

export function createUnsubscribeToken(email: string): string {
  return createHmac('sha256', SECRET)
    .update(email)
    .digest('base64url')
}

export function validateUnsubscribeToken(email: string, token: string): boolean {
  const expected = createUnsubscribeToken(email)
  if (expected.length !== token.length) return false
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token))
}
