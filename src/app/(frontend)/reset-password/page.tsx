import type { Metadata } from 'next'

import ResetPasswordPanel from '@/components/frontend/section/ResetPassword/ResetPasswordPanel'

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Choose a new password for your Tanvir Rifat Realtor client account.',
}

type Props = {
  searchParams: Promise<{
    token?: string | string[]
  }>
}

export default async function ResetPasswordPage({ searchParams }: Props) {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : ''

  return <ResetPasswordPanel token={token} />
}
