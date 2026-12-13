import type { CollectionConfig, FieldAccess } from 'payload'
import { isAdminOrSuperuser, isStaff } from '@/access/roles'

const staffOnlyFieldAccess: FieldAccess = ({ req }) =>
  Boolean(
    req.user &&
    'role' in req.user &&
    ['superuser', 'admin', 'editor'].includes(req.user.role as string),
  )

export const ClientAvatars: CollectionConfig = {
  slug: 'client-avatars',
  admin: {
    useAsTitle: 'alt',
    defaultColumns: ['alt', 'client', 'sourceProvider', 'createdAt'],
  },
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  upload: {
    staticDir: 'client-avatars',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
    resizeOptions: {
      width: 512,
      height: 512,
      fit: 'cover',
    },
    focalPoint: false,
    pasteURL: false,
    displayPreview: true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
      index: true,
      access: {
        read: staffOnlyFieldAccess,
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'sourceProvider',
          type: 'text',
          admin: { readOnly: true, width: '50%' },
          access: {
            read: staffOnlyFieldAccess,
          },
        },
        {
          name: 'sourceProviderAccountId',
          type: 'text',
          admin: { readOnly: true, width: '50%' },
          access: {
            read: staffOnlyFieldAccess,
          },
        },
      ],
    },
    {
      name: 'sourceURL',
      type: 'text',
      admin: { readOnly: true },
      access: {
        read: staffOnlyFieldAccess,
      },
    },
  ],
}
