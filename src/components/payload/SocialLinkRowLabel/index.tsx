'use client'

import { useRowLabel } from '@payloadcms/ui'

type SocialLinkRow = {
  label?: string | null
  platform?: string | null
  url?: string | null
}

const platformLabels: Record<string, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  x: 'X (Twitter)',
  youtube: 'YouTube',
}

export default function SocialLinkRowLabel() {
  const { data, rowNumber } = useRowLabel<SocialLinkRow>()

  if (data?.label) return data.label
  if (data?.platform) return platformLabels[data.platform] ?? data.platform
  if (data?.url) return data.url

  return `Social link ${rowNumber ?? ''}`.trim()
}
