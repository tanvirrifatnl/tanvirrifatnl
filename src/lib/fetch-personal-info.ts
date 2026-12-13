import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

export type SocialLink = {
  platform: string
  url: string
  label?: string | null
  id?: string | null
}

export type PersonalInfo = {
  email: string
  phone: string
  address: string
  serviceArea?: string | null
  socialLinks?: SocialLink[] | null
}

const fetchPersonalInfo = unstable_cache(
  async (): Promise<PersonalInfo> => {
    const payload = await getPayload({ config })
    const data = await payload.findGlobal({
      slug: 'personal-information',
      depth: 0,
    })
    return data as unknown as PersonalInfo
  },
  ['personal-information-v1'],
  { revalidate: 3600, tags: ['personal-information'] },
)

export async function getPersonalInfo(): Promise<PersonalInfo | null> {
  try {
    return await fetchPersonalInfo()
  } catch {
    return null
  }
}
