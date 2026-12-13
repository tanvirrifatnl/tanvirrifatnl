import type { CollectionConfig, PayloadRequest } from 'payload'
import { isStaff, isAdminOrSuperuser, isSuperuser, isAdmin } from '@/access/roles'
import { protectRoles } from '@/hooks/protectRoles'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  versions: {
    maxPerDoc: 50,
  },
  admin: {
    useAsTitle: 'email',
  },
  access: {
    read: ({ req }: { req: PayloadRequest }) => {
      if (isSuperuser({ req })) return true
      if (isAdmin({ req })) return { role: { not_equals: 'superuser' } }
      if (req.user) return { id: { equals: req.user.id } } as any
      return false
    },
    create: isAdminOrSuperuser,
    update: ({ req }: { req: PayloadRequest }) => {
      if (isSuperuser({ req })) return true
      if (isAdmin({ req })) return { role: { not_equals: 'superuser' } }
      return false
    },
    delete: ({ req }: { req: PayloadRequest }) =>
      Boolean(req.user && 'role' in req.user && req.user.role === 'superuser'),
    admin: ({ req }: { req: PayloadRequest }) =>
      Boolean(
        req.user &&
          'role' in req.user &&
          ['superuser', 'admin', 'editor'].includes(req.user.role as string),
      ),
    unlock: ({ req }: { req: PayloadRequest }) =>
      Boolean(
        req.user &&
          'role' in req.user &&
          ['superuser', 'admin'].includes(req.user.role as string),
      ),
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      required: false,
      defaultValue: 'editor',
      saveToJWT: true,
      options: [
        { label: 'Superuser', value: 'superuser' },
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
      ],
      hooks: {
        beforeChange: [protectRoles],
      },
      access: {
        create: ({ req }: { req: PayloadRequest }) =>
          Boolean(
            req.user &&
              'role' in req.user &&
              ['superuser', 'admin'].includes(req.user.role as string),
          ),
        update: ({ req }: { req: PayloadRequest }) =>
          Boolean(req.user && 'role' in req.user && req.user.role === 'superuser'),
      },
    },
  ],
}
