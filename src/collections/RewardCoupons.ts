import type { CollectionConfig } from 'payload'
import { isStaff } from '@/access/roles'

export const RewardCoupons: CollectionConfig = {
  slug: 'reward-coupons',
  versions: {
    maxPerDoc: 25,
  },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['client', 'amount', 'status', 'referral', 'createdAt'],
  },
  access: {
    read: ({ req }) => {
      if (!req.user) return false
      if ('role' in req.user) return true
      return { client: { equals: req.user.id } }
    },
    create: isStaff,
    update: ({ req }) => Boolean(req.user && 'role' in req.user),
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
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
      index: true,
    },
    {
      name: 'referral',
      type: 'relationship',
      relationTo: 'referrals',
    },
    {
      name: 'amount',
      type: 'number',
      defaultValue: 500,
      required: true,
      min: 0,
    },
    {
      name: 'currency',
      type: 'text',
      defaultValue: 'CAD',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending_review',
      options: [
        { label: 'Pending Review', value: 'pending_review' },
        { label: 'Approved', value: 'approved' },
        { label: 'Issued', value: 'issued' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Voided', value: 'voided' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'issuedAt',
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
      name: 'approvedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'reviewNotes',
      type: 'textarea',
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
