import type { CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'

export const NewsletterCampaigns: CollectionConfig = {
  slug: 'newsletter-campaigns',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'status', 'actions', 'subject', 'sentAt', 'sentCount'],
  },
  access: {
    read: isStaff,
    create: isAdminOrSuperuser,
    update: isAdminOrSuperuser,
    delete: isAdminOrSuperuser,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: {
        description: 'Internal label to identify this campaign.',
      },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'custom',
      options: [
        { label: 'Custom', value: 'custom' },
        { label: 'Auto', value: 'auto' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'subject',
      type: 'text',
      required: true,
      admin: {
        description: 'Email subject line.',
      },
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
      admin: {
        description: 'Newsletter body content. Supports paragraphs, headings, lists, and links.',
      },
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Sending', value: 'sending' },
        { label: 'Sent', value: 'sent' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: {
        position: 'sidebar',
        readOnly: false,
      },
    },
    {
      name: 'trigger',
      type: 'select',
      options: [
        { label: 'New Blog Post', value: 'new-blog-post' },
        { label: 'Weekly Digest', value: 'weekly-digest' },
      ],
      admin: {
        position: 'sidebar',
        condition: (_, siblingData) => siblingData?.type === 'auto',
      },
    },
    {
      name: 'triggerRef',
      type: 'relationship',
      relationTo: 'blog-posts',
      admin: {
        position: 'sidebar',
        condition: (_, siblingData) => siblingData?.trigger === 'new-blog-post',
      },
    },
    {
      name: 'scheduledAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        condition: (_, siblingData) => siblingData?.type === 'auto',
      },
    },
    {
      name: 'sentAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'sentCount',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true },
    },
    {
      name: 'failedCount',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true },
    },
    {
      name: 'totalCount',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'actions',
      type: 'ui',
      admin: {
        components: {
          Cell: '/components/payload/SendNewsletterButton',
        },
      },
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, req, operation }) => {
        if (operation === 'create' && req.user && 'id' in req.user) {
          data.createdBy = req.user.id
        }
        return data
      },
    ],
  },
}
