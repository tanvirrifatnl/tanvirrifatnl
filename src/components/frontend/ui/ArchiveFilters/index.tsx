'use client'

import { useState, useEffect, type ReactNode } from 'react'
import Button from '@/components/frontend/ui/Button'
import Input from '@/components/frontend/ui/Input'
import Select from '@/components/frontend/ui/Select'
import { FiltersIcon } from '@/icons'
import styles from './index.module.css'

export type FilterOption = {
  value: string
  label: string
}

export type FilterField =
  | {
      type: 'search'
      key: string
      label: string
      placeholder?: string
      primary?: boolean
    }
  | {
      type: 'select'
      key: string
      label: string
      placeholder: string
      options: FilterOption[]
      primary?: boolean
    }
  | {
      type: 'price-range'
      minKey: string
      maxKey: string
      label: string
      primary?: boolean
    }

export type FilterValues = Record<string, string>

type Props = {
  fields: FilterField[]
  values: FilterValues
  onChange: (key: string, value: string) => void
  onClear: () => void
  hasActiveFilters: boolean
  resultLabel: string
  ariaLabel: string
}

function fieldKeys(field: FilterField): string[] {
  if (field.type === 'price-range') return [field.minKey, field.maxKey]
  return [field.key]
}

function isFieldActive(field: FilterField, values: FilterValues): boolean {
  if (field.type === 'search') return Boolean(values[field.key]?.trim())
  if (field.type === 'price-range') {
    return Boolean(values[field.minKey] || values[field.maxKey])
  }
  return Boolean(values[field.key]) && values[field.key] !== 'all'
}

function getFieldChipLabel(field: FilterField, values: FilterValues): string | null {
  if (field.type === 'search') {
    const value = values[field.key]?.trim()
    return value ? `"${value}"` : null
  }

  if (field.type === 'select') {
    const value = values[field.key]
    if (!value || value === 'all') return null
    const option = field.options.find((opt) => opt.value === value)
    return option ? option.label : value
  }

  if (field.type === 'price-range') {
    const min = values[field.minKey]
    const max = values[field.maxKey]
    if (!min && !max) return null
    if (min && max) return `${field.label}: ${min} - ${max}`
    if (min) return `${field.label}: ${min}+`
    return `${field.label}: up to ${max}`
  }

  return null
}

function clearField(field: FilterField, onChange: (key: string, value: string) => void) {
  if (field.type === 'price-range') {
    onChange(field.minKey, '')
    onChange(field.maxKey, '')
    return
  }
  onChange(field.key, '')
}

function renderField(
  field: FilterField,
  values: FilterValues,
  onChange: (key: string, value: string) => void,
) {
  if (field.type === 'search') {
    return (
      <div className={`${styles.field} ${styles.fieldSearch}`} key="search">
        <Input
          label={field.label}
          type="search"
          value={values[field.key] ?? ''}
          onChange={(event) => onChange(field.key, event.target.value)}
          placeholder={field.placeholder}
          leftIcon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          }
        />
      </div>
    )
  }

  if (field.type === 'select') {
    return (
      <div className={styles.field} key={field.key}>
        <Select
          label={field.label}
          options={field.options}
          value={values[field.key] === 'all' || !values[field.key] ? undefined : values[field.key]}
          onChange={(value) => onChange(field.key, value)}
          placeholder={field.placeholder}
        />
      </div>
    )
  }

  if (field.type === 'price-range') {
    return (
      <div className={`${styles.field} ${styles.fieldRange}`} key="price-range">
        <span className={styles.label}>{field.label}</span>
        <div className={styles.rangeInputs}>
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={values[field.minKey] ?? ''}
            onChange={(event) => onChange(field.minKey, event.target.value)}
            placeholder="No min"
            aria-label={`${field.label} minimum`}
          />
          <span className={styles.rangeSeparator} aria-hidden="true">
            –
          </span>
          <Input
            type="number"
            min="0"
            inputMode="numeric"
            value={values[field.maxKey] ?? ''}
            onChange={(event) => onChange(field.maxKey, event.target.value)}
            placeholder="No max"
            aria-label={`${field.label} maximum`}
          />
        </div>
      </div>
    )
  }

  return null
}

const MOBILE_BP = '(max-width: 1024px)'

export default function ArchiveFilters({
  fields,
  values,
  onChange,
  onClear,
  hasActiveFilters,
  resultLabel,
  ariaLabel,
}: Props) {
  const [moreOpen, setMoreOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_BP).matches : false,
  )

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_BP)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])

  const primaryFields = isMobile
    ? fields.filter((field) => field.type === 'search')
    : fields.filter((field) => field.primary)

  const moreFields = isMobile
    ? fields.filter((field) => field.type !== 'search')
    : fields.filter((field) => !field.primary)

  const activeChips = fields
    .map((field) => ({ field, label: getFieldChipLabel(field, values) }))
    .filter((entry): entry is { field: FilterField; label: string } => entry.label !== null)

  return (
    <div className={styles.wrapper} aria-label={ariaLabel}>
      <div className={styles.primaryBar}>
        {primaryFields.map((field) => renderField(field, values, onChange))}

        {moreFields.length > 0 && (
          <button
            type="button"
            className={`${styles.moreButton} ${moreOpen ? styles.moreButtonOpen : ''}`}
            onClick={() => setMoreOpen((open) => !open)}
            aria-expanded={moreOpen}
            aria-controls="archive-more-filters"
          >
            <FiltersIcon aria-hidden="true" />
            <span className={styles.moreButtonText}>Filters</span>
            {moreFields.some((field) => isFieldActive(field, values)) && (
              <span className={styles.moreDot} aria-hidden="true" />
            )}
          </button>
        )}

        {!isMobile && (
          <div className={styles.summary}>
            <span className={styles.resultCount}>{resultLabel}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              shadow="none"
              disabled={!hasActiveFilters}
              onClick={onClear}
            >
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {moreFields.length > 0 && (
        <div
          id="archive-more-filters"
          className={`${styles.moreGrid} ${moreOpen ? styles.moreGridOpen : ''}`}
        >
          {moreFields.map((field) => renderField(field, values, onChange))}
          {isMobile && (
            <div className={styles.mobileSummary}>
              <span className={styles.resultCount}>{resultLabel}</span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                shadow="none"
                disabled={!hasActiveFilters}
                onClick={onClear}
              >
                Clear filters
              </Button>
            </div>
          )}
        </div>
      )}

      {activeChips.length > 0 && (
        <div className={styles.chips}>
          {activeChips.map(({ field, label }) => (
            <button
              key={fieldKeys(field).join('-')}
              type="button"
              className={styles.chip}
              onClick={() => clearField(field, onChange)}
            >
              {label}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
