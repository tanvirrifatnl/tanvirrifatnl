import type { CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'
import { sendContactConfirmationEmail, sendContactReplyNotification } from '@/emails'
import { todoStatusField, autoMarkTodoDone } from '@/fields/todoStatus'

export const ContactSubmissions: CollectionConfig = {
  slug: 'contact-submissions',
  versions: {
    maxPerDoc: 50,
  },
  admin: {
    useAsTitle: 'email',
    // ★ surface contactType + listingKey + spam flag in list view
    defaultColumns: [
      'fullName',
      'email',
      'contactType',
      'listingKey',
      'isSpam',
      'createdAt',
    ],
  },
  access: {
    read: ({ req }) => {
      if (isStaff({ req })) return true
      if (req.user && 'clientId' in req.user) {
        return { client: { equals: req.user.clientId } }
      }
      return false
    },
    create: () => true,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  hooks: {
    beforeChange: [
      ({ data: _data, operation }) => {
        console.log('[CONTACT_BEFORE_CHANGE]', { operation })
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ({ data, originalDoc, req, operation }: any) => {
        if (operation !== 'update') return

        const user = req.user
        if (!user || !('role' in user)) return

        const prevLength = (originalDoc?.messages as any[])?.length ?? 0
        const curMessages = (data?.messages as any[]) ?? []

        if (curMessages.length <= prevLength) return

        const newMessages = curMessages.slice(prevLength)
        for (const msg of newMessages) {
          if (msg.authorType === 'staff' && !msg.authorName) {
            msg.authorName = (user as { name?: string }).name || 'Staff'
          }
        }

        data.messages = curMessages
      },
      autoMarkTodoDone,
    ],
    afterChange: [
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      async ({ doc, previousDoc, req, operation }: any) => {
        console.log('[CONTACT_AFTER_CHANGE_START]', { operation, docId: doc.id })

        if (operation === 'create') {
          try {
            // ★ skip side effects for flagged spam — no email, no client update
            if (doc.isSpam) {
              console.log('[CONTACT_AFTER_CHANGE] spam flagged — skipping emails/lead update')
              return
            }

            let clientId =
              typeof doc.client === 'object' && doc.client
                ? doc.client.id
                : (doc.client as number | null)

            if (!clientId && doc.email) {
              const matched = await req.payload.find({
                collection: 'clients',
                where: { email: { equals: doc.email } },
                depth: 0,
                limit: 1,
                overrideAccess: true,
                req,
              })
              clientId = matched.docs[0]?.id ?? null
            }

            if (clientId) {
              const client = await req.payload.findByID({
                collection: 'clients',
                id: clientId,
                depth: 0,
                overrideAccess: true,
                req,
              })

              if (client && (client.leadStatus === 'new' || client.leadStatus === 'bif_submitted')) {
                await req.payload.update({
                  collection: 'clients',
                  id: clientId,
                  data: { leadStatus: 'contacted', todoStatus: 'pending' },
                  overrideAccess: true,
                  req,
                })
              }
            }

            if (req.context.skipContactConfirmation) {
              console.log('[CONTACT_AFTER_CHANGE] skipping confirmation email by request context')
            } else {
              sendContactConfirmationEmail(doc.email, doc.fullName).catch((err) =>
                console.error('[CONTACT_SEND_CONFIRM_ERROR]', err),
              )
            }

            console.log('[CONTACT_AFTER_CHANGE_END] hook complete')
          } catch (err) {
            console.error('[CONTACT_AFTER_CHANGE_ERROR]', err)
          }
          return
        }

        if (operation === 'update') {
          const prevMessages = (previousDoc?.messages as any[]) ?? []
          const curMessages = (doc?.messages as any[]) ?? []

          if (curMessages.length > prevMessages.length) {
            const newMessages = curMessages.slice(prevMessages.length)
            const staffReply = newMessages.find((m: any) => m.authorType === 'staff')

            if (staffReply) {
              sendContactReplyNotification(doc.email, doc.fullName).catch((err) =>
                console.error('[CONTACT_REPLY_NOTIFICATION_ERROR]', err),
              )
            }
          }
        }

        console.log('[CONTACT_AFTER_CHANGE_END] hook complete')
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'fullName',
          type: 'text',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'email',
          type: 'email',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'phone',
          type: 'text',
          admin: { width: '33%' },
        },
        {
          name: 'client',
          type: 'relationship',
          relationTo: 'clients',
          admin: { width: '33%' },
        },
        {
          name: 'property',
          type: 'relationship',
          relationTo: 'properties',
          admin: { width: '33%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'source',
          type: 'select',
          defaultValue: 'manual',
          index: true,
          options: [
            { label: 'Manual', value: 'manual' },
            { label: 'BIF Follow-Up Click', value: 'bif_follow_up_click' },
            // ★ new option for DDF-originated submissions
            { label: 'DDF Request Information', value: 'ddf_request_information' },
          ],
          admin: { width: '33%' },
        },
        {
          name: 'buyerIntakeFormSubmission',
          type: 'relationship',
          relationTo: 'buyer-intake-form-submissions',
          index: true,
          admin: {
            width: '33%',
            readOnly: true,
          },
        },
        {
          name: 'followUpEmailIndex',
          type: 'number',
          admin: {
            width: '33%',
            readOnly: true,
          },
        },
      ],
    },
    {
      name: 'contactType',
      type: 'select',
      defaultValue: 'general',
      options: [
        { label: 'General', value: 'general' },
        { label: 'Request Information', value: 'request_information' },
        { label: 'BIF Submitted', value: 'bif_submitted' },
      ],
    },
    // ★ DDF identity — first-class, indexed, queryable
    {
      type: 'row',
      fields: [
        {
          name: 'listingKey',
          type: 'text',
          index: true,
          admin: {
            width: '50%',
            description: 'DDF listing key (request_information submissions only).',
          },
        },
        {
          name: 'propertyTitle',
          type: 'text',
          admin: {
            width: '50%',
            description: 'DDF listing title as shown on the site.',
          },
        },
      ],
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
      admin: {
        description: 'Original message from the client.',
      },
    },
    {
      name: 'messages',
      type: 'array',
      admin: {
        description: 'Conversation thread between staff and client.',
      },
      fields: [
        {
          name: 'authorType',
          type: 'select',
          required: true,
          options: [
            { label: 'Client', value: 'client' },
            { label: 'Staff', value: 'staff' },
          ],
        },
        {
          name: 'content',
          type: 'richText',
          required: true,
        },
        {
          name: 'authorName',
          type: 'text',
          admin: {
            readOnly: true,
            description: 'Auto-set from the author profile.',
          },
        },
        {
          name: 'createdAt',
          type: 'date',
          defaultValue: () => new Date().toISOString(),
        },
      ],
    },
    // ★ spam flag — sidebar checkbox, indexed for filtering
    {
      name: 'isSpam',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Suspected bot — filled the hidden honeypot field.',
      },
    },
    todoStatusField,
  ],
}
