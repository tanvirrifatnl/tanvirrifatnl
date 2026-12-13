import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || process.env.NEXT_PUBLIC_SITE_URL
const SECRET = process.env.REVALIDATION_SECRET

async function triggerRevalidation(paths: string[], tags: string[]) {
  if (!SECRET || !SERVER_URL) return

  try {
    const response = await fetch(`${SERVER_URL}/api/revalidate?secret=${SECRET}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths, tags }),
    })
    if (!response.ok) {
      throw new Error(`Revalidation endpoint failed (${response.status})`)
    }
  } catch (err) {
    console.error('Revalidation failed', err)
  }
}

export const revalidateProperties: CollectionAfterChangeHook = async ({ doc }) => {
  const d = doc as Record<string, unknown>
  const slug = d.slug as string | undefined
  const listingStatus = d.listingStatus as string | undefined
  const propertyType = d.propertyType as string | undefined

  const paths = ['/', '/listing']
  const tags = [`property-${d.id}`]

  if (listingStatus === 'sold') {
    paths.push('/sold-properties')
  }

  if (propertyType === 'commercial') {
    paths.push('/commercial')
  }

  if (slug) {
    paths.push(`/listing/${slug}`)
    if (propertyType === 'commercial') {
      paths.push(`/commercial/${slug}`)
    }
  }

  await triggerRevalidation(paths, tags)

  return doc
}

export const revalidatePropertiesDelete: CollectionAfterDeleteHook = async ({ doc }) => {
  await triggerRevalidation(['/', '/listing', '/sold-properties', '/commercial'], [`property-${(doc as Record<string, unknown>).id}`])
  return doc
}

export const revalidateBlogPosts: CollectionAfterChangeHook = async ({ doc }) => {
  const d = doc as Record<string, unknown>
  const slug = d.slug as string | undefined

  const paths = ['/', '/blogs']
  const tags = [`blog-${d.id}`]

  if (slug) {
    paths.push(`/blogs/${slug}`)
  }

  await triggerRevalidation(paths, tags)

  return doc
}

export const revalidateBlogPostsDelete: CollectionAfterDeleteHook = async ({ doc }) => {
  await triggerRevalidation(['/', '/blogs'], [`blog-${(doc as Record<string, unknown>).id}`])
  return doc
}

export const revalidateTestimonials: CollectionAfterChangeHook = async ({ doc }) => {
  await triggerRevalidation(['/'], ['home-testimonials'])
  return doc
}

export const revalidateTestimonialsDelete: CollectionAfterDeleteHook = async ({ doc }) => {
  await triggerRevalidation(['/'], ['home-testimonials'])
  return doc
}
