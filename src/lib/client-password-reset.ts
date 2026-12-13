import { buildHtml, getSiteURL } from '@/emails/shared'

const resetPasswordPath = '/reset-password'

export function buildClientResetPasswordURL(token: string) {
  const url = new URL(resetPasswordPath, getSiteURL())
  url.searchParams.set('token', token)
  return url.toString()
}

export function buildClientResetPasswordText(token: string) {
  const resetURL = buildClientResetPasswordURL(token)

  return `Hi,

We received a request to reset your Tanvir Rifat Realtor account password.

Reset your password here: ${resetURL}

This link expires in 1 hour. If you did not request a password reset, you can ignore this email.

Best regards,
Shahriar Jobayer`
}

export function buildClientResetPasswordHTML(token: string) {
  const resetURL = buildClientResetPasswordURL(token)
  return buildHtml(buildClientResetPasswordText(token), {
    href: resetURL,
    label: 'Reset Password',
  })
}

export function getClientResetPasswordSubject() {
  return 'Reset your Tanvir Rifat Realtor password'
}
