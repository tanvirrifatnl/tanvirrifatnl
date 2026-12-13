type GoogleEmailClaims = {
  email?: string | null
  email_verified?: boolean | null
  hd?: string | null
}

export function isGoogleEmailTrusted(profile?: GoogleEmailClaims) {
  if (profile?.email_verified !== true || !profile.email) return false

  const email = profile.email.trim().toLowerCase()
  const [localPart, emailDomain, extraPart] = email.split('@')
  if (!localPart || !emailDomain || extraPart) return false

  return emailDomain === 'gmail.com' || Boolean(profile.hd?.trim())
}
