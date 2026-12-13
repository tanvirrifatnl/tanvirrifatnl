export function isStaffUser(user: unknown) {
  return Boolean(
    user &&
      typeof user === 'object' &&
      'role' in user &&
      ['superuser', 'admin', 'editor'].includes(String(user.role)),
  )
}
