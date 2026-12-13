import type { CollectionConfig, PayloadRequest } from 'payload'

/**
 * A user's favourites from the REALTOR.ca DDF feed.  This is deliberately
 * separate from SavedListings, which belongs to the manually-managed local
 * Properties collection.
 */
export const DDFSavedProperties: CollectionConfig = {
  slug: 'ddf-saved-properties',
  admin: { defaultColumns: ['client', 'listingKey', 'createdAt'] },
  access: {
    read: ({ req }: { req: PayloadRequest }) => {
      const user = req.user
      if (!user) return false
      return 'role' in user ? true : { client: { equals: user.id } }
    },
    create: ({ req }: { req: PayloadRequest }) => {
      const user = req.user
      if (!user) return false
      return !('role' in user)
    },
    update: () => false,
    delete: ({ req }: { req: PayloadRequest }) => {
      const user = req.user
      if (!user) return false
      return 'role' in user ? true : { client: { equals: user.id } }
    },
  },
  fields: [
    {
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
    },
    {
      name: 'listingKey',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description:
          'REALTOR.ca DDF ListingKey. No listing data is stored locally.',
      },
    },
  ],
}
