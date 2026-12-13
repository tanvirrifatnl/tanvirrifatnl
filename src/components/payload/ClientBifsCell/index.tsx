'use client'

import { Link } from '@payloadcms/ui'
import type { DefaultCellComponentProps } from 'payload'
import type { MouseEvent } from 'react'
import { useEffect, useState } from 'react'

export default function ClientBifsCell({ rowData }: DefaultCellComponentProps) {
  const clientId = rowData?.id
  const [bifsId, setBifsId] = useState<number | string | null>(null)
  const [loading, setLoading] = useState(Boolean(clientId))

  useEffect(() => {
    if (!clientId) {
      return
    }

    const timeout = window.setTimeout(() => {
      setLoading(true)
      fetch(
        `/api/buyer-intake-form-submissions?depth=0&limit=1&where[client][equals]=${clientId}`,
        { cache: 'no-store' },
      )
        .then((res) => res.json())
        .then((data) => {
          const doc = data?.docs?.[0]
          if (doc?.id) setBifsId(doc.id)
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }, 0)

    return () => window.clearTimeout(timeout)
  }, [clientId])

  if (loading) return <span>...</span>

  if (!bifsId) return <span>Not submitted</span>

  return (
    <span>
      <Link
        className="buyer-intake-view-link"
        href={`/admin/collections/buyer-intake-form-submissions/${bifsId}/summary`}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          e.stopPropagation()
        }}
      >
        View details
      </Link>
    </span>
  )
}
