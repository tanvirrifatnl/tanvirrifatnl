import { buildHtml, assertResendAccepted, FROM, getSiteURL, getResend } from './shared'

export async function sendContactReplyNotification(
  email: string,
  name: string,
): Promise<void> {
  try {
    const resend = getResend()
    const ctaHref = `${getSiteURL()}/profile`
    const text = `Hi ${name},

You've received a reply to your inquiry from the Tanvir Rifat Realtor team.

Sign in to your profile to view the reply and continue the conversation:
${ctaHref}

Best regards,
Shahriar Jobayer`

    const res = await resend.emails.send({
      from: FROM,
      to: email,
      subject: 'You have a reply from Tanvir Rifat Realtor',
      text,
      html: buildHtml(text, {
        href: ctaHref,
        label: 'View Reply',
      }),
    })

    assertResendAccepted(res, `Contact reply notification to ${email}`)
    console.log(`Contact reply notification sent to ${email}`)
  } catch (err) {
    console.error('Failed to send contact reply notification:', err)
  }
}
