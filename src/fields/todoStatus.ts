import type { Field, CollectionBeforeChangeHook, FieldAccess } from 'payload'

const staffOnlyFieldAccess: FieldAccess = ({ req }) =>
  Boolean(
    req.user && 'role' in req.user && ['superuser', 'admin', 'editor'].includes(req.user.role as string),
  )

export const todoStatusField: Field = {
  name: 'todoStatus',
  type: 'select',
  defaultValue: 'pending',
  options: [
    { label: 'Pending', value: 'pending' },
    { label: 'Done', value: 'done' },
  ],
  admin: { hidden: true },
  access: {
    create: staffOnlyFieldAccess,
    read: staffOnlyFieldAccess,
    update: staffOnlyFieldAccess,
  },
}

export const autoMarkTodoDone: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === 'update' && !req.context.skipAutoMarkTodoDone && !data.todoStatus) {
    return { ...data, todoStatus: 'done' }
  }
  return data
}
