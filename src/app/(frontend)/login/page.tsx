import type { Metadata } from 'next'
import LoginPanel from '@/components/frontend/section/Login/LoginPanel'
import { AUTH_REDIRECT_PARAM, normalizeAuthRedirect } from '@/utils/authRedirect'

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your Tanvir Rifat Realtor account to save listings, manage your profile, and more.',
}

type Props = {
  searchParams: Promise<{
    callbackUrl?: string | string[]
    [AUTH_REDIRECT_PARAM]?: string | string[]
    registered?: string
  }>
}

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams
  const redirectTo = normalizeAuthRedirect(params[AUTH_REDIRECT_PARAM] ?? params.callbackUrl)
  const justRegistered = params.registered === '1'

  return <LoginPanel redirectTo={redirectTo} justRegistered={justRegistered} />
}
