import type { Access, CollectionConfig, PayloadRequest, Validate } from 'payload'
import { createCustomCheckboxField } from '@/utils/createCustomCheckboxField'
import { todoStatusField, autoMarkTodoDone } from '@/fields/todoStatus'
import { generateSlug } from '@/hooks/generateSlug'
import { revalidateProperties, revalidatePropertiesDelete } from '@/hooks/revalidateSite'

type PropertyTypeSiblingData = {
  propertyType?: string | null
}

const staffRoles = ['superuser', 'admin', 'editor']
const adminRoles = ['superuser', 'admin']

async function userHasDatabaseRole(req: PayloadRequest, allowedRoles: string[]) {
  if (!req.user || typeof req.user !== 'object') return false

  const user = req.user as { collection?: string; id?: number | string; role?: string }

  if (typeof user.role === 'string') {
    return allowedRoles.includes(user.role)
  }

  if (user.collection && user.collection !== 'users') return false
  if (!user.id) return false

  try {
    const dbUser = await req.payload.findByID({
      collection: 'users',
      depth: 0,
      id: user.id,
      overrideAccess: true,
    })

    return typeof dbUser?.role === 'string' && allowedRoles.includes(dbUser.role)
  } catch {
    return false
  }
}

const canEditProperties: Access = ({ req }) => userHasDatabaseRole(req, staffRoles)
const canDeleteProperties: Access = ({ req }) => userHasDatabaseRole(req, adminRoles)

const validateCustomPropertyType: Validate<string, unknown, PropertyTypeSiblingData> = (
  value,
  { siblingData },
) => {
  if (siblingData.propertyType !== 'custom') return true
  return Boolean(value?.trim()) || 'Enter a custom property type.'
}

export const Properties: CollectionConfig = {
  slug: 'properties',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'price', 'listingStatus', 'propertyType'],
  },
  versions: {
    drafts: true,
    maxPerDoc: 50,
  },
  access: {
    read: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return { listingStatus: { not_equals: 'draft' } }
      if ('role' in req.user) return true
      return { listingStatus: { not_equals: 'draft' } }
    },
    create: canEditProperties,
    update: canEditProperties,
    delete: canDeleteProperties,
  },
  hooks: {
    beforeValidate: [generateSlug({ sourceField: 'title' })],
    beforeChange: [autoMarkTodoDone],
    afterChange: [revalidateProperties],
    afterDelete: [revalidatePropertiesDelete],
  },
  fields: [
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'listingStatus',
      type: 'select',
      defaultValue: 'draft',
      admin: {
        position: 'sidebar',
      },
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Pending', value: 'pending' },
        { label: 'Sold', value: 'sold' },
        { label: 'Draft', value: 'draft' },
      ],
    },
    {
      name: 'listingType',
      type: 'select',
      admin: {
        position: 'sidebar',
      },
      options: [
        { label: 'For Sale', value: 'for_sale' },
        { label: 'For Rent', value: 'for_rent' },
      ],
    },
    createCustomCheckboxField({
      name: 'isFeatured',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    }),
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Listing Info',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'propertyType',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Single Family', value: 'single_family' },
                    { label: 'Duplex', value: 'duplex' },
                    { label: 'Triplex', value: 'triplex' },
                    { label: 'Multi-Unit', value: 'multi_unit' },
                    { label: 'Condo', value: 'condo' },
                    { label: 'Townhouse', value: 'townhouse' },
                    { label: 'Recreational', value: 'recreational' },
                    { label: 'Land', value: 'land' },
                    { label: 'Commercial', value: 'commercial' },
                    { label: '2 Apartment Detached', value: '2_apartment_detached' },
                    { label: '2 Apartment', value: '2_apartment' },
                    { label: 'Custom', value: 'custom' },
                  ],
                  admin: { width: '50%' },
                },
                {
                  name: 'price',
                  type: 'number',
                  required: true,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'customPropertyType',
                  type: 'text',
                  label: 'Custom Property Type',
                  validate: validateCustomPropertyType,
                  admin: {
                    width: '50%',
                    placeholder: 'e.g. Bungalow, Cabin, Mixed-use',
                    condition: (_, siblingData) => siblingData.propertyType === 'custom',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Property Details',
          fields: [
            {
              name: 'description',
              type: 'richText',
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'bedrooms',
                  type: 'number',
                  admin: { width: '25%' },
                },
                {
                  name: 'bathrooms',
                  type: 'number',
                  admin: { width: '25%' },
                },
                {
                  name: 'squareFeet',
                  type: 'number',
                  admin: { width: '25%' },
                },
                {
                  name: 'lotSizeAcres',
                  type: 'number',
                  admin: { width: '25%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'yearBuilt',
                  type: 'number',
                  admin: { width: '50%' },
                },
                {
                  name: 'condoFees',
                  type: 'number',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'propertyStyle',
                  type: 'text',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                createCustomCheckboxField({
                  name: 'poolYn',
                  admin: { width: '50%' },
                }),
                createCustomCheckboxField({
                  name: 'waterfrontYn',
                  admin: { width: '50%' },
                }),
              ],
            },
          ],
        },
        {
          label: 'Address',
          fields: [
            {
              name: 'address',
              type: 'group',
              admin: {
                className: 'properties-address-group',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'streetAddress',
                      type: 'text',
                      admin: { width: '66%' },
                    },
                    {
                      name: 'unitNumber',
                      type: 'text',
                      admin: { width: '33%' },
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
                      name: 'province',
                      type: 'text',
                      defaultValue: 'NL',
                      admin: { width: '25%' },
                    },
                    {
                      name: 'postalCode',
                      type: 'text',
                      admin: { width: '25%' },
                    },
                  ],
                },
                {
                  name: 'neighborhood',
                  type: 'relationship',
                  relationTo: 'neighborhoods',
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'latitude',
                      type: 'number',
                      admin: { step: 0.000001, width: '50%' },
                    },
                    {
                      name: 'longitude',
                      type: 'number',
                      admin: { step: 0.000001, width: '50%' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Media',
          fields: [
            {
              name: 'mediaGallery',
              type: 'relationship',
              relationTo: 'media',
              hasMany: true,
              admin: {
                components: {
                  Field: '/components/payload/MediaGallery/index.tsx',
                },
              },
            },
          ],
        },
        {
          label: 'Additional Info',
          fields: [
            {
              name: 'details',
              type: 'richText',
            },
            {
              name: 'amenities',
              type: 'relationship',
              relationTo: 'amenities',
              hasMany: true,
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'pid',
                  type: 'text',
                  admin: { width: '50%' },
                },
                {
                  name: 'subdivisionName',
                  type: 'text',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
      ],
    },
    todoStatusField,
  ],
}
