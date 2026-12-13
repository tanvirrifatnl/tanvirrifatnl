import { OAuth2Client } from 'google-auth-library'

type GoogleOneTapPayload = {
  azp?: string
  email: string
  email_verified: boolean
  hd?: string
  name?: string
  picture?: string
  sub: string
}

const GOOGLE_ID_TOKEN_MAX_LENGTH = 16_384
const googleAuthClient = new OAuth2Client()

export async function verifyGoogleOneTapCredential(
  credential: string,
  expectedAudience: string | undefined,
): Promise<GoogleOneTapPayload> {
  if (
    !credential ||
    credential.length > GOOGLE_ID_TOKEN_MAX_LENGTH ||
    credential.split('.').length !== 3
  ) {
    throw new Error('Invalid Google One Tap credential')
  }

  if (!expectedAudience) throw new Error('Google One Tap client ID is not configured')

  const ticket = await googleAuthClient.verifyIdToken({
    idToken: credential,
    audience: expectedAudience,
  })
  const payload = ticket.getPayload()

  if (!payload?.sub || !payload.email) {
    throw new Error('Google One Tap token is missing account details')
  }

  if (payload.azp && payload.azp !== expectedAudience) {
    throw new Error('Invalid Google One Tap authorized party')
  }

  return {
    email: payload.email,
    email_verified: payload.email_verified === true,
    hd: payload.hd,
    name: payload.name,
    picture: payload.picture,
    sub: payload.sub,
  }
}
