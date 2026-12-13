'use client'

import { Link } from '@payloadcms/ui'
import type { DefaultCellComponentProps } from 'payload'
import type { MouseEvent } from 'react'

export default function BuyerIntakeViewButton({ rowData }: DefaultCellComponentProps) {
  const id = rowData?.id

  if (!id) return <span />

  return (
    <span>
      <Link
        className="buyer-intake-view-link"
        href={`/admin/collections/buyer-intake-form-submissions/${id}/summary`}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          e.stopPropagation()
        }}
      >
        View details
      </Link>
    </span>
  )
}
