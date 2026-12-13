import type { CollectionConfig } from 'payload'
import { isStaff } from '@/access/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    formatOptions: {
      format: 'webp',
      options: { quality: 85 },
    },
    resizeOptions: {
      width: 2560,
      fit: 'inside',
      withoutEnlargement: true,
    },
    focalPoint: true,
    pasteURL: false,
    displayPreview: true,
  },
  hooks: {
    beforeOperation: [
      async ({ req, operation }) => {
        if (
          (operation === 'create' || operation === 'update') &&
          req.file
        ) {
          const ext = req.file.name.split('.').pop() || ''
          const base = req.file.name.replace(`.${ext}`, '')
          req.file.name =
            base
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '') + '.webp'
        }
      },
    ],
    afterRead: [
      async ({ doc, req }) => {
        try {
          const { id } = doc
          const [properties, blogs, neighborhoods] = await Promise.all([
            req.payload
              .count({
                collection: 'properties',
                where: { mediaGallery: { contains: id } },
              })
              .catch((err) => {
                console.warn(`Media usage count failed for 'properties':`, err.message)
                return { totalDocs: 0 }
              }),

            req.payload
              .count({
                collection: 'blog-posts',
                where: { featuredImage: { equals: id } },
              })
              .catch((err) => {
                console.warn(`Media usage count failed for 'blog-posts':`, err.message)
                return { totalDocs: 0 }
              }),

            req.payload
              .count({
                collection: 'neighborhoods',
                where: { featuredImage: { equals: id } },
              })
              .catch((err) => {
                console.warn(`Media usage count failed for 'neighborhoods':`, err.message)
                return { totalDocs: 0 }
              }),
          ])

          return {
            ...doc,
            _usedBy: {
              properties: properties.totalDocs,
              blogs: blogs.totalDocs,
              neighborhoods: neighborhoods.totalDocs,
            },
          }
        } catch (error) {
          console.error('Unexpected error in Media afterRead hook:', error)
          return doc
        }
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      name: 'caption',
      type: 'text',
    },
    {
      name: 'credit',
      type: 'text',
    },
  ],
}
