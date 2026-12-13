'use client'

import { useState, type FormEvent } from 'react'
import { signOut, useSession } from 'next-auth/react'

import Button from '@/components/frontend/ui/Button'
import Input from '@/components/frontend/ui/Input'
import styles from './index.module.css'

type Props = {
  name: string
  phone: string | null
  onProfileUpdated: (name: string, phone: string | null) => void
}

export default function AccountSettingsSection({ name, phone, onProfileUpdated }: Props) {
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState(name)
  const [editPhone, setEditPhone] = useState(phone ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, phone: editPhone }),
      })

      if (!res.ok) {
        const data = await res.json()
        setError(data.error || 'Failed to update')
        return
      }

      onProfileUpdated(editName.trim(), editPhone.trim() || null)
      setEditing(false)
    } catch {
      setError('Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setEditName(name)
    setEditPhone(phone ?? '')
    setEditing(false)
    setError('')
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.heading}>Account Settings</h3>
        {!editing && (
          <button
            type="button"
            className={styles.editButton}
            onClick={() => setEditing(true)}
          >
            Edit profile
          </button>
        )}
      </div>

      {editing ? (
        <form className={styles.form} onSubmit={handleSave}>
          <Input
            label="Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <Input
            label="Phone"
            type="tel"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            placeholder="(709) 555-0123"
          />

          {error && <p className={styles.error}>{error}</p>}

          <div className={styles.formActions}>
            <Button type="submit" size="sm" isLoading={saving} shadow="none">
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              shadow="none"
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className={styles.details}>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Name</span>
            <span className={styles.detailValue}>{name}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Phone</span>
            <span className={styles.detailValue}>{phone || 'Not set'}</span>
          </div>
        </div>
      )}

      <hr className={styles.divider} />

      <Button
        onClick={() => signOut({ callbackUrl: '/' })}
        variant="outline"
        size="sm"
        shadow="none"
      >
        Sign out
      </Button>
    </div>
  )
}
