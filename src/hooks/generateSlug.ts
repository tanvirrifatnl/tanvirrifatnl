import type { CollectionBeforeValidateHook } from 'payload'
import { slugify, ensureUniqueSlug } from '@/utils/slugify'

type GenerateSlugOptions = {
  sourceField?: string
}

export const generateSlug = (options: GenerateSlugOptions = {}): CollectionBeforeValidateHook => {
  const { sourceField = 'title' } = options

  return async ({ data, originalDoc, req, collection }) => {
    if (!data) return data

    let slug = data.slug as string | undefined

    if (!slug) {
      const sourceValue = data[sourceField]
      if (typeof sourceValue === 'string' && sourceValue) {
        slug = sourceValue
      }
    }

    if (!slug) {
      data.slug = 'untitled'
      return data
    }

    const slugified = slugify(slug)

    if (!slugified) {
      data.slug = `untitled-${Math.random().toString(36).slice(2, 6)}`
      return data
    }

    const uniqueSlug = await ensureUniqueSlug(
      req.payload,
      collection.slug,
      slugified,
      originalDoc?.id as string | undefined,
    )

    data.slug = uniqueSlug

    return data
  }
}
