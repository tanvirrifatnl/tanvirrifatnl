import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { auth } from '@/auth'
import BuyerIntakeFormPanel from '@/components/frontend/section/BuyerIntakeForm/BuyerIntakeFormPanel'
import { getLoginPathWithRedirect } from '@/utils/authRedirect'
import { getPersonalInfo } from '@/lib/fetch-personal-info'

export const metadata = {
  title: 'Buyer Intake Form',
}

export default async function BuyerIntakeFormPage() {
  const session = await auth()
  const personalInfo = await getPersonalInfo()

  if (!session?.user) {
    redirect(getLoginPathWithRedirect('/buyer-intake-form'))
  }

  const clientId =
    typeof session.user.clientId === 'number' ? session.user.clientId : null

  let initialData = null
  if (clientId) {
    try {
      const payload = await getPayload({ config })
      const { docs } = await payload.find({
        collection: 'buyer-intake-form-submissions',
        where: { client: { equals: clientId } },
        sort: '-createdAt',
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (docs.length > 0) {
        initialData = docs[0]
      }
    } catch (err) {
      console.error('Failed to fetch existing BIFS:', err)
    }
  }

  return (
    <BuyerIntakeFormPanel
      personalInfo={personalInfo}
      initialEmail={session.user.email || ''}
      initialFullName={session.user.name || ''}
      initialData={initialData}
    />
  )
}
