import type { CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'

export const Amenities: CollectionConfig = {
  slug: 'amenities',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name'],
  },
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
    },
  ],
}
