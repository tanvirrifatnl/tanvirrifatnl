import type { CollectionConfig, PayloadRequest } from 'payload'

export const SavedListings: CollectionConfig = {
  slug: 'saved-listings',
  admin: {
    defaultColumns: ['client', 'property', 'createdAt'],
  },
  access: {
    read: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return false
      if ('role' in req.user) return true
      return { client: { equals: req.user.id } }
    },
    create: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return false
      return !('role' in req.user)
    },
    update: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return false
      if ('role' in req.user) return true
      return { client: { equals: req.user.id } }
    },
    delete: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return false
      if ('role' in req.user) return true
      return { client: { equals: req.user.id } }
    },
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'client',
          type: 'relationship',
          relationTo: 'clients',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'property',
          type: 'relationship',
          relationTo: 'properties',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
  ],
}
