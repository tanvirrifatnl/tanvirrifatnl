'use client'

import { Button } from '@payloadcms/ui'
import { useState } from 'react'

export default function BuyerIntakeSheetActions({ id }: { id: number }) {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function resync() {
    setLoading(true)
    setMessage('')
    try {
      const response = await fetch(`/api/admin/google-sheets/buyer-intake/${id}`, { method: 'POST' })
      const body = await response.json()
      setMessage(response.ok ? 'Google Sheet synced.' : body.error || 'Sync failed.')
    } catch {
      setMessage('Sync failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <Button buttonStyle="secondary" disabled={loading} margin={false} onClick={resync} size="small">
        {loading ? 'Syncing…' : 'Resync Google Sheet'}
      </Button>
      {message ? <span role="status" style={{ fontSize: 13 }}>{message}</span> : null}
    </div>
  )
}
