'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { MessageIcon, HomeIcon, ChevronIcon } from '@/icons'
import RichTextRenderer from '@/components/frontend/ui/RichTextRenderer'
import styles from './index.module.css'

type PropertyRef = {
  id: number
  title: string
  slug: string
}

type ThreadMessage = {
  id?: string | null
  authorType: 'client' | 'staff'
  content: Record<string, unknown> | null | undefined
  authorName?: string | null
  createdAt?: string | null
}

type ContactDoc = {
  id: number
  fullName: string
  email: string
  message: string
  contactType: string
  property: PropertyRef | number | null
  messages?: ThreadMessage[] | null
  createdAt: string
}

type Props = {
  submissions: ContactDoc[]
}

const typeLabels: Record<string, string> = {
  general: 'General',
  request_information: 'Request Information',
  bif_submitted: 'BIF Submitted',
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatDateTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function resolveProperty(property: PropertyRef | number | null): PropertyRef | null {
  if (!property) return null
  if (typeof property === 'object' && 'slug' in property) return property
  return null
}

function SubmissionCard({
  sub,
  onReply,
}: {
  sub: ContactDoc
  onReply: (submissionId: number, content: string) => Promise<void>
}) {
  const [open, setOpen] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [showReply, setShowReply] = useState(false)

  const prop = resolveProperty(sub.property)
  const hasThread = sub.messages && sub.messages.length > 0
  const totalReplies = hasThread ? sub.messages!.length : 0

  async function handleSubmit() {
    if (!replyText.trim() || sending) return
    setSending(true)
    setError('')
    try {
      await onReply(sub.id, replyText.trim())
      setReplyText('')
      setShowReply(false)
    } catch {
      setError('Failed to send reply.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className={`${styles.item} ${open ? styles.itemOpen : ''}`}>
      {/* Clickable header — always visible */}
      <button
        type="button"
        className={styles.cardHeader}
        onClick={() => setOpen((v) => !v)}
      >
        <div className={styles.cardHeaderLeft}>
          <span className={styles.name}>{sub.fullName}</span>
          <span className={`${styles.badge} ${styles[`badge_${sub.contactType}`] || ''}`}>
            {typeLabels[sub.contactType] || sub.contactType}
          </span>
          {totalReplies > 0 && (
            <span className={styles.replyCount}>{totalReplies}</span>
          )}
        </div>
        <div className={styles.cardHeaderRight}>
          <span className={styles.date}>{formatDate(sub.createdAt)}</span>
          <ChevronIcon className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} size={16} />
        </div>
      </button>

      {/* Collapsible body */}
      {open && (
        <div className={styles.cardBody}>
          <p className={styles.email}>{sub.email}</p>
          {prop ? (
            <a href={`/listing/${prop.slug}`} className={styles.propertyLink}>
              <HomeIcon size={14} />
              {prop.title}
            </a>
          ) : null}
          <p className={styles.message}>{sub.message}</p>

          {/* Conversation thread */}
          {hasThread && (
            <div className={styles.thread}>
              {sub.messages!.map((msg, idx) => {
                const isStaff = msg.authorType === 'staff'
                return (
                  <div
                    key={msg.id ?? idx}
                    className={`${styles.threadMessage} ${isStaff ? styles.staffMessage : styles.clientMessage}`}
                  >
                    <div className={styles.threadHeader}>
                      <span className={styles.threadAuthor}>
                        {isStaff ? (
                          <span className={styles.staffBadge}>Staff</span>
                        ) : null}
                        {msg.authorName || (isStaff ? 'Staff' : 'You')}
                      </span>
                      {msg.createdAt && (
                        <span className={styles.threadTime}>{formatDateTime(msg.createdAt)}</span>
                      )}
                    </div>
                    <div className={styles.threadContent}>
                      <RichTextRenderer data={msg.content} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Reply area */}
          {showReply ? (
            <div className={styles.replyForm}>
              <textarea
                className={styles.replyInput}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply..."
                rows={3}
                disabled={sending}
              />
              {error && <p className={styles.replyError}>{error}</p>}
              <div className={styles.replyActions}>
                <button
                  type="button"
                  className={styles.replySendButton}
                  onClick={handleSubmit}
                  disabled={sending || !replyText.trim()}
                >
                  {sending ? 'Sending...' : 'Send'}
                </button>
                <button
                  type="button"
                  className={styles.replyCancelButton}
                  onClick={() => {
                    setShowReply(false)
                    setReplyText('')
                    setError('')
                  }}
                  disabled={sending}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className={styles.replyToggle}
              onClick={() => setShowReply(true)}
            >
              Reply
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function plainTextToLexical(text: string) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      children: [
        {
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          children: [
            {
              type: 'text',
              format: 0,
              mode: 'normal',
              style: '',
              text,
              detail: 0,
              version: 1,
            },
          ],
          direction: 'ltr',
          textStyle: '',
          textFormat: 0,
        },
      ],
      direction: 'ltr',
    },
  }
}

export default function InquiriesSection({ submissions }: Props) {
  const { data: session } = useSession()
  const [items, setItems] = useState<ContactDoc[]>(submissions)

  useEffect(() => {
    let active = true

    async function poll() {
      try {
        const res = await fetch('/api/profile')
        if (!res.ok) return
        const data = await res.json()
        if (active && data.contactSubmissions) {
          setItems(data.contactSubmissions)
        }
      } catch {
        // silently fail
      }
    }

    const interval = setInterval(poll, 10000)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  async function handleReply(submissionId: number, content: string) {
    const res = await fetch('/api/inquiry-reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ submissionId, content }),
    })

    if (!res.ok) {
      const data = await res.json()
      throw new Error(data.error || 'Failed to send reply')
    }

    const newMessage: ThreadMessage = {
      id: `temp-${Date.now()}`,
      authorType: 'client',
      content: plainTextToLexical(content.trim()),
      authorName: session?.user?.name || 'You',
      createdAt: new Date().toISOString(),
    }

    setItems((prev) =>
      prev.map((sub) =>
        sub.id === submissionId
          ? { ...sub, messages: [...(sub.messages ?? []), newMessage] }
          : sub,
      ),
    )
  }

  if (items.length === 0) {
    return (
      <div className={styles.empty}>
        <MessageIcon className={styles.emptyIcon} />
        <p className={styles.emptyTitle}>No inquiries yet</p>
        <p className={styles.emptyText}>
          Your contact submissions will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className={styles.list}>
      {items.map((sub) => (
        <SubmissionCard key={sub.id} sub={sub} onReply={handleReply} />
      ))}
    </div>
  )
}
