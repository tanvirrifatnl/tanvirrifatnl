import { getPayload } from 'payload'
import config from '@payload-config'
import {
  getResend,
  getLogoBuffer,
  getSiteURL,
  FROM,
  assertResendAccepted,
} from './shared'
import { lexicalToEmailHtml } from '@/utils/lexicalToEmailHtml'
import { createUnsubscribeToken } from '@/utils/newsletterUnsubscribeToken'

function buildNewsletterHtml(
  contentHtml: string,
  unsubscribeUrl: string,
): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <img src="cid:logo" alt="Tanvir Rifat Realtor" style="width: 120px; height: auto;" />
      </div>
      ${contentHtml}
      <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #ddd; font-size: 12px; color: #888; text-align: center;">
        <p style="margin: 0 0 6px;">
          <a href="${unsubscribeUrl}" style="color: #888; text-decoration: underline;">Unsubscribe</a>
        </p>
        <p style="margin: 0;">Tanvir Rifat Realtor &mdash; St. John's, NL</p>
      </div>
    </div>
  `
}

function extractPlainText(lexicalJson: unknown): string {
  if (!lexicalJson || typeof lexicalJson !== 'object') return ''

  const root = (lexicalJson as Record<string, unknown>).root as
    | { children?: { text?: string; children?: unknown[] }[] }
    | undefined

  if (!root?.children) return ''

  const parts: string[] = []

  const walk = (nodes: unknown[]) => {
    for (const node of nodes) {
      const n = node as { type?: string; text?: string; children?: unknown[] }
      if (typeof n.text === 'string') {
        parts.push(n.text)
      }
      if (n.children) {
        walk(n.children)
      }
      if (n.type === 'linebreak' || n.type === 'paragraph') {
        parts.push('\n')
      }
    }
  }

  walk(root.children)
  return parts.join('').replace(/\n{3,}/g, '\n\n').trim()
}

export async function sendNewsletterCampaign(
  campaignId: string,
  options?: { overrideHtml?: string; overridePlainText?: string },
): Promise<{
  success: boolean
  sent: number
  failed: number
  total: number
}> {
  const payload = await getPayload({ config })

  const campaign = await payload.findByID({
    collection: 'newsletter-campaigns',
    id: campaignId,
    depth: 0,
    overrideAccess: true,
  })

  if (!campaign) {
    throw new Error(`Campaign not found: ${campaignId}`)
  }

  if (campaign.status === 'sent' || campaign.status === 'sending') {
    throw new Error(`Campaign is already ${campaign.status}`)
  }

  await payload.update({
    collection: 'newsletter-campaigns',
    id: campaignId,
    data: { status: 'sending' },
    overrideAccess: true,
  })

  const { docs: subscribers } = await payload.find({
    collection: 'newsletter-subscribers',
    where: { isActive: { equals: true } },
    depth: 0,
    limit: 10000,
    overrideAccess: true,
  })

  const total = subscribers.length
  let sent = 0
  let failed = 0

  const contentHtml = options?.overrideHtml ?? lexicalToEmailHtml(campaign.content)
  const plainText = options?.overridePlainText ?? extractPlainText(campaign.content)
  const siteUrl = getSiteURL()
  const campaignTitle = (campaign.title as string) || 'Newsletter'

  try {
    const [logoBuffer, resend] = await Promise.all([getLogoBuffer(), getResend()])

    for (const subscriber of subscribers) {
      const email = subscriber.email as string
      const token = createUnsubscribeToken(email)
      const unsubscribeUrl = `${siteUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}&token=${token}`

      const personalizedHtml = buildNewsletterHtml(
        contentHtml,
        unsubscribeUrl,
      )
      const personalizedText = `${plainText}\n\n---\nTo unsubscribe: ${unsubscribeUrl}`

      try {
        const res = await resend.emails.send({
          from: FROM,
          to: email,
          subject: campaign.subject as string,
          text: personalizedText,
          html: personalizedHtml,
          attachments: [
            {
              filename: 'logo.png',
              content: logoBuffer.toString('base64'),
              contentId: 'logo',
            },
          ],
        })
        assertResendAccepted(res, `Newsletter to ${email}: ${campaignTitle}`)
        sent++
      } catch {
        failed++
      }
    }
  } catch (err) {
    await payload.update({
      collection: 'newsletter-campaigns',
      id: campaignId,
      data: { status: 'failed', sentCount: sent, failedCount: failed, totalCount: total },
      overrideAccess: true,
    })
    throw err
  }

  await payload.update({
    collection: 'newsletter-campaigns',
    id: campaignId,
    data: {
      status: failed > 0 && sent === 0 ? 'failed' : 'sent',
      sentAt: new Date().toISOString(),
      sentCount: sent,
      failedCount: failed,
      totalCount: total,
    },
    overrideAccess: true,
  })

  return { success: failed < total, sent, failed, total }
}
