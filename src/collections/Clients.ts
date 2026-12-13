import type { CollectionConfig, FieldAccess, PayloadRequest } from 'payload'
import { todoStatusField, autoMarkTodoDone } from '@/fields/todoStatus'
import { isStaff } from '@/access/roles'
import { createCustomCheckboxField } from '@/utils/createCustomCheckboxField'
import { generateReferralCode } from '@/hooks/generateReferralCode'
import { autoCreateRewardCoupon } from '@/hooks/autoCreateRewardCoupon'
import {
  buildClientResetPasswordHTML,
  getClientResetPasswordSubject,
} from '@/lib/client-password-reset'

const staffOnlyFieldAccess: FieldAccess = ({ req }) =>
  Boolean(
    req.user &&
    'role' in req.user &&
    ['superuser', 'admin', 'editor'].includes(req.user.role as string),
  )

export const Clients: CollectionConfig = {
  slug: 'clients',
  versions: {
    maxPerDoc: 50,
  },
  auth: {
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      generateEmailHTML: async (args) => buildClientResetPasswordHTML(args?.token ?? ''),
      generateEmailSubject: async () => getClientResetPasswordSubject(),
    },
    tokenExpiration: 2592000,
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'leadStatus', 'bifsStatus', 'phone'],
  },
  access: {
    read: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return false
      if ('role' in req.user) return true
      return { id: { equals: req.user.id } }
    },
    create: isStaff,
    update: ({ req }: { req: PayloadRequest }) => {
      if (!req.user) return false
      if ('role' in req.user) return true
      return { id: { equals: req.user.id } }
    },
    delete: ({ req }: { req: PayloadRequest }) =>
      Boolean(req.user && 'role' in req.user && req.user.role === 'superuser'),
    admin: ({ req }: { req: PayloadRequest }) =>
      Boolean(
        req.user &&
        'role' in req.user &&
        ['superuser', 'admin', 'editor'].includes(req.user.role as string),
      ),
  },
  hooks: {
    beforeChange: [autoMarkTodoDone, generateReferralCode, autoCreateRewardCoupon],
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
          name: 'phone',
          type: 'text',
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'referralCode',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Auto-generated referral code for sharing.',
      },
      access: {
        create: staffOnlyFieldAccess,
        read: () => true,
        update: staffOnlyFieldAccess,
      },
    },
    {
      name: 'referredBy',
      type: 'relationship',
      relationTo: 'clients',
      index: true,
      admin: {
        position: 'sidebar',
        description: 'The client who referred this person.',
      },
      access: {
        create: staffOnlyFieldAccess,
        read: () => true,
        update: staffOnlyFieldAccess,
      },
    },
    {
      name: 'leadStatus',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'BIF Submitted', value: 'bif_submitted' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Nurturing', value: 'nurturing' },
        { label: 'offer_submitted', value: 'offer_submitted' },
        { label: 'offer_accepted', value: 'offer_accepted' },
        { label: 'Closed', value: 'closed' },
        { label: 'Archived', value: 'archived' },
      ],
      admin: {
        position: 'sidebar',
      },
      access: {
        create: staffOnlyFieldAccess,
        read: staffOnlyFieldAccess,
        update: staffOnlyFieldAccess,
      },
    },
    {
      name: 'authProviders',
      type: 'array',
      admin: {
        description: 'OAuth accounts linked to this client.',
        position: 'sidebar',
      },
      access: {
        create: staffOnlyFieldAccess,
        read: staffOnlyFieldAccess,
        update: staffOnlyFieldAccess,
      },
      fields: [
        {
          name: 'provider',
          type: 'text',
          required: true,
        },
        {
          name: 'providerAccountId',
          type: 'text',
          required: true,
        },
        createCustomCheckboxField({
          name: 'emailVerified',
          defaultValue: false,
        }),
        {
          name: 'linkedAt',
          type: 'date',
        },
      ],
    },
    {
      name: 'avatar',
      type: 'relationship',
      relationTo: 'client-avatars',
      admin: {
        position: 'sidebar',
      },
      access: {
        create: staffOnlyFieldAccess,
        update: staffOnlyFieldAccess,
      },
    },
    {
      name: 'savedListings',
      type: 'join',
      collection: 'saved-listings',
      maxDepth: 0,
      on: 'client',
    },
    {
      name: 'contactSubmissions',
      type: 'join',
      collection: 'contact-submissions',
      maxDepth: 0,
      on: 'client',
    },
    {
      name: 'showingAppointments',
      type: 'join',
      collection: 'showing-appointments',
      maxDepth: 0,
      on: 'client',
    },
    {
      name: 'buyerIntakeFormSubmissions',
      type: 'join',
      collection: 'buyer-intake-form-submissions',
      maxDepth: 0,
      on: 'client',
    },
    {
      name: 'referrals',
      type: 'join',
      collection: 'referrals',
      maxDepth: 0,
      on: 'referrer',
    },
    {
      name: 'rewardCoupons',
      type: 'join',
      collection: 'reward-coupons',
      maxDepth: 0,
      on: 'client',
    },
    todoStatusField,
    {
      name: 'bifsStatus',
      type: 'ui',
      admin: {
        components: {
          Cell: '/components/payload/ClientBifsCell',
        },
      },
    },
  ],
}
