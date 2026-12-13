import type { Metadata } from 'next'

import ForgotPasswordPanel from '@/components/frontend/section/ForgotPassword/ForgotPasswordPanel'

export const metadata: Metadata = {
  title: 'Forgot Password',
  description: 'Reset your Tanvir Rifat Realtor client account password.',
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordPanel />
}
