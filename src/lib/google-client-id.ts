export function getGoogleClientId() {
  const authClientId = process.env.AUTH_GOOGLE_ID?.trim() || undefined
  const publicClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || undefined

  if (authClientId && publicClientId && authClientId !== publicClientId) {
    throw new Error('AUTH_GOOGLE_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID must match')
  }

  return authClientId || publicClientId
}
