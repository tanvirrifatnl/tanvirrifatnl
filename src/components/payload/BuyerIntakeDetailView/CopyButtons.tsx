'use client'

import { useState, useCallback } from 'react'
import { PDFDownloadLink } from '@react-pdf/renderer'
import { CopyIcon } from '@/icons/CopyIcon'
import { CheckIcon } from '@/icons/CheckIcon'
import { FileTextIcon } from '@/icons/FileTextIcon'
import SummaryPDF from './SummaryPDF'
import styles from './index.module.css'

function formatDate(iso?: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString()
}

export function FieldCopy({ display, label }: { display: string; label: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    if (display === '—') return
    try {
      await navigator.clipboard.writeText(display)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* no clipboard access */
    }
  }, [display])

  return (
    <div className={styles.fieldValueRow}>
      <span
        className={styles.fieldValue}
        onClick={handleCopy}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleCopy()}
      >
        {display}
      </span>
      {display !== '—' && (
        <button
          type="button"
          className={`${styles.copyBtn} ${copied ? styles.copyBtnCopied : ''}`}
          onClick={handleCopy}
          aria-label={`Copy ${label}`}
        >
          {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
        </button>
      )}
    </div>
  )
}

export function SectionCopyButton({ title, sectionText }: { title: string; sectionText: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    if (!sectionText) return
    try {
      await navigator.clipboard.writeText(`${title}\n${sectionText}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* no clipboard access */
    }
  }, [title, sectionText])

  if (!sectionText) return null

  return (
    <button
      type="button"
      className={`${styles.sectionCopyBtn} ${copied ? styles.copyBtnCopied : ''}`}
      onClick={handleCopy}
      aria-label={`Copy ${title} section`}
    >
      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      {copied ? ' Copied' : ' Copy'}
    </button>
  )
}

export function PDFExportButton({
  sections,
  createdAt,
  clientName,
}: {
  sections: { title: string; fields: { label: string; display: string }[] }[]
  createdAt?: string | null
  clientName?: string | null
}) {
  const fileName = clientName
    ? `${clientName.toLowerCase().replace(/\s+/g, '-')}-BIF-data.pdf`
    : 'BIF-data.pdf'

  return (
    <PDFDownloadLink
      document={<SummaryPDF sections={sections} createdAt={createdAt} />}
      fileName={fileName}
    >
      {({ loading }) => (
        <button type="button" className={styles.copyAllBtn} disabled={loading}>
          <FileTextIcon size={16} />
          {loading ? 'Preparing...' : 'Export PDF'}
        </button>
      )}
    </PDFDownloadLink>
  )
}

export function CopyAllButton({
  sections,
  createdAt,
}: {
  sections: { title: string; fields: { label: string; display: string }[] }[]
  createdAt?: string | null
}) {
  const [copiedAll, setCopiedAll] = useState(false)

  const generateAllCopy = useCallback(() => {
    const date = formatDate(createdAt)
    const dateStr = date !== '—' ? ` — ${date}` : ''
    return (
      `Submission Summary${dateStr}\n` +
      sections
        .map((s) => {
          const lines = s.fields
            .filter((f) => f.display !== '—')
            .map((f) => `  ${f.label}: ${f.display}`)
            .join('\n')
          return lines ? `${s.title}\n${lines}` : null
        })
        .filter(Boolean)
        .join('\n\n')
    )
  }, [sections, createdAt])

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(generateAllCopy())
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 1400)
    } catch {
      /* no clipboard access */
    }
  }, [generateAllCopy])

  return (
    <button
      type="button"
      className={`${styles.copyAllBtn} ${copiedAll ? styles.copyBtnCopied : ''}`}
      onClick={handleCopy}
    >
      {copiedAll ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
      {copiedAll ? ' All Copied' : ' Copy All'}
    </button>
  )
}
