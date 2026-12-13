import type { FieldHook } from 'payload'
import type { User } from '@/payload-types'

export const protectRoles: FieldHook<User> = ({ req, data }) => {
  if (!req.user) return data?.role ?? 'editor'

  const isSuperuser = 'role' in req.user && req.user.role === 'superuser'
  const isAdmin = 'role' in req.user && req.user.role === 'admin'

  if (isSuperuser) return data?.role ?? 'editor'
  if (isAdmin) {
    if (!data?.role) return 'editor'
    if (data.role === 'superuser') return 'admin'
    return data.role
  }

  return 'editor'
}
