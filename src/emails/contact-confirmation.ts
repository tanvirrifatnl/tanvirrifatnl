import { buildHtml, assertResendAccepted, FROM, getSiteURL, getLogoBuffer, getResend } from './shared'

export async function sendContactConfirmationEmail(email: string, name: string): Promise<void> {
  try {
    const [logoBuffer, resend] = await Promise.all([getLogoBuffer(), getResend()])
    const ctaHref = getSiteURL()
    const text = `Hi ${name},

Thanks for reaching out! We've received your message and will get back to you shortly.

In the meantime, feel free to browse our listings:
${ctaHref}

Best regards,
Shahriar Jobayer`
    const res = await resend.emails.send({
      from: FROM,
      to: email,
      subject: 'We received your message',
      text,
      html: buildHtml(text, {
        href: ctaHref,
        label: 'Browse Listings',
      }),
      attachments: [
        {
          filename: 'logo.png',
          content: logoBuffer.toString('base64'),
          contentId: 'logo',
        },
      ],
    })
    assertResendAccepted(res, `Contact confirmation email to ${email}`)
    console.log(`Contact confirmation sent to ${email}`)
  } catch (err) {
    console.error('Failed to send contact confirmation:', err)
  }
}
