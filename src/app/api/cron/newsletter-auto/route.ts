import { getPayload } from 'payload'
import config from '@payload-config'
import type { NextRequest } from 'next/server'
import { sendNewsletterCampaign } from '@/emails/newsletter'
import { lexicalToEmailHtml } from '@/utils/lexicalToEmailHtml'

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error('Newsletter auto cron is missing CRON_SECRET')
    return Response.json({ error: 'Cron is not configured' }, { status: 503 })
  }

  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await getPayload({ config })

    const results: { blogPostId: string; campaignId?: string; sent?: boolean; error?: string }[] = []

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

    const { docs: blogPosts } = await payload.find({
      collection: 'blog-posts',
      where: {
        status: { equals: 'published' },
        newsletterSent: { not_equals: true },
        publishedAt: { greater_than: oneDayAgo },
      },
      depth: 1,
      limit: 50,
      overrideAccess: true,
    })

    for (const post of blogPosts) {
      try {
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || 'http://localhost:3000'
        const postUrl = `${siteUrl}/blog/${post.slug}`
        const excerpt = (post.excerpt as string) || ''
        const contentPreview = lexicalToEmailHtml(post.content)

        const newsletterHtml = `
          <h2 style="font-size: 20px; font-weight: 700; margin: 0 0 8px; color: #1a1a1a;">
            ${((post.title as string) || 'New Blog Post').replace(/&/g, '&amp;').replace(/</g, '&lt;')}
          </h2>
          ${excerpt ? `<p style="margin: 0 0 12px; line-height: 1.6; color: #333;">${excerpt.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>` : ''}
          ${contentPreview ? `<div style="margin: 0 0 16px;">${contentPreview.slice(0, 500)}</div>` : ''}
          <div style="text-align: center; margin: 20px 0;">
            <a href="${postUrl}" style="display: inline-block; padding: 13px 28px; background-color: #285a17; color: #ffffff; text-decoration: none; border-radius: 999px; font-size: 15px; font-weight: 700; font-family: Arial, sans-serif;">
              Read More
            </a>
          </div>
        `

        const plainText = `Check out our latest blog post: ${(post.title as string) || ''}\n\n${excerpt || ''}\n\nRead more: ${postUrl}`

        const campaign = await payload.create({
          collection: 'newsletter-campaigns',
          data: {
            title: `Auto: ${(post.title as string) || 'New Blog Post'}`,
            type: 'auto',
            subject: `New Blog Post: ${(post.title as string) || 'Check out our latest'}`,
            content: {
              root: {
                type: 'root',
                format: '',
                indent: 0,
                version: 1,
                direction: null,
                children: [
                  {
                    type: 'paragraph',
                    version: 1,
                    children: [
                      {
                        type: 'text',
                        text: excerpt || `Check out our latest blog post: ${(post.title as string) || ''}`,
                        version: 1,
                      },
                    ],
                  },
                ],
              },
            },
            status: 'sending',
            trigger: 'new-blog-post',
            triggerRef: post.id,
          },
          overrideAccess: true,
        })

        const result = await sendNewsletterCampaign(String(campaign.id), {
          overrideHtml: newsletterHtml,
          overridePlainText: plainText,
        })

        await payload.update({
          collection: 'blog-posts',
          id: post.id,
          data: { newsletterSent: true },
          overrideAccess: true,
        })

        results.push({
          blogPostId: String(post.id),
          campaignId: String(campaign.id),
          sent: result.success,
        })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        results.push({
          blogPostId: String(post.id),
          error: message,
        })
      }
    }

    return Response.json({
      success: true,
      processed: results.length,
      results,
    })
  } catch (err) {
    console.error('Newsletter auto cron failed:', err)
    return Response.json({ success: false, message: 'Internal error' }, { status: 500 })
  }
}
