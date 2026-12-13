'use client'

import { Button } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

import { ChevronIcon } from '@/icons'
import AdvancedExportDialog from './AdvancedExportDialog'

function getCollectionSlugFromPath(pathname: string) {
  const segments = pathname.split('/').filter(Boolean)
  const collectionsIndex = segments.indexOf('collections')

  if (collectionsIndex === -1) return ''

  return segments[collectionsIndex + 1] ? decodeURIComponent(segments[collectionsIndex + 1]) : ''
}

function getTitleActionsTarget(collectionSlug: string) {
  if (typeof document === 'undefined') return null

  return document.querySelector(`.collection-list--${collectionSlug} .list-header__title-actions`)
}

function subscribeToAdminDOM(callback: () => void) {
  if (typeof document === 'undefined') return () => {}

  const observer = new MutationObserver(callback)
  observer.observe(document.body, { childList: true, subtree: true })

  return () => observer.disconnect()
}

export default function CollectionExportButton() {
  const collectionSlug = getCollectionSlugFromPath(usePathname())
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const target = useSyncExternalStore(
    subscribeToAdminDOM,
    () => (collectionSlug ? getTitleActionsTarget(collectionSlug) : null),
    () => null,
  )

  if (!collectionSlug || !target) return null

  return createPortal(
    <>
      {collectionSlug === 'buyer-intake-form-submissions' ? (
        <Button
          buttonStyle="pill"
          disabled={syncing}
          margin={false}
          onClick={async () => {
            if (!window.confirm('Sync all buyer intake records to Google Sheets?')) return
            setSyncing(true)
            try {
              const response = await fetch('/api/admin/google-sheets/buyer-intake/backfill', { method: 'POST' })
              const body = await response.json()
              window.alert(response.ok ? `Synced ${body.synced} of ${body.total} records.` : body.error || 'Sync failed.')
            } catch {
              window.alert('Google Sheets sync failed.')
            } finally {
              setSyncing(false)
            }
          }}
          size="small"
        >
          {syncing ? 'Syncing…' : 'Sync Google Sheet'}
        </Button>
      ) : null}
      <div
        role="group"
        aria-label="Export options"
        style={{
          display: 'inline-flex',
          alignItems: 'stretch',
          overflow: 'hidden',
          borderRadius: 999,
          border: '1px solid var(--theme-elevation-150, #d0d0d0)',
        }}
      >
        <Button
          buttonStyle="pill"
          el="div"
          extraButtonProps={{
            title: `Export ${collectionSlug} to Excel`,
            style: {
              borderRadius: 0,
              borderRight: '1px solid var(--theme-elevation-150, #d0d0d0)',
              cursor: 'pointer',
            },
            onClick: () => {
              window.location.href = `/api/admin/export/${encodeURIComponent(collectionSlug)}`
            },
          }}
          margin={false}
          size="small"
        >
          Export Excel
        </Button>
        <Button
          buttonStyle="pill"
          el="div"
          extraButtonProps={{
            title: 'Advanced export options',
            style: { borderRadius: 0, paddingLeft: 8, paddingRight: 8, cursor: 'pointer' },
            onClick: () => setAdvancedOpen(true),
          }}
          margin={false}
          size="small"
        >
          <ChevronIcon size={12} aria-hidden="true" style={{ display: 'block' }} />
        </Button>
      </div>
      <AdvancedExportDialog
        collectionSlug={collectionSlug}
        open={advancedOpen}
        onOpenChange={setAdvancedOpen}
      />
    </>,
    target,
  )
}
