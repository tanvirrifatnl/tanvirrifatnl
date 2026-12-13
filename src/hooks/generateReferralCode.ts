import type { CollectionBeforeChangeHook } from 'payload'
import { randomBytes } from 'node:crypto'

function sanitizeName(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase()
    .padEnd(4, 'X')
}

function randomSuffix(): string {
  return randomBytes(4)
    .toString('base64url')
    .replace(/[^A-Z0-9]/gi, '')
    .slice(0, 5)
    .toUpperCase()
}

export const generateReferralCode: CollectionBeforeChangeHook = async ({
  data,
  operation,
  req,
}) => {
  if (operation !== 'create') return data

  const name = typeof data.name === 'string' ? data.name : 'USER'
  const prefix = sanitizeName(name)

  let attempts = 0
  let code = ''

  while (attempts < 10) {
    code = `${prefix}-${randomSuffix()}`
    const existing = await req.payload.find({
      collection: 'clients',
      where: { referralCode: { equals: code } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs.length === 0) break
    attempts++
  }

  data.referralCode = code
  return data
}
