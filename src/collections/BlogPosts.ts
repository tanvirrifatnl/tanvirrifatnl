import type { CollectionConfig, PayloadRequest } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'
import { createCustomCheckboxField } from '@/utils/createCustomCheckboxField'
import { generateSlug } from '@/hooks/generateSlug'
import { revalidateBlogPosts, revalidateBlogPostsDelete } from '@/hooks/revalidateSite'

const WORDS_PER_MINUTE = 220
const EXCERPT_MAX_LENGTH = 180

type RichTextNode = {
  children?: RichTextNode[]
  text?: string
}

function extractRichText(value: unknown): string {
  const textParts: string[] = []

  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return

    const currentNode = node as RichTextNode
    if (typeof currentNode.text === 'string') {
      textParts.push(currentNode.text)
    }

    if (Array.isArray(currentNode.children)) {
      currentNode.children.forEach(walk)
    }
  }

  const content =
    value && typeof value === 'object' && 'root' in (value as Record<string, unknown>)
      ? (value as Record<string, unknown>).root
      : value

  walk(content)
  return textParts.join(' ').replace(/\s+/g, ' ').trim()
}

function createExcerpt(text: string) {
  if (text.length <= EXCERPT_MAX_LENGTH) return text

  const truncated = text.slice(0, EXCERPT_MAX_LENGTH)
  const lastSpaceIndex = truncated.lastIndexOf(' ')
  const excerpt = lastSpaceIndex > 120 ? truncated.slice(0, lastSpaceIndex) : truncated

  return `${excerpt.trim()}...`
}

function calculateReadTime(text: string) {
  const wordCount = text.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE))
}

function applyGeneratedMetadata(data: Record<string, unknown>, fallbackContent?: unknown) {
  const contentText = extractRichText(data.content ?? fallbackContent)

  data.readTimeMinutes = contentText ? calculateReadTime(contentText) : 1

  if (!data.excerpt && contentText) {
    data.excerpt = createExcerpt(contentText)
  }

  return data
}

export const BlogPosts: CollectionConfig = {
  slug: 'blog-posts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'authorName', 'status', 'publishedAt'],
  },
  versions: {
    maxPerDoc: 25,
  },
  access: {
    read: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return { status: { equals: 'published' } }
      if ('role' in req.user) return true
      return { status: { equals: 'published' } }
    },
    create: isStaff,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  hooks: {
    beforeValidate: [
      generateSlug({ sourceField: 'title' }),
      ({ data, originalDoc }) => {
        if (!data) return data

        return applyGeneratedMetadata(data, originalDoc?.content)
      },
    ],
    beforeChange: [
      ({ data }) => {
        if (data?.status === 'published' && !data.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        return data
      },
    ],
    afterChange: [revalidateBlogPosts],
    afterDelete: [revalidateBlogPostsDelete],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'excerpt',
      type: 'textarea',
      admin: {
        description: 'Optional. If left empty, this is generated from the post content.',
      },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'market',
      options: [
        { label: 'Buying Guide', value: 'buying-guide' },
        { label: 'Selling Guide', value: 'selling-guide' },
        { label: 'Market', value: 'market' },
        { label: 'First-Time Buyer', value: 'first-time-buyer' },
        { label: 'Local Tip', value: 'local-tip' },
        { label: 'Investment', value: 'investment' },
        { label: 'Neighborhoods', value: 'neighborhoods' },
      ],
    },
    {
      name: 'content',
      type: 'richText',
    },
    {
      name: 'featuredImage',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'authorName',
      type: 'text',
      defaultValue: 'Brian Murphy',
      required: true,
    },
    {
      name: 'location',
      type: 'text',
      defaultValue: "St. John's",
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
      admin: { position: 'sidebar' },
    },
    createCustomCheckboxField({
      name: 'isFeatured',
      defaultValue: false,
      admin: { position: 'sidebar' },
    }),
    {
      name: 'readTimeMinutes',
      type: 'number',
      defaultValue: 1,
      min: 1,
      admin: {
        description: 'Automatically calculated from the post content.',
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'totalViews',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
        },
        hidden: true,
      },
    },
    {
      name: 'newsletterSent',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Auto-set when a newsletter campaign has been sent for this post.',
      },
    },
  ],
}
