import type { CollectionConfig, Where } from 'payload'
import { isStaff } from '@/access/roles'

export const Referrals: CollectionConfig = {
  slug: 'referrals',
  versions: {
    maxPerDoc: 25,
  },
  admin: {
    useAsTitle: 'referralCode',
    defaultColumns: ['referralCode', 'referrer', 'referredClient', 'status', 'createdAt'],
  },
  access: {
    read: ({ req }) => {
      if (!req.user) return false
      if ('role' in req.user) return true
      const ownerFilter: Where = {
        or: [
          { referrer: { equals: req.user.id } },
          { referredClient: { equals: req.user.id } },
        ],
      }
      return ownerFilter
    },
    create: isStaff,
    update: isStaff,
    delete: ({ req }) =>
      Boolean(req.user && 'role' in req.user && req.user.role === 'superuser'),
    admin: ({ req }) =>
      Boolean(
        req.user &&
        'role' in req.user &&
        ['superuser', 'admin', 'editor'].includes(req.user.role as string),
      ),
  },
  fields: [
    {
      name: 'referrer',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
      index: true,
    },
    {
      name: 'referredClient',
      type: 'relationship',
      relationTo: 'clients',
      index: true,
    },
    {
      name: 'referralCode',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'invited',
      options: [
        { label: 'Invited', value: 'invited' },
        { label: 'Registered', value: 'registered' },
        { label: 'Qualified', value: 'qualified' },
        { label: 'Active Client', value: 'active_client' },
        { label: 'Closed', value: 'closed' },
        { label: 'Reward Pending', value: 'reward_pending' },
        { label: 'Reward Issued', value: 'reward_issued' },
        { label: 'Disqualified', value: 'disqualified' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Expired', value: 'expired' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'consentAcceptedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'expiresAt',
      type: 'date',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description: 'Admin notes for fraud/rejection review.',
      },
      access: {
        read: ({ req }) =>
          Boolean(
            req.user &&
              'role' in req.user &&
              ['superuser', 'admin', 'editor'].includes(String(req.user.role)),
          ),
      },
    },
  ],
}
