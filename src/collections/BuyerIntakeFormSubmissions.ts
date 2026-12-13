import type { CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'
import { sendStaffNotification, sendWelcomeGuide } from '@/emails'
import { todoStatusField, autoMarkTodoDone } from '@/fields/todoStatus'
import { createCustomCheckboxField } from '@/utils/createCustomCheckboxField'
import {
  isGoogleSheetsConfigured,
  shouldSkipGoogleSheetsSync,
  syncBuyerIntakeById,
} from '@/lib/google-sheets-buyer-intake'
import { forceBuyerConsent } from '@/hooks/forceBuyerConsent'

const DAYS = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
] as const

export const BuyerIntakeFormSubmissions: CollectionConfig = {
  slug: 'buyer-intake-form-submissions',
  versions: {
    maxPerDoc: 50,
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['fullName', 'email', 'phone', 'submissionStatus', 'createdAt', 'viewDetails'],
    components: {
      views: {
        edit: {
          summary: {
            path: '/summary',
            Component: '/components/payload/BuyerIntakeDetailView',
            tab: {
              label: 'Summary',
              order: 100,
              href: '/summary',
            },
          },
        },
      },
    },
  },
  access: {
    read: isStaff,
    create: ({ req }) => Boolean(req.user),
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  hooks: {
    beforeChange: [
      forceBuyerConsent,
      ({ data }) => {
        console.log('[BIFS_BEFORE_CHANGE]', { operation: data?.id ? 'update' : 'create' })
        if (data?.area === 'all') {
          data.areaExpanded = "St. John's, Mount Pearl, Paradise, CBS"
        }
      },
      autoMarkTodoDone,
    ],
    afterChange: [
      async ({ doc, req, operation }) => {
        console.log('[BIFS_AFTER_CHANGE_START]', {
          operation,
          docId: doc.id,
          clientRaw: JSON.stringify(doc.client),
        })
        if (operation !== 'create') {
          console.log('[BIFS_AFTER_CHANGE] skipping, not create')
          return
        }

        try {
          const clientId =
            typeof doc.client === 'object' && doc.client
              ? doc.client.id
              : (doc.client as number | null)
          console.log('[BIFS_AFTER_CHANGE] clientId:', clientId, 'type:', typeof clientId)

          if (!clientId) {
            console.log('[BIFS_AFTER_CHANGE] no clientId found, skipping client update')
            return
          }

          const client = await req.payload.findByID({
            collection: 'clients',
            id: clientId,
            overrideAccess: true,
          })
          console.log(
            '[BIFS_AFTER_CHANGE] found client:',
            client?.id,
            'leadStatus:',
            client?.leadStatus,
          )

          if (client && (client.leadStatus === 'new' || client.leadStatus === 'archived')) {
            await req.payload.update({
              collection: 'clients',
              id: clientId,
              data: { leadStatus: 'bif_submitted', todoStatus: 'pending' },
              overrideAccess: true,
              req,
            })
            console.log('[BIFS_AFTER_CHANGE] updated client leadStatus to bif_submitted')
          } else {
            console.log('[BIFS_AFTER_CHANGE] no status update needed, current:', client?.leadStatus)
          }

          console.log('[BIFS_AFTER_CHANGE] dispatching submission emails')
          sendStaffNotification(doc.fullName, doc.email).catch((err) =>
            console.error('[BIFS_SEND_STAFF] error:', err),
          )
          sendWelcomeGuide({
            email: doc.email,
            name: doc.fullName,
            origin: process.env.NEXT_PUBLIC_SITE_URL || '',
            bifId: doc.id,
            clientId,
          }).catch((err) => console.error('[BIFS_SEND_GUIDE] error:', err))

          console.log('[BIFS_AFTER_CHANGE_END] hook complete')
        } catch (err) {
          console.error('[BIFS_AFTER_CHANGE_ERROR]', err)
        }
      },
      async ({ doc, req }) => {
        if (shouldSkipGoogleSheetsSync(req.context)) return
        if (!isGoogleSheetsConfigured()) {
          await req.payload.update({
            collection: 'buyer-intake-form-submissions',
            id: doc.id,
            data: {
              googleSheetsSyncStatus: 'failed',
              googleSheetsSyncError: 'Google Sheets sync is not configured',
            },
            context: { skipGoogleSheetsSync: true },
            overrideAccess: true,
          })
          return
        }
        syncBuyerIntakeById(req.payload, doc.id).catch((error) =>
          console.error('[BIFS_GOOGLE_SHEETS_SYNC]', error),
        )
      },
    ],
  },
  fields: [
    {
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'submissionStatus',
      type: 'select',
      defaultValue: 'submitted',
      options: [
        { label: 'Submitted', value: 'submitted' },
        { label: 'Reviewed', value: 'reviewed' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'followUpSentAt',
      type: 'date',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'followUpCount',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Basic Info',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'fullName',
                  type: 'text',
                  required: true,
                  label: 'Full Legal Name',
                  admin: { width: '33%' },
                },
                {
                  name: 'email',
                  type: 'email',
                  required: true,
                  admin: { width: '33%' },
                },
                {
                  name: 'phone',
                  type: 'text',
                  required: true,
                  admin: { width: '33%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'married',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Yes', value: 'yes' },
                    { label: 'No', value: 'no' },
                  ],
                  label: 'Married',
                  admin: { width: '33%' },
                },
                {
                  name: 'spouseName',
                  type: 'text',
                  label: 'Spouse Name',
                  admin: { width: '33%' },
                },
                {
                  name: 'spouseEmail',
                  type: 'email',
                  label: 'Spouse Email',
                  admin: { width: '33%' },
                },
              ],
            },
          ],
        },
        {
          label: 'Pre-Approval',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'preApproved',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Yes', value: 'yes' },
                    { label: 'No', value: 'no' },
                  ],
                  label: 'Pre-Approved',
                  admin: { width: '33%' },
                },
                {
                  name: 'sfAmt',
                  type: 'number',
                  label: 'Pre-Approval Amount — Single Family ($)',
                  admin: { width: '33%' },
                },
                {
                  name: 'duAmt',
                  type: 'number',
                  label: 'Pre-Approval Amount — 2-Unit ($)',
                  admin: { width: '33%' },
                },
              ],
            },
          ],
        },
        {
          label: 'Preferences',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'propType',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Single family only', value: 'sf' },
                    {
                      label: '2-unit only (separate entry & separate kitchen)',
                      value: 'du',
                    },
                    { label: 'Either single family or 2-unit', value: 'both' },
                  ],
                  label: 'Property Type',
                  admin: { width: '50%' },
                },
                {
                  name: 'area',
                  type: 'select',
                  required: true,
                  options: [
                    { label: "St. John's only", value: 'sj' },
                    { label: 'Mount Pearl only', value: 'mp' },
                    { label: 'Paradise only', value: 'par' },
                    { label: 'CBS only', value: 'cbs' },
                    { label: "Both St. John's and Mount Pearl", value: 'sjmp' },
                    { label: 'All of the above', value: 'all' },
                  ],
                  label: 'Area Preference',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'bedrooms',
                  type: 'number',
                  required: true,
                  min: 1,
                  admin: { width: '50%' },
                },
                {
                  name: 'washrooms',
                  type: 'number',
                  required: true,
                  min: 1,
                  admin: { width: '50%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'oil',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Yes', value: 'yes' },
                    { label: 'No', value: 'no' },
                  ],
                  label: 'Oil Heating OK',
                  admin: { width: '50%' },
                },
                {
                  name: 'down',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Yes', value: 'yes' },
                    { label: 'No', value: 'no' },
                  ],
                  label: 'Less Than 20% Down Payment',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
        {
          label: 'Availability',
          fields: [
            {
              type: 'group',
              name: 'availability',
              label: 'Weekly Availability',
              fields: [
                {
                  type: 'row',
                  fields: DAYS.map((day) => ({
                    name: `availability${day.key.charAt(0).toUpperCase() + day.key.slice(1)}`,
                    type: 'text' as const,
                    label: `${day.label}`,
                    admin: {
                      width: '14%',
                      description: 'e.g. 9:00 AM – 12:00 PM, 1:00 PM – 3:00 PM',
                    },
                  })),
                },
              ],
            },
          ],
        },
        {
          label: 'Details',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'description',
                  type: 'textarea',
                  required: true,
                  label: 'What are you looking for?',
                  admin: { width: '50%' },
                },
                {
                  name: 'special',
                  type: 'textarea',
                  label: 'Special Requests',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
      ],
    },
    createCustomCheckboxField({
      name: 'consent',
      defaultValue: true,
      required: true,
      label: 'Consent to Collect & Use Personal Information',
      admin: {
        readOnly: true,
        style: { display: 'none' },
      },
    }),
    {
      name: 'viewDetails',
      type: 'ui',
      admin: {
        components: {
          Cell: '/components/payload/BuyerIntakeViewButton',
        },
      },
    },
    todoStatusField,
    {
      name: 'areaExpanded',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'googleSheetsSyncStatus',
      enumName: 'bif_gs_sync_status',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Synced', value: 'synced' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'googleSheetsSyncedAt',
      type: 'date',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'googleSheetsSyncAttempts',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'googleSheetsSyncError',
      type: 'textarea',
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
