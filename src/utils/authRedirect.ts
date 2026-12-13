export const AUTH_REDIRECT_PARAM = 'redirectTo'
export const DEFAULT_AUTH_REDIRECT = '/profile'

const MAX_REDIRECT_LENGTH = 2048
const BLOCKED_REDIRECT_PREFIXES = ['/admin', '/api', '/login', '/_next']

function isBlockedPath(pathname: string) {
  return BLOCKED_REDIRECT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

export function normalizeAuthRedirect(
  value: string | string[] | null | undefined,
  fallback = DEFAULT_AUTH_REDIRECT,
) {
  const candidate = Array.isArray(value) ? value[0] : value
  if (typeof candidate !== 'string') return fallback

  const trimmed = candidate.trim()
  if (!trimmed || trimmed.length > MAX_REDIRECT_LENGTH) return fallback
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback
  }

  try {
    const parsed = new URL(trimmed, 'https://tanvirrifatnl.local')
    if (parsed.origin !== 'https://tanvirrifatnl.local') return fallback
    if (isBlockedPath(parsed.pathname)) return fallback

    return `${parsed.pathname}${parsed.search}` || fallback
  } catch {
    return fallback
  }
}

export function getLoginPathWithRedirect(redirectTo: string | null | undefined) {
  const safeRedirect = normalizeAuthRedirect(redirectTo)
  const params = new URLSearchParams({ [AUTH_REDIRECT_PARAM]: safeRedirect })

  return `/login?${params.toString()}`
}

export function getAuthSuccessRedirect(
  pathname: string,
  search: string,
  redirectTo?: string | null,
) {
  if (redirectTo) return normalizeAuthRedirect(redirectTo)

  if (pathname === '/login' || pathname === '/register') {
    const params = new URLSearchParams(search)
    return normalizeAuthRedirect(params.get(AUTH_REDIRECT_PARAM) ?? params.get('callbackUrl'))
  }

  return `${pathname}${search}` || DEFAULT_AUTH_REDIRECT
}
