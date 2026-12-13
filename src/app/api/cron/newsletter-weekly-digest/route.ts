import { getPayload } from 'payload'
import config from '@payload-config'
import type { NextRequest } from 'next/server'
import { sendNewsletterCampaign } from '@/emails/newsletter'

export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    console.error('Newsletter weekly digest cron is missing CRON_SECRET')
    return Response.json({ error: 'Cron is not configured' }, { status: 503 })
  }

  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await getPayload({ config })
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || 'http://localhost:3000'

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

    const [blogResult, propertyResult] = await Promise.all([
      payload.find({
        collection: 'blog-posts',
        where: {
          status: { equals: 'published' },
          publishedAt: { greater_than: sevenDaysAgo },
        },
        depth: 0,
        limit: 50,
        overrideAccess: true,
      }),
      payload.find({
        collection: 'properties',
        where: {
          status: { equals: 'published' },
          createdAt: { greater_than: sevenDaysAgo },
        },
        depth: 0,
        limit: 50,
        overrideAccess: true,
      }),
    ])

    const blogPosts = blogResult.docs
    const properties = propertyResult.docs

    if (blogPosts.length === 0 && properties.length === 0) {
      return Response.json({
        success: true,
        processed: 0,
        message: 'No new content this week. Skipping digest.',
      })
    }

    const now = new Date()
    const dateStr = now.toLocaleDateString('en-CA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    let digestHtml = `
      <p style="margin: 0 0 16px; line-height: 1.6; color: #333;">
        Here's your weekly roundup of what's new at Tanvir Rifat Realtor.
      </p>
    `
    const plainParts: string[] = ['Here is your weekly roundup of what is new at Tanvir Rifat Realtor.']

    if (blogPosts.length > 0) {
      digestHtml += `<h3 style="font-size: 17px; font-weight: 700; margin: 20px 0 10px; color: #1a1a1a;">New Blog Posts</h3>`
      plainParts.push('\nNEW BLOG POSTS:')
      for (const post of blogPosts) {
        const title = (post.title as string) || 'Untitled'
        const slug = (post.slug as string) || ''
        const excerpt = (post.excerpt as string) || ''
        digestHtml += `
          <div style="margin: 0 0 12px; padding: 12px; background: #f9f9f9; border-radius: 6px;">
            <a href="${siteUrl}/blog/${slug}" style="color: #285a17; font-weight: 700; text-decoration: none; font-size: 15px;">${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</a>
            ${excerpt ? `<p style="margin: 4px 0 0; color: #555; font-size: 13px; line-height: 1.5;">${excerpt.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</p>` : ''}
          </div>
        `
        plainParts.push(`- ${title} - ${siteUrl}/blog/${slug}`)
      }
    }

    if (properties.length > 0) {
      digestHtml += `<h3 style="font-size: 17px; font-weight: 700; margin: 20px 0 10px; color: #1a1a1a;">New Properties</h3>`
      plainParts.push('\nNEW PROPERTIES:')
      for (const prop of properties) {
        const title = (prop.title as string) || 'New Listing'
        const slug = (prop.slug as string) || ''
        const price = (prop as unknown as Record<string, unknown>).price as number | undefined
        const priceStr = price ? `$${price.toLocaleString()}` : ''
        digestHtml += `
          <div style="margin: 0 0 12px; padding: 12px; background: #f9f9f9; border-radius: 6px;">
            <a href="${siteUrl}/properties/${slug}" style="color: #285a17; font-weight: 700; text-decoration: none; font-size: 15px;">${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</a>
            ${priceStr ? `<span style="color: #1a1a1a; font-size: 14px; margin-left: 8px;">${priceStr}</span>` : ''}
          </div>
        `
        plainParts.push(`- ${title}${priceStr ? ` (${priceStr})` : ''} - ${siteUrl}/properties/${slug}`)
      }
    }

    digestHtml += `
      <p style="margin: 20px 0 0; line-height: 1.6; color: #333;">
        <a href="${siteUrl}" style="color: #285a17;">Visit our website</a> for more details.
      </p>
    `
    plainParts.push(`\nVisit ${siteUrl} for more details.`)

    const plainText = plainParts.join('\n')

    const campaign = await payload.create({
      collection: 'newsletter-campaigns',
      data: {
        title: `Weekly Digest — ${dateStr}`,
        type: 'auto',
        subject: `Tanvir Rifat Realtor Weekly Digest — ${dateStr}`,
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
                    text: `Weekly roundup for ${dateStr}`,
                    version: 1,
                  },
                ],
              },
            ],
          },
        },
        status: 'sending',
        trigger: 'weekly-digest',
      },
      overrideAccess: true,
    })

    const result = await sendNewsletterCampaign(String(campaign.id), {
      overrideHtml: digestHtml,
      overridePlainText: plainText,
    })

    return Response.json({
      campaignId: String(campaign.id),
      ...result,
    })
  } catch (err) {
    console.error('Newsletter weekly digest cron failed:', err)
    return Response.json({ success: false, message: 'Internal error' }, { status: 500 })
  }
}
