import { buildHtml, assertResendAccepted, FROM, getSiteURL, getResend } from './shared'

export async function sendStaffNotification(
  clientName: string,
  clientEmail: string,
): Promise<void> {
  const staffEmail = process.env.STAFF_EMAIL
  if (!staffEmail) return

  try {
    const resend = getResend()
    const ctaHref = `${getSiteURL()}/admin`
    const text = `A new buyer intake form has been submitted by ${clientName} (${clientEmail}).\n\nLog in to review: ${ctaHref}`
    const res = await resend.emails.send({
      from: FROM,
      to: staffEmail,
      subject: `New BIFS submission from ${clientName}`,
      text,
      html: buildHtml(text, {
        href: ctaHref,
        label: 'Review Submission in Admin',
      }),
    })
    assertResendAccepted(res, `Staff notification for ${clientEmail}`)
    console.log(`Staff notification sent for ${clientEmail}`)
  } catch (err) {
    console.error('Failed to send staff notification:', err)
  }
}
