import type { Access, CollectionConfig } from 'payload'
import { isStaff, isAdminOrSuperuser } from '@/access/roles'
import { todoStatusField } from '@/fields/todoStatus'

const getRelationshipID = (value: unknown): number | string | null => {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = value.id
    if (typeof id === 'number' || typeof id === 'string') return id
  }
  return null
}

const hasSubmittedBIFS: Access = async ({ data, req }) => {
  if (await isStaff({ req })) return true

  if (!req.user || 'role' in req.user) return false

  const requestedClientId = getRelationshipID(data?.client)
  if (requestedClientId && String(requestedClientId) !== String(req.user.id)) return false

  const result = await req.payload.count({
    collection: 'buyer-intake-form-submissions',
    where: {
      and: [{ client: { equals: req.user.id } }, { submissionStatus: { equals: 'submitted' } }],
    },
  })

  return result.totalDocs > 0
}

export const ShowingAppointments: CollectionConfig = {
  slug: 'showing-appointments',
  versions: {
    maxPerDoc: 25,
  },
  admin: {
    useAsTitle: 'visitorName',
    defaultColumns: ['visitorName', 'property', 'requestedDateTime', 'status'],
  },
  access: {
    read: isStaff,
    create: hasSubmittedBIFS,
    update: isStaff,
    delete: isAdminOrSuperuser,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, originalDoc, req }) => {
        if (operation === 'create' && req.user && !('role' in req.user)) {
          data.client = req.user.id
          data.status = 'requested'
        }

        if (
          operation === 'update' &&
          data.status === 'confirmed' &&
          originalDoc?.status !== 'confirmed'
        ) {
          data.todoStatus = 'pending'
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        if (operation !== 'create' && operation !== 'update') return
        if (operation === 'update' && previousDoc?.status === 'confirmed') return

        if (doc.status === 'confirmed' && doc.client) {
          const clientId = getRelationshipID(doc.client)
          if (!clientId) return

          const client = await req.payload.findByID({
            collection: 'clients',
            id: clientId,
            depth: 0,
            overrideAccess: true,
            req,
          })

          if (client.leadStatus === 'contacted' || client.leadStatus === 'bif_submitted') {
            await req.payload.update({
              collection: 'clients',
              id: clientId,
              data: { leadStatus: 'nurturing' },
              overrideAccess: true,
              req,
            })
          }
        }
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'visitorName',
          type: 'text',
          required: true,
          admin: { width: '33%' },
        },
        {
          name: 'visitorEmail',
          type: 'email',
          required: true,
          admin: { width: '33%' },
        },
        {
          name: 'visitorPhone',
          type: 'text',
          admin: { width: '33%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'requestedDateTime',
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
          name: 'property',
          type: 'relationship',
          relationTo: 'properties',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'client',
          type: 'relationship',
          relationTo: 'clients',
          admin: { width: '50%' },
        },
        {
          name: 'status',
          type: 'select',
          defaultValue: 'requested',
          options: [
            { label: 'Requested', value: 'requested' },
            { label: 'Confirmed', value: 'confirmed' },
            { label: 'Cancelled', value: 'cancelled' },
            { label: 'Completed', value: 'completed' },
          ],
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'realtorNotes',
      type: 'textarea',
    },
    todoStatusField,
  ],
}
