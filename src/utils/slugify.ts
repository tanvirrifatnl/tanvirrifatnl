const MAX_SLUG_LENGTH = 200
const NUMERIC_ATTEMPTS = 20
const RANDOM_SUFFIX_LENGTH = 4
const RANDOM_RETRIES = 5

export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')

  if (!slug) return ''

  if (slug.length <= MAX_SLUG_LENGTH) return slug

  const truncated = slug.slice(0, MAX_SLUG_LENGTH)
  const lastHyphen = truncated.lastIndexOf('-')
  if (lastHyphen > MAX_SLUG_LENGTH * 0.8) {
    return truncated.slice(0, lastHyphen)
  }
  return truncated
}

function generateRandomSuffix(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

async function slugExists(
  payload: any,
  collection: string,
  slug: string,
  excludeId?: string,
): Promise<boolean> {
  const where: Record<string, unknown> = { slug: { equals: slug } }
  if (excludeId) {
    where.id = { not_equals: excludeId }
  }
  const result = await payload.find({
    collection,
    where,
    depth: 0,
  })
  return result.docs.length > 0
}

export async function tryNumericSuffixes(
  payload: any,
  collection: string,
  baseSlug: string,
  excludeId?: string,
): Promise<string> {
  if (!(await slugExists(payload, collection, baseSlug, excludeId))) {
    return baseSlug
  }

  for (let i = 1; i <= NUMERIC_ATTEMPTS; i++) {
    const candidate = `${baseSlug}-${i}`
    if (!(await slugExists(payload, collection, candidate, excludeId))) {
      return candidate
    }
  }

  for (let attempt = 0; attempt < RANDOM_RETRIES; attempt++) {
    const candidate = `${baseSlug}-${generateRandomSuffix(RANDOM_SUFFIX_LENGTH)}`
    if (!(await slugExists(payload, collection, candidate, excludeId))) {
      return candidate
    }
  }

  return `${baseSlug}-${generateRandomSuffix(RANDOM_SUFFIX_LENGTH)}`
}

export async function ensureUniqueSlug(
  payload: any,
  collection: string,
  slug: string,
  excludeId?: string,
): Promise<string> {
  if (!slug) return slug
  return tryNumericSuffixes(payload, collection, slug, excludeId)
}
