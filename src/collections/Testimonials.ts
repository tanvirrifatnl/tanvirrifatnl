import type { CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'
import { createCustomCheckboxField } from '@/utils/createCustomCheckboxField'
import { revalidateTestimonials, revalidateTestimonialsDelete } from '@/hooks/revalidateSite'

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  admin: {
    useAsTitle: 'clientName',
    defaultColumns: ['clientName', 'rating', 'isFeatured', 'createdAt'],
  },
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  hooks: {
    afterChange: [revalidateTestimonials],
    afterDelete: [revalidateTestimonialsDelete],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'clientName',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'rating',
          type: 'number',
          min: 1,
          max: 5,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'property',
      type: 'relationship',
      relationTo: 'properties',
    },
    {
      name: 'reviewText',
      type: 'textarea',
      required: true,
    },
    createCustomCheckboxField({
      name: 'isFeatured',
      defaultValue: false,
      admin: { position: 'sidebar' },
    }),
  ],
}
