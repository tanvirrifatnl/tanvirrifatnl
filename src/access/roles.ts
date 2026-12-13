import type { Access } from 'payload'

export type Role = 'superuser' | 'admin' | 'editor'

type UserWithRole = { role: Role }

function userHasRole(req: { user?: unknown }, ...roles: Role[]): boolean {
  if (!req.user || typeof req.user !== 'object') return false
  const role = (req.user as UserWithRole).role
  return typeof role === 'string' && roles.includes(role as Role)
}

export const isSuperuser: Access = ({ req }) => userHasRole(req, 'superuser')

export const isAdmin: Access = ({ req }) => userHasRole(req, 'admin')

export const isStaff: Access = ({ req }) =>
  userHasRole(req, 'superuser', 'admin', 'editor')

export const isAdminOrSuperuser: Access = ({ req }) =>
  userHasRole(req, 'superuser', 'admin')
