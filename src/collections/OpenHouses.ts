import type { CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'
import { createCustomCheckboxField } from '@/utils/createCustomCheckboxField'
import { todoStatusField } from '@/fields/todoStatus'

export const OpenHouses: CollectionConfig = {
  slug: 'open-houses',
  admin: {
    defaultColumns: ['property', 'start', 'end', 'isCancelled'],
  },
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  hooks: {
    beforeChange: [],
  },
  fields: [
    {
      name: 'property',
      type: 'relationship',
      relationTo: 'properties',
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'start',
          type: 'date',
          required: true,
          admin: {
            width: '50%',
            date: {
              pickerAppearance: 'dayAndTime',
            },
          },
        },
        {
          name: 'end',
          type: 'date',
          required: true,
          admin: {
            width: '50%',
            date: {
              pickerAppearance: 'dayAndTime',
            },
          },
        },
      ],
    },
    createCustomCheckboxField({
      name: 'isCancelled',
      defaultValue: false,
      admin: { position: 'sidebar' },
    }),
    {
      name: 'description',
      type: 'richText',
    },
    todoStatusField,
  ],
}
