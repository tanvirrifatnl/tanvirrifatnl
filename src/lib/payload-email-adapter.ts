import type { EmailAdapter } from 'payload'
import type { CreateEmailOptions } from 'resend'

import { assertResendAccepted, FROM, getResend } from '@/emails/shared'

function splitFromAddress(from: string) {
  const match = from.match(/^(.+?)\s*<(.+)>$/)
  if (!match) return { address: from, name: 'Tanvir Rifat Realtor' }

  return {
    address: match[2],
    name: match[1].replace(/^"|"$/g, ''),
  }
}

const defaultFrom = splitFromAddress(FROM)

function normalizeAddress(value: unknown): string | string[] | undefined {
  if (!value) return undefined
  if (typeof value === 'string') return value

  if (Array.isArray(value)) {
    const addresses = value
      .map((item) => normalizeAddress(item))
      .flat()
      .filter((item): item is string => typeof item === 'string' && item.length > 0)

    return addresses.length ? addresses : undefined
  }

  if (typeof value === 'object' && 'address' in value && typeof value.address === 'string') {
    return value.address
  }

  return undefined
}

export function payloadResendEmailAdapter(): EmailAdapter {
  return () => ({
    defaultFromAddress: defaultFrom.address,
    defaultFromName: defaultFrom.name,
    name: 'resend',
    async sendEmail(message) {
      const resend = getResend()
      const to = normalizeAddress(message.to)

      if (!to) {
        throw new Error('Payload email is missing a recipient')
      }

      const email: CreateEmailOptions = {
        from: typeof message.from === 'string' ? message.from : FROM,
        to,
        subject: String(message.subject ?? ''),
        html:
          typeof message.html === 'string'
            ? message.html
            : typeof message.text === 'string'
              ? message.text
              : '',
      }
      const cc = normalizeAddress(message.cc)
      const bcc = normalizeAddress(message.bcc)
      const replyTo = normalizeAddress(message.replyTo)

      if (cc) email.cc = cc
      if (bcc) email.bcc = bcc
      if (replyTo) email.replyTo = replyTo
      if (typeof message.text === 'string') email.text = message.text

      const result = await resend.emails.send(email)

      assertResendAccepted(result, `Payload email to ${String(message.to)}`)
      return result
    },
  })
}
