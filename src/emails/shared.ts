import { setDefaultResultOrder } from 'node:dns'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { Resend } from 'resend'

let dnsOrderConfigured = false

export function getResend() {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    throw new Error('RESEND_API_KEY is not configured')
  }
  if (!dnsOrderConfigured) {
    setDefaultResultOrder('ipv4first')
    dnsOrderConfigured = true
  }
  return new Resend(key)
}

let _logoBuffer: Buffer | null = null

export async function getLogoBuffer(): Promise<Buffer> {
  if (!_logoBuffer) {
    _logoBuffer = await readFile(path.join(process.cwd(), 'public', 'logo.png'))
  }
  return _logoBuffer
}

export type EmailCTA = {
  href: string
  label: string
}

function escapeHTML(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function renderCTA({ href, label }: EmailCTA) {
  const escapedHref = escapeHTML(href)
  const escapedLabel = escapeHTML(label)

  return `
    <div style="text-align: center; margin: 20px 0 18px;">
      <a href="${escapedHref}" style="display: inline-block; padding: 13px 28px; background-color: #4f46e5; color: #ffffff; text-decoration: none; border-radius: 999px; font-size: 15px; font-weight: 700; font-family: Arial, sans-serif; line-height: 1.2;">${escapedLabel}</a>
    </div>
  `
}

export function buildHtml(textBody: string, cta?: EmailCTA): string {
  const paragraphs = textBody.split('\n\n').filter(Boolean)
  let ctaRendered = false
  const bodyHtml = paragraphs
    .map((p) => {
      const includesCTAURL = Boolean(cta?.href && p.includes(cta.href))
      const paragraph = includesCTAURL && cta ? p.replace(cta.href, '').trim() : p
      const escaped = escapeHTML(paragraph)
      const withLinks = escaped.replace(
        /(https?:\/\/[^\s]+)/g,
        '<a href="$1" style="color: #285a17;">$1</a>',
      )
      const html = paragraph
        ? `<p style="margin: 0 0 12px; line-height: 1.6;">${withLinks.replace(/\n/g, '<br/>')}</p>`
        : ''

      if (cta && includesCTAURL) {
        ctaRendered = true
        return `${html}${renderCTA(cta)}`
      }

      return html
    })
    .join('')
  const fallbackCTA = cta && !ctaRendered ? renderCTA(cta) : ''

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <img src="cid:logo" alt="Tanvir Rifat Realtor" style="width: 120px; height: auto;" />
      </div>
      ${bodyHtml}
      ${fallbackCTA}
    </div>
  `
}

export function getSiteURL() {
  return process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || 'http://localhost:3000'
}

export const CALENDLY_URL = 'https://calendly.com/tanvirrifatnl-meeting'

export const FROM = 'Tanvir Rifat Realtor <noreply@tanvirrifatnl.ca>'

type ResendSendResult = {
  data?: unknown
  error?: {
    message?: string
    name?: string
    statusCode?: number | null
  } | null
}

export function assertResendAccepted(result: unknown, context: string) {
  const sendResult = result as ResendSendResult

  if (sendResult?.error) {
    const { message, name, statusCode } = sendResult.error
    throw new Error(`${context} failed: ${[statusCode, name, message].filter(Boolean).join(' - ')}`)
  }

  if (!sendResult?.data) {
    throw new Error(`${context} failed: Resend did not return an email id`)
  }
}
