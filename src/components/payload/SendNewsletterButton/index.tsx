'use client'

import { useCallback, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import type { DefaultCellComponentProps } from 'payload'

type ModalState =
  | { type: 'idle' }
  | { type: 'confirm' }
  | { type: 'sending' }
  | { type: 'success'; sent: number; failed: number }
  | { type: 'error'; message: string }

const overlayStyle: React.CSSProperties = {
  backgroundColor: 'rgba(0,0,0,0.5)',
  position: 'fixed',
  inset: 0,
  zIndex: 100,
}

const contentStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  borderRadius: '8px',
  boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
  position: 'fixed',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  zIndex: 101,
  width: '90vw',
  maxWidth: '420px',
  padding: '24px',
  fontFamily: 'system-ui, -apple-system, sans-serif',
}

const titleStyle: React.CSSProperties = {
  fontSize: '16px',
  fontWeight: 600,
  margin: '0 0 12px',
  color: '#1a1a1a',
}

const descStyle: React.CSSProperties = {
  fontSize: '14px',
  lineHeight: '1.5',
  color: '#555',
  margin: '0 0 24px',
}

const btnRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: '8px',
  justifyContent: 'flex-end',
}

const primaryBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  backgroundColor: '#285a17',
  color: '#fff',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 600,
  lineHeight: '20px',
}

const secondaryBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  backgroundColor: '#f0f0f0',
  color: '#333',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '14px',
  fontWeight: 500,
  lineHeight: '20px',
}

const smallBtnStyle: React.CSSProperties = {
  padding: '4px 12px',
  backgroundColor: '#285a17',
  color: '#fff',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  fontSize: '13px',
  fontWeight: 600,
  lineHeight: '20px',
}

function ConfirmDialog({
  open,
  onConfirm,
  onCancel,
}: {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) onCancel() }}>
      <Dialog.Portal>
        <Dialog.Overlay style={overlayStyle} />
        <Dialog.Content style={contentStyle}>
          <Dialog.Title style={titleStyle}>Confirm Send</Dialog.Title>
          <Dialog.Description style={descStyle}>
            Send this newsletter to all active subscribers? This action cannot be undone.
          </Dialog.Description>
          <div style={btnRowStyle}>
            <Dialog.Close asChild>
              <button style={secondaryBtnStyle}>Cancel</button>
            </Dialog.Close>
            <button style={primaryBtnStyle} onClick={onConfirm}>
              Send Now
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function ResultDialog({
  open,
  type,
  sent,
  failed,
  message,
  onClose,
}: {
  open: boolean
  type: 'success' | 'error'
  sent?: number
  failed?: number
  message?: string
  onClose: () => void
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay style={overlayStyle} />
        <Dialog.Content style={contentStyle}>
          <Dialog.Title style={titleStyle}>
            {type === 'success' ? 'Newsletter Sent' : 'Send Failed'}
          </Dialog.Title>
          <Dialog.Description style={descStyle}>
            {type === 'success' ? (
              <>Sent to <strong>{sent}</strong> subscriber{sent !== 1 ? 's' : ''}
              {failed && failed > 0 ? <> (<strong>{failed}</strong> failed)</> : null}.
              The page will reload to reflect the changes.</>
            ) : (
              <>{message || 'An unknown error occurred. Please try again.'}</>
            )}
          </Dialog.Description>
          <div style={btnRowStyle}>
            <Dialog.Close asChild>
              <button
                style={type === 'success' ? primaryBtnStyle : secondaryBtnStyle}
                onClick={() => {
                  if (type === 'success') window.location.reload()
                }}
              >
                {type === 'success' ? 'Reload Page' : 'Close'}
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default function SendNewsletterButton({ rowData }: DefaultCellComponentProps) {
  const id = rowData?.id
  const status = rowData?.status as string | undefined
  const [modal, setModal] = useState<ModalState>({ type: 'idle' })

  const handleSend = useCallback(async () => {
    setModal({ type: 'sending' })

    try {
      const res = await fetch(`/api/newsletter/send/${id}`, { method: 'POST' })
      const data = await res.json()

      if (!res.ok) {
        setModal({ type: 'error', message: data.error || 'Unknown error' })
        return
      }

      setModal({ type: 'success', sent: data.sent, failed: data.failed })
    } catch {
      setModal({ type: 'error', message: 'Network error. Please try again.' })
    }
  }, [id])

  if (!id) return <span />

  if (status === 'sent') {
    return (
      <span style={{ color: '#285a17', fontWeight: 600, fontSize: '13px' }}>
        Sent
      </span>
    )
  }

  if (status === 'sending') {
    return (
      <span style={{ color: '#b8860b', fontWeight: 600, fontSize: '13px' }}>
        Sending...
      </span>
    )
  }

  if (status === 'failed') {
    return (
      <span style={{ color: '#c0392b', fontWeight: 600, fontSize: '13px' }}>
        Failed
      </span>
    )
  }

  return (
    <>
      <button
        disabled={modal.type === 'sending'}
        onClick={(e) => {
          e.stopPropagation()
          setModal({ type: 'confirm' })
        }}
        style={{
          ...smallBtnStyle,
          opacity: modal.type === 'sending' ? 0.6 : 1,
        }}
      >
        {modal.type === 'sending' ? 'Sending...' : 'Send Now'}
      </button>

      <ConfirmDialog
        open={modal.type === 'confirm'}
        onConfirm={handleSend}
        onCancel={() => setModal({ type: 'idle' })}
      />

      {(modal.type === 'success' || modal.type === 'error') && (
        <ResultDialog
          open={true}
          type={modal.type}
          sent={modal.type === 'success' ? modal.sent : undefined}
          failed={modal.type === 'success' ? modal.failed : undefined}
          message={modal.type === 'error' ? modal.message : undefined}
          onClose={() => {
            if (modal.type === 'success') window.location.reload()
            setModal({ type: 'idle' })
          }}
        />
      )}
    </>
  )
}
