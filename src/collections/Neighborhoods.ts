import type { CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'
import { generateSlug } from '@/hooks/generateSlug'

export const Neighborhoods: CollectionConfig = {
  slug: 'neighborhoods',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'city', 'stateProvince'],
  },
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  hooks: {
    beforeValidate: [generateSlug({ sourceField: 'name' })],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'city',
          type: 'text',
          admin: { width: '50%' },
        },
        {
          name: 'stateProvince',
          type: 'text',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'description',
      type: 'richText',
    },
    {
      name: 'featuredImage',
      type: 'upload',
      relationTo: 'media',
    },
  ],
}
