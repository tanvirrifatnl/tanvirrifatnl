/* eslint-disable @next/next/no-img-element */
'use client'

import { useMemo, useState } from 'react'

import { UserProfileIcon } from '@/icons'

import styles from './index.module.css'

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

type Props = {
  alt?: string
  className?: string
  email?: string | null
  imageURL?: string | null
  name?: string | null
  size?: AvatarSize
}

function getInitials(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split('@')[0]?.trim() || ''
  if (!source) return ''

  const parts = source.replace(/[_-]+/g, ' ').split(/\s+/).filter(Boolean)

  if (parts.length === 0) return ''
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getSafeImageURL(imageURL?: string | null) {
  const trimmed = imageURL?.trim()
  if (!trimmed) return undefined

  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:') return parsed.toString()
  } catch {
    return undefined
  }

  return undefined
}

export default function ClientAvatar({
  alt,
  className,
  email,
  imageURL,
  name,
  size = 'md',
}: Props) {
  const safeImageURL = useMemo(() => getSafeImageURL(imageURL), [imageURL])
  const initials = useMemo(() => getInitials(name, email), [email, name])
  const [failedImageURL, setFailedImageURL] = useState<string | null>(null)
  const shouldShowImage = Boolean(safeImageURL && safeImageURL !== failedImageURL)

  return (
    <span
      aria-hidden={alt ? undefined : true}
      aria-label={alt}
      className={[
        styles.avatar,
        styles[size],
        shouldShowImage ? styles.hasImage : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
      role={alt ? 'img' : undefined}
    >
      {shouldShowImage ? (
        <img
          alt=""
          className={styles.image}
          decoding="async"
          loading="lazy"
          onError={() => setFailedImageURL(safeImageURL ?? null)}
          src={safeImageURL}
        />
      ) : null}

      {initials ? (
        <span className={styles.initials}>{initials}</span>
      ) : (
        <UserProfileIcon className={styles.fallbackIcon} aria-hidden="true" />
      )}
    </span>
  )
}
