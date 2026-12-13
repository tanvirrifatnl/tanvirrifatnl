import { createBifFollowUpClickURL } from '@/utils/bifFollowUpClickToken'
import {
  buildHtml,
  assertResendAccepted,
  FROM,
  CALENDLY_URL,
  getSiteURL,
  getLogoBuffer,
  getResend,
} from './shared'

export const FOLLOW_UP_CTA_LABELS = [
  'Complete Buyer Intake Form',
  'Book a Meeting',
  'Schedule a Showing',
] as const

export const STAGES = [
  // Stage 0 — new: no BIFS submitted yet
  [
    {
      subject: 'Complete your buyer intake form',
      body: (name: string) =>
        `Hi ${name},

Thanks for signing up with Tanvir Rifat Realtor! To help us find the perfect property for you, please take a few minutes to fill out our buyer intake form.

This will help us understand your preferences, budget, and timeline.

Fill out the form here: ${getSiteURL()}/buyer-intake-form

Best regards,
Shahriar Jobayer`,
    },
    {
      subject: 'Still thinking about buying?',
      body: (name: string) =>
        `Hi ${name},

Just a friendly reminder to complete your buyer intake form so we can start helping you find your dream home.

Fill out the form here: ${getSiteURL()}/buyer-intake-form

Best regards,
Shahriar Jobayer`,
    },
    {
      subject: "Don't miss out on your dream home",
      body: (name: string) =>
        `Hi ${name},

This is our final reminder to complete your buyer intake form. Once submitted, we'll be ready to help you every step of the way.

Fill out the form here: ${getSiteURL()}/buyer-intake-form

Best regards,
Shahriar Jobayer`,
    },
  ],
  // Stage 1 — bif_submitted: has BIFS, not contacted yet
  [
    {
      subject: 'We received your buyer intake form',
      body: (name: string, link?: string) =>
        `Hi ${name},

We've received your buyer intake form and are excited to help you find your perfect property.

Click the link below to let us know you're interested and we'll give you a call:
${link}

Or simply reply to this email to start the conversation.

Best regards,
Shahriar Jobayer`,
    },
    {
      subject: 'Ready to take the next step?',
      body: (name: string, link?: string) =>
        `Hi ${name},

Just checking in — we'd love to connect and discuss your property preferences.

Click here to let us know you're interested:
${link}

Or reply to this email.

Best regards,
Shahriar Jobayer`,
    },
    {
      subject: 'Still interested in buying?',
      body: (name: string, link?: string) =>
        `Hi ${name},

This is our final follow-up. If you're still interested, we'd love to hear from you.

Click here to let us know:
${link}

Otherwise, we'll keep your information on file for future reference.

Best regards,
Shahriar Jobayer`,
    },
  ],
  // Stage 2 — contacted: connected but no showing yet
  [
    {
      subject: 'Ready to view some properties?',
      body: (name: string) =>
        `Hi ${name},

Great to have connected with you! Would you like to schedule a showing to view some properties that match your preferences?

Book a showing here: ${getSiteURL()}/schedule-showing

Best regards,
Shahriar Jobayer`,
    },
    {
      subject: 'Properties are selling fast',
      body: (name: string) =>
        `Hi ${name},

Just a reminder that we have some great properties that match what you're looking for. Don't miss out — schedule a showing today.

Book a showing here: ${getSiteURL()}/schedule-showing

Best regards,
Shahriar Jobayer`,
    },
  ],
]

export async function sendFollowUpEmail(
  email: string,
  name: string,
  stage: number,
  emailIndex: number,
  context?: {
    bifId: number
    clientId: number
  },
): Promise<boolean> {
  if (stage < 0 || stage >= STAGES.length) {
    console.error(`Invalid follow-up stage: ${stage}`)
    return false
  }

  const emails = STAGES[stage]
  if (emailIndex < 0 || emailIndex >= emails.length) {
    console.error(`Invalid email index ${emailIndex} for stage ${stage}`)
    return false
  }

  try {
    const [logoBuffer, resend] = await Promise.all([getLogoBuffer(), getResend()])
    const { subject, body } = emails[emailIndex]
    const ctaHref =
      stage === 0
        ? `${getSiteURL()}/buyer-intake-form`
        : stage === 1 && context
          ? createBifFollowUpClickURL({
              siteURL: getSiteURL(),
              bifId: context.bifId,
              clientId: context.clientId,
              email,
              emailIndex,
            })
          : stage === 1
            ? CALENDLY_URL
            : `${getSiteURL()}/schedule-showing`
    const text = body(name, ctaHref)
    const res = await resend.emails.send({
      from: FROM,
      to: email,
      subject,
      text,
      html: buildHtml(text, {
        href: ctaHref,
        label: FOLLOW_UP_CTA_LABELS[stage],
      }),
      attachments: [
        {
          filename: 'logo.png',
          content: logoBuffer.toString('base64'),
          contentId: 'logo',
        },
      ],
    })
    assertResendAccepted(res, `Follow-up email to ${email}`)
    console.log(`Follow-up email sent to ${email} (stage ${stage}, email ${emailIndex})`)
    return true
  } catch (err) {
    console.error(`Failed to send follow-up email to ${email}:`, err)
    return false
  }
}
