import type { GlobalConfig } from 'payload'
import { isAdminOrSuperuser } from '@/access/roles'

const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL
const SECRET = process.env.REVALIDATION_SECRET

export const PersonalInformation: GlobalConfig = {
  slug: 'personal-information',
  dbName: 'personal_info',
  label: 'Personal Information',
  admin: {
    group: 'Settings',
    description: 'Business contact details and social media links displayed across the public site.',
  },
  access: {
    read: () => true,
    update: isAdminOrSuperuser,
    readVersions: isAdminOrSuperuser,
  },
  hooks: {
    afterChange: [
      async () => {
        if (!SECRET || !SERVER_URL) return
        try {
          const response = await fetch(`${SERVER_URL}/api/revalidate?secret=${SECRET}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              paths: ['/', '/contact'],
              tags: ['personal-information'],
            }),
          })
          if (!response.ok) {
            throw new Error(`Revalidation endpoint failed (${response.status})`)
          }
        } catch (err) {
          console.error('Personal information revalidation failed', err)
        }
      },
    ],
  },
  versions: {
    max: 25,
  },
  fields: [
    {
      name: 'email',
      type: 'text',
      label: 'Email address',
      required: true,
      defaultValue: 'info@tanvirrifatnl.ca',
    },
    {
      name: 'phone',
      type: 'text',
      label: 'Phone number',
      required: true,
      defaultValue: '+1 (709) 986-1132',
    },
    {
      name: 'address',
      type: 'text',
      label: 'Address',
      required: true,
      defaultValue: "St. John's, Newfoundland & Labrador Canada",
    },
    {
      name: 'serviceArea',
      type: 'text',
      label: 'Service area',
      defaultValue: "St. John's, Mount Pearl, Paradise, CBS",
    },
    {
      name: 'socialLinks',
      type: 'array',
      label: 'Social media links',
      labels: {
        singular: 'Social link',
        plural: 'Social links',
      },
      admin: {
        components: {
          RowLabel: '/components/payload/SocialLinkRowLabel',
        },
        initCollapsed: false,
      },
      defaultValue: [
        { platform: 'facebook', url: 'https://facebook.com/tanvirrifatnl', label: 'Facebook' },
        { platform: 'instagram', url: 'https://instagram.com/tanvirrifatnl', label: 'Instagram' },
        { platform: 'linkedin', url: 'https://linkedin.com/company/tanvirrifatnl', label: 'LinkedIn' },
      ],
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'platform',
              type: 'select',
              label: 'Platform',
              required: true,
              options: [
                { label: 'Facebook', value: 'facebook' },
                { label: 'X (Twitter)', value: 'x' },
                { label: 'Instagram', value: 'instagram' },
                { label: 'LinkedIn', value: 'linkedin' },
                { label: 'YouTube', value: 'youtube' },
                { label: 'TikTok', value: 'tiktok' },
              ],
              admin: {
                width: '50%',
              },
            },
            {
              name: 'label',
              type: 'text',
              label: 'Display label',
              admin: {
                placeholder: 'Defaults to platform name if left empty',
                width: '50%',
              },
            },
          ],
        },
        {
          name: 'url',
          type: 'text',
          label: 'Profile URL',
          required: true,
          admin: {
            width: '100%',
          },
        },
      ],
    },
  ],
}
