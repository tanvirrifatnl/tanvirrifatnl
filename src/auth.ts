import NextAuth from 'next-auth'
import type { Account, Profile, User as AuthUser } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import { randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import { getPayload } from 'payload'

import config from '@payload-config'
import type { Client, ClientAvatar } from '@/payload-types'
import { getGoogleClientId } from '@/lib/google-client-id'
import { isGoogleEmailTrusted } from '@/lib/google-email-trust'
import { verifyGoogleOneTapCredential } from '@/lib/google-one-tap'

type GoogleProfile = Profile & {
  hd?: string | null
}

type OAuthProvider = {
  id?: string | null
  provider?: string
  providerAccountId?: string
  emailVerified?: boolean | null
  linkedAt?: string | null
}

type OAuthClientInput = {
  account: Account
  profile?: GoogleProfile
  user: AuthUser
}

type OAuthClientResult = {
  avatarURL?: string | null
  clientId: number
}

type PendingClientResult = {
  avatarURL?: string | null
  clientId: number
  expiresAt: number
}

type PayloadFile = {
  data: Buffer
  mimetype: string
  name: string
  size: number
}

const REQUIRED_PRODUCTION_ENV = [
  'AUTH_SECRET',
  'AUTH_URL',
  'AUTH_GOOGLE_ID',
  'AUTH_GOOGLE_SECRET',
]

// Module-level cache: passes client resolution results from signIn → jwt callback.
// NextAuth v5 creates separate user objects for each callback, so we can't attach data to user.
// Key format: `${provider}:${providerAccountId}`
const _pendingClientResults = new Map<string, PendingClientResult>()

const AVATAR_FETCH_TIMEOUT_MS = 5000
const AVATAR_MAX_BYTES = 2 * 1024 * 1024
const PENDING_CLIENT_RESULT_TTL_MS = 2 * 60 * 1000
const AVATAR_MIME_EXTENSIONS: Record<string, string> = {
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function assertProductionAuthEnv() {
  getGoogleClientId()

  if (process.env.NODE_ENV !== 'production') return

  const missing = REQUIRED_PRODUCTION_ENV.filter((key) => !process.env[key])
  if (missing.length > 0) {
    throw new Error(`Missing required production auth env vars: ${missing.join(', ')}`)
  }
}

function normalizeEmail(email: string | null | undefined) {
  return email?.trim().toLowerCase() || null
}

function cleanName(name: string | null | undefined, fallback: string) {
  const normalized = name?.trim()
  return normalized ? normalized.slice(0, 160) : fallback
}

function cleanHttpsUrl(url: string | null | undefined) {
  if (!url) return undefined

  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return undefined
    if (!isPublicHostname(parsed.hostname)) return undefined

    return parsed.toString()
  } catch {
    return undefined
  }
}

function isPrivateIPv4(hostname: string) {
  const parts = hostname.split('.').map((part) => Number(part))
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return true
  }

  const [a, b] = parts
  return (
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  )
}

function isPrivateIPv6(hostname: string) {
  const normalized = hostname.toLowerCase()
  return (
    normalized === '::1' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80:')
  )
}

function isPublicHostname(hostname: string) {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    normalized === 'localhost' ||
    normalized.endsWith('.localhost') ||
    normalized.endsWith('.local')
  ) {
    return false
  }

  const ipVersion = isIP(normalized)
  if (ipVersion === 4) return !isPrivateIPv4(normalized)
  if (ipVersion === 6) return !isPrivateIPv6(normalized)

  return true
}

function generateUnusablePassword() {
  return randomBytes(32).toString('base64url')
}

function setPendingClientResult(key: string, result: OAuthClientResult) {
  const now = Date.now()

  for (const [pendingKey, pendingResult] of _pendingClientResults.entries()) {
    if (pendingResult.expiresAt <= now) {
      _pendingClientResults.delete(pendingKey)
    }
  }

  _pendingClientResults.set(key, {
    ...result,
    expiresAt: now + PENDING_CLIENT_RESULT_TTL_MS,
  })
}

function takePendingClientResult(key: string) {
  const pending = _pendingClientResults.get(key)
  if (!pending) return null

  _pendingClientResults.delete(key)
  if (pending.expiresAt <= Date.now()) return null

  return pending
}

function isEmailVerified(provider: string, profile?: GoogleProfile) {
  return provider === 'google' && profile?.email_verified === true
}

function canCreateClientWithProviderEmail(provider: string, profile?: GoogleProfile) {
  return provider === 'google' && isGoogleEmailTrusted(profile)
}

function canLinkExistingClientByEmail(provider: string, profile?: GoogleProfile) {
  return provider === 'google' && isGoogleEmailTrusted(profile)
}

function providerIsLinked(client: Client, provider: string, providerAccountId: string) {
  return Boolean(
    client.authProviders?.some(
      (item) => item.provider === provider && item.providerAccountId === providerAccountId,
    ),
  )
}

function getRelationshipID(value: unknown) {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'number') {
    return value.id
  }

  return null
}

function getAvatarURLFromDoc(doc: ClientAvatar | null | undefined) {
  return typeof doc?.url === 'string' ? doc.url : undefined
}

function buildAvatarFilename(provider: string, providerAccountId: string, mimetype: string) {
  const safeProvider = provider.replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'oauth'
  const safeAccount = providerAccountId.replace(/[^a-z0-9_-]/gi, '').slice(0, 48) || 'account'
  const extension = AVATAR_MIME_EXTENSIONS[mimetype] ?? 'jpg'

  return `${safeProvider}-${safeAccount}.${extension}`
}

async function fetchSocialAvatarFile({
  provider,
  providerAccountId,
  url,
}: {
  provider: string
  providerAccountId: string
  url?: string
}): Promise<PayloadFile | null> {
  if (!url) return null

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), AVATAR_FETCH_TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
    })

    if (!response.ok || !cleanHttpsUrl(response.url)) return null

    const declaredSize = Number(response.headers.get('content-length') || 0)
    if (declaredSize > AVATAR_MAX_BYTES) return null

    const mimetype = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()
    if (!mimetype || !AVATAR_MIME_EXTENSIONS[mimetype]) return null

    const data = Buffer.from(await response.arrayBuffer())
    if (data.length === 0 || data.length > AVATAR_MAX_BYTES) return null

    return {
      data,
      mimetype,
      name: buildAvatarFilename(provider, providerAccountId, mimetype),
      size: data.length,
    }
  } catch (error) {
    console.warn(
      '[AUTH_AVATAR_FETCH_FAILED]',
      error instanceof Error ? error.message : 'Unknown avatar fetch error',
    )
    return null
  } finally {
    clearTimeout(timeout)
  }
}

async function findClientByProviderAccount(
  payload: Awaited<ReturnType<typeof getPayload>>,
  provider: string,
  providerAccountId: string,
) {
  const result = await payload.find({
    collection: 'clients',
    where: {
      and: [
        { 'authProviders.provider': { equals: provider } },
        { 'authProviders.providerAccountId': { equals: providerAccountId } },
      ],
    },
    depth: 0,
    limit: 10,
    overrideAccess: true,
  })

  const matches = result.docs.filter((client) =>
    providerIsLinked(client, provider, providerAccountId),
  )

  if (matches.length > 1) {
    throw new Error(`OAuth account ${provider}:${providerAccountId} is linked to multiple clients`)
  }

  return matches[0] ?? null
}

async function findClientByEmail(payload: Awaited<ReturnType<typeof getPayload>>, email: string) {
  const result = await payload.find({
    collection: 'clients',
    where: { email: { equals: email } },
    depth: 0,
    limit: 2,
    overrideAccess: true,
  })

  if (result.docs.length > 1) {
    throw new Error(`Multiple clients found for email ${email}`)
  }

  return result.docs[0] ?? null
}

async function getClientAvatarURL(
  payload: Awaited<ReturnType<typeof getPayload>>,
  avatarID: number | null,
) {
  if (!avatarID) return undefined

  try {
    const avatar = await payload.findByID({
      collection: 'client-avatars',
      id: avatarID,
      depth: 0,
      overrideAccess: true,
    })

    return getAvatarURLFromDoc(avatar)
  } catch {
    return undefined
  }
}

// Fire-and-forget avatar creation. Never blocks the OAuth response.
// The avatar is fetched/created asynchronously; failures are logged but ignored.
async function ensureAvatarAsync({
  avatarURL,
  clientId,
  email,
  name,
  payload,
  provider,
  providerAccountId,
}: {
  avatarURL?: string
  clientId: number
  email: string
  name: string
  payload: Awaited<ReturnType<typeof getPayload>>
  provider: string
  providerAccountId: string
}) {
  try {
    const existingAvatarID = getRelationshipID(
      (
        await payload.findByID({
          collection: 'clients',
          id: clientId,
          depth: 1,
          overrideAccess: true,
        })
      ).avatar,
    )
    if (existingAvatarID) return

    const file = await fetchSocialAvatarFile({ provider, providerAccountId, url: avatarURL })
    if (!file) return

    const avatar = await payload.create({
      collection: 'client-avatars',
      data: {
        alt: `${name || email} profile photo`,
        client: clientId,
        sourceProvider: provider,
        sourceProviderAccountId: providerAccountId,
        sourceURL: avatarURL,
      },
      file,
      overrideAccess: true,
    })

    if (avatar?.id) {
      await payload.update({
        collection: 'clients',
        id: clientId,
        data: { avatar: avatar.id },
        overrideAccess: true,
      })
    }
  } catch (error) {
    console.warn(
      '[AUTH_AVATAR_ASYNC_FAILED]',
      error instanceof Error ? error.message : 'Unknown avatar error',
    )
  }
}

async function assertEmailDoesNotBelongToAnotherClient({
  clientId,
  email,
  payload,
}: {
  clientId: number
  email: string
  payload: Awaited<ReturnType<typeof getPayload>>
}) {
  const owner = await findClientByEmail(payload, email)
  if (owner && owner.id !== clientId) {
    throw new Error(`OAuth email ${email} belongs to another client`)
  }
}

async function resolveClientFromOAuth({
  account,
  profile,
  user,
}: OAuthClientInput): Promise<OAuthClientResult> {
  const email = normalizeEmail(user.email ?? profile?.email)
  if (!email || !account.provider || !account.providerAccountId) {
    throw new Error('OAuth provider did not return a usable account id and email')
  }

  const payload = await getPayload({ config })
  const provider = account.provider
  const providerAccountId = account.providerAccountId
  const emailVerified = isEmailVerified(provider, profile)
  const existingByProvider = await findClientByProviderAccount(payload, provider, providerAccountId)
  const name = cleanName(user.name, email)
  const avatarURL = cleanHttpsUrl(user.image)
  const linkedProvider = {
    provider,
    providerAccountId,
    emailVerified,
    linkedAt: new Date().toISOString(),
  }

  if (existingByProvider) {
    const authProviders = Array.isArray(existingByProvider.authProviders)
      ? (existingByProvider.authProviders as OAuthProvider[])
      : []
    const updatedProviders = authProviders.map((item) =>
      item.provider === provider && item.providerAccountId === providerAccountId
        ? { ...item, emailVerified: item.emailVerified || emailVerified }
        : item,
    )

    const shouldUpdateEmail =
      canLinkExistingClientByEmail(provider, profile) && existingByProvider.email !== email
    if (shouldUpdateEmail) {
      await assertEmailDoesNotBelongToAnotherClient({
        clientId: existingByProvider.id,
        email,
        payload,
      })
    }

    await payload.update({
      collection: 'clients',
      id: existingByProvider.id,
      data: {
        authProviders: updatedProviders,
        email: shouldUpdateEmail ? email : existingByProvider.email,
        name: name || existingByProvider.name || email,
      },
      overrideAccess: true,
    })

    ensureAvatarAsync({
      avatarURL,
      clientId: existingByProvider.id,
      email,
      name,
      payload,
      provider,
      providerAccountId,
    })

    return {
      clientId: existingByProvider.id,
    }
  }

  const existingByEmail = await findClientByEmail(payload, email)
  if (existingByEmail) {
    if (!canLinkExistingClientByEmail(provider, profile)) {
      throw new Error(
        `Refusing to link ${provider} account to existing client without verified email`,
      )
    }

    const authProviders = Array.isArray(existingByEmail.authProviders)
      ? (existingByEmail.authProviders as OAuthProvider[])
      : []

    await payload.update({
      collection: 'clients',
      id: existingByEmail.id,
      data: {
        name: name || existingByEmail.name || email,
        authProviders: [...authProviders, linkedProvider],
      },
      overrideAccess: true,
    })

    ensureAvatarAsync({
      avatarURL,
      clientId: existingByEmail.id,
      email,
      name,
      payload,
      provider,
      providerAccountId,
    })

    return {
      clientId: existingByEmail.id,
    }
  }

  if (!canCreateClientWithProviderEmail(provider, profile)) {
    throw new Error(`Refusing to create client from ${provider} without a trusted email`)
  }

  try {
    const created = await payload.create({
      collection: 'clients',
      data: {
        email,
        name,
        password: generateUnusablePassword(),
        authProviders: [linkedProvider],
      },
      overrideAccess: true,
    })

    ensureAvatarAsync({
      avatarURL,
      clientId: created.id,
      email,
      name,
      payload,
      provider,
      providerAccountId,
    })

    return {
      clientId: created.id,
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('duplicate')) {
      throw new Error(
        'Client account already exists. Please sign in with a verified linked provider.',
      )
    }

    throw error
  }
}

assertProductionAuthEnv()

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === 'string' ? credentials.email.trim().toLowerCase() : ''
        const password = typeof credentials?.password === 'string' ? credentials.password : ''

        if (!email || !password) return null

        const payload = await getPayload({ config })

        try {
          const result = await payload.login({
            collection: 'clients',
            data: { email, password },
          })

          if (result?.user?.id) {
            return {
              id: String(result.user.id),
              email: result.user.email,
              name: (result.user as Client).name || result.user.email,
              clientId: result.user.id,
            }
          }
        } catch (error) {
          console.error('[AUTH_CREDENTIALS_LOGIN_ERROR]', error instanceof Error ? error.message : error)
          return null
        }

        return null
      },
    }),
    Credentials({
      id: 'google-one-tap',
      name: 'google-one-tap',
      credentials: {
        credential: {},
      },
      async authorize(credentials) {
        const credential = typeof credentials?.credential === 'string' ? credentials.credential : ''
        if (!credential) return null

        let stage: 'verify-google-credential' | 'resolve-client' = 'verify-google-credential'
        try {
          const googlePayload = await verifyGoogleOneTapCredential(
            credential,
            getGoogleClientId(),
          )
          const email = normalizeEmail(googlePayload.email)
          if (!email || !googlePayload.sub) return null

          const user: AuthUser = {
            id: googlePayload.sub,
            email,
            image: googlePayload.picture,
            name: cleanName(googlePayload.name, email),
          }
          const account: Account = {
            provider: 'google',
            providerAccountId: googlePayload.sub,
            type: 'oauth',
          }
          const profile: GoogleProfile = {
            email,
            email_verified: googlePayload.email_verified,
            hd: googlePayload.hd,
            name: googlePayload.name,
            picture: googlePayload.picture,
            sub: googlePayload.sub,
          }

          stage = 'resolve-client'
          const client = await resolveClientFromOAuth({
            account,
            profile,
            user,
          })

          return {
            ...user,
            clientId: client.clientId,
          }
        } catch (error) {
          console.error('[AUTH_GOOGLE_ONE_TAP_ERROR]', {
            errorName: error instanceof Error ? error.name : 'UnknownError',
            stage,
          })
          return null
        }
      },
    }),
    Google,
  ],
  secret: process.env.AUTH_SECRET,
  pages: {
    error: '/login',
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
  },
  trustHost: true,
  debug: false,
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.type === 'credentials') {
        return true
      }

      if (!account?.provider || !account.providerAccountId) {
        return false
      }

      try {
        const client = await resolveClientFromOAuth({ account, profile, user })
        setPendingClientResult(`${account.provider}:${account.providerAccountId}`, client)
        return true
      } catch (error) {
        console.error('[AUTH_SIGN_IN_DENIED]', {
          errorName: error instanceof Error ? error.name : 'UnknownError',
          provider: account.provider,
        })
        return false
      }
    },
    async redirect({ baseUrl, url }) {
      if (url.startsWith('/')) return `${baseUrl}${url}`

      try {
        const target = new URL(url)
        if (target.origin === new URL(baseUrl).origin) return target.toString()
      } catch {
        return baseUrl
      }

      return baseUrl
    },
    async jwt({ account, profile, token, user }) {
      if (account?.type === 'credentials' && user) {
        token.clientId = user.clientId
      } else if (account?.provider && account.providerAccountId && user) {
        const key = `${account.provider}:${account.providerAccountId}`
        const pending = takePendingClientResult(key)

        if (pending) {
          token.clientId = pending.clientId
        } else {
          try {
            const client = await resolveClientFromOAuth({ account, profile, user })
            token.clientId = client.clientId
          } catch (error) {
            console.error('[AUTH_JWT_FAILED]', {
              errorName: error instanceof Error ? error.name : 'UnknownError',
              provider: account.provider,
            })
          }
        }
      }

      return token
    },
    async session({ session, token }) {
      session.user.clientId = typeof token.clientId === 'number' ? token.clientId : undefined

      return session
    },
  },
})
