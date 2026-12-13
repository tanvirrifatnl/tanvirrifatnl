import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createBifFollowUpClickURL } from '@/utils/bifFollowUpClickToken'
import {
  buildHtml,
  assertResendAccepted,
  FROM,
  getSiteURL,
  getLogoBuffer,
  getResend,
} from './shared'

export async function sendWelcomeGuide({
  email,
  name,
  origin,
  bifId,
  clientId,
}: {
  email: string
  name: string
  origin: string
  bifId: number
  clientId: number
}) {
  const log = (step: string, data?: Record<string, unknown>) =>
    console.log(`[WELCOME_GUIDE] ${step}:`, JSON.stringify(data))

  log('STARTED', { email, name, origin })

  const pdfPath = path.join(process.cwd(), 'public', 'TANVIR RIFAT REALTOR.pdf')

  let pdfBuffer: Buffer, logoBuffer: Buffer
  try {
    const [pdf, logo] = await Promise.all([readFile(pdfPath), getLogoBuffer()])
    pdfBuffer = pdf
    logoBuffer = logo
  } catch (err) {
    log('FILE_READ_ERROR', { message: (err as Error).message })
    throw new Error(`Failed to read welcome kit files: ${(err as Error).message}`)
  }

  log('FILE_SIZES', { pdf: pdfBuffer.length, logo: logoBuffer.length })

  try {
    const resend = getResend()
    const ctaHref = createBifFollowUpClickURL({
      siteURL: getSiteURL(),
      bifId,
      clientId,
      email,
      emailIndex: -1,
    })
    const text = [
      `Hi ${name},`,
      '',
      'Thank you for submitting your buyer intake form.',
      '',
      'Please find the Tanvir Rifat Realtor Buyer Guide, a walkthrough of the entire buying process in Newfoundland, built specifically for our clients.',
      '',
      `Your next step is to book a discovery meeting with us. Click here to schedule: ${ctaHref}`,
      '',
      'Best regards,',
      'Shahriar Jobayer',
    ].join('\n')
    const res = await resend.emails.send({
      from: FROM,
      replyTo: 'Shahriar Jobayer <shahriar@tanvirrifatnl.ca>',
      to: email,
      subject: 'Welcome to Tanvir Rifat Realtor – Your Next Steps',
      text,
      html: buildHtml(text, {
        href: ctaHref,
        label: 'Book a Meeting',
      }),
      attachments: [
        {
          filename: 'TANVIR RIFAT REALTOR.pdf',
          content: pdfBuffer.toString('base64'),
        },
        {
          filename: 'logo.png',
          content: logoBuffer.toString('base64'),
          contentId: 'logo',
        },
      ],
    })

    assertResendAccepted(res, `Welcome guide email to ${email}`)
    log('SUCCESS', { response: JSON.stringify(res) })
  } catch (err) {
    log('ERROR', { message: (err as Error).message })
    throw new Error(`Welcome guide email error: ${(err as Error).message}`)
  }
}
