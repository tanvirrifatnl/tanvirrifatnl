import type { Metadata } from 'next'
import RegisterPanel from '@/components/frontend/section/Register/RegisterPanel'
import { AUTH_REDIRECT_PARAM, normalizeAuthRedirect } from '@/utils/authRedirect'

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Create your Tanvir Rifat Realtor account to save favourite listings and get personalized property alerts.',
}

type Props = {
  searchParams: Promise<{
    [AUTH_REDIRECT_PARAM]?: string | string[]
    callbackUrl?: string | string[]
    ref?: string | string[]
  }>
}

export default async function RegisterPage({ searchParams }: Props) {
  const params = await searchParams
  const redirectTo = normalizeAuthRedirect(params[AUTH_REDIRECT_PARAM] ?? params.callbackUrl)
  const referralCode = typeof params.ref === 'string' ? params.ref.trim().toUpperCase() : ''

  return <RegisterPanel redirectTo={redirectTo} initialReferralCode={referralCode} />
}
